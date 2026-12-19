import express from 'express';
import { notifyOwner } from '../utils/leadAlerts.js';
import db, { audit } from '../db.js';
import { requirePermission, rateLimit, ah } from '../middleware/rbac.js';
import { str, phone, oneOf, intId } from '../utils/validate.js';
import { checkPersonName, checkCleanText } from '../utils/antiAbuse.js';

const router = express.Router();
const STATUSES = ['new', 'shortlisted', 'interview', 'hired', 'rejected'];

router.post('/apply', rateLimit({ windowMs: 60 * 60 * 1000, max: 5 }), ah(async (req, res) => {
  const b = req.body || {};
  if (b.company) return res.status(201).json({ message: 'Application received.' });
  const app = {
    role: str(b.role, { field: 'Role', max: 80, required: true }),
    name: checkPersonName(b.name, 'Name'),
    phone: phone(b.phone),
    experience: str(b.experience, { field: 'Experience', max: 40 }),
    city: str(b.city, { field: 'City', max: 60 }),
    message: checkCleanText(str(b.message, { field: 'Message', max: 2000 }), 'Message'),
  };
  await db.run('INSERT INTO job_applications (role, name, phone, experience, city, message) VALUES (?, ?, ?, ?, ?, ?)',
    app.role, app.name, app.phone, app.experience, app.city, app.message);
  res.status(201).json({ message: 'Application received.' });
  notifyOwner({ type: 'job', name: app.name, phone: app.phone, city: app.city, service: app.role,
    message: [app.experience && `Experience: ${app.experience}`, app.message].filter(Boolean).join(' | ') });
}));

router.get('/applications', requirePermission('careers.manage'), ah(async (_req, res) => {
  res.json(await db.all('SELECT * FROM job_applications ORDER BY created_at DESC, id DESC LIMIT 500'));
}));

router.patch('/applications/:id', requirePermission('careers.manage'), ah(async (req, res) => {
  const id = intId(req.params.id);
  const status = oneOf(req.body.status, STATUSES, 'status');
  const row = await db.get('UPDATE job_applications SET status = ? WHERE id = ? RETURNING *', status, id);
  if (!row) return res.status(404).json({ error: 'Application not found.' });
  audit(req, 'application.update', 'application', id, { status });
  res.json(row);
}));

export default router;
