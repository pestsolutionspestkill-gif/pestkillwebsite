// Store info (delivery zones, PIN code check, visit-us section), home page shop data and the
// equipment / wood borer catalogue queries. Starts the real server on an in-memory database.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deliveryAnswer, stateForPin, validateStoreInfo, normaliseStoreInfo } from '../src/utils/storeInfo.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// Ports 6000 and 6665-6697 are refused by fetch, so stay above them.
const PORT = 7400 + Math.floor(Math.random() * 300);
const B = `http://127.0.0.1:${PORT}/api`;
const KEY = 's'.repeat(40);
// Smallest valid PNG (1×1 pixel).
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
let server;
let log = '';
let O;

const call = async (method, p, body, { token, key } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (key) headers['X-Sync-Key'] = key;
  const r = await fetch(B + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let j = null;
  try { j = await r.json(); } catch { /* not JSON */ }
  return { s: r.status, j, r };
};

before(async () => {
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), PGLITE_DIR: 'memory://', DATABASE_URL: '', RENDER: '', SITE_URL: '', NODE_ENV: 'test', JWT_SECRET: 'x'.repeat(40),
      OWNER_NAME: 'Test Owner', OWNER_EMAIL: 'owner@test.local', OWNER_PASSWORD: 'OwnerPass123', GMAIL_USER: '', SMTP_USER: '', EMAIL_OTP: 'on',
      RATE_LIMITS: 'off', APP_SYNC_KEY: KEY, GEMINI_API_KEY: '' },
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

test('PIN code → state and delivery zone', () => {
  assert.equal(stateForPin('302039'), 'Rajasthan');
  assert.equal(stateForPin('110001'), 'Delhi');
  assert.equal(stateForPin('160017'), 'Chandigarh');
  assert.equal(stateForPin('248001'), 'Uttarakhand');
  assert.equal(stateForPin('500001'), 'Telangana');
  assert.equal(stateForPin('560001'), 'Karnataka');
  assert.equal(stateForPin('999001'), 'Army Post Office');
  assert.equal(deliveryAnswer('302039', null).zone.key, 'jaipur');
  assert.equal(deliveryAnswer('305001', null).zone.key, 'rajasthan');
  assert.equal(deliveryAnswer('380001', null).zone.key, 'nearby');
  assert.equal(deliveryAnswer('400001', null).zone.key, 'india');
  assert.equal(deliveryAnswer('12345', null).ok, false);
  assert.equal(deliveryAnswer('012345', null).ok, false);
  // No days set: no promise, the time is confirmed on WhatsApp.
  const a = deliveryAnswer('302039', null);
  assert.equal(a.days, null);
  assert.match(a.message, /confirmed on WhatsApp/);
  // India Post's state wins over the PIN prefix.
  assert.equal(deliveryAnswer('305001', null, { state: 'Gujarat' }).zone.key, 'nearby');
});

test('store info validation keeps saved values and rejects bad input', () => {
  const saved = validateStoreInfo({ delivery: { zones: [{ key: 'jaipur', days: '1-2 days' }] } }, null);
  const next = validateStoreInfo({ showroom: { landline: '0141-2760000' } }, saved);
  assert.equal(next.delivery.zones.find((z) => z.key === 'jaipur').days, '1-2 days');
  assert.equal(next.showroom.landline, '0141-2760000');
  assert.throws(() => validateStoreInfo({ showroom: { landline: 'call me' } }, null), /Landline/);
  assert.throws(() => validateStoreInfo({ delivery: { zones: [{ key: 'mars', days: '1' }] } }, null), /Unknown delivery zone/);
  assert.throws(() => validateStoreInfo({ delivery: { zones: [{ key: 'india', days: 'x'.repeat(41) }] } }, null), /too long/);
  assert.equal(normaliseStoreInfo({ delivery: { zones: [] } }).delivery.zones.length, 4);
});

test('public store info, Owner edit, PIN check and photo', async () => {
  let r = await call('GET', '/store/info');
  assert.equal(r.s, 200);
  assert.equal(r.j.delivery.zones.length, 4);
  assert.ok(r.j.delivery.zones.every((z) => z.name && z.match && z.days === ''));
  assert.equal(r.j.showroom.show, true);
  assert.equal(r.j.showroom.photo_url, null);

  assert.equal((await call('PUT', '/store/info', { showroom: { landline: '0141-2000000' } })).s, 401);
  r = await call('PUT', '/store/info', { delivery: { zones: [{ key: 'jaipur', days: '1-2 days' }, { key: 'india', available: false, note: 'Ask first' }], note: 'GST invoice with every order.' }, showroom: { landline: '0141-2000000', hours: 'Mon-Sat 9:30 AM - 6 PM' } }, { token: O });
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.equal(r.j.showroom.landline, '0141-2000000');

  r = await call('GET', '/store/delivery/302039');
  assert.equal(r.s, 200);
  assert.equal(r.j.days, '1-2 days');
  assert.equal(r.j.general_note, 'GST invoice with every order.');
  r = await call('GET', '/store/delivery/560001');
  assert.equal(r.j.available, false);
  assert.equal(r.j.note, 'Ask first');
  assert.equal((await call('GET', '/store/delivery/abc')).s, 400);

  r = await call('PUT', '/store/showroom-photo', { dataUrl: PNG }, { token: O });
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.match(r.j.showroom.photo_url, /^\/api\/store\/showroom-photo\?v=\d+$/);
  const img = await fetch(`http://127.0.0.1:${PORT}${r.j.showroom.photo_url}`);
  assert.equal(img.status, 200);
  assert.equal(img.headers.get('content-type'), 'image/png');
  assert.equal((await call('PUT', '/store/showroom-photo', { dataUrl: 'data:image/png;base64,AAAA' }, { token: O })).s, 400);
  r = await call('DELETE', '/store/showroom-photo', null, { token: O });
  assert.equal(r.j.showroom.photo_url, null);
});

test('the app reads and edits store info through the sync API', async () => {
  assert.equal((await call('GET', '/sync/store-info')).s, 404);
  let r = await call('PUT', '/sync/store-info', { showroom: { title: 'Visit our Jaipur shop' } }, { key: KEY });
  assert.equal(r.s, 200, JSON.stringify(r.j));
  r = await call('GET', '/store/info');
  assert.equal(r.j.showroom.title, 'Visit our Jaipur shop');
  assert.equal(r.j.showroom.landline, '0141-2000000'); // earlier edit kept
  r = await call('GET', '/sync/store-info', null, { key: KEY });
  assert.equal(r.j.delivery.zones.find((z) => z.key === 'jaipur').days, '1-2 days');
});

test('home page popular products: priced packs only, one per product, limited', async () => {
  const r = await call('GET', '/products?priced=1&limit=8');
  assert.equal(r.s, 200);
  assert.ok(r.j.products.length > 0 && r.j.products.length <= 8);
  const names = r.j.products.map((p) => `${p.brand}|${p.name}`);
  assert.equal(new Set(names).size, names.length);
  assert.ok(r.j.products.every((p) => p.shop_mrp != null || p.sale_price != null || p.offer));
});

test('home page product links and the wood calculator product exist', async () => {
  const src = fs.readFileSync(path.join(ROOT, '..', 'frontend', 'src', 'data', 'homeShop.js'), 'utf8')
    + fs.readFileSync(path.join(ROOT, '..', 'frontend', 'src', 'data', 'woodBorer.js'), 'utf8');
  const slugs = [...src.matchAll(/slug: '([a-z0-9-]+)'/g)].map((m) => m[1]);
  assert.ok(slugs.length >= 9);
  for (const slug of slugs) {
    const r = await call('GET', `/products/${slug}`);
    assert.equal(r.s, 200, `missing product page: ${slug}`);
  }
});

test('wood borer and equipment product lists', async () => {
  const wood = await call('GET', '/products?q=wood%20borer');
  assert.ok(wood.j.products.length >= 3, JSON.stringify(wood.j.products.map((p) => p.name)));
  const eq = await call('GET', '/products?category=Equipment');
  assert.ok(eq.j.products.length >= 1);
});
