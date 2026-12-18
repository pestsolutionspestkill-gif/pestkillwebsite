// PestKill AI: the website chat assistant.
//   GET    /api/ai/status                      is AI on?
//   POST   /api/ai/chat                        ask (text + optional photo); continues a conversation.
//                                              With { stream: true } the answer arrives as server-sent events.
//   POST   /api/ai/messages/:id/feedback       helpful / not helpful
// Owner only:
//   GET    /api/ai/admin/overview              usage, errors and feedback (30 days)
//   POST   /api/ai/admin/test                  one tiny call to check the key and model
//   GET    /api/ai/admin/settings              on/off switch, daily limits, how long chats are kept
//   PUT    /api/ai/admin/settings
//   GET    /api/ai/admin/notes                 notes the assistant answers from (offers, timings, policies)
//   POST   /api/ai/admin/notes,  PUT/DELETE /api/ai/admin/notes/:id
//   GET    /api/ai/admin/conversations         recent chats (filter: not helpful, search)
//   GET    /api/ai/admin/conversations/:id     one transcript;  DELETE removes it
import crypto from 'node:crypto';
import express from 'express';
import db, { audit } from '../db.js';
import { optionalAuth, ownerOnly, ah, rateLimit } from '../middleware/rbac.js';
import { str, intId, ValidationError } from '../utils/validate.js';
import { readDataUrl } from '../utils/files.js';
import { aiConfig, complete, AiUnavailableError, keyHint } from '../ai/provider.js';
import { search, coreSources, invalidateKnowledge } from '../ai/knowledge.js';
import { SYSTEM_PROMPT, formatSources } from '../ai/prompt.js';
import { syncKey } from './syncRoutes.js';

const router = express.Router();
const chatLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 30 });

/* Settings ------------------------------------------------------------------------------------ */

const SETTINGS_KEY = 'ai_settings';
const ENV_LIMITS = { visitor: Number(process.env.AI_DAILY_LIMIT_VISITOR) || 40, user: Number(process.env.AI_DAILY_LIMIT_USER) || 100, staff: Number(process.env.AI_DAILY_LIMIT_STAFF) || 300 };
const DEFAULT_RETENTION_DAYS = 180;

/** Owner settings (stored in app_settings), with defaults from the environment. */
export const aiSettings = async () => {
  let v = {};
  try { v = JSON.parse((await db.get('SELECT value FROM app_settings WHERE key = ?', SETTINGS_KEY))?.value || '{}'); } catch { v = {}; }
  const lim = (k) => (Number.isInteger(v.limits?.[k]) ? v.limits[k] : ENV_LIMITS[k]);
  return {
    enabled: v.enabled !== false,
    limits: { visitor: lim('visitor'), user: lim('user'), staff: lim('staff') },
    retentionDays: Number.isInteger(v.retentionDays) ? v.retentionDays : DEFAULT_RETENTION_DAYS,
  };
};

const readLimit = (v, field) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 5000) throw new ValidationError(`${field} must be a whole number from 0 to 5000.`);
  return n;
};

/* Helpers ------------------------------------------------------------------------------------- */

// Sources the answer actually cites, in [S1] or grouped [S1, S3] form.
const citedIn = (text, cited) => {
  const refs = new Set([...String(text).matchAll(/\[(S\d+(?:\s*,\s*S\d+)*)\]/g)].flatMap((m) => m[1].split(/\s*,\s*/)));
  return cited.filter((c) => refs.has(c.ref));
};
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 32);
const clientKey = (req) => (req.appServer ? APP_CLIENT_KEY : req.user ? `u:${req.user.id}` : `ip:${hash(req.ip)}`);

