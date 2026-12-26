import { notifyOwner } from '../utils/leadAlerts.js';
import express from 'express';
import db, { audit, NOW } from '../db.js';
import { auth, requirePermission, ownerOnly, can, ah } from '../middleware/rbac.js';
import { str, phone, oneOf, intId, ValidationError } from '../utils/validate.js';
import { isApprovedBuyer, bestPrice, refCols } from './productRoutes.js';
import { redeemCoupon, releaseCoupon, normaliseCode } from './couponRoutes.js';

const router = express.Router();
const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const PAYMENT = ['cod', 'upi', 'bank'];
const round2 = (n) => Math.round(n * 100) / 100;

const itemsFor = (orderIds) => (orderIds.length
  ? db.all(`SELECT oi.order_id, oi.product_id, oi.quantity, oi.price, COALESCE(oi.product_name, p.name) AS name,
      COALESCE(oi.brand, p.brand) AS brand, COALESCE(oi.pack_size, p.pack_size) AS pack_size, p.slug
    FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id IN (${orderIds.map(() => '?').join(', ')}) ORDER BY oi.id`, ...orderIds)
  : Promise.resolve([]));

const withItems = async (orders) => {
  const items = await itemsFor(orders.map((o) => o.id));
  return orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) }));
};

// Licensed PCOs only. Prices are always read from the database: the lowest of MRP, a running offer
// and the PCO price;
// MRP is inclusive of all taxes, so the total is the sum of the lines.
router.post('/', auth, ah(async (req, res) => {
  if (!await isApprovedBuyer(req.user.id)) {
    return res.status(403).json({ error: 'Orders are open to approved PCO buyer accounts only. Apply from the Shop page.', code: 'BUYER_NOT_APPROVED' });
  }
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  if (!items.length || items.length > 50) throw new ValidationError('Your cart is empty.');
  const address = str(req.body.address, { field: 'Delivery address', min: 6, max: 300, required: true });
  const city = str(req.body.city, { field: 'City', min: 2, max: 60, required: true });
  const pincode = str(req.body.pincode, { field: 'PIN code', max: 6 });
  if (pincode && !/^[1-9][0-9]{5}$/.test(pincode)) throw new ValidationError('Enter a valid 6-digit PIN code.');
  const mobile = phone(req.body.phone || req.user.phone);
  const paymentMethod = oneOf(req.body.paymentMethod || 'cod', PAYMENT, 'payment method');
  const notes = str(req.body.notes, { field: 'Notes', max: 500 });
  const couponCode = normaliseCode(req.body.couponCode) || null;

  // Merge repeated products and lock rows in id order (prevents deadlocks between concurrent orders).
  const qtyById = new Map();
  items.forEach((it) => {
    const qty = Number(it.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) throw new ValidationError('Invalid quantity.');
    const id = intId(it.productId);
    qtyById.set(id, (qtyById.get(id) || 0) + qty);
  });
  const wanted = [...qtyById].sort((a, b) => a[0] - b[0]);
  const buyer = await db.get('SELECT firm_name, gstin FROM buyer_profiles WHERE user_id = ?', req.user.id);

  const order = await db.tx(async (t) => {
    let subtotal = 0;
    let count = 0;
    const lines = [];
    for (const [productId, qty] of wanted) {
      const p = await t.get(`SELECT p.id, p.name, p.brand, p.pack_size, p.mrp, p.mrp_verified, p.mrp_source_url, p.mrp_checked_on, p.pco_price, p.offer_price, p.offer_ends, p.stock, p.is_active,
        ${refCols('p')} FROM products p WHERE p.id = ? FOR UPDATE OF p`, productId);
      if (!p || !p.is_active) throw new ValidationError('A product in your cart is no longer available.');
      const price = bestPrice(p, { pco: true });
      if (price == null) throw new ValidationError(`${p.name} (${p.pack_size}) is price-on-request. Remove it and ask us for a quote.`);
      if (p.stock != null && p.stock < qty) throw new ValidationError(p.stock ? `Only ${p.stock} left of ${p.name} (${p.pack_size}).` : `${p.name} (${p.pack_size}) is out of stock.`);
      subtotal += price * qty;
      count += qty;
      lines.push({ p, qty, price });
    }
    subtotal = round2(subtotal);
    // Coupon: checked again here with the coupon row locked, so limits hold under concurrent orders.
    let discount = null;
    let coupon = null;
    let useId = null;
    if (couponCode) {
      const r = await redeemCoupon(t, couponCode, { scope: 'shop', amount: subtotal, phone: mobile, userId: req.user.id, kind: 'order', refId: null });
      discount = r.discount;
      coupon = r.coupon;
      useId = r.useId;
    }
    const row = await t.get(`INSERT INTO orders (user_id, total, status, address, phone, city, pincode, firm_name, gstin, payment_method, notes, item_count, coupon_code, discount, updated_at)
      VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${NOW}) RETURNING *`,
    req.user.id, round2(subtotal - (discount || 0)), address, mobile, city, pincode, buyer?.firm_name, buyer?.gstin, paymentMethod, notes, count, coupon?.code || null, discount);
    if (useId) await t.run('UPDATE coupon_uses SET ref_id = ? WHERE id = ?', String(row.id), useId);
    for (const { p, qty, price } of lines) {
      await t.run('INSERT INTO order_items (order_id, product_id, quantity, price, product_name, brand, pack_size) VALUES (?, ?, ?, ?, ?, ?, ?)',
        row.id, p.id, qty, price, p.name, p.brand, p.pack_size);
      if (p.stock != null) await t.run('UPDATE products SET stock = stock - ? WHERE id = ?', qty, p.id);
    }
    return row;
  });
  audit(req, 'order.create', 'order', order.id, { total: order.total, coupon: order.coupon_code || undefined, discount: order.discount || undefined });
  const full = (await withItems([order]))[0];
  res.status(201).json(full);
  notifyOwner({
    type: 'order', ref: `Order #${order.id}`, name: order.firm_name || req.user.name, phone: order.phone, email: req.user.email,
    estimate: `Rs ${order.total} (${order.item_count} items, ${order.payment_method})${order.coupon_code ? `, coupon ${order.coupon_code} -Rs ${order.discount}` : ''}`, address: [order.address, order.pincode].filter(Boolean).join(' '), city: order.city,
    message: [(full.items || []).map((i) => `${i.quantity} x ${i.product_name}${i.pack_size ? ` ${i.pack_size}` : ''}`).join('; '), order.notes].filter(Boolean).join(' | '),
  });
}));

