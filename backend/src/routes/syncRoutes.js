// Server-to-server sync with the PestKill Super app (two-way).
// Off unless APP_SYNC_KEY (32+ characters) is set; the app sends the same key in the X-Sync-Key header.
// The app pulls changes (GET /changes) and pushes its own changes (POST /push, POST /delete).
// Rows the app created carry app_id; deleted rows are recorded in sync_deletions by a database trigger.
import express from 'express';
import crypto from 'node:crypto';
import db, { audit } from '../db.js';
import { ah } from '../middleware/rbac.js';
import { complete, AiUnavailableError } from '../ai/provider.js';
import { readStoreInfo, saveStoreInfo, publicStoreInfo } from './storeRoutes.js';
import { validateStoreInfo } from '../utils/storeInfo.js';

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


// ---------------------------------------------------------------- products from the app (MRP and photo)
// The app sends a product's MRP, main photo and/or safety data sheet when they change there. Matched by website id, or by brand + name
// + pack size. The MRP is shown at once (Owner's rule) and the photo replaces the website photo.
const IMG_TYPES = { 'image/jpeg': [0xff, 0xd8], 'image/png': [0x89, 0x50], 'image/webp': [0x52, 0x49] };
// Safety data sheets added in the app (PDF, JPG or PNG), checked by their first bytes.
const DOC_TYPES = {
  'application/pdf': (b) => b.subarray(0, 5).toString('latin1') === '%PDF-',
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8,
  'image/png': (b) => b.subarray(1, 4).toString('latin1') === 'PNG',
};
export const APP_MSDS_NOTE = 'Added from the PestKill Super app.';
router.post('/products', ah(async (req, res) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, 50) : [];
  const results = [];
  for (const r of rows) {
    try {
      let p = r.website_id ? await db.get('SELECT id FROM products WHERE id = ?', Number(r.website_id)) : null;
      if (!p && r.brand && r.name) {
        p = await db.get(`SELECT id FROM products WHERE LOWER(brand) = LOWER(?) AND LOWER(name) = LOWER(?)
          AND LOWER(COALESCE(pack_size, '')) = LOWER(COALESCE(?, '')) ORDER BY id LIMIT 1`, String(r.brand), String(r.name), r.pack_size || '');
      }
      if (!p) { results.push({ app_id: r.app_id, ok: false, error: 'not found' }); continue; }
      if (r.mrp != null && Number(r.mrp) > 0) {
        const mrp = money(r.mrp);
        await db.run(`UPDATE products SET mrp = ?, price = ?, mrp_verified = 1, mrp_verified_at = (now() AT TIME ZONE 'utc'),
          mrp_note = COALESCE(?, mrp_note) WHERE id = ?`, mrp, mrp, text(r.mrp_note, 200), p.id);
      }
      if (r.image_b64 && IMG_TYPES[r.image_mime]) {
        const data = Buffer.from(String(r.image_b64), 'base64');
        const magic = IMG_TYPES[r.image_mime];
        if (data.length < 100 || data.length > 5 * 1024 * 1024 || data[0] !== magic[0] || data[1] !== magic[1]) throw new Error('bad image');
        await db.run(`INSERT INTO product_images (product_id, mime, data, updated_at, source_url, credit, licence_note)
          VALUES (?, ?, ?, (now() AT TIME ZONE 'utc'), ?, 'PestKill Super app', NULL)
          ON CONFLICT (product_id) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data, updated_at = EXCLUDED.updated_at,
            source_url = EXCLUDED.source_url, credit = EXCLUDED.credit`, p.id, r.image_mime, data, text(r.image_source, 500));
      }
      if (r.msds_b64 && DOC_TYPES[r.msds_mime]) {
        const data = Buffer.from(String(r.msds_b64), 'base64');
        if (data.length < 200 || data.length > 5 * 1024 * 1024 || !DOC_TYPES[r.msds_mime](data)) throw new Error('bad msds file');
        // One app-added SDS per pack: a newer one from the app replaces the older app copy (website uploads stay).
        await db.run("DELETE FROM product_documents WHERE product_id = ? AND kind = 'msds' AND description = ?", p.id, APP_MSDS_NOTE);
        await db.run(`INSERT INTO product_documents (product_id, kind, title, description, visibility, mime, data, size, uploaded_at, updated_at)
          VALUES (?, 'msds', ?, ?, 'public', ?, ?, ?, (now() AT TIME ZONE 'utc'), (now() AT TIME ZONE 'utc'))`,
        p.id, text(r.msds_title, 150) || 'Safety data sheet (SDS / MSDS)', APP_MSDS_NOTE, r.msds_mime, data, data.length);
      }
      results.push({ app_id: r.app_id, id: p.id, ok: true });
    } catch (e) {
      results.push({ app_id: r.app_id, ok: false, error: String(e.message || e).slice(0, 200) });
    }
  }
  audit(req, 'sync.products', 'product', null, { rows: rows.length, ok: results.filter((x) => x.ok).length });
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

// Store information (delivery zones and the visit-us section), edited by the Owner in the app.
router.get('/store-info', ah(async (_req, res) => {
  res.json(await publicStoreInfo(await readStoreInfo()));
}));

router.put('/store-info', ah(async (req, res) => {
  const info = validateStoreInfo(req.body, await readStoreInfo());
  await saveStoreInfo(info);
  audit(req, 'store_info.updated', 'settings', null, { from: 'app', parts: Object.keys(req.body || {}) });
  res.json(await publicStoreInfo(info));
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
