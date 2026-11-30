// PestKill AI: the website chat assistant.
//   GET  /api/ai/status                 is AI on?
//   POST /api/ai/chat                   ask (text + optional photo); continues a conversation
//   POST /api/ai/messages/:id/feedback  helpful / not helpful
//   GET  /api/ai/admin/overview         owner: usage, errors and feedback
//   POST /api/ai/admin/test             owner: one tiny call to check the key and model
import crypto from 'node:crypto';
import express from 'express';
import db, { audit } from '../db.js';
import { optionalAuth, ownerOnly, ah, rateLimit } from '../middleware/rbac.js';
import { str, intId, ValidationError } from '../utils/validate.js';
import { readDataUrl } from '../utils/files.js';
import { aiConfig, complete, AiUnavailableError } from '../ai/provider.js';
import { search, coreSources } from '../ai/knowledge.js';
import { SYSTEM_PROMPT, formatSources } from '../ai/prompt.js';

const router = express.Router();
const chatLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 30 });
const DAILY_LIMIT = { visitor: Number(process.env.AI_DAILY_LIMIT_VISITOR) || 40, user: Number(process.env.AI_DAILY_LIMIT_USER) || 100, staff: Number(process.env.AI_DAILY_LIMIT_STAFF) || 300 };

// Sources the answer actually cites, in [S1] or grouped [S1, S3] form.
const citedIn = (text, cited) => {
  const refs = new Set([...String(text).matchAll(/\[(S\d+(?:\s*,\s*S\d+)*)\]/g)].flatMap((m) => m[1].split(/\s*,\s*/)));
  return cited.filter((c) => refs.has(c.ref));
};
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 32);
const clientKey = (req) => (req.user ? `u:${req.user.id}` : `ip:${hash(req.ip)}`);
// Phone numbers and email addresses typed into the chat are not sent to the AI service.
const redact = (s) => String(s || '')
  .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
  .replace(/(?:\+?91[\s-]?)?(?<!\d)[6-9]\d{4}[\s-]?\d{5}(?!\d)/g, '[phone]');

router.get('/status', (_req, res) => {
  const cfg = aiConfig();
  res.json({ configured: cfg.configured, model: cfg.configured ? cfg.model : null });
});

/** Conversation access: the signed-in owner of it, or a visitor presenting the conversation's key. */
const loadConversation = async (req, id) => {
  const c = await db.get('SELECT * FROM ai_conversations WHERE id = ?', id);
  if (!c) return null;
  if (c.user_id) return req.user && req.user.id === c.user_id ? c : null;
  const key = String(req.get('x-ai-key') || '');
  return key && c.anon_key && key.length === c.anon_key.length && crypto.timingSafeEqual(Buffer.from(key), Buffer.from(c.anon_key)) ? c : null;
};

router.post('/chat', chatLimiter, optionalAuth, ah(async (req, res) => {
  const b = req.body || {};
  const message = str(b.message, { field: 'Message', max: 2000 }) || '';
  const image = b.image ? readDataUrl(b.image, { types: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 4 * 1024 * 1024, label: 'photo' }) : null;
  if (!message && !image) throw new ValidationError('Type a question or add a photo.');
  const mode = image ? 'identify' : 'assistant';
  const page = str(b.page, { field: 'Page', max: 200 });

  // Daily cap per person / connection.
  const key = clientKey(req);
  const tier = !req.user ? 'visitor' : req.user.role === 'client' ? 'user' : 'staff';
  const used = (await db.get("SELECT COUNT(*)::int n FROM ai_usage WHERE client_key = ? AND created_at >= NOW() - interval '1 day'", key)).n;
  if (used >= DAILY_LIMIT[tier]) return res.status(429).json({ error: 'Daily PestKill AI limit reached. Please try again tomorrow, or call us on +91 6375338302.', code: 'AI_DAILY_LIMIT' });

  // Conversation: continue an existing one, or start a new one.
  let convo = null;
  if (b.conversationId) {
    convo = await loadConversation(req, intId(b.conversationId));
    if (!convo) return res.status(404).json({ error: 'Conversation not found. Start a new chat.', code: 'AI_CONVERSATION' });
  }
  const history = convo ? (await db.all('SELECT role, content FROM ai_messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 10', convo.id)).reverse() : [];

  // Verified sources for this question (plus the page the person is on).
  const query = [message, page, history.filter((h) => h.role === 'user').slice(-1)[0]?.content, mode === 'identify' ? 'pest identification termite cockroach bed bug ant rodent mosquito' : ''].filter(Boolean).join(' ');
  const found = await search(query, { k: 7 });
  const sources = [...await coreSources(), ...found.filter((s) => s.id !== 'business' && s.id !== 'pricing')];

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

  const started = Date.now();
  let out;
  try {
    out = await complete({ system: SYSTEM_PROMPT, messages, maxTokens: 2048 });
  } catch (e) {
    await db.run('INSERT INTO ai_usage (user_id, client_key, mode, ok, error, latency_ms) VALUES (?, ?, ?, 0, ?, ?)', req.user?.id ?? null, key, mode, [e.code, e.detail].filter(Boolean).join(' ').slice(0, 300) || String(e.message).slice(0, 120), Date.now() - started);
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

  res.json({
    conversationId: convo.id, ...(anonKey ? { conversationKey: anonKey } : {}),
    message: { id: reply.id, role: 'assistant', content: out.text, sources: citedIn(out.text, cited), refused: out.refused, truncated: out.truncated },
  });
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

router.get('/admin/overview', ownerOnly, ah(async (_req, res) => {
  const totals = await db.get(`SELECT COUNT(*)::int calls, COALESCE(SUM(CASE WHEN ok = 0 THEN 1 ELSE 0 END),0)::int errors,
    COALESCE(SUM(input_tokens),0)::bigint input_tokens, COALESCE(SUM(output_tokens),0)::bigint output_tokens,
    COALESCE(ROUND(AVG(CASE WHEN ok = 1 THEN latency_ms END)),0)::int avg_latency,
    COUNT(DISTINCT client_key)::int people FROM ai_usage WHERE created_at >= NOW() - interval '30 days'`);
  const errors = await db.all("SELECT error, COUNT(*)::int n FROM ai_usage WHERE ok = 0 AND created_at >= NOW() - interval '30 days' GROUP BY error ORDER BY n DESC LIMIT 10");
  const recent = await db.all(`SELECT q.content AS question, a.content AS answer, a.created_at, f.rating
    FROM ai_messages a
    JOIN LATERAL (SELECT content FROM ai_messages q WHERE q.conversation_id = a.conversation_id AND q.id < a.id AND q.role = 'user' ORDER BY q.id DESC LIMIT 1) q ON TRUE
    LEFT JOIN ai_feedback f ON f.message_id = a.id
    WHERE a.role = 'assistant' ORDER BY a.id DESC LIMIT 25`);
  const feedback = await db.get('SELECT COALESCE(SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END),0)::int up, COALESCE(SUM(CASE WHEN rating = -1 THEN 1 ELSE 0 END),0)::int down FROM ai_feedback');
  const cfg = aiConfig();
  res.json({ config: { configured: cfg.configured, model: cfg.model, fallbackModel: cfg.fallbackModel },
    totals: { ...totals, input_tokens: Number(totals.input_tokens), output_tokens: Number(totals.output_tokens) }, errors, recent, feedback });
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
    res.json({ ok: false, model: cfg.model, code: e.code, message: e.message, detail: e.detail || null });
  }
}));

export default router;
