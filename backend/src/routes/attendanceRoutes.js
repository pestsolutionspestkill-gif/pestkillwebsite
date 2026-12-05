// Online attendance for field staff, and the work report the office sees.
//   GET   /api/attendance/me              today's check-in, today's work and the last 30 days
//   POST  /api/attendance/check-in        { location?, note? }
//   POST  /api/attendance/check-out       { location? }
//   GET   /api/attendance/report          ?from=YYYY-MM-DD&to=YYYY-MM-DD&userId=  (owner, reports or assigning staff)
//   PATCH /api/attendance/:id             owner: correct the check-in / check-out time (e.g. forgot to check out)
import express from 'express';
import db, { audit, NOW } from '../db.js';
import { requireRole, requirePermission, ownerOnly, ah } from '../middleware/rbac.js';
import { str, intId, ValidationError } from '../utils/validate.js';
import { istDay, readLocation } from '../utils/fieldwork.js';
import { jobView } from './jobRoutes.js';

const router = express.Router();
const fieldStaff = requireRole('technician', 'manager', 'owner');

const toMs = (t) => (t ? new Date(String(t).includes('T') ? t : `${String(t).replace(' ', 'T')}Z`).getTime() : null);
const minutesBetween = (a, b) => (a && b ? Math.max(0, Math.round((toMs(b) - toMs(a)) / 60000)) : null);
const readDay = (v, field) => {
  const d = String(v || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(`${d}T00:00:00Z`))) throw new ValidationError(`Invalid ${field}.`);
  return d;
};
// Jobs completed on an Indian calendar day, by technician.
const IST_DAY_SQL = (col) => `to_char((${col} AT TIME ZONE 'utc' AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD')`;
const JOB_COLS = 'id, ref, service, city, status, started_at, completed_at, chemicals_used, chemicals_json, start_lat, start_lng, end_lat, end_lng, technician_id';

/** Attendance row with worked minutes (an open day counts until now, only for today). */
const view = (a, today = istDay()) => a && ({
  ...a,
  worked_minutes: a.check_out ? minutesBetween(a.check_in, a.check_out) : a.day === today ? minutesBetween(a.check_in, new Date().toISOString()) : null,
  open: !a.check_out,
});

router.get('/me', fieldStaff, ah(async (req, res) => {
  const today = istDay();
  const rows = await db.all("SELECT * FROM attendance WHERE user_id = ? AND day >= to_char(NOW() - interval '31 days', 'YYYY-MM-DD') ORDER BY day DESC", req.user.id);
  const jobs = (await db.all(`SELECT ${JOB_COLS} FROM leads WHERE technician_id = ? AND completed_at IS NOT NULL AND ${IST_DAY_SQL('completed_at')} = ?`, req.user.id, today)).map(jobView);
  res.json({
    today: view(rows.find((r) => r.day === today) || null, today),
    todayWork: { jobs: jobs.length, service_minutes: jobs.reduce((s, j) => s + (j.service_minutes || 0), 0) },
    history: rows.map((r) => view(r, today)),
  });
}));

router.post('/check-in', fieldStaff, ah(async (req, res) => {
  const loc = readLocation(req.body?.location);
  const note = str(req.body?.note, { field: 'Note', max: 200 }) || null;
  const row = await db.get(`INSERT INTO attendance (user_id, day, check_in, check_in_lat, check_in_lng, note) VALUES (?, ?, ${NOW}, ?, ?, ?)
    ON CONFLICT (user_id, day) DO NOTHING RETURNING *`, req.user.id, istDay(), loc.lat, loc.lng, note);
  if (!row) return res.status(409).json({ error: 'You have already checked in today.' });
  audit(req, 'attendance.check_in', 'attendance', row.id, { located: loc.lat != null });
  res.status(201).json(view(row));
}));

router.post('/check-out', fieldStaff, ah(async (req, res) => {
  const loc = readLocation(req.body?.location);
  const today = await db.get('SELECT * FROM attendance WHERE user_id = ? AND day = ?', req.user.id, istDay());
  if (!today) return res.status(409).json({ error: 'Check in first.' });
  if (today.check_out) return res.status(409).json({ error: 'You have already checked out today.' });
  const open = await db.get("SELECT ref FROM leads WHERE technician_id = ? AND status = 'in_progress' LIMIT 1", req.user.id);
  if (open && !req.body?.force) return res.status(409).json({ error: `Job ${open.ref} is still in progress. Complete it first, or check out anyway.`, code: 'JOB_IN_PROGRESS' });
  const row = await db.get(`UPDATE attendance SET check_out = ${NOW}, check_out_lat = ?, check_out_lng = ? WHERE id = ? RETURNING *`, loc.lat, loc.lng, today.id);
  audit(req, 'attendance.check_out', 'attendance', row.id, { located: loc.lat != null });
  res.json(view(row));
}));

