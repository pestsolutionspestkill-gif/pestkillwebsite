// Model provider for PestKill AI: Google's free tier on the Gemini API. Routes call only
// `aiConfig()` and `complete()`, so the provider can change without touching the rest of the code.
//
// Configuration (server-side environment variables only; never sent to the browser):
//   GEMINI_API_KEY             Google AI Studio key (free tier). Without it, AI answers are off.
//   GOOGLE_AI_MODEL            main model, default gemma-4-26b-a4b-it (answers in a few seconds)
//   GOOGLE_AI_FALLBACK_MODEL   used when the main model is busy, default gemini-flash-lite-latest ('none' to disable)
//   GOOGLE_AI_THINKING         minimal (default, fastest) | low | medium | high
//   GOOGLE_AI_BASE_URL         optional (used by the automated tests' local stand-in)

const DEFAULT_MODEL = 'gemma-4-26b-a4b-it';
const DEFAULT_FALLBACK = 'gemini-flash-lite-latest';

export class AiUnavailableError extends Error {
  constructor(message, code = 'AI_UNAVAILABLE', status = 503) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/**
 * The Gemini key as Google expects it. Tolerates common paste mistakes in hosting dashboards:
 * surrounding quotes or spaces, or a whole line such as  process.env.GEMINI_API_KEY = "AIza…" .
 */
export const geminiKey = () => {
  const raw = String(process.env.GEMINI_API_KEY || '');
  const google = /AIza[0-9A-Za-z_-]{30,}/.exec(raw);
  if (google) return google[0];
  return raw.replace(/^\s*(process\.env\.)?GEMINI_API_KEY\s*[=:]\s*/i, '').trim().replace(/^['"`]+|['"`;]+$/g, '')
    // Spaces, line breaks and invisible characters picked up when copying from a chat or document.
    .replace(/[\s\u200B-\u200D\u2060\uFEFF]/g, '');
};

/** What the server holds, for the owner to compare with the real key (never the whole key). */
export const keyHint = () => {
  const k = geminiKey();
  if (!k) return null;
  return { length: k.length, start: k.slice(0, 6), end: k.slice(-4), shortened: /[…]|\.\.\./.test(k) };
};

/** Upstream error text that is safe to show staff (never contains the key). */
const safeDetail = (status, msg) => `HTTP ${status}${msg ? `: ${String(msg).replace(/AIza[0-9A-Za-z_-]{10,}/g, '[key]').replace(/key=[^&\s]+/g, 'key=[key]').slice(0, 240)}` : ''}`;

export const aiConfig = () => ({
  provider: 'google',
  configured: Boolean(geminiKey()),
  model: process.env.GOOGLE_AI_MODEL || DEFAULT_MODEL,
  fallbackModel: process.env.GOOGLE_AI_FALLBACK_MODEL === 'none' ? null : (process.env.GOOGLE_AI_FALLBACK_MODEL || DEFAULT_FALLBACK),
  // Google's free tier may use submitted content to improve its products, so personal details
  // (names, addresses, phone numbers) are never sent.
  limitPersonalData: true,
});

const notConfigured = () => new AiUnavailableError('PestKill AI is not configured yet. The owner needs to add an API key on the server.', 'AI_NOT_CONFIGURED');

// Shared message format ({ role, content: string | [{type:'text'|'image'}] }) to Gemini "contents".
const toGeminiContents = (messages) => messages.map((m) => ({
  role: m.role === 'assistant' ? 'model' : 'user',
  parts: (typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content).map((b) => (b.type === 'image'
    ? { inline_data: { mime_type: b.source.media_type, data: b.source.data } }
    : { text: b.text })),
}));

// Reads Google's server-sent events: one GenerateContentResponse per "data:" line. Text parts are
// passed to onDelta as they arrive; the result looks like a single (non-streamed) response.
const readStream = async (res, onDelta) => {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  const parts = [];
  let last = {};
  const take = (line) => {
    if (!line.startsWith('data:')) return;
    let chunk;
    try { chunk = JSON.parse(line.slice(5).trim()); } catch { return; }
    last = { ...last, ...chunk };
    for (const p of chunk.candidates?.[0]?.content?.parts || []) {
      if (typeof p.text !== 'string' || p.thought) continue;
      parts.push(p.text);
      if (p.text) onDelta(p.text);
    }
  };
  let failed = null;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) { take(buf.slice(0, nl).trim()); buf = buf.slice(nl + 1); }
    }
    take(buf.trim());
  } catch (e) {
    failed = e; // cut off mid-answer (timeout, network or the visitor pressed Stop)
  }
  const cand = last.candidates?.[0] || {};
  return { ...last, candidates: [{ ...cand, finishReason: failed ? 'INTERRUPTED' : cand.finishReason, content: { role: 'model', parts: [{ text: parts.join('') }] } }], interrupted: failed };
};

