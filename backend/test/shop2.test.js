// Envu catalogue, brochure dose records, reviews and questions. Starts the real server on an in-memory database.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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



const find = async (q, name) => (await call('GET', `/products?q=${encodeURIComponent(q)}`)).j.products.filter((p) => p.name === name);

test('Envu catalogue: renamed, corrected and new packs', async () => {
  const agenda = await find('Agenda', 'Agenda EC');
  assert.deepEqual(agenda.map((p) => p.pack_size).sort(), ['10 L', '100 ml', '5 L', '500 ml']);
  assert.ok(agenda.every((p) => p.technical === 'Fipronil 2.92% EC'));
  assert.equal((await find('Agenda', 'Agenda 25 EC')).length, 0);
  assert.deepEqual((await find('Quick Bayt', 'Quick Bayt')).map((p) => p.pack_size).sort(), ['2 kg', '50 g']);
  assert.deepEqual((await find('Kingfog', 'Kingfog ULV')).map((p) => p.pack_size), ['1 L']);
  const fusion = await find('Maxforce Fusion', 'Maxforce Fusion');
  assert.equal(fusion[0].technical, 'Imidacloprid 2.15% Gel');
});

test('dose calculator has brochure records, chemical-wise copies and new activities', async () => {
  const acts = (await call('GET', '/doses/activities')).j.map((a) => a.key);
  for (const k of ['spot_bait', 'fogging']) assert.ok(acts.includes(k), k);
  const pre = (await call('GET', '/doses/calculator?activity=termite_pre')).j.records;
  const premise = pre.find((r) => r.product.name === 'Premise SC');
  assert.equal(premise.product_per_litre, 2.1); // Premise label (Owner chose label doses, Dec 2026)
  assert.equal(premise.rate_horizontal, 5);
  assert.doesNotMatch(premise.source_note, /PestKill standard dose/);
  const durmet = pre.find((r) => r.product.name === 'Durmet TC');
  assert.ok(durmet && durmet.product_per_litre === 50); // Chlorpyriphos 20% EC: label / IS 6313 (1% a.i.)
  const heraban = pre.find((r) => r.product.name === 'Heraban-TC');
  assert.ok(heraban && heraban.product_per_litre === 50 && /Heranba/.test(heraban.source_note));
  const spray = (await call('GET', '/doses/calculator?activity=general')).j.records;
  assert.equal(spray.find((r) => r.product.name === 'Control X').product_per_litre, 20); // Heranba brochure
  assert.ok(!spray.some((r) => /PestKill standard dose/.test(r.source_note || '')));
  const gel = (await call('GET', '/doses/calculator?activity=spot_bait')).j.records.find((r) => r.product.name === 'Maxforce Forte');
  assert.equal(gel.amount_per_sqm, 0.3);
  const fog = (await call('GET', '/doses/calculator?activity=fogging')).j.records.filter((r) => r.product.name === 'Kingfog ULV');
  assert.equal(fog.length, 2);
  const mosquil = (await call('GET', '/doses/calculator?activity=cockroach')).j.records.find((r) => r.product.name === 'Mosquil');
  assert.equal(mosquil.rate_horizontal, 0.05);
});

test('reviews and questions', async () => {
  const mk = await call('POST', '/admin/users', { name: 'Ravi Sharma', email: 'ravi@test.local', phone: '9829044444', password: 'RaviPass12345', role: 'client' }, { token: O });
  assert.equal(mk.s, 201, JSON.stringify(mk.j));
  const C = (await call('POST', '/users/login', { email: 'ravi@test.local', password: 'RaviPass12345' })).j?.token;
  assert.ok(C);
  const [prem] = await find('Premise', 'Premise SC');
  assert.equal((await call('POST', `/product-reviews/${prem.id}`, { rating: 5, title: 'Great' })).s, 401);
  assert.equal((await call('POST', `/product-reviews/${prem.id}`, { rating: 7 }, { token: C })).s, 400);
  assert.equal((await call('POST', `/product-reviews/${prem.id}`, { rating: 5, title: 'Great', body: 'Termites gone' }, { token: C })).s, 201);
  assert.equal((await call('POST', `/product-reviews/${prem.id}`, { rating: 4 }, { token: C })).s, 200);
  const packs = await find('Premise', 'Premise SC');
  const other = packs.find((p) => p.id !== prem.id);
  const d = (await call('GET', `/product-reviews/${other.id}`)).j;
  assert.equal(d.summary.count, 1);
  assert.equal(d.summary.avg, 4);
  assert.equal(d.reviews[0].author_name, 'Ravi S.');
  assert.equal(other.rating_avg, 4);
  const q = await call('POST', `/product-reviews/${prem.id}/questions`, { question: 'Safe for kids?' }, { token: C });
  assert.equal(q.s, 201);
  assert.equal((await call('POST', `/product-reviews/questions/${q.j.id}/answer`, { answer: 'x' }, { token: C })).s, 403);
  assert.equal((await call('POST', `/product-reviews/questions/${q.j.id}/answer`, { answer: 'Yes, once dry.' }, { token: O })).s, 200);
  const d2 = (await call('GET', `/product-reviews/${prem.id}`)).j;
  assert.equal(d2.questions[0].answer, 'Yes, once dry.');
  const rid = d2.reviews[0].id;
  assert.equal((await call('POST', `/product-reviews/reviews/${rid}/moderate`, { hidden: true }, { token: O })).s, 400);
  assert.equal((await call('POST', `/product-reviews/reviews/${rid}/moderate`, { hidden: true, reason: 'abuse' }, { token: O })).s, 200);
  assert.equal((await call('GET', `/product-reviews/${prem.id}`)).j.summary.count, 0);
  assert.ok((await call('GET', '/product-reviews/manage/all', null, { token: O })).j.reviews.length >= 1);
});