// The PestKill Super app server asks on behalf of all its signed-in users (photo checks and general questions), so
// it proves itself with the sync key and is not held to one visitor's limits: every app user comes from that one
// server address. The app applies its own per-user limits.
const APP_CLIENT_KEY = 'pestkill-super-app';
const markAppServer = (req, _res, next) => {
  const key = syncKey();
  const given = String(req.get('x-sync-key') || '');
  req.appServer = Boolean(key && given.length === key.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key)));
  next();
};
const chatLimit = (req, res, next) => (req.appServer ? next() : chatLimiter(req, res, next));
// Phone numbers and email addresses typed into the chat are not sent to the AI service.
const redact = (s) => String(s || '')
  .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
  .replace(/(?:\+?91[\s-]?)?(?<!\d)[6-9]\d{4}[\s-]?\d{5}(?!\d)/g, '[phone]');

router.get('/status', ah(async (_req, res) => {
  const cfg = aiConfig();
  const on = cfg.configured && (await aiSettings()).enabled;
  res.json({ configured: on, model: on ? cfg.model : null });
}));

/** Conversation access: the signed-in owner of it, or a visitor presenting the conversation's key. */
const loadConversation = async (req, id) => {
  const c = await db.get('SELECT * FROM ai_conversations WHERE id = ?', id);
  if (!c) return null;
  if (c.user_id) return req.user && req.user.id === c.user_id ? c : null;
  const key = String(req.get('x-ai-key') || '');
  return key && c.anon_key && key.length === c.anon_key.length && crypto.timingSafeEqual(Buffer.from(key), Buffer.from(c.anon_key)) ? c : null;
};

/* Chat ---------------------------------------------------------------------------------------- */

