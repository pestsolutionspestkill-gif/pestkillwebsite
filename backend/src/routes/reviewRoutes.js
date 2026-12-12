// Ratings, reviews and customer questions on shop products (Flipkart-style).
// A review belongs to the product (brand + name), so every pack size shows the same reviews. Anyone signed in can
// rate once per product and edit it later; someone whose order with the product was delivered is a "Verified buyer".
// Reviews show at once; staff with products.edit can hide abusive ones (with a reason) and answer questions.
import express from 'express';
import db, { audit, NOW } from '../db.js';
import { auth, optionalAuth, requirePermission, ah, can, rateLimit } from '../middleware/rbac.js';
import { str, intId, ValidationError } from '../utils/validate.js';

const router = express.Router();
const writeLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 20 });

export const productKey = (p) => `${String(p.brand || '').trim().toLowerCase()}|${String(p.name || '').trim().toLowerCase()}`;
const shortName = (name) => {
  const parts = String(name || 'Customer').trim().split(/\s+/);
  return parts[0] + (parts.length > 1 ? ` ${parts[parts.length - 1][0]}.` : ''); // "Ravi S." — not the full name
};
const notFound = () => Object.assign(new Error('Product not found.'), { status: 404 });

const productOf = async (id) => {
  const p = await db.get('SELECT id, brand, name FROM products WHERE id = ? AND is_active = 1', intId(id));
  if (!p) throw notFound();
  return p;
};
const bought = async (userId, key) => {
  if (!userId) return false;
  const [brand, name] = key.split('|');
  return Boolean(await db.get(`SELECT 1 FROM orders o JOIN order_items i ON i.order_id = o.id JOIN products p ON p.id = i.product_id
    WHERE o.user_id = ? AND o.status = 'delivered' AND LOWER(p.brand) = ? AND LOWER(p.name) = ?`, userId, brand, name));
};
const reviewOut = (r, user, staff) => ({
  id: r.id, author_name: r.author_name, rating: r.rating, title: r.title, body: r.body, verified_buyer: Boolean(r.verified_buyer),
  status: r.status, created_at: r.created_at, updated_at: r.updated_at, mine: Boolean(user && r.user_id === user.id),
  ...(staff ? { hidden_reason: r.hidden_reason } : {}),
});
const questionOut = (q, user) => ({
  id: q.id, author_name: q.author_name, question: q.question, answer: q.answer, answered_at: q.answered_at,
  status: q.status, created_at: q.created_at, mine: Boolean(user && q.user_id === user.id),
});

/** {key: {avg, count}} for the shop list. */
export const ratingSummaries = async (keys) => {
  const uniq = [...new Set(keys)];
  if (!uniq.length) return {};
  const rows = await db.all(`SELECT product_key, COUNT(*)::int AS n, AVG(rating)::float AS a FROM product_reviews
    WHERE status = 'published' AND product_key IN (${uniq.map(() => '?').join(', ')}) GROUP BY product_key`, ...uniq);
  return Object.fromEntries(rows.map((r) => [r.product_key, { avg: Math.round(r.a * 10) / 10, count: r.n }]));
};

router.get('/manage/all', requirePermission('products.edit'), ah(async (req, res) => {
  const reviews = await db.all(`SELECT r.*, p.name AS product_name, p.brand, p.slug FROM product_reviews r LEFT JOIN products p ON p.id = r.product_id
    ORDER BY r.created_at DESC LIMIT 100`);
  const questions = await db.all(`SELECT q.*, p.name AS product_name, p.brand, p.slug FROM product_questions q LEFT JOIN products p ON p.id = q.product_id
    ORDER BY (CASE WHEN q.answer IS NULL THEN 0 ELSE 1 END), q.created_at DESC LIMIT 100`);
  res.json({
    reviews: reviews.map((r) => ({ ...reviewOut(r, req.user, true), product_name: r.product_name, brand: r.brand, slug: r.slug })),
    questions: questions.map((q) => ({ ...questionOut(q, req.user), product_name: q.product_name, brand: q.brand, slug: q.slug })),
    unanswered: questions.filter((q) => !q.answer && q.status === 'published').length,
  });
}));

