// Server-to-server sync with the PestKill Super app (two-way).
// Off unless APP_SYNC_KEY (32+ characters) is set; the app sends the same key in the X-Sync-Key header.
// The app pulls changes (GET /changes) and pushes its own changes (POST /push, POST /delete).
// Rows the app created carry app_id; deleted rows are recorded in sync_deletions by a database trigger.
import express from 'express';
import crypto from 'node:crypto';
import db, { audit } from '../db.js';
import { ah } from '../middleware/rbac.js';
import { complete, AiUnavailableError } from '../ai/provider.js';

const router = express.Router();
const ENTITIES = ['invoices', 'leads', 'complaints', 'customers'];
const INVOICE_STATUSES = ['unpaid', 'paid', 'void'];
const LEAD_STATUSES = ['new', 'contacted', 'scheduled', 'in_progress', 'completed', 'cancelled'];
const LEAD_TYPES = ['booking', 'inspection', 'contact', 'quote'];
const COMPLAINT_STATUSES = ['pending', 'in_progress', 'resolved', 'closed'];
const OVERLAP_MS = 3 * 60 * 1000; // re-send recent rows: a slow transaction may commit after a pull
const LIMIT = 2000;

export const syncKey = () => {
  const k = process.env.APP_SYNC_KEY || '';
  return k.length >= 32 ? k : null;
};

const requireKey = (req, res, next) => {
  const key = syncKey();
  const given = String(req.get('X-Sync-Key') || '');
  if (!key || given.length !== key.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key))) {
    return res.status(404).json({ error: 'Not found.' });
  }
  return next();
};
router.use(requireKey);

const text = (v, max) => (v === undefined || v === null || v === '' ? null : String(v).slice(0, max));
const money = (v) => Math.round(Number(v || 0) * 100) / 100;
const digits = (p) => String(p || '').replace(/\D/g, '').slice(-10);
const since = (q) => {
  const t = Date.parse(String(q || ''));
  return Number.isFinite(t) ? new Date(t - OVERLAP_MS).toISOString().replace('T', ' ').replace('Z', '') : '1970-01-01 00:00:00';
};

// ---------------------------------------------------------------- pull
router.get('/changes', ah(async (req, res) => {
  const s = since(req.query.since);
  const now = await db.get("SELECT (clock_timestamp() AT TIME ZONE 'utc') AS now");
  const out = { now: now.now };
  out.invoices = (await db.all('SELECT * FROM invoices WHERE updated_at > ? ORDER BY updated_at LIMIT ?', s, LIMIT))
    .map((r) => ({ ...r, items: JSON.parse(r.items || '[]') }));
  out.leads = await db.all('SELECT * FROM leads WHERE updated_at > ? ORDER BY updated_at LIMIT ?', s, LIMIT);
  out.complaints = await db.all(`SELECT c.*, u.name AS user_name, u.phone AS user_phone, u.email AS user_email
    FROM complaints c LEFT JOIN users u ON u.id = c.user_id WHERE c.updated_at > ? ORDER BY c.updated_at LIMIT ?`, s, LIMIT);
  out.customers = await db.all(`SELECT id, app_id, name, email, phone, address, city, is_active, created_at, updated_at
    FROM users WHERE role = 'client' AND updated_at > ? ORDER BY updated_at LIMIT ?`, s, LIMIT);
  out.deletions = await db.all('SELECT entity, row_id, app_id, deleted_at FROM sync_deletions WHERE deleted_at > ? ORDER BY deleted_at LIMIT ?', s, LIMIT);
  out.complete = ['invoices', 'leads', 'complaints', 'customers', 'deletions'].every((k) => out[k].length < LIMIT);
  res.json(out);
}));

// ---------------------------------------------------------------- push (upsert by app_id, or by website id)
const findRow = async (t, table, r) => {
  if (r.id) {
    const row = await t.get(`SELECT * FROM ${table} WHERE id = ?`, Number(r.id));
    if (row) return row;
  }
  return r.app_id ? t.get(`SELECT * FROM ${table} WHERE app_id = ?`, String(r.app_id)) : null;
};

const userByPhone = async (t, phone) => {
  const d = digits(phone);
  if (d.length !== 10) return null;
  return t.get("SELECT id FROM users WHERE role = 'client' AND RIGHT(regexp_replace(COALESCE(phone, ''), '\\D', '', 'g'), 10) = ? ORDER BY id LIMIT 1", d);
};