router.post('/chat', markAppServer, chatLimit, optionalAuth, ah(async (req, res) => {
  const b = req.body || {};
  const message = str(b.message, { field: 'Message', max: 2000 }) || '';
  const image = b.image ? readDataUrl(b.image, { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 4 * 1024 * 1024, label: 'photo' }) : null;
  if (!message && !image) throw new ValidationError('Type a question or add a photo.');
  const mode = image ? 'identify' : 'assistant';
  const page = str(b.page, { field: 'Page', max: 200 });
  const settings = await aiSettings();
  if (!settings.enabled) return res.status(503).json({ error: 'PestKill AI is switched off right now. Please call or WhatsApp us on +91 6375338302.', code: 'AI_DISABLED' });

  // Daily cap per person / connection.
  const key = clientKey(req);
  const tier = !req.user ? 'visitor' : req.user.role === 'client' ? 'user' : 'staff';
  const used = (await db.get("SELECT COUNT(*)::int n FROM ai_usage WHERE client_key = ? AND created_at >= NOW() - interval '1 day'", key)).n;
  if (!req.appServer && used >= settings.limits[tier]) return res.status(429).json({ error: 'Daily PestKill AI limit reached. Please try again tomorrow, or call us on +91 6375338302.', code: 'AI_DAILY_LIMIT' });

  // Conversation: continue an existing one, or start a new one.
  let convo = null;
  if (b.conversationId) {
    convo = await loadConversation(req, intId(b.conversationId));
    if (!convo) return res.status(404).json({ error: 'Conversation not found. Start a new chat.', code: 'AI_CONVERSATION' });
  }
  const history = convo ? (await db.all('SELECT role, content FROM ai_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 10', convo.id)).reverse() : [];

  // Verified sources for this question (plus the page the person is on).
  const query = [message, page, history.filter((h) => h.role === 'user').slice(-1)[0]?.content, mode === 'identify' ? 'pest identification termite cockroach bed bug ant rodent mosquito' : ''].filter(Boolean).join(' ');
  const core = await coreSources();
  const coreIds = new Set(core.map((s) => s.id));
  const sources = [...core, ...(await search(query, { k: 7 })).filter((s) => !coreIds.has(s.id))];

  const asked = redact(message);
  const text = [
    `<request mode="${mode}" role="${req.user?.role || 'visitor'}"${page ? ` page="${page.replace(/"/g, "'")}"` : ''}/>`,
    formatSources(sources),
    mode === 'identify' ? 'Identify the pest or evidence in the attached photo.' : '',
    asked ? `Question: ${asked}` : '',
  ].filter(Boolean).join('\n');
  const userContent = image
    ? [{ type: 'image', source: { type: 'base64', media_type: image.mime, data: image.data.toString('base64') } }, { type: 'text', text }]
    : text;
  const messages = [...history.map((h) => ({ role: h.role, content: h.role === 'user' ? redact(h.content) : h.content })), { role: 'user', content: userContent }];

  // Streaming: the answer is sent as it is written. Headers go out with the first piece of text,
  // so errors before that (busy, quota, key) still get a normal JSON reply.
  const stream = b.stream === true;
  const abort = new AbortController();
  res.on('close', () => { if (!res.writableEnded) abort.abort(); });
  const sse = (event, data) => {
    if (!res.headersSent) {
      res.status(200).set({ 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no', Connection: 'keep-alive' });
      res.flushHeaders();
    }
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    res.flush?.();
  };

  const started = Date.now();
  let out;
  try {
    out = await complete({ system: SYSTEM_PROMPT, messages, maxTokens: 2048, signal: abort.signal, ...(stream ? { onDelta: (t) => sse('delta', { t }) } : {}) });
  } catch (e) {
    await db.run('INSERT INTO ai_usage (user_id, client_key, mode, ok, error, latency_ms) VALUES (?, ?, ?, 0, ?, ?)', req.user?.id ?? null, key, mode, [e.code, e.detail].filter(Boolean).join(' ').slice(0, 300) || String(e.message).slice(0, 120), Date.now() - started);
    if (abort.signal.aborted) return res.end();
    if (e instanceof AiUnavailableError) return res.status(e.status).json({ error: e.message, code: e.code });
    throw e;
  }
  await db.run('INSERT INTO ai_usage (user_id, client_key, mode, model, input_tokens, output_tokens, cache_read_tokens, latency_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    req.user?.id ?? null, key, mode, out.model, out.usage.input, out.usage.output, out.usage.cacheRead, Date.now() - started);

  let anonKey = null;
  if (!convo) {
    anonKey = req.user ? null : crypto.randomBytes(24).toString('hex');
    convo = await db.get('INSERT INTO ai_conversations (user_id, anon_key, mode, title) VALUES (?, ?, ?, ?) RETURNING *',
      req.user?.id ?? null, anonKey, mode, (asked || 'Photo identification').slice(0, 80));
  }
  // Stored history keeps the question text only (photos are not stored).
  await db.run('INSERT INTO ai_messages (conversation_id, role, content, had_image) VALUES (?, ?, ?, ?)', convo.id, 'user', asked || '(photo for identification)', image ? 1 : 0);
  const cited = sources.map((s, i) => ({ ref: `S${i + 1}`, title: s.title, url: s.url, kind: s.kind }));
  const reply = await db.get('INSERT INTO ai_messages (conversation_id, role, content, sources, model) VALUES (?, ?, ?, ?, ?) RETURNING id',
    convo.id, 'assistant', out.text, JSON.stringify(cited), out.model);
  await db.run('UPDATE ai_conversations SET updated_at = NOW() WHERE id = ?', convo.id);

  const result = {
    conversationId: convo.id, ...(anonKey ? { conversationKey: anonKey } : {}),
    message: { id: reply.id, role: 'assistant', content: out.text, sources: citedIn(out.text, cited), refused: out.refused, truncated: out.truncated },
  };
  if (!stream) return res.json(result);
  if (res.writableEnded || abort.signal.aborted) return undefined;
  sse('done', result);
  return res.end();
}));

router.post('/messages/:id/feedback', optionalAuth, ah(async (req, res) => {
  const m = await db.get("SELECT id, conversation_id FROM ai_messages WHERE id = ? AND role = 'assistant'", intId(req.params.id));
  if (!m || !await loadConversation(req, m.conversation_id)) return res.status(404).json({ error: 'Message not found.' });
  const rating = req.body?.helpful === true ? 1 : req.body?.helpful === false ? -1 : null;
  if (rating == null) throw new ValidationError('Say whether the answer was helpful.');
  const note = str(req.body?.note, { field: 'Note', max: 500 });
  await db.run(`INSERT INTO ai_feedback (message_id, user_id, rating, note) VALUES (?, ?, ?, ?)
    ON CONFLICT (message_id) DO UPDATE SET rating = EXCLUDED.rating, note = EXCLUDED.note`, m.id, req.user?.id ?? null, rating, note);
  res.json({ ok: true });
}));

/* Owner: overview and connection test --------------------------------------------------------- */

router.get('/admin/overview', ownerOnly, ah(async (_req, res) => {
  const totals = await db.get(`SELECT COUNT(*)::int calls, COALESCE(SUM(CASE WHEN ok = 0 THEN 1 ELSE 0 END),0)::int errors,
    COALESCE(SUM(input_tokens),0)::bigint input_tokens, COALESCE(SUM(output_tokens),0)::bigint output_tokens,
    COALESCE(ROUND(AVG(CASE WHEN ok = 1 THEN latency_ms END)),0)::int avg_latency,
    COUNT(DISTINCT client_key)::int people FROM ai_usage WHERE created_at >= NOW() - interval '30 days'`);
  const errors = await db.all("SELECT error, COUNT(*)::int n FROM ai_usage WHERE ok = 0 AND created_at >= NOW() - interval '30 days' GROUP BY error ORDER BY n DESC LIMIT 10");
  // Answers per day for the last 14 days (Indian calendar days).
  const daily = await db.all(`SELECT to_char((created_at AT TIME ZONE 'utc' AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD') AS day,
      SUM(CASE WHEN ok = 1 THEN 1 ELSE 0 END)::int answers, SUM(CASE WHEN ok = 0 THEN 1 ELSE 0 END)::int errors
    FROM ai_usage WHERE created_at >= NOW() - interval '14 days' GROUP BY 1 ORDER BY 1`);
  const recent = await db.all(`SELECT a.conversation_id, q.content AS question, a.content AS answer, a.created_at, f.rating
    FROM ai_messages a
    JOIN LATERAL (SELECT content FROM ai_messages q WHERE q.conversation_id = a.conversation_id AND q.id < a.id AND q.role = 'user' ORDER BY q.id DESC LIMIT 1) q ON TRUE
    LEFT JOIN ai_feedback f ON f.message_id = a.id
    WHERE a.role = 'assistant' ORDER BY a.id DESC LIMIT 25`);
  const feedback = await db.get('SELECT COALESCE(SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END),0)::int up, COALESCE(SUM(CASE WHEN rating = -1 THEN 1 ELSE 0 END),0)::int down FROM ai_feedback');
  const cfg = aiConfig();
  const settings = await aiSettings();
  res.json({ config: { configured: cfg.configured, enabled: settings.enabled, model: cfg.model, fallbackModel: cfg.fallbackModel },
    totals: { ...totals, input_tokens: Number(totals.input_tokens), output_tokens: Number(totals.output_tokens) }, errors, daily, recent, feedback });
}));

// Owner: one tiny request to check the key and model, showing Google's own error if any.
router.post('/admin/test', ownerOnly, ah(async (req, res) => {
  const cfg = aiConfig();
  if (!cfg.configured) return res.json({ ok: false, code: 'AI_NOT_CONFIGURED', detail: 'No GEMINI_API_KEY is set on the server.' });
  const started = Date.now();
  try {
    const out = await complete({ system: 'Reply with the single word OK.', messages: [{ role: 'user', content: 'Connection test' }], maxTokens: 256 });
    audit(req, 'ai.test', 'ai', null, { ok: true });
    res.json({ ok: true, model: out.model, reply: out.text.slice(0, 80), latency_ms: Date.now() - started });
  } catch (e) {
    if (!(e instanceof AiUnavailableError)) throw e;
    const key = keyHint();
    res.json({ ok: false, model: cfg.model, code: e.code, message: e.message, detail: e.detail || null,
      ...(e.code === 'AI_AUTH' ? { key, hint: key.shortened
        ? 'The key on the server contains "…" or "...": a shortened key was copied. Paste the full key.'
        : `The server has a key of ${key.length} characters, starting "${key.start}" and ending "${key.end}". Compare it with the key in Google AI Studio; if it differs, paste the full key again as GEMINI_API_KEY and redeploy.` } : {}) });
  }
}));

/* Owner: settings ----------------------------------------------------------------------------- */

router.get('/admin/settings', ownerOnly, ah(async (_req, res) => res.json(await aiSettings())));

router.put('/admin/settings', ownerOnly, ah(async (req, res) => {
  const b = req.body || {};
  const before = await aiSettings();
  const next = {
    enabled: b.enabled === undefined ? before.enabled : Boolean(b.enabled),
    limits: {
      visitor: b.limits?.visitor === undefined ? before.limits.visitor : readLimit(b.limits.visitor, 'Visitor limit'),
      user: b.limits?.user === undefined ? before.limits.user : readLimit(b.limits.user, 'Customer limit'),
      staff: b.limits?.staff === undefined ? before.limits.staff : readLimit(b.limits.staff, 'Staff limit'),
    },
    retentionDays: b.retentionDays === undefined ? before.retentionDays : readLimit(b.retentionDays, 'Keep chats for'),
  };
  if (next.retentionDays < 7 || next.retentionDays > 730) throw new ValidationError('Keep chats for 7 to 730 days.');
  await db.run('INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', SETTINGS_KEY, JSON.stringify(next));
  audit(req, 'ai.settings', 'ai', null, { before, after: next });
  res.json(next);
}));

/* Owner: notes the assistant answers from ----------------------------------------------------- */

const readNote = (b) => ({
  title: str(b.title, { field: 'Title', min: 3, max: 120, required: true }),
  body: str(b.body, { field: 'Note', min: 10, max: 1500, required: true }),
  active: b.active === undefined ? 1 : (b.active ? 1 : 0),
});

router.get('/admin/notes', ownerOnly, ah(async (_req, res) => {
  res.json(await db.all('SELECT id, title, body, is_active, created_at, updated_at FROM ai_notes ORDER BY is_active DESC, updated_at DESC, id DESC'));
}));

router.post('/admin/notes', ownerOnly, ah(async (req, res) => {
  if ((await db.get('SELECT COUNT(*)::int n FROM ai_notes')).n >= 50) throw new ValidationError('Up to 50 notes. Delete old ones first.');
  const n = readNote(req.body || {});
  const row = await db.get('INSERT INTO ai_notes (title, body, is_active, created_by) VALUES (?, ?, ?, ?) RETURNING id, title, body, is_active, created_at, updated_at', n.title, n.body, n.active, req.user.id);
  invalidateKnowledge();
  audit(req, 'ai.note.create', 'ai_note', row.id, { title: row.title });
  res.status(201).json(row);
}));

router.put('/admin/notes/:id', ownerOnly, ah(async (req, res) => {
  const id = intId(req.params.id);
  const n = readNote(req.body || {});
  const row = await db.get('UPDATE ai_notes SET title = ?, body = ?, is_active = ?, updated_at = NOW() WHERE id = ? RETURNING id, title, body, is_active, created_at, updated_at', n.title, n.body, n.active, id);
  if (!row) return res.status(404).json({ error: 'Note not found.' });
  invalidateKnowledge();
  audit(req, 'ai.note.edit', 'ai_note', id, { title: row.title, active: row.is_active });
  res.json(row);
}));

router.delete('/admin/notes/:id', ownerOnly, ah(async (req, res) => {
  const id = intId(req.params.id);
  const row = await db.get('DELETE FROM ai_notes WHERE id = ? RETURNING title', id);
  if (!row) return res.status(404).json({ error: 'Note not found.' });
  invalidateKnowledge();
  audit(req, 'ai.note.delete', 'ai_note', id, { title: row.title });
  res.json({ message: 'Note deleted.' });
}));

/* Owner: conversations ------------------------------------------------------------------------ */

router.get('/admin/conversations', ownerOnly, ah(async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.rating === 'down') where.push('EXISTS (SELECT 1 FROM ai_messages m JOIN ai_feedback f ON f.message_id = m.id WHERE m.conversation_id = c.id AND f.rating = -1)');
  if (req.query.q) {
    where.push('EXISTS (SELECT 1 FROM ai_messages m WHERE m.conversation_id = c.id AND m.content ILIKE ?)');
    params.push(`%${String(req.query.q).slice(0, 80).replace(/[%_\\]/g, '\\$&')}%`);
  }
  res.json(await db.all(`SELECT c.id, c.title, c.mode, c.created_at, c.updated_at, u.name AS user_name, u.role AS user_role,
      (SELECT COUNT(*)::int FROM ai_messages m WHERE m.conversation_id = c.id AND m.role = 'user') AS questions,
      (SELECT COALESCE(SUM(CASE WHEN f.rating = 1 THEN 1 ELSE 0 END),0)::int FROM ai_messages m JOIN ai_feedback f ON f.message_id = m.id WHERE m.conversation_id = c.id) AS up,
      (SELECT COALESCE(SUM(CASE WHEN f.rating = -1 THEN 1 ELSE 0 END),0)::int FROM ai_messages m JOIN ai_feedback f ON f.message_id = m.id WHERE m.conversation_id = c.id) AS down
    FROM ai_conversations c LEFT JOIN users u ON u.id = c.user_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY c.updated_at DESC, c.id DESC LIMIT 100`, ...params));
}));

