// Coupon / offer codes. The Owner (or a manager with "Coupons & offers") creates codes in
// Admin → Coupons; customers apply them on the booking form and PCO buyers at checkout.
// One shared check (evaluateCoupon) is used everywhere a code is applied, so the rules are the same
// for the live preview, bookings, shop orders and invoices.
import express from 'express';
import db, { audit, NOW } from '../db.js';
import { requirePermission, rateLimit, ah } from '../middleware/rbac.js';
import { str, oneOf, intId, ValidationError } from '../utils/validate.js';

const router = express.Router();
export const COUPON_KINDS = ['percent', 'flat'];
export const COUPON_SCOPES = ['all', 'services', 'shop'];
const round2 = (n) => Math.round(n * 100) / 100;
export const istToday = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

export const normaliseCode = (v) => String(v ?? '').trim().toUpperCase().replace(/\s+/g, '');
const CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,29}$/;

const readDay = (v, field) => {
  if (v === undefined || v === null || v === '') return null;
  const d = String(v);
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
  if (!ok || d < '2000-01-01' || d > '2100-12-31') throw new ValidationError(`Invalid ${field}.`);
  return d;
};
const optNum = (v, field, { min = 0, max = 10000000, int = false } = {}) => {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) throw new ValidationError(`Invalid ${field}.`);
  return int ? n : round2(n);
};

/** Status label for the admin list: active, scheduled, expired, used_up or inactive. */
export const couponStatus = (c, today = istToday()) => {
  if (!c.is_active) return 'inactive';
  if (c.ends_on && c.ends_on < today) return 'expired';
  if (c.usage_limit != null && c.used_count >= c.usage_limit) return 'used_up';
  if (c.starts_on && c.starts_on > today) return 'scheduled';
  return 'active';
};

/**
 * Checks a coupon row for a use. scope: 'services' | 'shop'. amount: the amount it applies to, or
 * null when it is not known yet (a booking, priced after inspection: min_amount is not checked and the
 * discount is worked out on the invoice). Returns { ok, discount, message }.
 */
export const evaluateCoupon = async (c, { scope, amount = null, phone = null, q = db } = {}) => {
  if (!c) return { ok: false, message: 'This coupon code is not valid.' };
  const status = couponStatus(c);
  if (status === 'inactive') return { ok: false, message: 'This coupon code is not valid.' };
  if (status === 'expired') return { ok: false, message: `This coupon expired on ${c.ends_on}.` };
  if (status === 'used_up') return { ok: false, message: 'This coupon has been fully used.' };
  if (status === 'scheduled') return { ok: false, message: `This coupon starts on ${c.starts_on}.` };
  if (c.applies_to !== 'all' && c.applies_to !== scope) {
    return { ok: false, message: c.applies_to === 'shop' ? 'This coupon is for PCO shop orders only.' : 'This coupon is for pest control services only.' };
  }
  if (phone && c.per_phone_limit != null) {
    const used = Number((await q.get('SELECT COUNT(*) AS n FROM coupon_uses WHERE coupon_id = ? AND phone = ?', c.id, phone))?.n || 0);
    if (used >= c.per_phone_limit) return { ok: false, message: 'You have already used this coupon.' };
  }
  if (amount == null) return { ok: true, discount: null, message: c.kind === 'percent' ? `${c.value}% off will be applied to your bill.` : `₹${c.value} off will be applied to your bill.` };
  if (c.min_amount != null && amount < c.min_amount) return { ok: false, message: `This coupon needs a minimum amount of ₹${c.min_amount}.` };
  const discount = couponDiscount(c, amount);
  return { ok: true, discount, message: `Coupon applied: ₹${discount} off.` };
};

/** The discount a coupon gives on an amount (percent or flat, capped by max_discount and the amount). */
export const couponDiscount = (c, amount) => {
  let d = c.kind === 'percent' ? amount * c.value / 100 : c.value;
  if (c.max_discount != null) d = Math.min(d, c.max_discount);
  return round2(Math.max(0, Math.min(d, amount)));
};

/** Loads a coupon by code (optionally locking it inside a transaction). */
export const findCoupon = (code, q = db, lock = false) => {
  const c = normaliseCode(code);
  if (!c) return Promise.resolve(null);
  return q.get(`SELECT * FROM coupons WHERE code = ?${lock ? ' FOR UPDATE' : ''}`, c);
};

/**
 * Applies a coupon inside a transaction `t`: locks the row, re-checks it, records the use and raises
 * the used count. Throws a ValidationError when the code cannot be used.
 */
