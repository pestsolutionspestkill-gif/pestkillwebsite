// PestKill AI (website chat) on Google's free Gemini API. The real server talks to a local stand-in
// for generativelanguage.googleapis.com, so the request format, privacy limits, fallbacks and error
// handling are checked without calling Google or using its free quota.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 6260 + Math.floor(Math.random() * 300);
const B = `http://127.0.0.1:${PORT}/api`;
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const MAIN = '/v1beta/models/gemma-4-26b-a4b-it:generateContent';
const BACKUP = '/v1beta/models/gemini-flash-lite-latest:generateContent';

let scenario = 'ok';
const seen = [];
const fake = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const b = JSON.parse(body || '{}');
    seen.push({ path: req.url, headers: req.headers, body: b });
    const send = (status, json) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(json)); };
    const main = req.url.includes('gemma');
    if (scenario === 'nosystem' && b.systemInstruction) return send(400, { error: { code: 400, message: 'Developer instruction is not enabled for models/gemma-4-26b-a4b-it', status: 'INVALID_ARGUMENT' } });
    if (scenario === 'busy-all' || (scenario === 'busy-main' && main)) return send(503, { error: { code: 503, message: 'This model is currently experiencing high demand.', status: 'UNAVAILABLE' } });
    if (scenario === 'quota-main' && main) return send(429, { error: { code: 429, message: 'You exceeded your current quota.', status: 'RESOURCE_EXHAUSTED' } });
    if (scenario === 'rate') return send(429, { error: { code: 429, message: 'Resource has been exhausted (e.g. check quota).', status: 'RESOURCE_EXHAUSTED' } });
    if (scenario === 'badkey') return send(400, { error: { code: 400, message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT' } });
    if (scenario === 'safety') return send(200, { candidates: [{ finishReason: 'SAFETY', content: { parts: [] } }] });
    return send(200, {
      candidates: [{ finishReason: 'STOP', content: { role: 'model', parts: [{ text: 'thinking…', thought: true }, { text: 'A 2BHK costs ₹1,500 plus GST [S2]. Book at /book' }] } }],
      usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 30 }, modelVersion: main ? 'gemma-4-26b-a4b-it' : 'gemini-flash-lite-latest',
    });
  });
});
const last = () => seen[seen.length - 1];
const allText = (r) => JSON.stringify(r.body.contents) + JSON.stringify(r.body.systemInstruction || '');

let server;
let log = '';
const call = async (method, p, body, token, headers = {}) => {
  const r = await fetch(B + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  let j = null;
  try { j = await r.json(); } catch { /* empty */ }
  return { s: r.status, j };
};
const owner = async () => (await call('POST', '/users/login', { email: 'owner@ai.test', password: 'OwnerPass123' })).j.token;
const signUp = async (name, email) => {
  const phone = `98290${String(Math.floor(Math.random() * 90000) + 10000)}`;
  const start = await call('POST', '/users/register/start', { name, email, phone, password: 'Passw0rd!x' });
  const token = (await call('POST', '/users/register', { name, email, phone, password: 'Passw0rd!x', otp: start.j.devCode })).j.token;
  return { token, phone };
};

before(async () => {
  await new Promise((r) => fake.listen(0, '127.0.0.1', r));
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), PGLITE_DIR: 'memory://', DATABASE_URL: '', RENDER: '', SITE_URL: '', NODE_ENV: 'test', JWT_SECRET: 'g'.repeat(40),
      OWNER_NAME: 'AI Owner', OWNER_EMAIL: 'owner@ai.test', OWNER_PASSWORD: 'OwnerPass123', GMAIL_USER: '', GMAIL_APP_PASSWORD: '', SMTP_USER: '', SMTP_PASS: '', EMAIL_OTP: 'on', RATE_LIMITS: 'off',
      GEMINI_API_KEY: 'test-google-key', GOOGLE_AI_BASE_URL: `http://127.0.0.1:${fake.address().port}`, GOOGLE_AI_MODEL: '', GOOGLE_AI_FALLBACK_MODEL: '', GOOGLE_AI_THINKING: '' },
  });
  server.stdout.on('data', (d) => { log += d; });
  server.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 120; i += 1) {
    try { if ((await fetch(`${B}/health`)).ok) return; } catch { /* starting */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`server did not start:\n${log}`);
});
after(() => { server?.kill(); fake.close(); });