const upsert = {
  async invoices(t, r, cur) {
    const items = (Array.isArray(r.items) ? r.items : []).slice(0, 100).map((i) => ({
      description: text(i.description, 300) || 'Item', unit: text(i.unit, 20) || 'nos',
      qty: Number(i.qty) || 1, rate: money(i.rate), amount: money(i.amount ?? Number(i.qty || 1) * Number(i.rate || 0)),
    }));
    const status = INVOICE_STATUSES.includes(r.status) ? r.status : 'unpaid';
    const user = await userByPhone(t, r.customer_phone);
    const v = [text(r.customer_name, 120) || 'Customer', text(r.customer_phone, 20), text(r.customer_email, 120),
      text(r.customer_address, 300), text(r.customer_gstin, 20), JSON.stringify(items), money(r.subtotal), Number(r.gst_rate) || 0,
      money(r.gst_amount), money(r.total), status, text(r.notes, 1000)];
    if (cur) {
      return t.get(`UPDATE invoices SET customer_name = ?, customer_phone = ?, customer_email = ?, customer_address = ?, customer_gstin = ?,
        items = ?, subtotal = ?, gst_rate = ?, gst_amount = ?, total = ?, status = ?, notes = ?,
        paid_at = CASE WHEN ?::text = 'paid' THEN COALESCE(paid_at, (now() AT TIME ZONE 'utc')) ELSE NULL END,
        app_id = COALESCE(app_id, ?) WHERE id = ? RETURNING id, number`, ...v, status, text(r.app_id, 64), cur.id);
    }
    const number = text(r.number, 40);
    if (!number) throw new Error('number required');
    return t.get(`INSERT INTO invoices (customer_name, customer_phone, customer_email, customer_address, customer_gstin, items, subtotal,
        gst_rate, gst_amount, total, status, notes, number, app_id, user_id, issued_at, paid_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?::timestamp, (now() AT TIME ZONE 'utc')),
        CASE WHEN ?::text = 'paid' THEN (now() AT TIME ZONE 'utc') END) RETURNING id, number`,
    ...v, number, text(r.app_id, 64), user?.id ?? null, text(r.issued_on, 30), status);
  },
  async leads(t, r, cur) {
    const f = {
      type: LEAD_TYPES.includes(r.type) ? r.type : 'contact', service: text(r.service, 120), property: text(r.property, 120),
      preferred_date: text(r.preferred_date, 40), preferred_slot: text(r.preferred_slot, 60), name: text(r.name, 120) || 'Customer',
      phone: text(r.phone, 20) || '', email: text(r.email, 120), address: text(r.address, 300), city: text(r.city, 60),
      message: text(r.message, 2000), status: LEAD_STATUSES.includes(r.status) ? r.status : 'new',
      internal_notes: text(r.internal_notes, 2000), amount: r.amount == null ? null : money(r.amount),
    };
    const cols = Object.keys(f);
    if (cur) {
      return t.get(`UPDATE leads SET ${cols.map((c) => `${c} = ?`).join(', ')}, app_id = COALESCE(app_id, ?) WHERE id = ? RETURNING id, ref`,
        ...cols.map((c) => f[c]), text(r.app_id, 64), cur.id);
    }
    const ref = `PK${Date.now().toString(36).toUpperCase().slice(-5)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    return t.get(`INSERT INTO leads (${cols.join(', ')}, ref, source, app_id) VALUES (${cols.map(() => '?').join(', ')}, ?, 'PestKill Super app', ?) RETURNING id, ref`,
      ...cols.map((c) => f[c]), ref, text(r.app_id, 64));
  },
  async complaints(t, r, cur) {
    const status = COMPLAINT_STATUSES.includes(r.status) ? r.status : 'pending';
    const subject = text(r.subject, 150) || 'Complaint';
    const description = text(r.description, 3000) || subject;
    if (cur) {
      return t.get(`UPDATE complaints SET subject = ?, description = ?, status = ?, response = ?, app_id = COALESCE(app_id, ?)
        WHERE id = ? RETURNING id`, subject, description, status, text(r.response, 3000), text(r.app_id, 64), cur.id);
    }
    const user = await userByPhone(t, r.customer_phone);
    return t.get(`INSERT INTO complaints (user_id, subject, description, status, response, app_id) VALUES (?, ?, ?, ?, ?, ?) RETURNING id`,
      user?.id ?? null, subject, description, status, text(r.response, 3000), text(r.app_id, 64));
  },
  // App customers only update a client account that already exists (matched by id, app_id or mobile number);
  // the website never gets login accounts created for it.
  async customers(t, r, cur) {
    const row = cur || await userByPhone(t, r.phone);
    if (!row) return null;
    return t.get(`UPDATE users SET name = ?, address = COALESCE(?, address), city = COALESCE(?, city), app_id = COALESCE(app_id, ?)
      WHERE id = ? AND role = 'client' RETURNING id`, text(r.name, 120) || 'Customer', text(r.address, 300), text(r.city, 60),
    text(r.app_id, 64), row.id);
  },
};

const TABLE = { invoices: 'invoices', leads: 'leads', complaints: 'complaints', customers: 'users' };

router.post('/push', ah(async (req, res) => {
  const entity = String(req.body?.entity || '');
  const rows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, 500) : [];
  if (!ENTITIES.includes(entity)) return res.status(400).json({ error: 'Unknown entity.' });
  const results = [];
  for (const r of rows) {
    try {
      const out = await db.tx(async (t) => upsert[entity](t, r, await findRow(t, TABLE[entity], r)));
      results.push({ app_id: r.app_id, id: out?.id ?? null, number: out?.number ?? out?.ref ?? null, ok: !!out });
    } catch (e) {
      results.push({ app_id: r.app_id, id: null, ok: false, error: String(e.message || e).slice(0, 200) });
    }
  }
  audit(req, 'sync.push', entity, null, { rows: rows.length, ok: results.filter((x) => x.ok).length });
  res.json({ results });
}));

router.post('/delete', ah(async (req, res) => {
  const entity = String(req.body?.entity || '');
  if (!['invoices', 'leads', 'complaints'].includes(entity)) return res.status(400).json({ error: 'Unknown entity.' });
  const ids = (Array.isArray(req.body?.ids) ? req.body.ids : []).map(Number).filter(Number.isInteger).slice(0, 500);
  const deleted = [];
  for (const id of ids) {
    const row = await db.get(`SELECT * FROM ${entity} WHERE id = ?`, id);
    if (!row) continue;
    await db.tx(async (t) => {
      if (entity === 'invoices') {
        const m = /^PK-INV-(\d{4})-(\d+)$/.exec(row.number);
        if (m) {
          await t.run(`INSERT INTO app_settings (key, value) VALUES (?, ?)
            ON CONFLICT (key) DO UPDATE SET value = GREATEST(app_settings.value::int, EXCLUDED.value::int)::text`, `invoice_seq_${m[1]}`, String(Number(m[2])));
        }
      }
      if (entity === 'leads') await t.run('UPDATE invoices SET lead_id = NULL WHERE lead_id = ?', id);
      await t.run(`DELETE FROM ${entity} WHERE id = ?`, id);
    });
    deleted.push(id);
  }
  audit(req, 'sync.delete', entity, null, { ids: deleted });
  res.json({ deleted });
}));

// PestKill AI for the app: the app builds the prompt (its own CRM data, with customer names replaced by
// codes) and the website's Gemini key answers it. No visitor limits: only the app server holds the key.
router.post('/ai', ah(async (req, res) => {
  const b = req.body || {};
  const messages = (Array.isArray(b.messages) ? b.messages : []).slice(-30)
    .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 60000) }));
  if (!messages.length) return res.status(400).json({ error: 'No messages.' });
  const started = Date.now();
  try {
    const out = await complete({ system: String(b.system || '').slice(0, 30000), messages, maxTokens: Math.min(Number(b.max_tokens) || 2048, 8192) });
    await db.run('INSERT INTO ai_usage (user_id, client_key, mode, model, input_tokens, output_tokens, cache_read_tokens, latency_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      null, 'pestkill-super-app', 'app', out.model, out.usage.input, out.usage.output, out.usage.cacheRead, Date.now() - started).catch(() => {});
    return res.json({ text: out.text, model: out.model, usage: out.usage, truncated: out.truncated });
  } catch (e) {
    if (e instanceof AiUnavailableError) return res.status(e.status || 503).json({ error: e.message, code: e.code });
    throw e;
  }
}));

router.get('/status', ah(async (_req, res) => {
  const n = async (sql) => (await db.get(sql)).n;
  res.json({
    ok: true,
    invoices: await n('SELECT COUNT(*)::int AS n FROM invoices'),
    leads: await n('SELECT COUNT(*)::int AS n FROM leads'),
    complaints: await n('SELECT COUNT(*)::int AS n FROM complaints'),
    customers: await n("SELECT COUNT(*)::int AS n FROM users WHERE role = 'client'"),
  });
}));

export default router;
