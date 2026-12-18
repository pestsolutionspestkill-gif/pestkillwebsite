import express from 'express';
import db, { audit, NOW } from '../db.js';
import { requireRole, can, ah } from '../middleware/rbac.js';
import { str, oneOf, intId } from '../utils/validate.js';
import { readDataUrl, jobPhotoPath } from '../utils/files.js';
import { readLocation, readChemicals, chemicalsSummary, autoCheckIn } from '../utils/fieldwork.js';

const router = express.Router();
const fieldStaff = requireRole('technician', 'manager', 'owner');
const TECH_STATUSES = ['scheduled', 'in_progress', 'completed'];

const JOB_SQL = `
  SELECT id, ref, service, property, preferred_date, preferred_slot, scheduled_at, name, phone, address, city, message,
         status, area_sqft, completion_notes, chemicals_used, chemicals_json, warranty, started_at, completed_at, internal_notes,
         start_lat, start_lng, end_lat, end_lng
  FROM leads`;
// Chemicals as a list, and the time spent at the customer's place in minutes.
export const jobView = (j) => {
  if (!j) return j;
  const { chemicals_json: cj, ...rest } = j;
  let chemicals = [];
  try { chemicals = cj ? JSON.parse(cj) : []; } catch { chemicals = []; }
  const toMs = (t) => (t ? new Date(String(t).includes('T') ? t : `${String(t).replace(' ', 'T')}Z`).getTime() : null);
  const mins = j.started_at && j.completed_at ? Math.max(0, Math.round((toMs(j.completed_at) - toMs(j.started_at)) / 60000)) : null;
  return { ...rest, chemicals, service_minutes: mins };
};

// Jobs assigned to the signed-in field staff member.
router.get('/mine', fieldStaff, ah(async (req, res) => {
  res.json((await db.all(`${JOB_SQL}
    WHERE technician_id = ? AND (status NOT IN ('completed','cancelled') OR completed_at >= ${NOW} - interval '14 days')
    ORDER BY (scheduled_at IS NULL), scheduled_at, created_at`, req.user.id)).map(jobView));
}));

// Visit updates: only on jobs assigned to this person, only visit fields.
router.patch('/:id', fieldStaff, ah(async (req, res) => {
  const id = intId(req.params.id);
  const job = await db.get('SELECT * FROM leads WHERE id = ?', id);
  if (!job || job.technician_id !== req.user.id) return res.status(404).json({ error: 'Job not found.' });
  if (job.status === 'cancelled') return res.status(409).json({ error: 'This job was cancelled.' });

  const changes = {};
  if (req.body.status !== undefined) changes.status = oneOf(req.body.status, TECH_STATUSES, 'status');
  if (req.body.completionNotes !== undefined) changes.completion_notes = str(req.body.completionNotes, { field: 'Notes', max: 3000 });
  if (req.body.chemicalsUsed !== undefined) changes.chemicals_used = str(req.body.chemicalsUsed, { field: 'Chemicals', max: 500 });
  // Structured list (name, quantity, unit); the text summary follows it unless sent separately.
  if (req.body.chemicals !== undefined) {
    const list = readChemicals(req.body.chemicals);
    changes.chemicals_json = JSON.stringify(list);
    if (req.body.chemicalsUsed === undefined) changes.chemicals_used = chemicalsSummary(list) || null;
  }
  const loc = readLocation(req.body.location);
  if (changes.status === 'in_progress' && job.status === 'completed') return res.status(409).json({ error: 'This job is already completed.' });
  if (changes.status === 'completed' && !(changes.completion_notes || job.completion_notes)) {
    return res.status(400).json({ error: 'Add a short visit report before completing the job.' });
  }
  const keys = Object.keys(changes);
  if (!keys.length) return res.status(400).json({ error: 'Nothing to update.' });

  // Start: time and place at the customer's (once). Finish: time and place; a job finished without
  // pressing Start keeps no start time, so its duration stays unknown rather than invented.
  if (changes.status === 'in_progress' && !job.started_at) {
    Object.assign(changes, { start_lat: loc.lat, start_lng: loc.lng });
    await autoCheckIn(req.user.id, loc);
  }
  if (changes.status === 'completed' && job.status !== 'completed') Object.assign(changes, { end_lat: loc.lat, end_lng: loc.lng });
  const stamps = [
    changes.status === 'in_progress' && !job.started_at ? `started_at = ${NOW}` : null,
    changes.status === 'completed' && job.status !== 'completed' ? `completed_at = ${NOW}` : null,
  ].filter(Boolean).map((x) => `, ${x}`).join('');
  const cols = Object.keys(changes);
  await db.run(`UPDATE leads SET ${cols.map((k) => `${k} = ?`).join(', ')}${stamps}, updated_at = ${NOW} WHERE id = ?`, ...cols.map((k) => changes[k]), id);
  audit(req, 'job.update', 'lead', job.ref, { status: changes.status, located: loc.lat != null });
  res.json(jobView(await db.get(`${JOB_SQL} WHERE id = ?`, id)));
}));