router.get('/my-orders', auth, ah(async (req, res) => {
  res.json(await withItems(await db.all('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 200', req.user.id)));
}));

router.get('/', requirePermission('orders.view', 'orders.manage'), ah(async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.status && STATUSES.includes(req.query.status)) { where.push('o.status = ?'); params.push(req.query.status); }
  if (req.query.q) {
    const q = `%${String(req.query.q).slice(0, 60)}%`;
    where.push('(o.firm_name ILIKE ? OR u.name ILIKE ? OR o.phone ILIKE ? OR CAST(o.id AS TEXT) = ?)'); params.push(q, q, q, String(req.query.q).replace(/\D/g, ''));
  }
  const rows = await db.all(`SELECT o.*, u.name AS user_name, u.email AS user_email FROM orders o LEFT JOIN users u ON u.id = o.user_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY o.created_at DESC, o.id DESC LIMIT 500`, ...params);
  res.json(await withItems(rows));
}));

router.get('/:id', auth, ah(async (req, res) => {
  const order = await db.get('SELECT o.*, u.name AS user_name, u.email AS user_email FROM orders o LEFT JOIN users u ON u.id = o.user_id WHERE o.id = ?', intId(req.params.id));
  if (!order || (order.user_id !== req.user.id && !can(req.user, 'orders.view') && !can(req.user, 'orders.manage'))) return res.status(404).json({ error: 'Order not found.' });
  res.json((await withItems([order]))[0]);
}));

// Status changes. Cancelling puts tracked stock back.
const setStatus = async (orderId, status, adminNote) => db.tx(async (t) => {
  const o = await t.get('SELECT * FROM orders WHERE id = ? FOR UPDATE', orderId);
  if (!o) return null;
  if (o.status === 'cancelled' && status !== 'cancelled') throw new ValidationError('A cancelled order cannot be reopened. Ask the buyer to order again.');
  if (status === 'cancelled' && o.status !== 'cancelled') {
    const lines = await t.all('SELECT product_id, quantity FROM order_items WHERE order_id = ?', orderId);
    for (const l of lines) await t.run('UPDATE products SET stock = stock + ? WHERE id = ? AND stock IS NOT NULL', l.quantity, l.product_id);
    await releaseCoupon(t, 'order', orderId);
  }
  return t.get(`UPDATE orders SET status = ?, admin_note = COALESCE(?, admin_note), updated_at = ${NOW} WHERE id = ? RETURNING *`, status, adminNote, orderId);
});