const googleCall = async (model, body, timeoutMs, { stream = false, onDelta, signal } = {}) => {
  const base = (process.env.GOOGLE_AI_BASE_URL || 'https://generativelanguage.googleapis.com').replace(/\/$/, '');
  const timeout = AbortSignal.timeout(timeoutMs);
  const abort = signal && AbortSignal.any ? AbortSignal.any([timeout, signal]) : timeout;
  let res;
  try {
    res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:${stream ? 'streamGenerateContent?alt=sse' : 'generateContent'}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey() },
      body: JSON.stringify(body),
      signal: abort,
    });
  } catch (e) {
    if (signal?.aborted) return { status: 499, json: { error: { message: 'Cancelled' } } };
    // Timeouts and network failures are treated like an overloaded model (retry / fall back).
    return { status: 599, json: { error: { message: e?.name === 'TimeoutError' ? `No answer within ${Math.round(timeoutMs / 1000)} s` : 'Network error' } } };
  }
  if (stream && res.status === 200 && /event-stream/i.test(res.headers.get('content-type') || '')) {
    return { status: 200, json: await readStream(res, onDelta) };
  }
  const json = await res.json().catch(() => ({}));
  // A plain JSON answer to a streaming request (some proxies) is passed on in one piece.
  if (stream && res.status === 200) {
    const text = (json.candidates?.[0]?.content?.parts || []).filter((p) => typeof p.text === 'string' && !p.thought).map((p) => p.text).join('');
    if (text) onDelta(text);
  }
  return { status: res.status, json };
};

/**
 * One model call.
 *   system:   stable instructions
 *   messages: [{ role: 'user'|'assistant', content: string | ContentBlock[] }]
 *   onDelta:  optional; streams the answer, calling onDelta(textPiece) as it arrives
 *   signal:   optional AbortSignal (the visitor closed the chat or pressed Stop)
 * Returns { text, model, usage: { input, output, cacheRead }, refused, truncated }.
 */
