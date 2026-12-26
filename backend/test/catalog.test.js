// Arbuda brochure catalogue and co-owner rules. Starts the real server on an in-memory database.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// Ports 6000 and 6665-6697 are refused by fetch, so stay above them.
const PORT = 7000 + Math.floor(Math.random() * 300);
const B = `http://127.0.0.1:${PORT}/api`;
const KEY = 'k'.repeat(40);
let server;
let log = '';
let O;

const call = async (method, p, body, { token, key } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (key) headers['X-Sync-Key'] = key;
  const r = await fetch(B + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let j = null;
  try { j = await r.json(); } catch { /* empty */ }
  return { s: r.status, j };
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


const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/arbudaBrochure.json'), 'utf8'));

test('shop shows every Arbuda brochure product and pack with a photo; others hidden', async () => {
  const r = await call('GET', '/products?brand=Arbuda');
  assert.equal(r.s, 200);
  const rows = r.j.products;
  const also = new Set(CAT.also_keep);
  const got = new Set(rows.filter((p) => !also.has(p.name)).map((p) => `${p.name}|${p.pack_size}`));
  const want = new Set(CAT.products.flatMap((p) => p.packs.map((k) => `${p.name}|${k}`)));
  assert.deepEqual([...got].sort(), [...want].sort());
  assert.ok(rows.every((p) => p.image_url), 'every Arbuda product has a photo');
  for (const n of CAT.also_keep) assert.ok(rows.some((p) => p.name === n), `${n} kept`);
  for (const n of ['Roach Jail', 'Roach Tech', 'Cockroach Chalk', 'Arban RTU', 'Run Rat Plus']) assert.ok(!rows.some((p) => p.name === n), `${n} hidden`);
  const ben = rows.find((p) => p.name === 'Benzema');
  assert.equal(ben.category, 'Crop Protection');
  assert.ok(ben.mrp == null, 'no MRP invented');
});

test('shop shows every Heranba brochure product and pack with photo and brochure details; prices not invented', async () => {
  const HC = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/heranbaBrochure.json'), 'utf8'));
  assert.equal(HC.products.length, 28);
  const rows = (await call('GET', '/products?brand=Heranba')).j.products;
  const got = new Set(rows.map((p) => `${p.name}|${p.pack_size}`));
  for (const p of HC.products) {
    assert.ok(fs.existsSync(path.join(ROOT, 'src/data/heranba-brochure', `heranba-${p.img}.webp`)), `${p.name} photo file`);
    for (const k of p.packs) assert.ok(got.has(`${p.name}|${k}`), `${p.name} ${k} listed`);
  }
  const names = new Set(HC.products.map((p) => p.name));
  assert.ok(rows.filter((p) => names.has(p.name)).every((p) => p.image_url), 'every brochure product has a photo');
  assert.ok(rows.some((p) => p.name === 'Heranil Gel'), 'Heranil Gel kept');
  const rk = rows.find((p) => p.name === 'Rat Kill' && p.pack_size === '25 g');
  assert.match(rk.description || '', /anticoagulant/i);
  const protex20 = rows.find((p) => p.name === 'Protex' && p.pack_size === '20 L');
  assert.ok(protex20.mrp == null, 'no MRP invented for new packs');
});

test('Heranba official price list sets the MRP of every listed pack', async () => {
  const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/heranbaMrp.json'), 'utf8'));
  const rows = (await call('GET', '/products?brand=Heranba')).j.products;
  for (const p of L.products) {
    const r = rows.find((x) => x.name === p.name && x.pack_size === p.pack);
    if (r) assert.equal(r.mrp, p.mrp, `${p.name} ${p.pack}`);
  }
  assert.equal(rows.find((x) => x.name === 'Deltaflow' && x.pack_size === '100 ml').mrp, 265);
  assert.equal(rows.find((x) => x.name === 'Protex' && x.pack_size === '5 L').mrp, 10400);
});

test('co-owner: full owner access, but only the main owner makes or removes owners', async () => {
  const me = await call('GET', '/users/profile', null, { token: O });
  assert.equal(me.j.primary_owner ?? me.j.user?.primary_owner, true);
  const mk = await call('POST', '/admin/users', { name: 'Co Owner', email: 'co@test.local', phone: '9829011111', password: 'CoOwnerPass123', role: 'owner' }, { token: O });
  assert.equal(mk.s, 201, JSON.stringify(mk.j));
  const C = (await call('POST', '/users/login', { email: 'co@test.local', password: 'CoOwnerPass123' })).j?.token;
  assert.ok(C);
  const cme = await call('GET', '/users/profile', null, { token: C });
  assert.equal(cme.j.primary_owner ?? cme.j.user?.primary_owner, false);
  assert.equal((await call('GET', '/admin/users', null, { token: C })).s, 200, 'co-owner sees users');
  const staff = await call('POST', '/admin/users', { name: 'Tech Person', email: 'tech@test.local', phone: '9829022222', password: 'TechPass12345', role: 'technician' }, { token: C });
  assert.equal(staff.s, 201, 'co-owner can add staff');
  assert.equal((await call('POST', '/admin/users', { name: 'Another Owner', email: 'o2@test.local', phone: '9829033333', password: 'OwnerPass12345', role: 'owner' }, { token: C })).s, 403);
  assert.equal((await call('PATCH', `/admin/users/${staff.j.id}`, { role: 'owner' }, { token: C })).s, 403);
  const mainId = me.j.id ?? me.j.user?.id;
  assert.equal((await call('PATCH', `/admin/users/${mainId}`, { isActive: false }, { token: C })).s, 403, 'co-owner cannot touch the main owner');
  assert.equal((await call('PATCH', `/admin/users/${mk.j.id}`, { role: 'manager' }, { token: O })).s, 200, 'main owner removes co-owner');
});

test('base catalogue agrees with the Envu catalogue on names and active ingredients', async () => {
  const { PRODUCT_SEED } = await import('../src/data/productSeed.js');
  const envu = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/envuCatalogue.json'), 'utf8'));
  const seeded = new Map(PRODUCT_SEED.filter((p) => p.brand === 'Envu').map((p) => [p.name, p]));
  for (const p of envu.products) {
    if (p.rename_from) assert.ok(!seeded.has(p.rename_from), `${p.rename_from} is now ${p.name}`);
    if (seeded.has(p.name)) assert.equal(seeded.get(p.name).technical, p.technical, `${p.name} active ingredient`);
  }
  assert.equal(seeded.get('Maxforce Fusion').technical, 'Imidacloprid 2.15% Gel');
  assert.ok(PRODUCT_SEED.every((p) => p.brand !== 'Envu' || p.name !== 'Quick Bayt' || p.packSize !== 'Pack'));
});
