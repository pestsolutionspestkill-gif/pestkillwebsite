// End-to-end API tests. Starts the real server on a throwaway in-memory database.
// Run: npm test   (from backend/)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 5600 + Math.floor(Math.random() * 300);
const B = `http://127.0.0.1:${PORT}/api`;
let server;
let log = '';

const call = async (method, p, body, token) => {
  const r = await fetch(B + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = null;
  try { j = await r.json(); } catch { /* empty body */ }
  return { s: r.status, j };
};
const login = async (email, password) => (await call('POST', '/users/login', { email, password })).j?.token;

// Sign-up with email OTP (in development the server returns the code as devCode).
let phoneSeq = 0;
const nextPhone = () => `98290${String(13579 + (phoneSeq += 137)).padStart(5, '0')}`;
const register = async (name, email, password = 'Passw0rd!x', phone = nextPhone()) => {
  const start = await call('POST', '/users/register/start', { name, email, phone, password });
  assert.equal(start.s, 200, JSON.stringify(start.j));
  const r = await call('POST', '/users/register', { name, email, phone, password, otp: start.j.devCode });
  assert.equal(r.s, 201, JSON.stringify(r.j));
  return r.j.token;
};

before(async () => {
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), PGLITE_DIR: 'memory://', DATABASE_URL: '', RENDER: '', SITE_URL: '', NODE_ENV: 'test', JWT_SECRET: 'x'.repeat(40),
      OWNER_NAME: 'Test Owner', OWNER_EMAIL: 'owner@test.local', OWNER_PASSWORD: 'OwnerPass123', GMAIL_USER: '', GMAIL_APP_PASSWORD: '', SMTP_USER: '', SMTP_PASS: '', EMAIL_OTP: 'on', RATE_LIMITS: process.env.KEEP_LIMITS ? '' : 'off' },
  });
  server.stdout.on('data', (d) => { log += d; });
  server.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 120; i += 1) {
    try { if ((await fetch(`${B}/health`)).ok) return; } catch { /* starting */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`server did not start:\n${log}`);
});
after(() => server?.kill());

let O; // owner token

test('owner login from env', async () => {
  O = await login('owner@test.local', 'OwnerPass123');
  assert.ok(O);
});

test('sign-up requires a valid email OTP', async () => {
  const body = { name: 'Asha Verma', email: 'asha@example.com', phone: '9829011111', password: 'AshaPass123' };
  const start = await call('POST', '/users/register/start', body);
  assert.equal(start.s, 200);
  assert.match(start.j.devCode, /^\d{6}$/);
  assert.match(log, /\[dev\] Email OTP for asha@example.com/);
  let r = await call('POST', '/users/register', body);
  assert.equal(r.s, 400, 'no code');
  const wrong = start.j.devCode === '111111' ? '222222' : '111111';
  r = await call('POST', '/users/register', { ...body, otp: wrong });
  assert.equal(r.s, 400);
  assert.match(r.j.error, /4 tries left/);
  r = await call('POST', '/users/register/start', body);
  assert.equal(r.s, 429, 'resend cooldown');
  r = await call('POST', '/users/register', { ...body, otp: start.j.devCode });
  assert.equal(r.s, 201, JSON.stringify(r.j));
  assert.equal(r.j.user.role, 'client');
  assert.equal(r.j.user.email_verified, true);
  r = await call('POST', '/users/register', { ...body, otp: start.j.devCode });
  assert.equal(r.s, 409, 'email already used');
});

test('OTP locks after 5 wrong attempts', async () => {
  const body = { name: 'Lock Test', email: 'lock@example.com', phone: '9829022222', password: 'LockPass123' };
  const start = await call('POST', '/users/register/start', body);
  const wrong = start.j.devCode === '111111' ? '222222' : '111111';
  for (let i = 0; i < 5; i += 1) await call('POST', '/users/register', { ...body, otp: wrong });
  const r = await call('POST', '/users/register', { ...body, otp: start.j.devCode });
  assert.equal(r.s, 400);
  assert.match(r.j.error, /Too many wrong attempts/);
});

test('OTP: parallel guesses cannot get more than 5 tries, and a code works only once', async () => {
  const body = { name: 'Race Test', email: 'race@example.com', phone: '9829044444', password: 'RacePass123' };
  const start = await call('POST', '/users/register/start', body);
  const wrong = start.j.devCode === '111111' ? '222222' : '111111';
  const results = await Promise.all(Array.from({ length: 12 }, () => call('POST', '/users/register', { ...body, otp: wrong })));
  const errors = results.map((r) => r.j?.error);
  assert.equal(errors.filter((e) => /tr(?:y|ies) left|Too many wrong attempts/.test(e)).length, 12, JSON.stringify(errors));
  assert.ok(errors.filter((e) => /tr(?:y|ies) left/.test(e)).length <= 4, 'at most 4 "tries left" answers');
  const r = await call('POST', '/users/register', { ...body, otp: start.j.devCode });
  assert.equal(r.s, 400, 'the right code is refused after 5 counted attempts');
  assert.match(r.j.error, /Too many wrong attempts/);

  // Two parallel requests with the right code: exactly one account is created.
  const body2 = { name: 'Twin Test', email: 'twin@example.com', phone: '9829055555', password: 'TwinPass123' };
  const s2 = await call('POST', '/users/register/start', body2);
  const both = await Promise.all([1, 2].map(() => call('POST', '/users/register', { ...body2, otp: s2.j.devCode })));
  assert.equal(both.filter((x) => x.s === 201).length, 1, JSON.stringify(both.map((x) => x.j)));
  assert.ok(both.some((x) => [400, 409].includes(x.s)), 'the second request is refused (code used up, or email taken)');
});