router.get('/:productId', optionalAuth, ah(async (req, res) => {
  const p = await productOf(req.params.productId);
  const key = productKey(p);
  const staff = can(req.user, 'products.edit');
  const uid = req.user?.id ?? -1;
  const vis = staff ? '' : " AND (status = 'published' OR user_id = ?)";
  const rows = await db.all(`SELECT * FROM product_reviews WHERE product_key = ?${vis} ORDER BY created_at DESC`, ...(staff ? [key] : [key, uid]));
  const qs = await db.all(`SELECT * FROM product_questions WHERE product_key = ?${vis} ORDER BY created_at DESC`, ...(staff ? [key] : [key, uid]));
  const stars = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  for (const r of rows) if (r.status === 'published') { stars[r.rating] += 1; total += r.rating; }
  const count = Object.values(stars).reduce((a, b) => a + b, 0);
  const mine = rows.find((r) => req.user && r.user_id === req.user.id);
  res.json({
    summary: { avg: count ? Math.round((total / count) * 10) / 10 : null, count, stars },
    reviews: rows.map((r) => reviewOut(r, req.user, staff)),
    questions: qs.map((q) => questionOut(q, req.user)),
    mine: mine ? reviewOut(mine, req.user, staff) : null,
    signed_in: Boolean(req.user), can_moderate: staff,
  });
}));

router.post('/:productId', writeLimit, auth, ah(async (req, res) => {
  const p = await productOf(req.params.productId);
  const key = productKey(p);
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ValidationError('Choose a rating from 1 to 5 stars.');
  const title = str(req.body.title, { field: 'Title', max: 120 }) || null;
  const body = str(req.body.body, { field: 'Review', max: 2000 }) || null;
  const verified = (await bought(req.user.id, key)) ? 1 : 0;
  const old = await db.get('SELECT id, status FROM product_reviews WHERE product_key = ? AND user_id = ?', key, req.user.id);
  if (old) {
    if (old.status === 'hidden') return res.status(403).json({ error: 'This review was hidden by PestKill and cannot be edited.' });
    await db.run(`UPDATE product_reviews SET rating = ?, title = ?, body = ?, verified_buyer = ?, updated_at = ${NOW} WHERE id = ?`, rating, title, body, verified, old.id);
    audit(req, 'review.update', 'product', p.id, { rating });
    return res.json({ id: old.id });
  }
  const row = await db.get(`INSERT INTO product_reviews (product_key, product_id, user_id, author_name, rating, title, body, verified_buyer)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`, key, p.id, req.user.id, shortName(req.user.name), rating, title, body, verified);
  audit(req, 'review.create', 'product', p.id, { rating });
  res.status(201).json({ id: row.id });
}));

router.delete('/reviews/:id', auth, ah(async (req, res) => {
  const r = await db.get('SELECT id, user_id FROM product_reviews WHERE id = ?', intId(req.params.id));
  if (!r) return res.status(404).json({ error: 'Review not found.' });
  if (r.user_id !== req.user.id) return res.status(403).json({ error: 'You can delete only your own review.' });
  await db.run('DELETE FROM product_reviews WHERE id = ?', r.id);
  res.json({ ok: true });
}));

router.post('/reviews/:id/moderate', requirePermission('products.edit'), ah(async (req, res) => {
  const r = await db.get('SELECT id FROM product_reviews WHERE id = ?', intId(req.params.id));
  if (!r) return res.status(404).json({ error: 'Review not found.' });
  const hide = Boolean(req.body.hidden);
  const reason = str(req.body.reason, { field: 'Reason', max: 300 }) || null;
  if (hide && !reason) throw new ValidationError('Give a reason for hiding the review.');
  await db.run(`UPDATE product_reviews SET status = ?, hidden_reason = ?, updated_at = ${NOW} WHERE id = ?`, hide ? 'hidden' : 'published', hide ? reason : null, r.id);
  audit(req, hide ? 'review.hide' : 'review.show', 'product_review', r.id, { reason });
  res.json({ ok: true });
}));

router.post('/:productId/questions', writeLimit, auth, ah(async (req, res) => {
  const p = await productOf(req.params.productId);
  const question = str(req.body.question, { field: 'Question', min: 5, max: 600, required: true });
  const row = await db.get(`INSERT INTO product_questions (product_key, product_id, user_id, author_name, question) VALUES (?, ?, ?, ?, ?) RETURNING id`,
    productKey(p), p.id, req.user.id, shortName(req.user.name), question);
  res.status(201).json({ id: row.id });
}));

router.post('/questions/:id/answer', requirePermission('products.edit'), ah(async (req, res) => {
  const q = await db.get('SELECT id FROM product_questions WHERE id = ?', intId(req.params.id));
  if (!q) return res.status(404).json({ error: 'Question not found.' });
  if (req.body.answer !== undefined) {
    const answer = str(req.body.answer, { field: 'Answer', max: 2000 }) || null;
    await db.run(`UPDATE product_questions SET answer = ?, answered_by = ?, answered_at = ${answer ? NOW : 'NULL'} WHERE id = ?`, answer, answer ? req.user.id : null, q.id);
  }
  if (req.body.hidden !== undefined) await db.run('UPDATE product_questions SET status = ? WHERE id = ?', req.body.hidden ? 'hidden' : 'published', q.id);
  audit(req, 'question.answer', 'product_question', q.id, {});
  res.json({ ok: true });
}));

export default router;