test('AI chat: request format, verified sources with site prices, thoughts hidden, sources cited', async () => {
  assert.deepEqual((await call('GET', '/ai/status')).j, { configured: true, model: 'gemma-4-26b-a4b-it' });
  scenario = 'ok';
  const r = await call('POST', '/ai/chat', { message: '2BHK cockroach price?', page: '/cockroach-control' });
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.equal(r.j.message.content, 'A 2BHK costs ₹1,500 plus GST [S2]. Book at /book', 'thought parts are not shown');
  assert.deepEqual(r.j.message.sources.map((s) => [s.ref, s.url]), [['S2', '/services']]);
  assert.ok(r.j.conversationKey && r.j.conversationId, 'visitors get a private conversation key');
  const req = last();
  assert.equal(req.path, MAIN);
  assert.equal(req.headers['x-goog-api-key'], 'test-google-key');
  assert.deepEqual(req.body.generationConfig.thinkingConfig, { thinkingLevel: 'minimal' });
  assert.match(req.body.systemInstruction.parts[0].text, /never state a pesticide dose/i);
  const text = req.body.contents.at(-1).parts[0].text;
  assert.match(text, /2BHK ₹1,500/, 'official prices are a source');
  assert.match(text, /page="\/cockroach-control"/);
  assert.match(text, /Question: 2BHK cockroach price\?/);
});

test('AI chat: product prices are the shop prices', async () => {
  scenario = 'ok';
  await call('POST', '/ai/chat', { message: 'Premise SC imidacloprid price' });
  const text = last().body.contents.at(-1).parts[0].text;
  assert.match(text, /Envu Premise SC/);
  assert.match(text, /250 ml: MRP ₹1,245/, 'a checked MRP is shown as in the shop');
  assert.match(text, /price on request/, 'unchecked packs stay on request');
});

test('AI chat: conversations continue only with their key; history is sent; feedback works', async () => {
  scenario = 'ok';
  const a = await call('POST', '/ai/chat', { message: 'termite rate?' });
  const { conversationId: id, conversationKey: key } = a.j;
  assert.equal((await call('POST', '/ai/chat', { message: 'and piping?', conversationId: id })).s, 404, 'no key, no access');
  assert.equal((await call('POST', '/ai/chat', { message: 'and piping?', conversationId: id }, null, { 'x-ai-key': 'x'.repeat(48) })).s, 404, 'wrong key');
  const b = await call('POST', '/ai/chat', { message: 'and piping?', conversationId: id }, null, { 'x-ai-key': key });
  assert.equal(b.s, 200);
  assert.equal(b.j.conversationId, id);
  const contents = last().body.contents;
  assert.equal(contents.length, 3, 'earlier question and answer are included');
  assert.equal(contents[0].parts[0].text, 'termite rate?');
  assert.equal(contents[1].role, 'model');
  assert.equal((await call('POST', `/ai/messages/${b.j.message.id}/feedback`, { helpful: true })).s, 404, 'feedback needs the key');
  assert.equal((await call('POST', `/ai/messages/${b.j.message.id}/feedback`, { helpful: true }, null, { 'x-ai-key': key })).s, 200);
});

test('AI chat: photos go as inline data; personal details never leave the server', async () => {
  scenario = 'ok';
  const { token, phone } = await signUp('Sunita Kumari', 'sunita.ai@example.com');
  await call('POST', '/leads', { type: 'inspection', name: 'Sunita Kumari', phone, service: 'Termite Control', address: '22 Gopalpura Bypass', city: 'Jaipur' }, token);
  const r = await call('POST', '/ai/chat', { image: PNG, message: `near my bed, call me on +91 ${phone.slice(0, 5)} ${phone.slice(5)} or mail sunita.ai@example.com` }, token);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  const parts = last().body.contents.at(-1).parts;
  assert.equal(parts[0].inline_data.mime_type, 'image/png');
  assert.match(parts[1].text, /mode="identify"/);
  assert.match(parts[1].text, /\[phone\].*\[email\]/);
  const sent = allText(last());
  for (const secret of ['Sunita', 'Gopalpura', phone, phone.slice(5), 'sunita.ai@example.com']) assert.ok(!sent.includes(secret), `${secret} not sent to Google`);
  assert.equal((await call('POST', '/ai/chat', { message: '' })).s, 400, 'empty question');
  assert.equal((await call('POST', '/ai/chat', { image: 'data:text/plain;base64,aGVsbG8=' })).s, 400, 'only photos');
});

