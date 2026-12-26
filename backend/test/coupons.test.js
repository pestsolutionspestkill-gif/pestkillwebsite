// Coupon / offer codes: admin CRUD, the public check, shop orders, bookings and invoices.
// Starts the real server on a throwaway in-memory database.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// Ports 6000 and 6665-6697 are refused by fetch, so stay above them.
const PORT = 7400 + Math.floor(Math.random() * 300);
const B = `http://127.0.0.1:${PORT}/api`;
let server;
let log = '';
let O;

const call = async (method, p, body, token) => {
  const r = await fetch(B + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = null;
  try { j = await r.json(); } catch { /* empty body */ }
  return { s: r.status, j };
};
let phoneSeq = 0;
const nextPhone = () => `98291${String(24680 + (phoneSeq += 211)).padStart(5, '0')}`;
const register = async (name, email) => {
  const body = { name, email, phone: nextPhone(), password: 'Passw0rd!x' };
  const start = await call('POST', '/users/register/start', body);
  assert.equal(start.s, 200, JSON.stringify(start.j));
  const r = await call('POST', '/users/register', { ...body, otp: start.j.devCode });
  assert.equal(r.s, 201, JSON.stringify(r.j));
  return r.j.token;
};
const ist = (days = 0) => new Date(Date.now() + 5.5 * 3600e3 + days * 86400e3).toISOString().slice(0, 10);

before(async () => {
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), PGLITE_DIR: 'memory://', DATABASE_URL: '', RENDER: '', SITE_URL: '', NODE_ENV: 'test', JWT_SECRET: 'x'.repeat(40),
      OWNER_NAME: 'Test Owner', OWNER_EMAIL: 'owner@test.local', OWNER_PASSWORD: 'OwnerPass123', GMAIL_USER: '', GMAIL_APP_PASSWORD: '', SMTP_USER: '', SMTP_PASS: '', EMAIL_OTP: 'on', RATE_LIMITS: 'off', GEMINI_API_KEY: '' },
  });
  server.stdout.on('data', (d) => { log += d; });
  server.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 120; i += 1) {
    try { if ((await fetch(`${B}/health`)).ok) break; } catch { /* starting */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  O = (await call('POST', '/users/login', { email: 'owner@test.local', password: 'OwnerPass123' })).j?.token;
  assert.ok(O, log);
});
after(() => server?.kill());

test('owner creates coupons; codes are validated, unique and audited', async () => {
  let r = await call('POST', '/coupons', { code: 'w!', kind: 'percent', value: 10, appliesTo: 'all' }, O);
  assert.equal(r.s, 400, 'invalid code');
  r = await call('POST', '/coupons', { code: 'winter10', title: 'Winter offer', kind: 'percent', value: 10, appliesTo: 'all', maxDiscount: 500, showOnSite: true }, O);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  assert.equal(r.j.code, 'WINTER10');
  assert.equal(r.j.status, 'active');
  assert.equal((await call('POST', '/coupons', { code: 'WINTER10', kind: 'flat', value: 100 }, O)).s, 400, 'duplicate code');
  assert.equal((await call('POST', '/coupons', { code: 'BIG', kind: 'percent', value: 150 }, O)).s, 400, 'percent over 100');
  assert.equal((await call('POST', '/coupons', { code: 'BADDATES', kind: 'flat', value: 100, startsOn: ist(5), endsOn: ist(1) }, O)).s, 400, 'end before start');
  const audit = (await call('GET', '/admin/audit', null, O)).j;
  assert.ok(audit.some((a) => a.action === 'coupon.create' && a.target_id === 'WINTER10'));
  const pub = (await call('GET', '/coupons/public')).j;
  assert.ok(pub.some((c) => c.code === 'WINTER10'), 'public offers list');
  assert.ok(!('used_count' in pub[0]), 'public list hides usage');
});

test('check: valid, expired, scheduled, scope, min amount, max discount, usage limit', async () => {
  await call('POST', '/coupons', { code: 'OLD50', kind: 'flat', value: 50, startsOn: ist(-10), endsOn: ist(-1) }, O);
  await call('POST', '/coupons', { code: 'SOON', kind: 'flat', value: 50, startsOn: ist(3) }, O);
  await call('POST', '/coupons', { code: 'SHOPONLY', kind: 'flat', value: 200, appliesTo: 'shop', minAmount: 1000 }, O);
  await call('POST', '/coupons', { code: 'ONCE', kind: 'flat', value: 100, appliesTo: 'services', usageLimit: 1 }, O);

  let r = await call('POST', '/coupons/check', { code: 'winter10', scope: 'services', amount: 2000 });
  assert.deepEqual([r.j.valid, r.j.discount], [true, 200]);
  r = await call('POST', '/coupons/check', { code: 'WINTER10', scope: 'shop', amount: 9000 });
  assert.equal(r.j.discount, 500, 'capped at max discount');
  r = await call('POST', '/coupons/check', { code: 'WINTER10', scope: 'services' });
  assert.equal(r.j.valid, true);
  assert.equal(r.j.discount, null, 'no amount yet (booking)');
  assert.match((await call('POST', '/coupons/check', { code: 'OLD50', scope: 'services', amount: 500 })).j.message, /expired/);
  assert.match((await call('POST', '/coupons/check', { code: 'SOON', scope: 'services', amount: 500 })).j.message, /starts on/);
  assert.match((await call('POST', '/coupons/check', { code: 'SHOPONLY', scope: 'services', amount: 5000 })).j.message, /shop orders only/);
  assert.match((await call('POST', '/coupons/check', { code: 'SHOPONLY', scope: 'shop', amount: 500 })).j.message, /minimum amount/);
  assert.equal((await call('POST', '/coupons/check', { code: 'NOPE', scope: 'shop', amount: 500 })).j.valid, false);
  assert.equal((await call('POST', '/coupons/check', { code: '', scope: 'shop' })).s, 400);
});