router.patch('/:id', requirePermission('orders.manage'), ah(async (req, res) => {
  const id = intId(req.params.id);
  const status = oneOf(req.body.status, STATUSES, 'status');
  const row = await setStatus(id, status, str(req.body.adminNote, { field: 'Note', max: 500 }));
  if (!row) return res.status(404).json({ error: 'Order not found.' });
  audit(req, 'order.update', 'order', id, { status });
  res.json((await withItems([row]))[0]);
}));

// Record a manual payment (COD, UPI or bank transfer). Only staff with order rights can do this, and a
// payment reference (UTR / transaction ID / receipt number) is required, so an order is never marked
// paid without a confirmation to show for it.
router.patch('/:id/payment', requirePermission('orders.manage'), ah(async (req, res) => {
  const id = intId(req.params.id);
  const status = oneOf(req.body.status, ['paid', 'unpaid'], 'payment status');
  const ref = str(req.body.reference, { field: 'Payment reference', max: 120 });
  const o = await db.get('SELECT status, payment_method FROM orders WHERE id = ?', id);
  if (!o) return res.status(404).json({ error: 'Order not found.' });
  if (status === 'paid') {
    if (o.status === 'cancelled') throw new ValidationError('A cancelled order cannot be marked paid.');
    if (!ref || ref.length < 4) throw new ValidationError(o.payment_method === 'cod'
      ? 'Enter the cash receipt number or a note of who collected the payment.'
      : 'Enter the UPI / bank transaction reference (UTR) from the payment confirmation.');
  }
  const row = await db.get(status === 'paid'
    ? `UPDATE orders SET payment_status = 'paid', payment_ref = ?, paid_at = ${NOW}, payment_recorded_by = ?, updated_at = ${NOW} WHERE id = ? RETURNING *`
    : `UPDATE orders SET payment_status = 'unpaid', payment_ref = NULL, paid_at = NULL, payment_recorded_by = ?, updated_at = ${NOW} WHERE id = ? RETURNING *`,
  ...(status === 'paid' ? [ref, req.user.id, id] : [req.user.id, id]));
  audit(req, `order.payment_${status}`, 'order', id, { reference: ref });
  res.json((await withItems([row]))[0]);
}));