export const redeemCoupon = async (t, code, { scope, amount = null, phone = null, userId = null, kind, refId }) => {
  const c = await findCoupon(code, t, true);
  const r = await evaluateCoupon(c, { scope, amount, phone, q: t });
  if (!r.ok) throw new ValidationError(r.message);
  await t.run('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', c.id);
  const use = await t.get('INSERT INTO coupon_uses (coupon_id, kind, ref_id, user_id, phone, discount) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
    c.id, kind, refId == null ? null : String(refId), userId, phone, r.discount);
  return { coupon: c, discount: r.discount, useId: use.id };
};

/** Gives a use back (cancelled or deleted order/booking), so the coupon's limit counts it no more. */
export const releaseCoupon = async (t, kind, refId) => {
  const uses = await t.all('SELECT id, coupon_id FROM coupon_uses WHERE kind = ? AND ref_id = ?', kind, String(refId));
  for (const u of uses) {
    await t.run('DELETE FROM coupon_uses WHERE id = ?', u.id);
    await t.run('UPDATE coupons SET used_count = GREATEST(used_count - 1, 0) WHERE id = ?', u.coupon_id);
  }
};

const PUBLIC_COLS = 'code, title, description, kind, value, applies_to, min_amount, max_discount, ends_on';
const checkLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 40 });

/* ---------- Public ---------- */
router.post('/check', checkLimiter, ah(async (req, res) => {
  const b = req.body || {};
  const scope = oneOf(b.scope || 'services', ['services', 'shop'], 'scope');
  const amount = b.amount === undefined || b.amount === null || b.amount === '' ? null : Number(b.amount);
  if (amount != null && (!Number.isFinite(amount) || amount < 0 || amount > 100000000)) throw new ValidationError('Invalid amount.');
  if (!normaliseCode(b.code)) throw new ValidationError('Enter a coupon code.');
  const c = await findCoupon(b.code);
  const r = await evaluateCoupon(c, { scope, amount });
  if (!r.ok) return res.json({ valid: false, code: normaliseCode(b.code), message: r.message });
  res.json({ valid: true, code: c.code, title: c.title, kind: c.kind, value: c.value, discount: r.discount, message: r.message });
}));

router.get('/public', ah(async (_req, res) => {
  const today = istToday();
  const rows = await db.all(`SELECT ${PUBLIC_COLS} FROM coupons WHERE is_active = 1 AND show_on_site = 1
    AND (starts_on IS NULL OR starts_on <= ?) AND (ends_on IS NULL OR ends_on >= ?)
    AND (usage_limit IS NULL OR used_count < usage_limit) ORDER BY id DESC LIMIT 6`, today, today);
  res.set('Cache-Control', 'public, max-age=300').json(rows);
}));

/* ---------- Admin ---------- */
const manage = requirePermission('offers.manage');

// For the invoice form: a coupon's terms (no usage checks), so the discount can be previewed.
router.get('/lookup/:code', requirePermission('invoices.manage', 'offers.manage'), ah(async (req, res) => {
  const c = await findCoupon(req.params.code);
  if (!c) return res.status(404).json({ error: 'No coupon with this code.' });
  res.json({ code: c.code, title: c.title, kind: c.kind, value: c.value, applies_to: c.applies_to, min_amount: c.min_amount, max_discount: c.max_discount, status: couponStatus(c) });
}));

const readCoupon = (b) => {
  const code = normaliseCode(b.code);
  if (!CODE_RE.test(code)) throw new ValidationError('Code must be 3–30 letters, numbers or dashes (e.g. WINTER10).');
  const kind = oneOf(b.kind || 'percent', COUPON_KINDS, 'discount type');
  const value = optNum(b.value, 'discount value', { min: 0.01 });
  if (value == null) throw new ValidationError('Enter the discount value.');
  if (kind === 'percent' && value > 100) throw new ValidationError('A percentage discount cannot be more than 100%.');
  const startsOn = readDay(b.startsOn, 'start date');
  const endsOn = readDay(b.endsOn, 'end date');
  if (startsOn && endsOn && endsOn < startsOn) throw new ValidationError('The end date is before the start date.');
  return {
    code,
    title: str(b.title, { field: 'Title', max: 80 }),
    description: str(b.description, { field: 'Description', max: 300 }),
    kind,
    value,
    applies_to: oneOf(b.appliesTo || 'all', COUPON_SCOPES, 'applies to'),
    min_amount: optNum(b.minAmount, 'minimum amount'),
    max_discount: optNum(b.maxDiscount, 'maximum discount'),
    starts_on: startsOn,
    ends_on: endsOn,
    usage_limit: optNum(b.usageLimit, 'usage limit', { min: 1, max: 1000000, int: true }),
    per_phone_limit: optNum(b.perPhoneLimit, 'per-customer limit', { min: 1, max: 1000, int: true }),
    is_active: b.isActive === false || b.isActive === 0 ? 0 : 1,
    show_on_site: b.showOnSite ? 1 : 0,
  };
};
const withStatus = (c) => ({ ...c, status: couponStatus(c) });

