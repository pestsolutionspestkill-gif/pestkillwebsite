// Two-way sync API used by the PestKill Super app. Starts the real server on an in-memory database.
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
const sync = (method, p, body) => call(method, p, body, { key: KEY });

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

test('sync API is hidden without the right key', async () => {
  assert.equal((await call('GET', '/sync/changes')).s, 404);
  assert.equal((await call('GET', '/sync/changes', null, { key: 'w'.repeat(40) })).s, 404);
  assert.equal((await sync('GET', '/sync/status')).s, 200);
});

test('website invoice changes and deletions reach the app', async () => {
  const first = await sync('GET', '/sync/changes');
  const r = await call('POST', '/invoices', { customerName: 'Sync Customer', customerPhone: '9829077777', gstRate: 18,
    items: [{ description: 'Termite treatment', qty: 2, rate: 500 }] }, { token: O });
  assert.equal(r.s, 201);
  let ch = await sync('GET', `/sync/changes?since=${encodeURIComponent(first.j.now)}`);
  const inv = ch.j.invoices.find((x) => x.id === r.j.id);
  assert.ok(inv && inv.updated_at && Array.isArray(inv.items) && inv.items[0].amount === 1000 && inv.total === 1180);

  await call('PATCH', `/invoices/${r.j.id}`, { status: 'paid' }, { token: O });
  ch = await sync('GET', `/sync/changes?since=${encodeURIComponent(first.j.now)}`);
  assert.equal(ch.j.invoices.find((x) => x.id === r.j.id).status, 'paid');

  assert.equal((await call('DELETE', `/invoices/${r.j.id}`, null, { token: O })).s, 200);
  ch = await sync('GET', `/sync/changes?since=${encodeURIComponent(first.j.now)}`);
  assert.ok(ch.j.deletions.some((d) => d.entity === 'invoices' && d.row_id === r.j.id));
});

test('app invoices are created, updated and deleted on the website', async () => {
  const row = { app_id: 'app-inv-1', number: 'PK/INV/2026-27/00001', customer_name: 'App Customer', customer_phone: '+919829066666',
    items: [{ description: 'Cockroach gel', unit: 'job', qty: 1, rate: 1200, amount: 1200 }], subtotal: 1200, gst_rate: 18, gst_amount: 216,
    total: 1416, status: 'unpaid', issued_on: '2026-12-10' };
  let r = await sync('POST', '/sync/push', { entity: 'invoices', rows: [row] });
  assert.equal(r.s, 200);
  const res = r.j.results[0];
  assert.ok(res.ok && res.id && res.number === 'PK/INV/2026-27/00001', JSON.stringify(r.j));
  // shows up in the owner's website list
  const list = await call('GET', '/invoices?q=App%20Customer', null, { token: O });
  assert.ok(JSON.stringify(list.j).includes('PK/INV/2026-27/00001'));
  // update by app_id
  r = await sync('POST', '/sync/push', { entity: 'invoices', rows: [{ ...row, status: 'paid' }] });
  assert.equal(r.j.results[0].id, res.id);
  const one = await call('GET', `/invoices/${res.id}`, null, { token: O });
  assert.equal(one.j.status, 'paid');
  assert.ok(one.j.paid_at);
  // the website's own numbering is not disturbed by app numbers
  const own = await call('POST', '/invoices', { customerName: 'Next Customer', customerPhone: '9829099999', gstRate: 18, items: [{ description: 'Service', qty: 1, rate: 100 }] }, { token: O });
  assert.equal(own.s, 201, JSON.stringify(own.j));
  assert.match(own.j.number, /^PK-INV-\d{4}-\d+$/);
  // delete
  r = await sync('POST', '/sync/delete', { entity: 'invoices', ids: [res.id] });
  assert.deepEqual(r.j.deleted, [res.id]);
  assert.equal((await call('GET', `/invoices/${res.id}`, null, { token: O })).s, 404);
});

test('leads and complaints sync both ways', async () => {
  const first = await sync('GET', '/sync/changes');
  await call('POST', '/leads', { type: 'contact', name: 'Lead Person', phone: '9829055555', message: 'Need termite treatment for my house please' });
  let ch = await sync('GET', `/sync/changes?since=${encodeURIComponent(first.j.now)}`);
  const lead = ch.j.leads.find((l) => l.name === 'Lead Person');
  assert.ok(lead && lead.ref);

  let r = await sync('POST', '/sync/push', { entity: 'leads', rows: [{ id: lead.id, app_id: 'app-lead-1', name: 'Lead Person', phone: '9829055555', status: 'contacted', type: 'contact' }] });
  assert.ok(r.j.results[0].ok);
  r = await sync('POST', '/sync/push', { entity: 'leads', rows: [{ app_id: 'app-lead-2', name: 'From App', phone: '9829044444', status: 'new', service: 'Cockroach Control' }] });
  assert.ok(r.j.results[0].ok && r.j.results[0].number.startsWith('PK'));

  r = await sync('POST', '/sync/push', { entity: 'complaints', rows: [{ app_id: 'app-cmp-1', subject: 'Pests came back', description: 'Cockroaches again in kitchen', status: 'pending', customer_phone: '9829011111' }] });
  assert.ok(r.j.results[0].ok);
  const cmp = r.j.results[0].id;
  r = await sync('POST', '/sync/push', { entity: 'complaints', rows: [{ app_id: 'app-cmp-1', subject: 'Pests came back', description: 'Cockroaches again in kitchen', status: 'resolved', response: 'Revisit done' }] });
  assert.equal(r.j.results[0].id, cmp);
  ch = await sync('GET', `/sync/changes?since=${encodeURIComponent(first.j.now)}`);
  assert.equal(ch.j.complaints.find((c) => c.id === cmp).status, 'resolved');
  assert.ok(ch.j.leads.some((l) => l.app_id === 'app-lead-2'));
});

test('AI relay answers or says it is not configured (never hangs)', async () => {
  const r = await sync('POST', '/sync/ai', { system: 'Be brief.', messages: [{ role: 'user', content: 'Hello' }] });
  assert.ok([200, 503].includes(r.s), JSON.stringify(r.j));
  if (r.s === 503) assert.equal(r.j.code, 'AI_NOT_CONFIGURED');
});