// ---------- Service proof photos (before / after) ----------
const MAX_PHOTOS = 8;
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024;

// The assigned technician, or staff allowed to manage bookings, may add proof photos.
const jobFor = async (req, id) => {
  const job = await db.get('SELECT id, ref, technician_id, assigned_to, status FROM leads WHERE id = ?', id);
  const ok = job && (job.technician_id === req.user.id || job.assigned_to === req.user.id || can(req.user, 'services.manage'));
  return ok ? job : null;
};

router.get('/:id/photos', fieldStaff, ah(async (req, res) => {
  const job = await jobFor(req, intId(req.params.id));
  if (!job) return res.status(404).json({ error: 'Job not found.' });
  // Links only: each photo is fetched separately (GET /api/leads/:ref/photos/:id), so a job with
  // many photos no longer sends megabytes of base64 in one answer.
  const rows = await db.all('SELECT id, kind, created_at FROM job_photos WHERE lead_id = ? ORDER BY id', job.id);
  res.json(rows.map((p) => ({ ...p, url: jobPhotoPath(job.ref, p.id) })));
}));

router.post('/:id/photos', fieldStaff, ah(async (req, res) => {
  const job = await jobFor(req, intId(req.params.id));
  if (!job) return res.status(404).json({ error: 'Job not found.' });
  if (job.status === 'cancelled') return res.status(409).json({ error: 'This job was cancelled.' });
  const kind = oneOf(req.body?.kind, ['before', 'after'], 'photo type');
  // Type, size and real file content (magic bytes) are all checked.
  const { mime, data } = readDataUrl(req.body?.dataUrl, { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: MAX_PHOTO_BYTES, label: 'photo' });
  if ((await db.get('SELECT COUNT(*)::int c FROM job_photos WHERE lead_id = ?', job.id)).c >= MAX_PHOTOS) {
    return res.status(400).json({ error: `A job can have up to ${MAX_PHOTOS} photos. Remove one first.` });
  }
  const row = await db.get('INSERT INTO job_photos (lead_id, kind, mime, data, created_by) VALUES (?, ?, ?, ?, ?) RETURNING id, kind, created_at', job.id, kind, mime, data, req.user.id);
  audit(req, 'job.photo', 'lead', job.ref, { kind });
  res.status(201).json({ ...row, url: jobPhotoPath(job.ref, row.id) });
}));

router.delete('/:id/photos/:photoId', fieldStaff, ah(async (req, res) => {
  const job = await jobFor(req, intId(req.params.id));
  if (!job) return res.status(404).json({ error: 'Job not found.' });
  const r = await db.run('DELETE FROM job_photos WHERE id = ? AND lead_id = ?', intId(req.params.photoId), job.id);
  if (!r.changes) return res.status(404).json({ error: 'Photo not found.' });
  audit(req, 'job.photo_removed', 'lead', job.ref);
  res.json({ message: 'Removed.' });
}));

export default router;