router.get('/', manage, ah(async (_req, res) => {
  const rows = await db.all(`SELECT c.*, u.name AS created_by_name,
      (SELECT COALESCE(SUM(discount), 0) FROM coupon_uses cu WHERE cu.coupon_id = c.id) AS total_discount,
      (SELECT MAX(created_at) FROM coupon_uses cu WHERE cu.coupon_id = c.id) AS last_used_at
    FROM coupons c LEFT JOIN users u ON u.id = c.created_by ORDER BY c.id DESC`);
  res.json(rows.map(withStatus));
}));

router.get('/:id/uses', manage, ah(async (req, res) => {
  res.json(await db.all('SELECT * FROM coupon_uses WHERE coupon_id = ? ORDER BY id DESC LIMIT 500', intId(req.params.id)));
}));

router.post('/', manage, ah(async (req, res) => {
  const c = readCoupon(req.body || {});
  if (await db.get('SELECT 1 FROM coupons WHERE code = ?', c.code)) throw new ValidationError(`The code ${c.code} already exists.`);
  const cols = Object.keys(c);
  const row = await db.get(`INSERT INTO coupons (${cols.join(', ')}, created_by) VALUES (${cols.map(() => '?').join(', ')}, ?) RETURNING *`, ...cols.map((k) => c[k]), req.user.id);
  audit(req, 'coupon.create', 'coupon', row.code, c);
  res.status(201).json(withStatus(row));
}));

router.put('/:id', manage, ah(async (req, res) => {
  const id = intId(req.params.id);
  const before = await db.get('SELECT * FROM coupons WHERE id = ?', id);
  if (!before) return res.status(404).json({ error: 'Coupon not found.' });
  const c = readCoupon(req.body || {});
  if (c.code !== before.code) {
    if (before.used_count > 0) throw new ValidationError('A coupon that has been used cannot be renamed. Create a new code instead.');
    if (await db.get('SELECT 1 FROM coupons WHERE code = ? AND id <> ?', c.code, id)) throw new ValidationError(`The code ${c.code} already exists.`);
  }
  const cols = Object.keys(c);
  const row = await db.get(`UPDATE coupons SET ${cols.map((k) => `${k} = ?`).join(', ')}, updated_at = ${NOW} WHERE id = ? RETURNING *`, ...cols.map((k) => c[k]), id);
  audit(req, 'coupon.edit', 'coupon', row.code, { before, after: c });
  res.json(withStatus(row));
}));

// Expire now: the code stops working today (ends yesterday) and is switched off.
router.post('/:id/expire', manage, ah(async (req, res) => {
  const id = intId(req.params.id);
  const yesterday = new Date(Date.now() + 5.5 * 3600 * 1000 - 86400000).toISOString().slice(0, 10);
  const row = await db.get(`UPDATE coupons SET is_active = 0, show_on_site = 0,
      ends_on = CASE WHEN ends_on IS NULL OR ends_on > ? THEN ? ELSE ends_on END, updated_at = ${NOW} WHERE id = ? RETURNING *`, yesterday, yesterday, id);
  if (!row) return res.status(404).json({ error: 'Coupon not found.' });
  audit(req, 'coupon.expire', 'coupon', row.code);
  res.json(withStatus(row));
}));

router.delete('/:id', manage, ah(async (req, res) => {
  const id = intId(req.params.id);
  const c = await db.get('SELECT * FROM coupons WHERE id = ?', id);
  if (!c) return res.status(404).json({ error: 'Coupon not found.' });
  if (c.used_count > 0 || await db.get('SELECT 1 FROM coupon_uses WHERE coupon_id = ?', id)) {
    return res.status(409).json({ error: 'This coupon has been used, so it is kept for your records. Use Expire to stop it.' });
  }
  await db.run('DELETE FROM coupons WHERE id = ?', id);
  audit(req, 'coupon.delete', 'coupon', c.code);
  res.json({ message: `Coupon ${c.code} deleted.` });
}));

export default router;