export const complete = async ({ system, messages, maxTokens = 4096, onDelta, signal }) => {
  const cfg = aiConfig();
  if (!geminiKey()) throw notConfigured();
  const contents = toGeminiContents(messages);
  const thinking = ['minimal', 'low', 'medium', 'high'].includes(process.env.GOOGLE_AI_THINKING) ? process.env.GOOGLE_AI_THINKING : 'minimal';
  const configFor = (model, withThinking) => ({ maxOutputTokens: Math.min(maxTokens, 8192), temperature: 0.3,
    // Gemma takes a thinking level; Gemini flash-lite models think only when asked.
    ...(withThinking && /^gemma/i.test(model) ? { thinkingConfig: { thinkingLevel: thinking } } : {}) });
  const overloaded = (st) => st === 503 || st === 500 || st === 599;
  // Attempts: main model, main model again after a short pause, then the fallback model.
  const attempts = [[cfg.model, 0], [cfg.model, 1500], ...(cfg.fallbackModel && cfg.fallbackModel !== cfg.model ? [[cfg.fallbackModel, 0]] : [])];
  const started = Date.now();
  let status = 0;
  let json = {};
  let usedModel = cfg.model;
  let sent = false; // once text has reached the visitor, there is no retry or fallback
  const opts = { stream: Boolean(onDelta), signal, onDelta: (t) => { sent = true; onDelta(t); } };
  const call = (model, body, ms) => googleCall(model, body, ms, opts);
  for (const [model, pause] of attempts) {
    if (signal?.aborted) break;
    const left = 90_000 - (Date.now() - started);
    if (left < 8000) break;
    if (pause) await new Promise((r) => setTimeout(r, pause));
    usedModel = model;
    let generationConfig = configFor(model, true);
    const withSystem = () => ({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig });
    const withRules = () => ({ contents: [{ role: 'user', parts: [{ text: `${system}\n\n(These are your standing instructions.)` }] }, { role: 'model', parts: [{ text: 'Understood.' }] }, ...contents], generationConfig });
    ({ status, json } = await call(model, withSystem(), Math.min(onDelta ? 60_000 : 45_000, left)));
    // A model that does not accept the thinking setting is asked again without it.
    if (status === 400 && /thinking/i.test(json?.error?.message || '')) {
      generationConfig = configFor(model, false);
      ({ status, json } = await call(model, withSystem(), Math.min(onDelta ? 60_000 : 45_000, left)));
    }
    // Some deployments reject system instructions: send the rules as the first user turn instead.
    if (status === 400 && /system|instruction/i.test(json?.error?.message || '')) ({ status, json } = await call(model, withRules(), Math.min(onDelta ? 60_000 : 45_000, left)));
    if (sent || (!overloaded(status) && status !== 429 && status !== 404)) break;
    // Free-tier quotas are per model: on 429 (or a retired model) skip straight to the other model.
    if ((status === 429 || status === 404) && model === cfg.model && attempts.some(([m]) => m !== cfg.model)) attempts.splice(1, 1);
    console.warn(`[PestKill AI] ${model} unavailable (${safeDetail(status, json?.error?.message)}), trying again`);
  }
  if (signal?.aborted && !sent) throw new AiUnavailableError('Stopped.', 'AI_CANCELLED', 499);
  if (status !== 200) {
    const msg = json?.error?.message || '';
    let err;
    if (status === 429) err = new AiUnavailableError('PestKill AI is busy right now (free usage limit reached). Please try again in a minute.', 'AI_RATE_LIMIT', 429);
    else if (status === 401 || status === 403 || /api key/i.test(msg)) err = new AiUnavailableError('PestKill AI is not available: the server API key was rejected.', 'AI_AUTH');
    else if (status === 404) err = new AiUnavailableError('PestKill AI is not available: the AI model was not found.', 'AI_MODEL', 503);
    else if (status === 400) err = new AiUnavailableError('PestKill AI could not process this request.', 'AI_BAD_REQUEST', 400);
    else if (overloaded(status)) err = new AiUnavailableError('PestKill AI is very busy right now (Google’s free AI service is overloaded). Please try again in a minute.', 'AI_BUSY', 503);
    else err = new AiUnavailableError('PestKill AI had a problem answering. Please try again.', 'AI_UPSTREAM', 502);
    err.detail = safeDetail(status, msg);
    console.warn(`[PestKill AI] Google ${err.code} ${err.detail}`);
    throw err;
  }
  const cand = json.candidates?.[0];
  const refused = Boolean(json.promptFeedback?.blockReason) || cand?.finishReason === 'SAFETY' || cand?.finishReason === 'PROHIBITED_CONTENT';
  let text = refused ? '' : (cand?.content?.parts || []).filter((p) => typeof p.text === 'string' && !p.thought).map((p) => p.text).join('').trim();
  if (refused) text = 'I can’t help with that request. For anything about treatments or products, please talk to our team.';
  if (!text) text = 'I could not produce an answer. Please rephrase your question or contact our team.';
  return {
    text,
    model: json.modelVersion || usedModel,
    refused,
    truncated: cand?.finishReason === 'MAX_TOKENS' || cand?.finishReason === 'INTERRUPTED',
    interrupted: Boolean(json.interrupted),
    usage: { input: json.usageMetadata?.promptTokenCount ?? null, output: json.usageMetadata?.candidatesTokenCount ?? null, cacheRead: json.usageMetadata?.cachedContentTokenCount ?? null },
  };
};