// Work report: per person — days present, hours, jobs completed, time at customers' places and the
// chemicals used — and each day's attendance with that day's jobs.
router.get('/report', requirePermission('reports.view', 'services.assign'), ah(async (req, res) => {
  const today = istDay();
  const to = req.query.to ? readDay(req.query.to, 'end date') : today;
  const from = req.query.from ? readDay(req.query.from, 'start date') : istDay(new Date(Date.now() - 6 * 86400000));
  if (from > to) throw new ValidationError('The start date is after the end date.');
  if (Date.parse(to) - Date.parse(from) > 92 * 86400000) throw new ValidationError('Choose up to 3 months at a time.');
  const userId = req.query.userId ? intId(req.query.userId) : null;

  const people = await db.all(`SELECT id, name, role, phone FROM users WHERE role IN ('technician', 'manager') AND is_active = 1 ${userId ? 'AND id = ?' : ''} ORDER BY role DESC, name`, ...(userId ? [userId] : []));
  const ids = people.map((p) => p.id);
  if (!ids.length) return res.json({ from, to, people: [] });
  const marks = ids.map(() => '?').join(', ');
  const att = await db.all(`SELECT * FROM attendance WHERE user_id IN (${marks}) AND day BETWEEN ? AND ? ORDER BY day DESC`, ...ids, from, to);
  const jobs = (await db.all(`SELECT ${JOB_COLS}, ${IST_DAY_SQL('completed_at')} AS done_day FROM leads
    WHERE technician_id IN (${marks}) AND completed_at IS NOT NULL AND ${IST_DAY_SQL('completed_at')} BETWEEN ? AND ? ORDER BY completed_at`, ...ids, from, to))
    .map((j) => ({ ...jobView(j), done_day: j.done_day }));

  res.json({
    from,
    to,
    people: people.map((p) => {
      const days = att.filter((a) => a.user_id === p.id).map((a) => view(a, today));
      const mine = jobs.filter((j) => j.technician_id === p.id);
      // Chemical totals by name and unit.
      const chem = new Map();
      for (const j of mine) {
        for (const c of j.chemicals) {
          const k = `${c.name.toLowerCase()}|${c.unit}`;
          const cur = chem.get(k) || { name: c.name, unit: c.unit, qty: 0, jobs: 0 };
          cur.qty = Math.round((cur.qty + c.qty) * 1000) / 1000;
          cur.jobs += 1;
          chem.set(k, cur);
        }
      }
      // Days with jobs but no attendance are listed too, so nothing is hidden.
      const dayKeys = [...new Set([...days.map((d) => d.day), ...mine.map((j) => j.done_day)])].sort().reverse();
      return {
        ...p,
        summary: {
          days_present: days.length,
          worked_minutes: days.reduce((s, d) => s + (d.worked_minutes || 0), 0),
          missing_check_out: days.filter((d) => !d.check_out && d.day !== today).length,
          jobs_completed: mine.length,
          service_minutes: mine.reduce((s, j) => s + (j.service_minutes || 0), 0),
        },
        chemicals: [...chem.values()].sort((a, b) => b.jobs - a.jobs),
        days: dayKeys.map((day) => ({ day, attendance: days.find((d) => d.day === day) || null, jobs: mine.filter((j) => j.done_day === day) })),
      };
    }),
  });
}));

// Owner: correct a day's times. Times are "HH:MM" in Indian time on that row's day.
router.patch('/:id', ownerOnly, ah(async (req, res) => {
  const id = intId(req.params.id);
  const a = await db.get('SELECT * FROM attendance WHERE id = ?', id);
  if (!a) return res.status(404).json({ error: 'Attendance record not found.' });
  const at = (hhmm, field) => {
    if (hhmm === null || hhmm === '') return null;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(hhmm))) throw new ValidationError(`Invalid ${field} time.`);
    return new Date(`${a.day}T${hhmm}:00+05:30`).toISOString();
  };
  const checkIn = req.body.checkIn === undefined ? a.check_in : at(req.body.checkIn, 'check-in');
  if (!checkIn) throw new ValidationError('A check-in time is needed.');
  const checkOut = req.body.checkOut === undefined ? a.check_out : at(req.body.checkOut, 'check-out');
  if (checkOut && toMs(checkOut) <= toMs(checkIn)) throw new ValidationError('Check-out must be after check-in.');
  const note = req.body.note === undefined ? a.note : (str(req.body.note, { field: 'Note', max: 200 }) || null);
  const row = await db.get('UPDATE attendance SET check_in = ?, check_out = ?, note = ?, edited_by = ? WHERE id = ? RETURNING *', checkIn, checkOut, note, req.user.id, id);
  audit(req, 'attendance.edit', 'attendance', id, { user: a.user_id, day: a.day, before: { in: a.check_in, out: a.check_out }, after: { in: row.check_in, out: row.check_out } });
  res.json(view(row));
}));

export default router;