router.get('/admin/conversations/:id', ownerOnly, ah(async (req, res) => {
  const id = intId(req.params.id);
  const c = await db.get('SELECT c.id, c.title, c.mode, c.created_at, c.updated_at, u.name AS user_name, u.role AS user_role FROM ai_conversations c LEFT JOIN users u ON u.id = c.user_id WHERE c.id = ?', id);
  if (!c) return res.status(404).json({ error: 'Conversation not found.' });
  const messages = await db.all(`SELECT m.id, m.role, m.content, m.had_image, m.sources, m.model, m.created_at, f.rating, f.note
    FROM ai_messages m LEFT JOIN ai_feedback f ON f.message_id = m.id WHERE m.conversation_id = ? ORDER BY m.id`, id);
  res.json({ ...c, messages: messages.map((m) => ({ ...m, sources: m.sources ? JSON.parse(m.sources) : [] })) });
}));

router.delete('/admin/conversations/:id', ownerOnly, ah(async (req, res) => {
  const id = intId(req.params.id);
  const row = await db.get('DELETE FROM ai_conversations WHERE id = ? RETURNING id', id);
  if (!row) return res.status(404).json({ error: 'Conversation not found.' });
  audit(req, 'ai.conversation.delete', 'ai_conversation', id);
  res.json({ message: 'Conversation deleted.' });
}));

/* Housekeeping -------------------------------------------------------------------------------- */

/** Deletes chats older than the owner's retention setting and usage rows older than a year. */
export const pruneAi = async () => {
  const { retentionDays } = await aiSettings();
  const chats = await db.all('DELETE FROM ai_conversations WHERE updated_at < NOW() - make_interval(days => ?::int) RETURNING id', retentionDays);
  await db.run("DELETE FROM ai_usage WHERE created_at < NOW() - interval '400 days'");
  return chats.length;
};

/** Runs pruneAi now and once a day. */
export const startAiHousekeeping = () => {
  const run = () => pruneAi().then((n) => { if (n) console.log(`[PestKill AI] removed ${n} chats past the retention period`); })
    .catch((e) => console.warn(`[PestKill AI] clean-up failed: ${e.message}`));
  run();
  return setInterval(run, 24 * 3600 * 1000).unref();
};

export default router;