// Owner only: edit an order — delivery details, payment method, notes, and the quantity or rate of each
// line (a line left out is removed). Tracked stock moves by the difference; the total is recalculated.
router.put('/:id', ownerOnly, ah(async (req, res) => {
  const id = intId(req.params.id);
  const b = req.body || {};
  const fields = {
    address: str(b.address, { field: 'Delivery address', min: 6, max: 300, required: true }),
    city: str(b.city, { field: 'City', min: 2, max: 60, required: true }),
    pincode: str(b.pincode, { field: 'PIN code', max: 6 }) || null,
    phone: phone(b.phone),
    payment_method: oneOf(b.paymentMethod, PAYMENT, 'payment method'),
    notes: str(b.notes, { field: 'Buyer note', max: 500 }) || null,
    admin_note: str(b.adminNote, { field: 'Note to buyer', max: 500 }) || null,
  };
  if (fields.pincode && !/^[1-9][0-9]{5}$/.test(fields.pincode)) throw new ValidationError('Enter a valid 6-digit PIN code.');
  const lines = Array.isArray(b.items) ? b.items : null;
  if (!lines || !lines.length || lines.length > 50) throw new ValidationError('An order needs at least one item. To remove the whole order, delete it.');
  const wanted = new Map();
  for (const it of lines) {
    const qty = Number(it.quantity);
    const price = Number(it.price);
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) throw new ValidationError('Invalid quantity.');
    if (!(price >= 0) || price > 10000000) throw new ValidationError('Invalid rate.');
    const pid = intId(it.productId);
    if (wanted.has(pid)) throw new ValidationError('A product is listed twice.');
    wanted.set(pid, { qty, price: round2(price) });
  }

  const result = await db.tx(async (t) => {
    const o = await t.get('SELECT * FROM orders WHERE id = ? FOR UPDATE', id);
    if (!o) return null;
    const old = await t.all('SELECT product_id, quantity, price FROM order_items WHERE order_id = ? ORDER BY product_id', id);
    for (const pid of wanted.keys()) if (!old.some((l) => l.product_id === pid)) throw new ValidationError('Only items already in the order can be changed.');
    if (o.status === 'cancelled' && old.some((l) => wanted.get(l.product_id)?.qty !== l.quantity || wanted.get(l.product_id)?.price !== l.price)) {
      throw new ValidationError('Items of a cancelled order cannot be changed.');
    }
    // Stock follows the change (cancelled orders already returned theirs). Rows are locked in id order.
    if (o.status !== 'cancelled') {
      for (const l of old) {
        const diff = (wanted.get(l.product_id)?.qty || 0) - l.quantity;
        if (!diff) continue;
        const p = await t.get('SELECT name, pack_size, stock FROM products WHERE id = ? FOR UPDATE', l.product_id);
        if (p && p.stock != null) {
          if (diff > 0 && p.stock < diff) throw new ValidationError(`Only ${p.stock} more of ${p.name} (${p.pack_size}) in stock.`);
          await t.run('UPDATE products SET stock = stock - ? WHERE id = ?', diff, l.product_id);
        }
      }
    }
    for (const l of old) {
      const w = wanted.get(l.product_id);
      if (!w) await t.run('DELETE FROM order_items WHERE order_id = ? AND product_id = ?', id, l.product_id);
      else await t.run('UPDATE order_items SET quantity = ?, price = ? WHERE order_id = ? AND product_id = ?', w.qty, w.price, id, l.product_id);
    }
    // A coupon discount given at checkout stays on the order (never more than the new line total).
    const lineTotal = round2([...wanted.values()].reduce((s, w) => s + w.qty * w.price, 0));
    const total = round2(Math.max(0, lineTotal - (Number(o.discount) || 0)));
    const count = [...wanted.values()].reduce((s, w) => s + w.qty, 0);
    const row = await t.get(`UPDATE orders SET address = ?, city = ?, pincode = ?, phone = ?, payment_method = ?, notes = ?, admin_note = ?,
        total = ?, item_count = ?, updated_at = ${NOW} WHERE id = ? RETURNING *`,
    fields.address, fields.city, fields.pincode, fields.phone, fields.payment_method, fields.notes, fields.admin_note, total, count, id);
    return { before: o, row, removed: old.filter((l) => !wanted.has(l.product_id)).length };
  });
  if (!result) return res.status(404).json({ error: 'Order not found.' });
  audit(req, 'order.edit', 'order', id, { before: { total: result.before.total, items: result.before.item_count }, after: { total: result.row.total, items: result.row.item_count }, removedLines: result.removed });
  const full = await db.get('SELECT o.*, u.name AS user_name, u.email AS user_email FROM orders o LEFT JOIN users u ON u.id = o.user_id WHERE o.id = ?', id);
  res.json((await withItems([full]))[0]);
}));

// Owner only: delete an order for good. Stock that was taken by it comes back.
router.delete('/:id', ownerOnly, ah(async (req, res) => {
  const id = intId(req.params.id);
  const o = await db.tx(async (t) => {
    const row = await t.get('SELECT * FROM orders WHERE id = ? FOR UPDATE', id);
    if (!row) return null;
    if (row.status !== 'cancelled') {
      const lines = await t.all('SELECT product_id, quantity FROM order_items WHERE order_id = ? ORDER BY product_id', id);
      for (const l of lines) await t.run('UPDATE products SET stock = stock + ? WHERE id = ? AND stock IS NOT NULL', l.quantity, l.product_id);
    }
    if (row.status !== 'cancelled') await releaseCoupon(t, 'order', id);
    await t.run('DELETE FROM order_items WHERE order_id = ?', id);
    await t.run('DELETE FROM orders WHERE id = ?', id);
    return row;
  });
  if (!o) return res.status(404).json({ error: 'Order not found.' });
  audit(req, 'order.delete', 'order', id, { total: o.total, status: o.status, firm: o.firm_name, payment: o.payment_status });
  res.json({ message: `Order #${id} deleted.` });
}));

// Buyers can cancel their own order until it is confirmed.
router.post('/:id/cancel', auth, ah(async (req, res) => {
  const id = intId(req.params.id);
  const o = await db.get('SELECT user_id, status FROM orders WHERE id = ?', id);
  if (!o || o.user_id !== req.user.id) return res.status(404).json({ error: 'Order not found.' });
  if (o.status !== 'pending') return res.status(409).json({ error: 'This order is already being processed. Please call us to cancel it.' });
  const row = await setStatus(id, 'cancelled', null);
  audit(req, 'order.cancel', 'order', id);
  res.json((await withItems([row]))[0]);
}));

export default router;