test('AI chat: busy or over-quota main model hands over to the backup model', async () => {
  scenario = 'busy-main';
  let n = seen.length;
  let r = await call('POST', '/ai/chat', { message: 'hello' });
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.deepEqual(seen.slice(n).map((x) => x.path), [MAIN, MAIN, BACKUP], 'one retry, then the backup');
  assert.equal(seen.at(-1).body.generationConfig.thinkingConfig, undefined, 'no thinking setting for the Gemini backup');
  scenario = 'quota-main';
  n = seen.length;
  r = await call('POST', '/ai/chat', { message: 'hello' });
  assert.equal(r.s, 200);
  assert.deepEqual(seen.slice(n).map((x) => x.path), [MAIN, BACKUP], 'a quota error skips the retry');
  scenario = 'busy-all';
  r = await call('POST', '/ai/chat', { message: 'hello again' });
  assert.deepEqual([r.s, r.j.code], [503, 'AI_BUSY']);
  scenario = 'ok';
});

test('AI chat: rules move into the first turn when needed; quota, bad key and safety blocks are handled', async () => {
  scenario = 'nosystem';
  let r = await call('POST', '/ai/chat', { message: 'hello' });
  assert.equal(r.s, 200, JSON.stringify(r.j));
  assert.equal(last().body.systemInstruction, undefined);
  assert.match(last().body.contents[0].parts[0].text, /never state a pesticide dose/i);
  scenario = 'rate';
  r = await call('POST', '/ai/chat', { message: 'hello' });
  assert.deepEqual([r.s, r.j.code], [429, 'AI_RATE_LIMIT']);
  scenario = 'badkey';
  r = await call('POST', '/ai/chat', { message: 'hello' });
  assert.deepEqual([r.s, r.j.code], [503, 'AI_AUTH']);
  assert.doesNotMatch(JSON.stringify(r.j), /test-google-key/);
  scenario = 'safety';
  r = await call('POST', '/ai/chat', { message: 'hello' });
  assert.equal(r.j.message.refused, true);
  assert.match(r.j.message.content, /can’t help with that/);
  scenario = 'ok';
});

test('AI admin: owner-only connection test and overview; key paste mistakes are cleaned', async () => {
  const O = await owner();
  scenario = 'ok';
  let r = await call('POST', '/ai/admin/test', null, O);
  assert.equal(r.j.ok, true, JSON.stringify(r.j));
  scenario = 'badkey';
  r = await call('POST', '/ai/admin/test', null, O);
  assert.deepEqual([r.j.ok, r.j.code], [false, 'AI_AUTH']);
  assert.match(r.j.detail, /HTTP 400: API key not valid/);
  assert.doesNotMatch(JSON.stringify(r.j), /test-google-key/);
  scenario = 'ok';
  const ov = (await call('GET', '/ai/admin/overview', null, O)).j;
  assert.ok(ov.totals.calls > 0);
  assert.ok(ov.errors.some((e) => /AI_AUTH HTTP 400/.test(e.error)), 'the reason is kept for the owner');
  assert.ok(ov.recent.some((x) => x.question === 'termite rate?'));
  assert.doesNotMatch(JSON.stringify(ov), /test-google-key/);
  const { token } = await signUp('Kavya Rathore', 'kavya.ai@example.com');
  assert.equal((await call('POST', '/ai/admin/test', null, token)).s, 403, 'owner only');
  assert.equal((await call('GET', '/ai/admin/overview', null, token)).s, 403);
  assert.equal((await call('POST', '/ai/admin/test')).s, 401);

  const { geminiKey } = await import('../src/ai/provider.js');
  const saved = process.env.GEMINI_API_KEY;
  const k = `AIza${'Q'.repeat(35)}`;
  for (const v of [k, ` ${k} `, `"${k}"`, `process.env.GEMINI_API_KEY = "${k}";`, `GEMINI_API_KEY=${k}`]) {
    process.env.GEMINI_API_KEY = v;
    assert.equal(geminiKey(), k, `cleaned: ${v.slice(0, 20)}`);
  }
  process.env.GEMINI_API_KEY = saved;
});