test('booking with a coupon records the use; limits apply; cancelling gives it back', async () => {
  const booking = { type: 'booking', service: 'Cockroach Control', preferredDate: ist(2), name: 'Ravi Sharma', phone: '9829077001', city: 'Jaipur', couponCode: 'once' };
  let r = await call('POST', '/leads', booking);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  const ref = r.j.ref;
  r = await call('POST', '/leads', { ...booking, phone: '9829077002' });
  assert.equal(r.s, 400, 'usage limit reached');
  assert.match(r.j.error, /fully used/);
  assert.equal((await call('POST', '/leads', { ...booking, couponCode: 'SHOPONLY' })).s, 400, 'shop coupon on a booking');
  const lead = (await call('GET', '/leads', null, O)).j.find((l) => l.ref === ref);
  assert.equal(lead.coupon_code, 'ONCE');
  let c = (await call('GET', '/coupons', null, O)).j.find((x) => x.code === 'ONCE');
  assert.equal(c.used_count, 1);
  assert.equal(c.status, 'used_up');
  assert.equal((await call('DELETE', `/coupons/${c.id}`, null, O)).s, 409, 'used coupons are kept');
  r = await call('PATCH', `/leads/${lead.id}`, { status: 'cancelled' }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  c = (await call('GET', '/coupons', null, O)).j.find((x) => x.code === 'ONCE');
  assert.equal(c.used_count, 0, 'cancelled booking releases the use');
});

test('per-mobile limit', async () => {
  await call('POST', '/coupons', { code: 'ONEPERPHONE', kind: 'percent', value: 5, perPhoneLimit: 1 }, O);
  const b = { type: 'booking', service: 'General Pest Control', preferredDate: ist(3), name: 'Neha Jain', phone: '9829077010', city: 'Jaipur', couponCode: 'ONEPERPHONE' };
  assert.equal((await call('POST', '/leads', b)).s, 201);
  const r = await call('POST', '/leads', b);
  assert.equal(r.s, 400);
  assert.match(r.j.error, /already used/);
  assert.equal((await call('POST', '/leads', { ...b, phone: '9829077011' })).s, 201);
});

test('invoice: a booking coupon reduces the taxable value; GST on the reduced amount; manual discount', async () => {
  await call('POST', '/coupons', { code: 'FLAT300', kind: 'flat', value: 300, appliesTo: 'services' }, O);
  let r = await call('POST', '/leads', { type: 'booking', service: 'Termite Control', preferredDate: ist(2), name: 'Kavita Rao', phone: '9829077020', city: 'Jaipur', couponCode: 'FLAT300' });
  assert.equal(r.s, 201);
  const lead = (await call('GET', '/leads', null, O)).j.find((l) => l.ref === r.j.ref);
  r = await call('POST', '/invoices', { leadId: lead.id, couponCode: 'FLAT300', items: [{ description: 'Anti-termite treatment', qty: 1, rate: 3000 }], gstRate: 18 }, O);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  assert.equal(r.j.discount, 300);
  assert.equal(r.j.coupon_code, 'FLAT300');
  assert.equal(r.j.subtotal, 2700);
  assert.equal(r.j.gst_amount, 486);
  assert.equal(r.j.total, 3186);
  let c = (await call('GET', '/coupons', null, O)).j.find((x) => x.code === 'FLAT300');
  assert.equal(c.used_count, 1, 'the booking coupon is not counted twice');

  // A new code on an invoice is redeemed; removing it gives the use back.
  r = await call('POST', '/invoices', { customerName: 'Walk In', customerPhone: '9829077021', couponCode: 'WINTER10', items: [{ description: 'Cockroach control', qty: 1, rate: 1200 }], gstRate: 18 }, O);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  assert.deepEqual([r.j.discount, r.j.subtotal, r.j.total], [120, 1080, 1274.4]);
  const inv = r.j;
  c = (await call('GET', '/coupons', null, O)).j.find((x) => x.code === 'WINTER10');
  assert.equal(c.used_count, 1);
  r = await call('PUT', `/invoices/${inv.id}`, { customerName: 'Walk In', customerPhone: '9829077021', discount: 200, items: [{ description: 'Cockroach control', qty: 1, rate: 1200 }], gstRate: 18 }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.deepEqual([r.j.coupon_code, r.j.discount, r.j.subtotal, r.j.total], [null, 200, 1000, 1180]);
  c = (await call('GET', '/coupons', null, O)).j.find((x) => x.code === 'WINTER10');
  assert.equal(c.used_count, 0, 'removed from the invoice, use released');
  assert.equal((await call('POST', '/invoices', { customerName: 'Walk In', customerPhone: '9829077021', discount: 5000, items: [{ description: 'X', qty: 1, rate: 100 }] }, O)).s, 400, 'discount above amount');
});

test('shop order with a coupon: discount on the MRP total, stored and counted; cancel releases it', async () => {
  const P = await register('Coupon Pco', 'coupon.pco@example.com');
  const pdf = `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n% licence\n').toString('base64')}`;
  await call('POST', '/buyers/documents/licence', { dataUrl: pdf }, P);
  const validTill = new Date(Date.now() + 200 * 86400e3).toISOString().slice(0, 10);
  await call('POST', '/buyers/apply', { firmName: 'Coupon Pco', licenceNo: 'RJ/PCO/777', licenceValidTill: validTill, address: 'Shop 1, Tonk Road', city: 'Jaipur', state: 'Rajasthan' }, P);
  const me = (await call('GET', '/admin/users?q=coupon.pco@example.com', null, O)).j[0];
  await call('PATCH', `/buyers/${me.id}`, { status: 'approved' }, O);
  const pack = (await call('GET', '/products?q=Premise')).j.products.find((p) => p.mrp != null);
  assert.ok(pack);
  const plain = await call('POST', '/orders', { items: [{ productId: pack.id, quantity: 2 }], address: 'Shop 1, Tonk Road', city: 'Jaipur' }, P);
  assert.equal(plain.s, 201, JSON.stringify(plain.j));
  const gross = plain.j.total;
  assert.equal((await call('POST', '/orders', { items: [{ productId: pack.id, quantity: 2 }], address: 'Shop 1, Tonk Road', city: 'Jaipur', couponCode: 'ONCE' }, P)).s, 400, 'services coupon at checkout');
  const r = await call('POST', '/orders', { items: [{ productId: pack.id, quantity: 2 }], address: 'Shop 1, Tonk Road', city: 'Jaipur', couponCode: 'winter10' }, P);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  const off = Math.min(500, Math.round(gross * 10) / 100);
  assert.equal(r.j.coupon_code, 'WINTER10');
  assert.equal(r.j.discount, off);
  assert.equal(r.j.total, Math.round((gross - off) * 100) / 100);
  let c = (await call('GET', '/coupons', null, O)).j.find((x) => x.code === 'WINTER10');
  assert.equal(c.used_count, 1);
  const uses = (await call('GET', `/coupons/${c.id}/uses`, null, O)).j;
  assert.equal(uses[0].kind, 'order');
  assert.equal(uses[0].ref_id, String(r.j.id));
  assert.equal((await call('POST', `/orders/${r.j.id}/cancel`, null, P)).s, 200);
  c = (await call('GET', '/coupons', null, O)).j.find((x) => x.code === 'WINTER10');
  assert.equal(c.used_count, 0);
});

test('expire and permissions: only staff with Coupons & offers can manage', async () => {
  const c = (await call('GET', '/coupons', null, O)).j.find((x) => x.code === 'WINTER10');
  let r = await call('POST', `/coupons/${c.id}/expire`, null, O);
  assert.equal(r.s, 200);
  assert.equal(r.j.status, 'inactive');
  assert.equal((await call('POST', '/coupons/check', { code: 'WINTER10', scope: 'services', amount: 1000 })).j.valid, false);
  assert.ok(!(await call('GET', '/coupons/public')).j.some((x) => x.code === 'WINTER10'), 'expired coupons leave the website');

  const C = await register('Plain Client', 'plain.client@example.com');
  assert.equal((await call('GET', '/coupons', null, C)).s, 403);
  assert.equal((await call('POST', '/coupons', { code: 'HACK', kind: 'percent', value: 100 }, C)).s, 403);
  assert.equal((await call('GET', '/coupons')).s, 401);
  const M = await register('Offer Manager', 'offer.manager@example.com');
  const mId = (await call('GET', '/admin/users?q=offer.manager@example.com', null, O)).j[0].id;
  await call('PATCH', `/admin/users/${mId}`, { role: 'manager' }, O);
  await call('PUT', `/admin/managers/${mId}/permissions`, { permissions: ['orders.view'] }, O);
  assert.equal((await call('GET', '/coupons', null, M)).s, 403, 'manager without the permission');
  r = await call('PUT', `/admin/managers/${mId}/permissions`, { permissions: ['offers.manage'] }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.equal((await call('GET', '/coupons', null, M)).s, 200, 'manager with Coupons & offers');
  r = await call('POST', '/coupons', { code: 'MGR5', kind: 'percent', value: 5 }, M);
  assert.equal(r.s, 201);
  assert.equal((await call('DELETE', `/coupons/${r.j.id}`, null, M)).s, 200, 'unused coupons can be deleted');
});