test('OTP codes are shown on screen only in development or test mode', async () => {
  const { devCodesAllowed } = await import('../src/utils/mailer.js');
  const saved = { NODE_ENV: process.env.NODE_ENV, RENDER: process.env.RENDER };
  try {
    const at = (NODE_ENV, RENDER) => {
      if (NODE_ENV === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = NODE_ENV;
      if (RENDER === undefined) delete process.env.RENDER; else process.env.RENDER = RENDER;
      return devCodesAllowed();
    };
    assert.equal(at('development'), true);
    assert.equal(at('test'), true);
    assert.equal(at(undefined), false, 'NODE_ENV not set: fail closed');
    assert.equal(at('staging'), false);
    assert.equal(at('production'), false);
    assert.equal(at('development', 'true'), false, 'never on Render');
  } finally {
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
});

test('sign-up blocks abusive names, fake mobiles, temporary emails and reused mobiles', async () => {
  const base = { name: 'Real Person', email: 'real@example.com', phone: '9829033333', password: 'RealPass123' };
  const cases = [
    [{ name: 'Chutiya Kumar' }, /not allowed/],
    [{ name: 'Rahul123' }, /only letters/],
    [{ name: 'Admin' }, /not allowed/],
    [{ phone: '9999999999' }, /does not look real/],
    [{ phone: '9876543210' }, /does not look real/],
    [{ phone: '98290333331' }, /10-digit/],
    [{ email: 'x@mailinator.com' }, /Temporary email/],
    [{ email: 'real@gmial.com' }, /Did you mean/],
    [{ phone: '9829011111' }, /mobile number already exists/],
  ];
  for (const [change, msg] of cases) {
    const r = await call('POST', '/users/register/start', { ...base, ...change });
    assert.ok(r.s === 400 || r.s === 409, `${JSON.stringify(change)} -> ${r.s}`);
    assert.match(r.j.error, msg, JSON.stringify(change));
  }
});

test('roles: managers get default permissions; clients cannot reach admin', async () => {
  let r = await call('POST', '/admin/users', { name: 'Mona Manager', email: 'mgr@example.com', phone: '9829044444', password: 'MgrPass1234', role: 'manager' }, O);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  const M = await login('mgr@example.com', 'MgrPass1234');
  r = await call('GET', '/users/profile', null, M);
  assert.ok(r.j.permissions.includes('services.view'));
  assert.ok(!r.j.permissions.includes('users.assign_roles'));
  r = await call('POST', '/admin/users', { name: 'Bad Name', email: 'x2@example.com', phone: '9829055555', password: 'Passw0rd!x', role: 'manager' }, M);
  assert.equal(r.s, 403, 'manager cannot create staff');
  r = await call('POST', '/admin/users', { name: 'Madarchod', email: 'x3@example.com', phone: '9829066666', password: 'Passw0rd!x', role: 'client' }, O);
  assert.equal(r.s, 400, 'owner also cannot create abusive names');
  const C = await login('asha@example.com', 'AshaPass123');
  r = await call('GET', '/admin/stats', null, C);
  assert.equal(r.s, 403);
});

test('one account per mobile number: staff console and parallel sign-ups', async () => {
  let r = await call('POST', '/admin/users', { name: 'Ravi Kumar', email: 'ravi.dup@example.com', phone: '9829044444', password: 'Passw0rd!x', role: 'technician' }, O);
  assert.equal(r.s, 409, 'mobile already on the manager account');
  assert.match(r.j.error, /mobile/);
  r = await call('POST', '/admin/users', { name: 'Ravi Kumar', email: 'ravi.dup@example.com', phone: '9829077123', password: 'Passw0rd!x', role: 'technician' }, O);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  const ravi = r.j.id;
  r = await call('PATCH', `/admin/users/${ravi}`, { phone: '9829044444' }, O);
  assert.equal(r.s, 409, 'cannot move a used mobile to another account');
  r = await call('PATCH', `/admin/users/${ravi}`, { phone: '9829077124' }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));

  // Two sign-ups with the same mobile at the same moment: the database lets only one through.
  const phone = '9829077555';
  const starts = await Promise.all(['dup.a@example.com', 'dup.b@example.com'].map((email) => call('POST', '/users/register/start', { name: 'Kiran Joshi', email, phone, password: 'Passw0rd!x' })));
  const done = await Promise.all(starts.map((s, i) => call('POST', '/users/register', { name: 'Kiran Joshi', email: `dup.${'ab'[i]}@example.com`, phone, password: 'Passw0rd!x', otp: s.j.devCode })));
  assert.deepEqual(done.map((d) => d.s).sort(), [201, 409], JSON.stringify(done.map((d) => d.j)));
});

test('careers: apply with checks; only staff with careers access see and update applications', async () => {
  let r = await call('POST', '/careers/apply', { role: 'Field Technician', name: 'Sunil Meena', phone: '9829033221', experience: '2 years', city: 'Jaipur', message: 'I have done termite work for two years.' });
  assert.equal(r.s, 201, JSON.stringify(r.j));
  r = await call('POST', '/careers/apply', { role: 'Field Technician', name: 'Sunil Meena', phone: '12345' });
  assert.equal(r.s, 400, 'fake mobile refused');
  r = await call('POST', '/careers/apply', { name: 'Sunil Meena', phone: '9829033221' });
  assert.equal(r.s, 400, 'role is required');
  r = await call('POST', '/careers/apply', { role: 'Field Technician', name: 'Bot', phone: '9829033221', company: 'spam' });
  assert.equal(r.s, 201, 'honeypot answers quietly');

  r = await call('GET', '/careers/applications');
  assert.equal(r.s, 401);
  const C = await register('Priya Rathore', 'priya.careers@example.com');
  assert.equal((await call('GET', '/careers/applications', null, C)).s, 403, 'customers cannot see applications');
  r = await call('GET', '/careers/applications', null, O);
  assert.equal(r.s, 200);
  const apps = r.j.filter((a) => a.name === 'Sunil Meena');
  assert.equal(apps.length, 1, 'honeypot submission was not saved');
  r = await call('PATCH', `/careers/applications/${apps[0].id}`, { status: 'shortlisted' }, O);
  assert.equal(r.j.status, 'shortlisted');
  assert.equal((await call('PATCH', `/careers/applications/${apps[0].id}`, { status: 'boss' }, O)).s, 400);
  assert.equal((await call('PATCH', '/careers/applications/999999', { status: 'hired' }, O)).s, 404);
});

test('bookings: public form filters names; clients see only their own', async () => {
  let r = await call('POST', '/leads', { type: 'booking', service: 'Cockroach Control', preferredDate: '2026-12-01', name: 'Bhosdike', phone: '9829077777' });
  assert.equal(r.s, 400);
  r = await call('POST', '/leads', { type: 'booking', service: 'Cockroach Control', preferredDate: '2026-12-01', name: 'Guest Customer', phone: '9829011111', address: 'Secret House 7' });
  assert.equal(r.s, 201);
  const C = await login('asha@example.com', 'AshaPass123');
  r = await call('GET', '/leads/mine', null, C);
  assert.equal(r.j.length, 0, 'same phone does not leak guest bookings');
  await call('POST', '/leads', { type: 'booking', service: 'Termite Control', preferredDate: '2026-12-02', name: 'Asha Verma', phone: '9829011111' }, C);
  r = await call('GET', '/leads/mine', null, C);
  assert.equal(r.j.length, 1);
});

test('track a request: reference and mobile must both match; only progress is shown', async () => {
  const made = await call('POST', '/leads', { type: 'booking', service: 'Bed Bug Treatment', preferredDate: '2026-12-05', preferredSlot: 'Morning', name: 'Track Tester', phone: '9829033333', address: 'Hidden Lane 9', message: 'Private note' });
  assert.equal(made.s, 201);
  const { ref } = made.j;
  let r = await call('POST', '/leads/track', { ref: ref.toLowerCase(), phone: '+91 98290 33333' });
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.equal(r.j.ref, ref);
  assert.equal(r.j.status, 'new');
  assert.equal(r.j.service, 'Bed Bug Treatment');
  for (const k of ['name', 'phone', 'address', 'message', 'email', 'internal_notes', 'amount', 'id', 'user_id']) assert.ok(!(k in r.j), `${k} must not be returned`);
  r = await call('POST', '/leads/track', { ref, phone: '9829044444' });
  assert.equal(r.s, 404, 'wrong mobile');
  r = await call('POST', '/leads/track', { ref: 'PKNOPE0000', phone: '9829033333' });
  assert.equal(r.s, 404, 'unknown reference');
  assert.equal(r.j.error, 'No request matches this reference and mobile number.');
  r = await call('POST', '/leads/track', { ref, phone: '123' });
  assert.equal(r.s, 400);
});

test('invoices: unique numbers under parallel creation', async () => {
  const res = await Promise.all(Array.from({ length: 6 }, () => call('POST', '/invoices', { customerName: 'Bulk Buyer', customerPhone: '9829088888', gstRate: 18, items: [{ description: 'Service', qty: 1, rate: 1000 }] }, O)));
  assert.ok(res.every((x) => x.s === 201), JSON.stringify(res.map((x) => x.j)));
  assert.equal(new Set(res.map((x) => x.j.number)).size, 6);
  assert.equal(res[0].j.total, 1180);
});

test('shop: catalogue, photos, PCO approval, offers, stock and orders', async () => {
  let r = await call('GET', '/products');
  assert.ok(r.j.products.length >= 140);
  assert.ok(r.j.products.filter((p) => p.image_url).length >= 100);
  let premise = r.j.products.find((p) => p.slug === 'envu-premise-sc-250-ml');
  // MRPs matched to a public listing (URL + date recorded) are public; others stay "price on request".
  assert.equal(premise.mrp, 1245, 'listing-verified MRP is public');
  const premiseStaff = (await call('GET', `/products/${premise.slug}`, null, O)).j;
  assert.match(premiseStaff.mrp_source_url, /^https:\/\/pestobazaar\.com\/products\/premise-sc-250-ml$/);
  assert.equal(premiseStaff.mrp_checked_on, '2026-11-26');
  const icon = r.j.products.find((p) => p.slug === 'syngenta-icon-10-cs-100-ml');
  assert.equal(icon.mrp, null, 'an MRP with no checked source is not public');
  assert.equal((await call('GET', `/products/${icon.slug}`, null, O)).j.mrp, 510, 'staff see the stored figure');
  // Changing an MRP drops its recorded source until it is checked again.
  const agenda = r.j.products.find((p) => p.slug === 'envu-agenda-25-ec-100-ml');
  assert.equal(agenda.mrp, 320);
  await call('PATCH', '/products/bulk', { updates: [{ id: agenda.id, mrp: 330 }] }, O);
  assert.equal((await call('GET', `/products/${agenda.slug}`)).j.mrp, null, 'changed MRP hidden until checked');
  await call('PATCH', '/products/bulk', { updates: [{ id: agenda.id, mrp: 320, mrpVerified: true }] }, O);
  assert.equal((await call('GET', `/products/${agenda.slug}`)).j.mrp, 320);
  const premiseIds = r.j.products.filter((p) => p.brand === 'Envu' && p.name === 'Premise SC').map((p) => p.id);
  r = await call('PATCH', '/products/bulk', { updates: premiseIds.map((id) => ({ id, mrpVerified: true })) }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  premise = (await call('GET', `/products/${premise.slug}`)).j;
  assert.equal(premise.mrp, 1245, 'verified MRP is public');
  const staffView = (await call('GET', `/products/${premise.slug}`, null, O)).j;
  assert.ok(staffView.mrp_verified_at, 'verification date recorded');

  const P = await register('Ravi Pest', 'pco@example.com');
  r = await call('POST', '/orders', { items: [{ productId: premise.id, quantity: 1 }], address: 'Shop 4, MI Road', city: 'Jaipur' }, P);
  assert.equal(r.s, 403, 'not approved yet');
  const validTill = new Date(Date.now() + 365 * 86400e3).toISOString().slice(0, 10);
  const firm = { firmName: 'Ravi Pest Control', licenceNo: 'RJ/PCO/123', licenceValidTill: validTill, address: 'Shop 4, MI Road', city: 'Jaipur', state: 'Rajasthan' };
  r = await call('POST', '/buyers/apply', firm, P);
  assert.equal(r.s, 400, 'licence copy is required');
  assert.match(r.j.error, /licence/);
  const fakePdf = `data:application/pdf;base64,${Buffer.from('not a pdf').toString('base64')}`;
  r = await call('POST', '/buyers/documents/licence', { dataUrl: fakePdf }, P);
  assert.equal(r.s, 400, 'file content is checked, not just its type');
  const pdf = `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n% licence\n').toString('base64')}`;
  r = await call('POST', '/buyers/documents/licence', { dataUrl: pdf }, P);
  assert.equal(r.s, 201);
  r = await call('POST', '/buyers/apply', { ...firm, firmName: 'Chutiya Pest Control' }, P);
  assert.equal(r.s, 400, 'abusive firm name');
  r = await call('POST', '/buyers/apply', { ...firm, licenceValidTill: '2020-01-01' }, P);
  assert.equal(r.s, 400, 'expired licence');
  r = await call('POST', '/buyers/apply', { ...firm, gstin: '08ABCDE1234F1Z4' }, P);
  assert.match(r.j.error, /not valid/, 'GSTIN check digit');
  r = await call('POST', '/buyers/apply', { ...firm, gstin: '27AAPFU0939F1ZV', state: 'Rajasthan' }, P);
  assert.match(r.j.error, /registered in Maharashtra/, 'GSTIN state code');
  r = await call('POST', '/buyers/apply', { ...firm, gstin: '27AAPFU0939F1ZV', state: 'Maharashtra' }, P);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  assert.equal(r.j.documents[0].kind, 'licence');
  const me = (await call('GET', '/admin/users?q=pco@example.com', null, O)).j[0];
  const doc = await fetch(`${B}/buyers/${me.id}/documents/licence`, { headers: { Authorization: `Bearer ${O}` } });
  assert.equal(doc.status, 200);
  assert.equal((await fetch(`${B}/buyers/${me.id}/documents/licence`, { headers: { Authorization: `Bearer ${P}` } })).status, 403, 'buyers cannot read other documents');
  r = await call('PATCH', `/buyers/${me.id}`, { status: 'approved' }, O);
  assert.equal(r.j.status, 'approved');

  const tomorrow = new Date(Date.now() + 5.5 * 3600e3 + 86400e3).toISOString().slice(0, 10);
  r = await call('PATCH', '/products/bulk', { updates: [{ id: premise.id, offerPrice: 1100, offerLabel: 'Diwali offer', offerEnds: tomorrow, stock: 3 }] }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  r = await call('PATCH', '/products/bulk', { updates: [{ id: premise.id, offerPrice: 1300 }] }, O);
  assert.equal(r.s, 400, 'offer above MRP');
  r = await call('GET', `/products/${premise.slug}`);
  assert.equal(r.j.offer.price, 1100);

  const orders = await Promise.all(Array.from({ length: 5 }, () => call('POST', '/orders', { items: [{ productId: premise.id, quantity: 1 }], address: 'Shop 4, MI Road', city: 'Jaipur' }, P)));
  const ok = orders.filter((o) => o.s === 201);
  assert.equal(ok.length, 3, 'no overselling');
  assert.equal(ok[0].j.total, 1100, 'charged at offer price');
  r = await call('POST', `/orders/${ok[0].j.id}/cancel`, null, P);
  assert.equal(r.j.status, 'cancelled');
  r = await call('GET', `/products/${premise.id}`, null, O);
  assert.equal(r.j.stock, 1, 'stock restored on cancel');
});

test('complaints block abusive text', async () => {
  const C = await login('asha@example.com', 'AshaPass123');
  let r = await call('POST', '/complaints', { subject: 'Bad service', description: 'Your technician is a chutiya' }, C);
  assert.equal(r.s, 400);
  r = await call('POST', '/complaints', { subject: 'Ants are back', description: 'Ants returned in the kitchen after a week.' }, C);
  assert.equal(r.s, 201);
});

test('OTP requests are rate-limited per IP', { skip: !process.env.KEEP_LIMITS && 'run with KEEP_LIMITS=1 to test limits' }, async () => {
  const codes = [];
  for (let i = 0; i < 10; i += 1) codes.push((await call('POST', '/users/register/start', { name: 'Spam Person', email: `spam${i}@example.com`, phone: nextPhone(), password: 'SpamPass123' })).s);
  assert.ok(codes.includes(429), codes.join(','));
});

test('warranty wallet, service proof photos, one-tap claims and QR verification', async () => {
  const C = await register('Neha Kapoor', 'neha@example.com');
  let r = await call('POST', '/leads', { type: 'booking', service: 'Cockroach Control', preferredDate: '2026-12-05', name: 'Neha Kapoor', phone: '9829099999',
    city: 'Jaipur', household: { kids: true, pets: true, hacker: true, elderly: 'yes' } }, C);
  assert.equal(r.s, 201);
  const ref = r.j.ref;
  const lead = (await call('GET', `/leads?q=${ref}`, null, O)).j[0];

  r = await call('GET', `/verify/${ref}`);
  assert.equal(r.j.valid, false, 'no certificate before completion');
  r = await call('POST', '/claims', { ref, issue: 'Cockroaches are back in the kitchen' }, C);
  assert.equal(r.s, 400, 'no claim before completion');

  // Service proof photo (1x1 PNG) and completion with warranty
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  r = await call('POST', `/jobs/${lead.id}/photos`, { kind: 'after', dataUrl: png }, O);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  r = await call('POST', `/jobs/${lead.id}/photos`, { kind: 'after', dataUrl: png }, C);
  assert.equal(r.s, 403, 'customer cannot upload proof');
  r = await call('PATCH', `/leads/${lead.id}`, { status: 'completed', warranty: '90 days' }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));

  r = await call('GET', '/leads/mine', null, C);
  const mine = r.j.find((l) => l.ref === ref);
  assert.deepEqual(mine.household, { kids: true, pets: true }, 'only known yes/no flags stored');
  assert.equal(mine.warranty_status.active, true);
  assert.ok(mine.warranty_status.days_left >= 89);
  assert.equal(mine.photo_count, 1);

  r = await call('GET', `/leads/${ref}/proof`, null, C);
  assert.equal(r.j.photos.length, 1);
  assert.equal(r.j.photos[0].url, `/leads/${ref}/photos/${r.j.photos[0].id}`, 'photos are links, not base64');
  const photoUrl = `${B}${r.j.photos[0].url}`;
  const img = await fetch(photoUrl, { headers: { Authorization: `Bearer ${C}` } });
  assert.equal(img.status, 200);
  assert.equal(img.headers.get('content-type'), 'image/png');
  assert.match(img.headers.get('cache-control'), /no-store/, 'proof photos are never kept in the browser cache');
  assert.equal(Buffer.from(await img.arrayBuffer()).subarray(1, 4).toString(), 'PNG');
  assert.equal((await fetch(photoUrl, { headers: { Authorization: `Bearer ${O}` } })).status, 200, 'staff see the photo');
  assert.equal((await call('GET', `/jobs/${lead.id}/photos`, null, O)).j[0].url, r.j.photos[0].url, 'staff list uses the same link');
  const other = await register('Other Customer', 'other@example.com');
  r = await call('GET', `/leads/${ref}/proof`, null, other);
  assert.equal(r.s, 404, 'strangers cannot see proof');
  assert.equal((await fetch(photoUrl, { headers: { Authorization: `Bearer ${other}` } })).status, 404, 'strangers cannot open a proof photo');
  assert.equal((await fetch(photoUrl)).status, 401, 'photos need a login');

  r = await call('POST', '/claims', { ref, issue: 'bhenchod still here' }, C);
  assert.equal(r.s, 400, 'abusive claim text');
  r = await call('POST', '/claims', { ref, issue: 'Cockroaches are back in the kitchen at night', preferredDate: '2026-12-20' }, C);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  const claimId = r.j.id;
  r = await call('POST', '/claims', { ref, issue: 'Still seeing them in the bathroom too' }, C);
  assert.equal(r.s, 409, 'one open claim per service');
  r = await call('POST', '/claims', { ref, issue: 'Not my booking but trying anyway' }, other);
  assert.equal(r.s, 404);

  r = await call('PATCH', `/claims/${claimId}`, { status: 'scheduled' }, O);
  assert.equal(r.s, 400, 'scheduling needs a date');
  r = await call('PATCH', `/claims/${claimId}`, { status: 'scheduled', scheduledAt: '2026-12-21T10:00:00+05:30' }, O);
  assert.equal(r.j.status, 'scheduled');
  r = await call('GET', '/claims', null, O);
  assert.ok(r.j.some((c) => c.id === claimId && c.ref === ref));
  r = await call('GET', '/claims/mine', null, C);
  assert.equal(r.j[0].status, 'scheduled');

  r = await call('GET', `/verify/PK-CERT-${ref}`);
  assert.equal(r.j.valid, true);
  assert.equal(r.j.customer, 'N••• K•••••', 'name masked');
  assert.equal(r.j.city, 'Jaipur');
  assert.ok(!('phone' in r.j) && !('address' in r.j), 'no private data');
  assert.equal(r.j.warranty_status.active, true);
  r = await call('GET', '/verify/NOPE123');
  assert.equal(r.s, 404);
});

const SITE = `http://127.0.0.1:${PORT}`;
const builtSite = fs.existsSync(path.join(ROOT, '../frontend/dist-ssr/entry-server.js'));
test('search engines: pre-rendered pages, 404s, redirects, sitemap and robots', { skip: !builtSite && 'run "npm run build" in frontend first' }, async () => {
  const page = async (p) => { const r = await fetch(SITE + p, { redirect: 'manual' }); return { s: r.status, loc: r.headers.get('location'), h: await r.text() }; };
  const title = (h) => (/<title>(.*?)<\/title>/.exec(h) || [])[1];

  const kota = await page('/pest-control/kota');
  assert.equal(kota.s, 200);
  assert.match(title(kota.h), /Pest Control in Kota/);
  assert.match(kota.h, /<h1>Pest control in <!-- -->Kota<\/h1>/, 'content is in the HTML, not only after JavaScript');
  assert.match(kota.h, new RegExp(`<link rel="canonical" href="${SITE}/pest-control/kota"`));
  assert.ok(!kota.h.includes('__PK_SITE_URL__'), 'site address placeholder is filled in');
  const ld = [...kota.h.matchAll(/<script type="application\/ld\+json" data-pk-seo>(.*?)<\/script>/g)].map((m) => JSON.parse(m[1])['@type']);
  assert.deepEqual(ld.sort(), ['BreadcrumbList', 'FAQPage', 'Service']);

  const missing = await page('/no-such-page');
  assert.equal(missing.s, 404);
  assert.match(missing.h, /noindex/);
  assert.equal((await page('/pest-control/atlantis')).s, 404);

  assert.deepEqual(await page('/jaipur').then((r) => [r.s, r.loc]), [301, '/pest-control/jaipur']);
  assert.deepEqual(await page('/kota/').then((r) => [r.s, r.loc]), [301, '/pest-control/kota']);
  assert.deepEqual(await page('/about/?x=1').then((r) => [r.s, r.loc]), [301, '/about?x=1']);
  // Never redirects off the site: repeated leading slashes or backslashes collapse to one.
  for (const p of ['//evil.example/', '///evil.example', '/%5Cevil.example/', '//evil.example/about/?x=1']) {
    const r = await page(p);
    assert.ok(!r.loc || (r.loc.startsWith('/') && !/^\/[/\\]/.test(r.loc)), `${p} redirected to ${r.loc}`);
  }
  assert.deepEqual(await page('//about/').then((r) => [r.s, r.loc]), [301, '/about']);

  const login = await page('/login');
  assert.equal(login.s, 200);
  assert.match(login.h, /noindex/);
  assert.ok(!login.h.includes('rel="canonical"'));

  const sitemap = await (await fetch(`${SITE}/sitemap.xml`)).text();
  assert.match(sitemap, new RegExp(`<loc>${SITE}/pest-control/jaipur</loc>`));
  assert.match(sitemap, /<loc>[^<]*\/shop\/[a-z0-9-]+<\/loc>/, 'shop products are listed');
  assert.ok(!sitemap.includes('/login') && !sitemap.includes('/admin'));
  const robots = await (await fetch(`${SITE}/robots.txt`)).text();
  assert.match(robots, new RegExp(`Sitemap: ${SITE}/sitemap.xml`));

  // Every page in the sitemap: loads, one H1, a title Google shows in full, a description and its own canonical.
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(urls.length > 300, `${urls.length} sitemap URLs`);
  const bad = [];
  for (let i = 0; i < urls.length; i += 12) {
    await Promise.all(urls.slice(i, i + 12).map(async (u) => {
      const r = await fetch(u);
      const h = await r.text();
      const t = (title(h) || '').replace(/&amp;/g, '&');
      const problems = [
        r.status !== 200 && `status ${r.status}`,
        (!t || t.length > 65) && `title (${t.length}) "${t}"`,
        (h.match(/<h1[\s>]/g) || []).length !== 1 && `${(h.match(/<h1[\s>]/g) || []).length} h1`,
        !/<meta name="description" content="[^"]{50,}"/.test(h) && 'description',
        !h.includes(`<link rel="canonical" href="${u}"`) && 'canonical',
        /noindex/.test(h) && 'noindex',
      ].filter(Boolean);
      if (problems.length) bad.push(`${u.replace(SITE, '')}: ${problems.join(', ')}`);
    }));
  }
  assert.deepEqual(bad, []);

  const products = await (await fetch(`${B}/products`)).json();
  const list = Array.isArray(products) ? products : products.products;
  const prod = await page(`/shop/${list[0].slug}`);
  assert.equal(prod.s, 200);
  assert.ok(title(prod.h).includes(list[0].name.replace(/&/g, '&amp;')), title(prod.h));
  assert.equal((await page('/shop/not-a-real-product')).s, 404);
});

test('shop: pest filter, product page content, dose rate and datasheet downloads', async () => {
  let r = await call('GET', '/products?pest=termite');
  assert.equal(r.s, 200);
  assert.ok(r.j.products.length > 0 && r.j.products.every((p) => p.pests.includes('termite')), 'only termite products');
  assert.ok(r.j.pests.some((x) => x.key === 'termite' && x.n > 0), 'pest counts for the filter');
  const prod = r.j.products[0];

  r = await call('PUT', `/products/${prod.id}`, {
    howToUse: 'Dilute as per label.\nSpray along walls.', storageInfo: 'Cool, dry place.', targetPests: ['termite', 'ant'],
    faqs: [{ q: 'Is it odourless?', a: 'Low odour.' }], dosePerLitre: 2.5, solutionPerSqm: 5, doseNote: 'Post-construction',
  }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.deepEqual(r.j.pests, ['termite', 'ant']);
  assert.equal(r.j.dose.per_litre, 2.5);
  assert.equal((await call('PUT', `/products/${prod.id}`, { targetPests: ['dragons'] }, O)).s, 400);
  assert.equal((await call('PUT', `/products/${prod.id}`, { dosePerLitre: -1 }, O)).s, 400);

  const pdf = `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n% tds\n').toString('base64')}`;
  const doc = { productId: prod.id, kind: 'tds', title: 'Technical datasheet', version: '2.1' };
  assert.equal((await call('POST', '/documents', { ...doc, dataUrl: `data:application/pdf;base64,${Buffer.from('hello').toString('base64')}` }, O)).s, 400, 'not a real PDF');
  r = await call('POST', '/documents', { ...doc, dataUrl: pdf }, O);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  const C = await register('Curious Client', 'curious@example.com');
  assert.equal((await call('POST', '/documents', { ...doc, kind: 'msds', dataUrl: pdf }, C)).s, 403, 'clients cannot upload');

  const page = await call('GET', `/products/${prod.slug}`);
  assert.equal(page.j.documents[0].kind, 'tds');
  assert.equal(page.j.documents[0].version, '2.1');
  assert.equal(page.j.faqs[0].q, 'Is it odourless?');
  const old = await fetch(`${B}/products/${prod.id}/documents/tds`, { redirect: 'manual' });
  assert.equal(old.status, 302, 'old links redirect to the new file URL');
  const file = await fetch(`${SITE}${page.j.documents[0].url}`);
  assert.equal(file.headers.get('content-type'), 'application/pdf');
  const lib = await call('GET', '/documents');
  assert.ok(lib.j.some((d) => d.product_id === prod.id && d.kind === 'tds'));
});

test('technical documents: metadata, visibility, replace, download name and delete', async () => {
  const prod = (await call('GET', '/products?brand=Envu')).j.products[0];
  const pdf = (t) => `data:application/pdf;base64,${Buffer.from(`%PDF-1.4\n% ${t}\n`).toString('base64')}`;
  let r = await call('POST', '/documents', { productId: prod.id, kind: 'msds', title: 'Safety data sheet', manufacturer: 'Envu', version: '1.0',
    issueDate: '2025-01-10', revisionDate: '2024-01-01', dataUrl: pdf('sds') }, O);
  assert.equal(r.s, 400, 'revision date before issue date');
  r = await call('POST', '/documents', { productId: prod.id, kind: 'msds', title: 'Safety data sheet', manufacturer: 'Envu', version: '1.0',
    issueDate: '2025-01-10', revisionDate: '2025-06-01', dataUrl: pdf('sds') }, O);
  assert.equal(r.s, 201);
  const sds = r.j;
  r = await call('POST', '/documents', { productId: prod.id, kind: 'certificate', title: 'Registration certificate', visibility: 'pco', dataUrl: pdf('cert') }, O);
  const cert = r.j;
  r = await call('POST', '/documents', { productId: prod.id, kind: 'other', title: 'Internal price note', visibility: 'staff', dataUrl: pdf('staff') }, O);
  const internal = r.j;

  const publicList = (await call('GET', `/documents?productId=${prod.id}`)).j.map((d) => d.id);
  assert.ok(publicList.includes(sds.id) && !publicList.includes(cert.id) && !publicList.includes(internal.id), 'visitors see public documents only');
  assert.equal((await fetch(`${B}/documents/${cert.id}/file`)).status, 404, 'PCO-only file hidden from visitors');
  const staffList = (await call('GET', `/documents?productId=${prod.id}`, null, O)).j.map((d) => d.id);
  assert.ok(staffList.includes(cert.id) && staffList.includes(internal.id));

  const dl = await fetch(`${B}/documents/${sds.id}/file?download=1`);
  assert.match(dl.headers.get('content-disposition'), /^attachment; filename=".*-msds-v1\.0\.pdf"$/);
  r = await call('PATCH', `/documents/${sds.id}`, { version: '1.1', revisionDate: '2025-09-01', dataUrl: pdf('sds v1.1') }, O);
  assert.equal(r.j.version, '1.1');
  assert.match(await (await fetch(`${B}/documents/${sds.id}/file`)).text(), /sds v1\.1/, 'file replaced');

  const M = await register('Doc Manager', 'docmanager@example.com');
  const mId = (await call('GET', '/admin/users?q=docmanager@example.com', null, O)).j[0].id;
  await call('PATCH', `/admin/users/${mId}`, { role: 'manager' }, O);
  await call('PUT', `/admin/managers/${mId}/permissions`, { permissions: ['products.view', 'products.edit'] }, O);
  assert.equal((await call('DELETE', `/documents/${internal.id}`, null, M)).s, 403, 'deleting needs products.delete');
  assert.equal((await call('DELETE', `/documents/${internal.id}`, null, O)).s, 200);
  assert.equal((await fetch(`${B}/documents/${internal.id}/file`, { headers: { Authorization: `Bearer ${O}` } })).status, 404);
});

test('dosage records: only verified label data reaches the calculator', async () => {
  const prod = (await call('GET', '/products?q=Premise')).j.products.find((p) => p.pack_size === '1 L');
  let r = await call('POST', '/doses', { productId: prod.id, activity: 'termite_pre', method: 'Soil treatment' }, O);
  assert.equal(r.s, 400, 'a dilution and at least one rate are required');
  r = await call('POST', '/doses', { productId: prod.id, activity: 'termite_pre', method: 'Soil treatment as per label',
    productPerLitre: 2, rateHorizontal: 5, rateRunning: 7.5, amountUnit: 'ml' }, O);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  const rec = r.j;
  assert.equal(rec.status, 'unverified');
  let calc = await call('GET', '/doses/calculator?activity=termite_pre');
  assert.equal(calc.j.records.length, 0, 'unverified data is never offered');
  assert.equal(calc.j.pending, 1);

  assert.equal((await call('POST', `/doses/${rec.id}/verify`, { confirm: true }, O)).s, 400, 'a source is required');
  assert.equal((await call('POST', `/doses/${rec.id}/verify`, { sourceNote: 'Label revision 3, printed on 1 L pack', confirm: false }, O)).s, 400, 'explicit confirmation required');
  const C = await register('Not Staff', 'notstaff@example.com');
  assert.equal((await call('POST', `/doses/${rec.id}/verify`, { sourceNote: 'Label revision 3', confirm: true }, C)).s, 403);
  r = await call('POST', `/doses/${rec.id}/verify`, { sourceNote: 'Label revision 3, printed on 1 L pack', confirm: true }, O);
  assert.equal(r.j.status, 'verified');
  calc = await call('GET', '/doses/calculator?activity=termite_pre');
  assert.equal(calc.j.records.length, 1);
  assert.ok(calc.j.records[0].packs.some((p) => p.pack_size === '1 L'), 'pack sizes for the pack calculation');
  assert.equal((await call('GET', `/products/${prod.slug}`)).j.doses.length, 1);

  r = await call('PATCH', `/doses/${rec.id}`, { rateHorizontal: 4 }, O);
  assert.equal(r.j.status, 'unverified', 'changing a number needs re-verification');
  assert.equal((await call('GET', '/doses/calculator?activity=termite_pre')).j.records.length, 0);
  assert.equal((await call('DELETE', `/doses/${rec.id}`, null, O)).s, 200);
});

test('catalogue: rename a brand or category on all products', async () => {
  const before = (await call('GET', '/products?category=Adjuvants')).j.products.length;
  assert.ok(before > 0);
  let r = await call('PATCH', '/products/rename', { field: 'category', from: 'Adjuvants', to: 'Spray Adjuvants' }, O);
  assert.equal(r.j.updated, before);
  assert.equal((await call('GET', '/products?category=Spray%20Adjuvants')).j.products.length, before);
  r = await call('PATCH', '/products/rename', { field: 'category', from: 'Spray Adjuvants', to: 'Adjuvants' }, O);
  assert.equal(r.s, 200);
  assert.equal((await call('PATCH', '/products/rename', { field: 'brand', from: 'Nope', to: 'X Brand' }, O)).s, 404);
});

test('search engines: product and shop landing pages are rendered with full content', { skip: !builtSite && 'run "npm run build" in frontend first' }, async () => {
  const page = async (p) => { const r = await fetch(SITE + p, { redirect: 'manual' }); return { s: r.status, h: await r.text() }; };
  const prod = await page('/shop/envu-premise-sc-1-l');
  assert.equal(prod.s, 200);
  assert.match(prod.h, /<title>Envu Premise SC 1 L Price/);
  assert.match(prod.h, /<h1>Premise SC/, 'product name is in the HTML');
  assert.match(prod.h, /Poori jaankari/, 'Hinglish guide is in the HTML');
  assert.match(prod.h, /Imidacloprid 30\.5% SC/);
  assert.match(prod.h, /<script type="application\/json" id="pk-data">/, 'data for the first browser render');
  assert.ok(!/pco_price":\d/.test(prod.h), 'no trade prices in public HTML');
  const ld = [...prod.h.matchAll(/<script type="application\/ld\+json" data-pk-seo>(.*?)<\/script>/g)].map((m) => JSON.parse(m[1])['@type']);
  assert.ok(ld.includes('Product') && ld.includes('BreadcrumbList'));

  const termite = await page('/shop/pest/termite');
  assert.equal(termite.s, 200);
  assert.match(termite.h, /<title>Termite Control Chemicals Price List/);
  assert.match(termite.h, /Premise SC/, 'product list is in the HTML');
  assert.equal((await page('/shop/pest/dragons')).s, 404);
  const envu = await page('/shop/brand/envu');
  assert.match(envu.h, /Envu Pest Control Products/);
  assert.match(envu.h, /Maxforce/);

  const sitemap = await (await fetch(`${SITE}/sitemap.xml`)).text();
  assert.match(sitemap, /\/shop\/pest\/termite<\/loc>/);
  assert.match(sitemap, /\/shop\/brand\/kalyani<\/loc>/);
  const kota = await page('/pest-control/kota');
  assert.match(kota.h, /Pest control chemicals supply in <!-- -->Kota/);
});

test('passwords: reset by email code, old tokens signed out, no account enumeration', async () => {
  const T = await register('Meera Joshi', 'meera.reset@example.com');
  assert.equal((await call('GET', '/users/profile', null, T)).s, 200);

  const unknown = await call('POST', '/users/password/forgot', { email: 'nobody.here@example.com' });
  const known = await call('POST', '/users/password/forgot', { email: 'meera.reset@example.com' });
  assert.equal(unknown.s, 200);
  assert.equal(unknown.j.message, known.j.message, 'same answer whether or not the account exists');
  assert.equal(unknown.j.devCode, undefined);
  assert.match(known.j.devCode, /^\d{6}$/);

  let r = await call('POST', '/users/password/reset', { email: 'meera.reset@example.com', otp: known.j.devCode, newPassword: 'short' });
  assert.equal(r.s, 400, 'weak password rejected before the code is used');
  r = await call('POST', '/users/password/reset', { email: 'meera.reset@example.com', otp: '000000', newPassword: 'MeeraNew#2026' });
  assert.equal(r.s, 400);
  r = await call('POST', '/users/password/reset', { email: 'meera.reset@example.com', otp: known.j.devCode, newPassword: 'MeeraNew#2026' });
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.ok(r.j.token);
  assert.equal((await call('GET', '/users/profile', null, T)).s, 401, 'token from before the reset no longer works');
  assert.equal((await call('GET', '/users/profile', null, r.j.token)).s, 200);
  assert.equal((await call('POST', '/users/password/reset', { email: 'meera.reset@example.com', otp: known.j.devCode, newPassword: 'Another#2026' })).s, 400, 'code cannot be reused');

  // Changing the password while logged in signs out other devices but keeps this one.
  const other = (await call('POST', '/users/login', { email: 'meera.reset@example.com', password: 'MeeraNew#2026' })).j.token;
  const changed = await call('PUT', '/users/password', { currentPassword: 'MeeraNew#2026', newPassword: 'MeeraThird#2026' }, r.j.token);
  assert.equal(changed.s, 200);
  assert.equal((await call('GET', '/users/profile', null, other)).s, 401);
  assert.equal((await call('GET', '/users/profile', null, changed.j.token)).s, 200);
});

test('security headers: CSP on pages, nosniff and frame protection everywhere', { skip: !builtSite && 'run "npm run build" in frontend first' }, async () => {
  const page = await fetch(`${SITE}/`);
  const csp = page.headers.get('content-security-policy') || '';
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self' 'sha256-/, 'inline scripts allowed only by hash');
  assert.match(csp, /frame-ancestors 'none'/);
  assert.ok(!/unsafe-eval/.test(csp));
  const apiRes = await fetch(`${B}/health`);
  assert.equal(apiRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(apiRes.headers.get('x-frame-options'), 'DENY');
  assert.equal(apiRes.headers.get('x-powered-by'), null);
});

test('uploads: images are checked by content, not just by declared type', async () => {
  const p = (await call('GET', '/products')).j.products[0];
  const fakePng = `data:image/png;base64,${Buffer.from('<svg onload=alert(1)>').toString('base64')}`;
  const r = await call('PUT', `/products/${p.id}/image`, { dataUrl: fakePng }, O);
  assert.equal(r.s, 400, 'a script disguised as a PNG is rejected');
  const svg = await call('PUT', `/products/${p.id}/image`, { dataUrl: `data:image/svg+xml;base64,${Buffer.from('<svg/>').toString('base64')}` }, O);
  assert.equal(svg.s, 400, 'SVG (can carry scripts) is not accepted');
});

test('licences: exact numbers, validity hidden until verified, copy required to verify', async () => {
  let r = await call('GET', '/licences');
  const byKey = Object.fromEntries(r.j.map((l) => [l.key, l]));
  assert.equal(byKey.pco.number, 'PCO/Jaipur/DD/2025-26/68');
  assert.equal(byKey.sale.number, 'SL/Jaipur/DD/2025-26/63');
  assert.equal(byKey.pco.has_document, false);
  assert.equal(byKey.pco.valid_until, undefined, 'no validity shown before verification');

  r = await call('PATCH', `/licences/${byKey.pco.id}`, { issuingAuthority: 'Test authority', validFrom: '2025-04-01', validUntil: '2026-03-31' }, O);
  assert.equal(r.s, 200);
  assert.equal((await call('PATCH', `/licences/${byKey.pco.id}`, { status: 'verified' }, O)).s, 400, 'a licence copy is needed first');
  const C = await register('Licence Viewer', 'licview@example.com');
  assert.equal((await call('PATCH', `/licences/${byKey.pco.id}`, { status: 'verified' }, C)).s, 403);
  r = await call('PUT', `/licences/${byKey.pco.id}/document`, { dataUrl: `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n% licence\n').toString('base64')}` }, O);
  assert.equal(r.s, 200);
  r = await call('PATCH', `/licences/${byKey.pco.id}`, { status: 'verified' }, O);
  assert.equal(r.j.status, 'verified');
  const pub = (await call('GET', '/licences')).j.find((l) => l.key === 'pco');
  assert.equal(pub.valid_until, '2026-03-31');
  // The licence copy is private: no public URL, a 5-minute owner-only link, every view logged.
  assert.equal(pub.document_url, undefined);
  assert.equal(pub.has_document, true);
  assert.equal((await fetch(`${B}/licences/${pub.id}/document`)).status, 403, 'no link, no file');
  assert.equal((await call('POST', `/licences/${pub.id}/document-link`, null, C)).s, 403, 'customers cannot get a link');
  const link = (await call('POST', `/licences/${pub.id}/document-link`, null, O)).j;
  assert.equal(link.expires_in, 300);
  const file = await fetch(`${SITE}${link.url}`);
  assert.equal(file.headers.get('content-type'), 'application/pdf');
  assert.match(file.headers.get('cache-control'), /no-store/);
  const other = (await call('GET', '/licences')).j.find((l) => l.key === 'sale');
  assert.equal((await fetch(`${B}/licences/${other.id}/document?${link.url.split('?')[1]}`)).status, 403, 'a link opens only its own licence');
  assert.equal((await fetch(`${B}/licences/${pub.id}/document?t=forged.token.value`)).status, 403);
  await new Promise((r) => setTimeout(r, 200)); // audit rows are written in the background
  const actions = (await call('GET', '/admin/audit', null, O)).j.map((l) => l.action);
  assert.ok(actions.includes('licence.document_link') && actions.includes('licence.document_view'), 'links and views are audit-logged');
  r = await call('PATCH', `/licences/${byKey.pco.id}`, { validUntil: '2027-03-31' }, O);
  assert.equal(r.j.status, 'unverified', 'changing validity needs a new verification');
  await call('PATCH', `/licences/${byKey.pco.id}`, { issuingAuthority: null, validFrom: null, validUntil: null }, O);
});

test('standards register and reference prices', async () => {
  const pub = (await call('GET', '/standards')).j;
  assert.ok(pub.some((s) => s.code === 'IS 6313 (Part 2) : 2001' && s.verification_status === 'archived_copy'));
  assert.ok(!pub.some((s) => /2022/.test(s.code)), 'unconfirmed editions are not published');
  const all = (await call('GET', '/standards/all', null, O)).j;
  assert.ok(all.some((s) => /2022/.test(s.code) && s.verification_status === 'not_confirmed'));
  assert.equal((await call('POST', '/standards', { code: 'IS X', title: 'Test', sourceUrl: 'ftp://x' }, O)).s, 400, 'https sources only');

  const refs = (await call('GET', '/reference-prices', null, O)).j;
  assert.equal(refs.length, 88);
  const premise = refs.find((x) => x.ref_name === 'Premise SC');
  assert.equal(premise.match_status, 'matched');
  assert.equal(premise.our_pack, '1 L');
  assert.equal(premise.displayed_price, 3900);
  assert.equal(refs.find((x) => x.ref_name === 'FLIGON').match_status, 'review', 'different names are never auto-matched');
  assert.equal((await call('GET', '/reference-prices')).s, 401, 'staff only');
  const before = (await call('GET', '/products?q=Premise')).j.products.find((p) => p.pack_size === '1 L').mrp;
  const r = await call('PATCH', `/reference-prices/${premise.id}`, { displayedPrice: 3800 }, O);
  assert.equal(r.j.displayed_price, 3800);
  const premise1l = (await call('GET', '/products?q=Premise')).j.products.find((p) => p.pack_size === '1 L');
  assert.equal(premise1l.mrp, before, 'our own MRP is never changed');
  assert.equal(premise1l.sale_price, 3800, 'the shop shows the matched reference price at once');
});

test('shop prices come from matched reference prices: list, product page, cart sorting and orders', async () => {
  let r = await call('POST', '/products', { name: 'Refprice Test SC', brand: 'Envu', packSize: '1 L', category: 'General Pest Control', technical: 'Test 1% SC' }, O);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  const id = r.j.id;
  const slug = r.j.slug;
  let p = (await call('GET', `/products/${slug}`)).j;
  assert.deepEqual([p.mrp, p.shop_mrp, p.sale_price], [null, null, null], 'no price anywhere: price on request');

  const refs = (await call('GET', '/reference-prices', null, O)).j;
  const ref = refs.find((x) => x.match_status === 'review');
  r = await call('PATCH', `/reference-prices/${ref.id}`, { productId: id, matchStatus: 'matched', displayedMrp: 900, displayedPrice: 800 }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  p = (await call('GET', `/products/${slug}`)).j;
  assert.deepEqual([p.mrp, p.shop_mrp, p.sale_price], [900, 900, 800], 'reference MRP and price shown');
  const listed = (await call('GET', '/products?q=Refprice')).j.products[0];
  assert.deepEqual([listed.shop_mrp, listed.sale_price], [900, 800]);
  assert.equal((await call('GET', `/products/${slug}`, null, O)).j.mrp, null, 'the product editor keeps our own (empty) MRP');

  // Only the price, no MRP.
  await call('PATCH', `/reference-prices/${ref.id}`, { displayedMrp: null }, O);
  p = (await call('GET', `/products/${slug}`)).j;
  assert.deepEqual([p.shop_mrp, p.sale_price], [null, 800]);

  // A price at or above the MRP is not a shop price.
  await call('PATCH', `/reference-prices/${ref.id}`, { displayedMrp: 800, displayedPrice: 850 }, O);
  p = (await call('GET', `/products/${slug}`)).j;
  assert.deepEqual([p.shop_mrp, p.sale_price], [800, null]);

  // Price sorting uses what the customer pays.
  await call('PATCH', `/reference-prices/${ref.id}`, { displayedMrp: 900, displayedPrice: 800 }, O);
  const sorted = (await call('GET', '/products?brand=Envu&sort=price-asc')).j.products;
  const pays = sorted.map((x) => Math.min(...[x.shop_mrp, x.sale_price, x.offer?.price].filter((v) => v != null))).filter(Number.isFinite);
  assert.deepEqual(pays, [...pays].sort((a, b) => a - b), 'ascending by paid price');
  assert.ok(sorted.findIndex((x) => x.id === id) < sorted.findIndex((x) => x.shop_mrp == null && x.sale_price == null && !x.offer), 'priced before on-request');

  // An approved PCO buyer is charged the shop price.
  const P = (await call('POST', '/users/login', { email: 'pco@example.com', password: 'Passw0rd!x' })).j.token;
  r = await call('POST', '/orders', { items: [{ productId: id, quantity: 2 }], address: 'Shop 4, MI Road', city: 'Jaipur' }, P);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  assert.equal(r.j.total, 1600, 'charged at the reference price');

  // Unlinking the reference takes the price away again.
  await call('PATCH', `/reference-prices/${ref.id}`, { matchStatus: 'review' }, O);
  p = (await call('GET', `/products/${slug}`)).j;
  assert.deepEqual([p.shop_mrp, p.sale_price], [null, null]);
});

test('invoices: only the owner edits and deletes; totals recalculated; numbers never reused', async () => {
  let r = await call('POST', '/invoices', { customerName: 'Edit Customer', customerPhone: '9829012121', gstRate: 18, items: [{ description: 'Termite treatment', qty: 100, unit: 'sq.ft.', rate: 10 }] }, O);
  assert.equal(r.s, 201);
  const inv = r.j;
  assert.equal(inv.total, 1180);

  const M = await register('Invoice Manager', 'invmanager@example.com');
  const mId = (await call('GET', '/admin/users?q=invmanager@example.com', null, O)).j[0].id;
  await call('PATCH', `/admin/users/${mId}`, { role: 'manager' }, O);
  await call('PUT', `/admin/managers/${mId}/permissions`, { permissions: ['invoices.manage'] }, O);
  const edit = { customerName: 'Edited Customer', customerPhone: '9829012121', customerGstin: '08aaaaa0000a1z5', gstRate: 5, notes: 'Corrected',
    items: [{ description: 'Termite treatment', qty: 200, unit: 'sq.ft.', rate: 10 }, { description: 'Gel bait', qty: 2, rate: 250 }], status: 'paid', issuedOn: '2026-11-01' };
  assert.equal((await call('PUT', `/invoices/${inv.id}`, edit, M)).s, 403, 'managers cannot edit');
  assert.equal((await call('DELETE', `/invoices/${inv.id}`, null, M)).s, 403, 'managers cannot delete');
  assert.equal((await call('GET', '/invoices', null, M)).s, 200, 'managers still see invoices');

  r = await call('PUT', `/invoices/${inv.id}`, edit, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.equal(r.j.number, inv.number, 'number unchanged');
  assert.deepEqual([r.j.customer_name, r.j.customer_gstin, r.j.subtotal, r.j.gst_rate, r.j.gst_amount, r.j.total, r.j.status, r.j.items.length],
    ['Edited Customer', '08AAAAA0000A1Z5', 2500, 5, 125, 2625, 'paid', 2]);
  assert.ok(r.j.paid_at, 'paid date set');
  assert.match(r.j.issued_at, /^2026-1[01]-\d\d/);
  const day = new Date(new Date(`${r.j.issued_at.replace(' ', 'T')}Z`).getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
  assert.equal(day, '2026-11-01', 'invoice date in the Indian calendar');
  assert.equal((await call('PUT', `/invoices/${inv.id}`, { ...edit, issuedOn: '2999-01-01' }, O)).s, 400, 'no future dates');
  assert.equal((await call('PUT', `/invoices/${inv.id}`, { ...edit, items: [] }, O)).s, 400);
  r = await call('PUT', `/invoices/${inv.id}`, { ...edit, status: 'unpaid' }, O);
  assert.equal(r.j.paid_at, null, 'paid date cleared');
  assert.equal((await call('GET', `/invoices/${inv.id}`, null, O)).j.total, 2625);

  // Delete the newest invoice: its number is not given to the next one.
  r = await call('POST', '/invoices', { customerName: 'Last Customer', customerPhone: '9829013131', items: [{ description: 'Service', qty: 1, rate: 500 }] }, O);
  const last = r.j;
  r = await call('DELETE', `/invoices/${last.id}`, null, O);
  assert.equal(r.s, 200);
  assert.equal((await call('GET', `/invoices/${last.id}`, null, O)).s, 404);
  assert.equal((await call('DELETE', `/invoices/${last.id}`, null, O)).s, 404);
  r = await call('POST', '/invoices', { customerName: 'Next Customer', customerPhone: '9829014141', items: [{ description: 'Service', qty: 1, rate: 500 }] }, O);
  const n = (x) => Number(x.split('-').pop());
  assert.equal(n(r.j.number), n(last.number) + 1, 'deleted number skipped');
  const log = (await call('GET', '/admin/audit', null, O)).j;
  assert.ok(log.some((a) => a.action === 'invoice.delete' && a.target_id === last.number), 'deletion is audited');
  assert.ok(log.some((a) => a.action === 'invoice.edit' && a.target_id === inv.number), 'edit is audited');
});

test('invoices: warranty period, start, terms and validity; booking and customer see it', async () => {
  const C = await register('Warranty Buyer', 'warranty.buyer@example.com');
  let r = await call('POST', '/leads', { type: 'booking', service: 'Termite Control', preferredDate: '2026-12-20', name: 'Warranty Buyer', phone: '9829077777', city: 'Jaipur' }, C);
  const ref = r.j.ref;
  const lead = (await call('GET', `/leads?q=${ref}`, null, O)).j[0];
  await call('PATCH', `/leads/${lead.id}`, { status: 'completed' }, O);

  const items = [{ description: 'Anti-termite treatment', qty: 1000, unit: 'sq.ft.', rate: 8 }];
  assert.equal((await call('POST', '/invoices', { leadId: lead.id, items, warranty: 'lifetime' }, O)).s, 400, 'a warranty needs a period');
  assert.equal((await call('POST', '/invoices', { leadId: lead.id, items, warranty: '50 years' }, O)).s, 400, 'at most 30 years');
  assert.equal((await call('POST', '/invoices', { leadId: lead.id, items, warranty: '1 year', warrantyStart: '2026-02-30' }, O)).s, 400, 'real dates only');

  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  r = await call('POST', '/invoices', { leadId: lead.id, items, warranty: '5 years', warrantyTerms: 'Free re-treatment within the warranty period.' }, O);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  const inv = r.j;
  assert.deepEqual([inv.warranty, inv.warranty_start, inv.warranty_terms], ['5 years', today, 'Free re-treatment within the warranty period.'], 'starts on the treatment day');
  assert.equal(inv.warranty_status.active, true);
  assert.equal(inv.warranty_status.total_days, 5 * 365);
  assert.ok(inv.warranty_status.days_left >= 5 * 365 - 1);

  // The booking had no warranty: it takes the invoice warranty (wallet, claims, QR certificate).
  let mine = (await call('GET', '/leads/mine', null, C)).j.find((l) => l.ref === ref);
  assert.equal(mine.warranty, '5 years');
  assert.equal(mine.warranty_status.active, true);
  const seen = (await call('GET', '/invoices/mine', null, C)).j.find((i) => i.id === inv.id);
  assert.equal(seen.warranty_status.until, inv.warranty_status.until, 'the customer sees the warranty on the invoice');

  // Owner edit: an expired warranty, then no warranty.
  const base = { customerName: inv.customer_name, customerPhone: inv.customer_phone, items, gstRate: 18 };
  r = await call('PUT', `/invoices/${inv.id}`, { ...base, warranty: '90 days', warrantyStart: '2025-01-01' }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.deepEqual([r.j.warranty_status.until, r.j.warranty_status.active, r.j.warranty_status.days_left], ['2025-04-01', false, 0]);
  mine = (await call('GET', '/leads/mine', null, C)).j.find((l) => l.ref === ref);
  assert.equal(mine.warranty, '90 days', 'booking warranty follows the invoice it came from');
  r = await call('PUT', `/invoices/${inv.id}`, { ...base, warranty: '' }, O);
  assert.deepEqual([r.j.warranty, r.j.warranty_start, r.j.warranty_terms, r.j.warranty_status], [null, null, null, null]);

  // A blank invoice: the warranty starts on the chosen date.
  r = await call('POST', '/invoices', { customerName: 'Walk In', customerPhone: '9829066666', items, warranty: '6 months', warrantyStart: '2026-11-01' }, O);
  assert.deepEqual([r.j.warranty_start, r.j.warranty_status.until], ['2026-11-01', '2027-04-30']);
  const log = (await call('GET', '/admin/audit', null, O)).j;
  assert.ok(log.some((a) => a.action === 'invoice.edit' && a.target_id === inv.number && /warranty/.test(a.details)), 'warranty changes are audited');
});

test('orders: owner edits quantities, rates and delivery; deletes with stock returned; others cannot', async () => {
  const P = await register('Edit Order Pco', 'edit.order.pco@example.com');
  const pdf = `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n% licence\n').toString('base64')}`;
  await call('POST', '/buyers/documents/licence', { dataUrl: pdf }, P);
  const validTill = new Date(Date.now() + 200 * 86400e3).toISOString().slice(0, 10);
  await call('POST', '/buyers/apply', { firmName: 'Edit Order Pco', licenceNo: 'RJ/PCO/555', licenceValidTill: validTill, address: 'Shop 9, Ajmer Road', city: 'Jaipur', state: 'Rajasthan' }, P);
  const me = (await call('GET', '/admin/users?q=edit.order.pco@example.com', null, O)).j[0];
  await call('PATCH', `/buyers/${me.id}`, { status: 'approved' }, O);
  const packs = (await call('GET', '/products?q=Premise')).j.products.filter((p) => p.mrp != null).slice(0, 2);
  assert.equal(packs.length, 2);
  for (const p of packs) await call('PATCH', '/products/bulk', { updates: [{ id: p.id, stock: 50 }] }, O);
  const stockOf = async (id) => (await call('GET', `/products/${packs.find((p) => p.id === id).slug}`, null, O)).j.stock;
  let r = await call('POST', '/orders', { items: [{ productId: packs[0].id, quantity: 3 }, { productId: packs[1].id, quantity: 2 }], address: 'Shop 9, Ajmer Road', city: 'Jaipur' }, P);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  const order = r.j;
  assert.equal(await stockOf(packs[0].id), 47);

  const edit = { address: 'Godown 2, VKI Area', city: 'Jaipur', pincode: '302013', phone: '9829011111', paymentMethod: 'bank', notes: 'Call before delivery', adminNote: 'Dispatch Monday',
    items: [{ productId: packs[0].id, quantity: 5, price: 1000 }] };
  const M = await register('Order Manager', 'order.manager@example.com');
  const mId = (await call('GET', '/admin/users?q=order.manager@example.com', null, O)).j[0].id;
  await call('PATCH', `/admin/users/${mId}`, { role: 'manager' }, O);
  await call('PUT', `/admin/managers/${mId}/permissions`, { permissions: ['orders.manage'] }, O);
  assert.equal((await call('PUT', `/orders/${order.id}`, edit, M)).s, 403, 'managers cannot edit orders');
  assert.equal((await call('DELETE', `/orders/${order.id}`, null, M)).s, 403, 'managers cannot delete orders');
  assert.equal((await call('PUT', `/orders/${order.id}`, edit, P)).s, 403, 'buyers cannot edit');
  assert.equal((await call('PUT', `/orders/${order.id}`, { ...edit, items: [] }, O)).s, 400, 'at least one item');
  assert.equal((await call('PUT', `/orders/${order.id}`, { ...edit, items: [{ productId: 999999, quantity: 1, price: 1 }] }, O)).s, 400, 'no new products');
  assert.equal((await call('PUT', `/orders/${order.id}`, { ...edit, items: [{ productId: packs[0].id, quantity: 60, price: 1 }] }, O)).s, 400, 'not more than in stock');

  r = await call('PUT', `/orders/${order.id}`, edit, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.deepEqual([r.j.total, r.j.item_count, r.j.items.length, r.j.address, r.j.pincode, r.j.payment_method, r.j.admin_note], [5000, 5, 1, 'Godown 2, VKI Area', '302013', 'bank', 'Dispatch Monday']);
  assert.equal(await stockOf(packs[0].id), 45, 'two more taken from stock');
  assert.equal(await stockOf(packs[1].id), 50, 'removed line returned to stock');
  assert.equal((await call('GET', `/orders/${order.id}`, null, P)).j.total, 5000, 'the buyer sees the corrected order');

  r = await call('DELETE', `/orders/${order.id}`, null, O);
  assert.equal(r.s, 200);
  assert.equal(await stockOf(packs[0].id), 50, 'deleted order returns its stock');
  assert.equal((await call('GET', `/orders/${order.id}`, null, O)).s, 404);
  assert.equal((await call('DELETE', `/orders/${order.id}`, null, O)).s, 404);
  const log = (await call('GET', '/admin/audit', null, O)).j;
  assert.ok(log.some((a) => a.action === 'order.edit' && a.target_id === String(order.id)));
  assert.ok(log.some((a) => a.action === 'order.delete' && a.target_id === String(order.id)));
});

test('field work: attendance with location, job start and finish times, chemicals, work report', async () => {
  const T = await register('Mohan Technician', 'mohan.tech@example.com');
  const tId = (await call('GET', '/admin/users?q=mohan.tech@example.com', null, O)).j[0].id;
  await call('PATCH', `/admin/users/${tId}`, { role: 'technician' }, O);
  const C = await register('Field Customer', 'field.customer@example.com');
  assert.equal((await call('GET', '/attendance/me', null, C)).s, 403, 'customers have no attendance');
  assert.equal((await call('GET', '/attendance/report', null, T)).s, 403, 'technicians cannot see the office report');

  let r = await call('GET', '/attendance/me', null, T);
  assert.equal(r.j.today, null);
  assert.equal((await call('POST', '/attendance/check-out', {}, T)).s, 409, 'check in first');
  assert.equal((await call('POST', '/attendance/check-in', { location: { lat: 123, lng: 75 } }, T)).s, 400, 'bad location');
  r = await call('POST', '/attendance/check-in', { location: { lat: 26.9124, lng: 75.7873 } }, T);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  assert.deepEqual([r.j.check_in_lat, r.j.check_in_lng, r.j.open], [26.9124, 75.7873, true]);
  assert.equal((await call('POST', '/attendance/check-in', {}, T)).s, 409, 'once a day');

  // A job assigned to the technician: start at site, report chemicals, complete.
  r = await call('POST', '/leads', { type: 'booking', service: 'Cockroach Control', preferredDate: '2026-12-10', name: 'Field Customer', phone: '9829033333', city: 'Jaipur', address: 'C-12, Malviya Nagar' }, C);
  const lead = (await call('GET', `/leads?q=${r.j.ref}`, null, O)).j[0];
  await call('PATCH', `/leads/${lead.id}`, { technicianId: tId, status: 'scheduled', scheduledAt: '2026-12-10T10:00' }, O);
  r = await call('PATCH', `/jobs/${lead.id}`, { status: 'in_progress', location: { lat: 26.8535, lng: 75.8048 } }, T);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.ok(r.j.started_at, 'start time saved');
  assert.deepEqual([r.j.start_lat, r.j.start_lng], [26.8535, 75.8048]);
  const started = r.j.started_at;
  assert.equal((await call('POST', '/attendance/check-out', {}, T)).j.code, 'JOB_IN_PROGRESS', 'warned about the open job');
  assert.equal((await call('PATCH', `/jobs/${lead.id}`, { chemicals: [{ name: 'Gel', qty: 0, unit: 'g' }] }, T)).s, 400, 'quantity needed');
  assert.equal((await call('PATCH', `/jobs/${lead.id}`, { chemicals: [{ name: 'Gel', qty: 5, unit: 'bucket' }] }, T)).s, 400, 'known units only');
  const chemicals = [{ name: 'Envu Maxforce Gel', qty: 20, unit: 'g' }, { name: 'Envu Premise SC', qty: 50, unit: 'ml' }];
  r = await call('PATCH', `/jobs/${lead.id}`, { status: 'completed', completionNotes: 'Kitchen and bathrooms gelled.', chemicals, location: { lat: 26.8536, lng: 75.8049 } }, T);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.deepEqual(r.j.chemicals, chemicals);
  assert.equal(r.j.chemicals_used, 'Envu Maxforce Gel 20 g, Envu Premise SC 50 ml', 'summary for the certificate');
  assert.equal(r.j.started_at, started, 'start time kept');
  assert.ok(r.j.completed_at && r.j.service_minutes >= 0);
  assert.deepEqual([r.j.end_lat, r.j.end_lng], [26.8536, 75.8049]);
  assert.equal((await call('PATCH', `/jobs/${lead.id}`, { status: 'in_progress' }, T)).s, 409, 'a completed job cannot restart');
  assert.match((await call('GET', `/leads/${lead.ref}/certificate`, null, O)).j.chemicals_used, /Maxforce Gel 20 g/);

  r = await call('GET', '/attendance/me', null, T);
  assert.equal(r.j.todayWork.jobs, 1);
  r = await call('POST', '/attendance/check-out', { location: { lat: 26.9, lng: 75.78 } }, T);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.equal(r.j.open, false);
  assert.equal((await call('POST', '/attendance/check-out', {}, T)).s, 409, 'once a day');

  // Office report and owner correction.
  r = await call('GET', `/attendance/report?userId=${tId}`, null, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  const me = r.j.people[0];
  assert.equal(me.name, 'Mohan Technician');
  assert.deepEqual([me.summary.days_present, me.summary.jobs_completed, me.summary.missing_check_out], [1, 1, 0]);
  assert.deepEqual(me.chemicals.map((c) => [c.name, c.qty, c.unit]), [['Envu Maxforce Gel', 20, 'g'], ['Envu Premise SC', 50, 'ml']]);
  assert.equal(me.days[0].jobs[0].ref, lead.ref);
  const att = me.days[0].attendance;
  assert.equal((await call('PATCH', `/attendance/${att.id}`, { checkIn: '09:00', checkOut: '08:00' }, O)).s, 400, 'out after in');
  assert.equal((await call('PATCH', `/attendance/${att.id}`, { checkIn: '09:00', checkOut: '18:30' }, T)).s, 403, 'only the owner corrects');
  r = await call('PATCH', `/attendance/${att.id}`, { checkIn: '09:00', checkOut: '18:30', note: 'Phone was off' }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.equal(r.j.worked_minutes, 570);
  assert.equal((await call('GET', '/attendance/report?from=2026-01-01&to=2026-12-31', null, O)).s, 400, 'at most 3 months');
  const log = (await call('GET', '/admin/audit', null, O)).j;
  assert.ok(['attendance.check_in', 'attendance.check_out', 'attendance.edit'].every((x) => log.some((l) => l.action === x)));
});

test('shop: formulation filter and missing-photo list', async () => {
  const sc = (await call('GET', '/products?formulation=SC')).j;
  assert.ok(sc.products.length > 0 && sc.products.every((p) => p.formulation === 'SC'));
  assert.ok(sc.formulations.some((f) => f.name === 'SC'));
  const missing = (await call('GET', '/products?photo=missing')).j.products;
  assert.ok(missing.every((p) => p.image_url === null));
});

test('orders: manual payment needs a reference; expired-product replacement with photos', async () => {
  const P = await register('Kiran Pest Care', 'kiran.pco@example.com');
  const pdf = `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n% licence\n').toString('base64')}`;
  assert.equal((await call('POST', '/buyers/documents/licence', { dataUrl: pdf }, P)).s, 201);
  const validTill = new Date(Date.now() + 200 * 86400e3).toISOString().slice(0, 10);
  assert.equal((await call('POST', '/buyers/apply', { firmName: 'Kiran Pest Care', licenceNo: 'RJ/PCO/901', licenceValidTill: validTill, address: 'Shop 2, Tonk Road', city: 'Jaipur', state: 'Rajasthan' }, P)).s, 201);
  const me = (await call('GET', '/admin/users?q=kiran.pco@example.com', null, O)).j[0];
  assert.equal((await call('PATCH', `/buyers/${me.id}`, { status: 'approved' }, O)).j.status, 'approved');
  const prod = (await call('GET', '/products?q=Premise')).j.products.find((p) => p.pack_size === '1 L');
  const order = (await call('POST', '/orders', { items: [{ productId: prod.id, quantity: 2 }], address: 'Shop 2, Tonk Road', city: 'Jaipur', paymentMethod: 'upi' }, P)).j;
  assert.equal(order.payment_status, 'unpaid', 'new orders are never paid');

  // Payment: staff only, reference required.
  assert.equal((await call('PATCH', `/orders/${order.id}/payment`, { status: 'paid', reference: 'UTR123456' }, P)).s, 403);
  let r = await call('PATCH', `/orders/${order.id}/payment`, { status: 'paid' }, O);
  assert.equal(r.s, 400);
  assert.match(r.j.error, /UTR/);
  r = await call('PATCH', `/orders/${order.id}/payment`, { status: 'paid', reference: 'UTR123456789' }, O);
  assert.equal(r.j.payment_status, 'paid');
  assert.equal(r.j.payment_ref, 'UTR123456789');
  assert.ok(r.j.paid_at);

  // Replacement: only after delivery, only an item of the order, only if the expiry date has passed, photos required.
  const png = `data:image/png;base64,${Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64').toString('base64')}`;
  const claim = { orderId: order.id, productId: prod.id, batchNo: 'PRM2301', expiryDate: '2025-01-31', quantity: 1, photos: [png] };
  r = await call('POST', '/replacements', claim, P);
  assert.equal(r.s, 400, 'not delivered yet');
  await call('PATCH', `/orders/${order.id}`, { status: 'delivered' }, O);
  const future = new Date(Date.now() + 90 * 86400e3).toISOString().slice(0, 10);
  assert.match((await call('POST', '/replacements', { ...claim, expiryDate: future }, P)).j.error, /already expired when supplied/);
  assert.match((await call('POST', '/replacements', { ...claim, photos: [] }, P)).j.error, /photos/);
  const other = await register('Someone Else', 'someone.else@example.com');
  assert.equal((await call('POST', '/replacements', claim, other)).s, 404, 'only the buyer who ordered');
  r = await call('POST', '/replacements', claim, P);
  assert.equal(r.s, 201, JSON.stringify(r.j));
  assert.equal(r.j.status, 'pending');
  assert.equal(r.j.photos.length, 1);
  assert.equal((await call('POST', '/replacements', claim, P)).s, 400, 'one open request per product');
  const photo = await fetch(`${SITE}${r.j.photos[0]}`, { headers: { Authorization: `Bearer ${P}` } });
  assert.equal(photo.headers.get('content-type'), 'image/png');
  assert.equal((await fetch(`${SITE}${r.j.photos[0]}`, { headers: { Authorization: `Bearer ${other}` } })).status, 404, 'photos are private');
  assert.equal((await call('PATCH', `/replacements/${r.j.id}`, { status: 'rejected' }, O)).s, 400, 'a reason is required');
  const done = await call('PATCH', `/replacements/${r.j.id}`, { status: 'approved' }, O);
  assert.equal(done.j.status, 'approved');
  assert.equal((await call('GET', '/replacements/mine', null, P)).j[0].status, 'approved');
  assert.equal((await call('GET', '/replacements', null, P)).s, 403);
});

test('PCO eligibility needs an unexpired licence date, in approval as in ordering', async () => {
  const P = await register('Late Renewal', 'late.renewal@example.com');
  const pdf = `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n% lic\n').toString('base64')}`;
  await call('POST', '/buyers/documents/licence', { dataUrl: pdf }, P);
  const r = await call('POST', '/buyers/apply', { firmName: 'Late Renewal Pest', licenceNo: 'RJ/PCO/55', licenceValidTill: '', address: 'Plot 4, Malviya Nagar', city: 'Jaipur', state: 'Rajasthan' }, P);
  assert.equal(r.s, 400, 'a validity date is required');
  const me = (await call('GET', '/buyers/me', null, P)).j;
  assert.ok(!me || me.status !== 'approved');
});

test('MRP import: preview, exact matches, placeholder packs, new packs, conflicts, confirmation', async () => {
  const rows = [
    { brand: 'Kalyani', name: 'Ozier', pack: '250 ml', mrp: '1,150' },
    { brand: 'Kalyani', name: 'Ozier', pack: '1 L', mrp: '₹4200' },
    { brand: 'Heranba', name: 'Reprove', pack: '100 ml', mrp: 240 },
    { brand: 'Heranba', name: 'Imaginary Product', pack: '1 L', mrp: 100 },
    { brand: 'Heranba', name: 'Reprove', pack: '1 L', mrp: '' },
  ];
  const C = await register('Mrp Viewer', 'mrpviewer@example.com');
  assert.equal((await call('POST', '/products/mrp-import', { rows }, C)).s, 403, 'staff only');
  let r = await call('POST', '/products/mrp-import', { rows }, O);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.equal(r.j.applied, false);
  assert.deepEqual(r.j.plan.map((x) => x.action), ['set-pack', 'create', 'update', 'unmatched', 'invalid']);
  assert.equal(r.j.plan[0].currentPack, 'Standard pack');
  assert.equal((await call('POST', '/products/mrp-import', { rows, apply: true }, O)).s, 400, 'needs confirmation');
  r = await call('POST', '/products/mrp-import', { rows, apply: true, confirm: true, source: 'Kalyani MRP list Nov 2026' }, O);
  assert.equal(r.j.applied, true);
  const ozier = (await call('GET', '/products?q=Ozier')).j.products.filter((p) => p.brand === 'Kalyani');
  assert.deepEqual(ozier.map((p) => [p.pack_size, p.mrp]).sort(), [['1 L', 4200], ['250 ml', 1150]]);
  const reprove = (await call('GET', '/products?q=Reprove')).j.products.find((p) => p.pack_size === '100 ml');
  assert.equal(reprove.mrp, 240, 'imported MRPs are public (attested from the price list)');
  const staff = (await call('GET', `/products/${reprove.slug}`, null, O)).j;
  assert.match(staff.mrp_note, /Kalyani MRP list Nov 2026|MRP list/);
  assert.equal(staff.mrp_verified, 1);
  // An import never puts an MRP below a running offer.
  await call('PATCH', '/products/bulk', { updates: [{ id: reprove.id, offerPrice: 200 }] }, O);
  r = await call('POST', '/products/mrp-import', { rows: [{ brand: 'Heranba', name: 'Reprove', pack: '100 ml', mrp: 180 }] }, O);
  assert.equal(r.j.plan[0].action, 'conflict');
});
