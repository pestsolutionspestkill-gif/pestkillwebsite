// PestKill AI chat panel, opened from the floating button on every page (see ChatWidget.jsx).
// Loaded only when someone opens the chat, so pages stay light.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Send, ImagePlus, X, ThumbsUp, ThumbsDown, Sparkles, AlertTriangle, RotateCcw, Phone, Square, Copy, Check, MessageCircle, CalendarCheck, IndianRupee, Camera, Languages } from 'lucide-react';
import { api, apiStream, waLink } from '../../lib/api';
import businessConfig from '../../data/businessConfig';
import { shrinkPhoto } from './photo';
import './AiChat.css';

// The conversation survives page changes and reloads in this tab (not across devices or tabs).
const STORE = 'pk_ai_chat';
const load = () => { try { const v = JSON.parse(sessionStorage.getItem(STORE) || 'null'); return v && Array.isArray(v.messages) ? v : null; } catch { return null; } };
const save = (v) => { try { sessionStorage.setItem(STORE, JSON.stringify({ ...v, messages: v.messages.filter((m) => !m.streaming).slice(-30).map(({ photo, ...m }) => (photo ? { ...m, hadImage: true } : m)) })); } catch { /* storage full or blocked */ } };

const SUGGESTIONS = [
  'Mere 2BHK mein cockroach hain, kitna kharcha aayega?',
  '1200 sq.ft. ghar mein termite treatment ka estimate?',
  'Office ke liye AMC ka rate kya hai?',
  'Bed bugs se kaise chhutkara paayein?',
  'Meri booking ka status kaise dekhun?',
];
// Suggestions that fit the page the visitor is on.
const PAGE_SUGGESTIONS = [
  [/^\/shop|^\/pco/, ['Termite ke liye kaunsa product sahi hai?', 'PCO account kaise banta hai?', 'Cockroach gel ka price kya hai?', 'Dose calculator kaise use karein?']],
  [/termite|anti-termite/, ['Pre-construction aur post-construction treatment mein kya farq hai?', 'Termite treatment ka rate kya hai?', 'Deemak ke signs kya hote hain?', 'Treatment ke baad ghar kab use kar sakte hain?']],
  [/bed-bug/, ['Bed bugs se kaise chhutkara paayein?', 'Bed bug treatment mein kitne visit lagte hain?', 'Treatment se pehle kya taiyari karein?', '2BHK ka kitna kharcha aayega?']],
  [/cockroach/, ['Mere 2BHK mein cockroach hain, kitna kharcha aayega?', 'Gel treatment safe hai kya bachchon ke liye?', 'Kitne din mein cockroach khatam honge?', 'Booking kaise karein?']],
  [/rodent/, ['Chuhon se kaise chhutkara paayein?', 'Rodent control mein kya kya hota hai?', 'Office ke liye rodent control ka quote chahiye', 'Booking kaise karein?']],
];
const suggestionsFor = (path) => PAGE_SUGGESTIONS.find(([re]) => re.test(path))?.[1] || SUGGESTIONS;

/** Renders the assistant's plain-text answer: paragraphs, bullets, **bold**, links and [S1] source refs. */
const Inline = ({ text, sources }) => {
  const parts = [];
  const re = /(\*\*[^*]+\*\*|\[S\d+(?:\s*,\s*S\d+)*\]|\[[^\]]+\]\((?:\/(?![/\\])[^)\s]*|https:\/\/[^)\s]+)\)|(?:^|\s)\/(?:[a-z0-9-]+\/?)+[a-z0-9-]*)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith('**')) parts.push(<strong key={m.index}>{t.slice(2, -2)}</strong>);
    else if (/^\[S\d+(?:\s*,\s*S\d+)*\]$/.test(t)) {
      t.slice(1, -1).split(/\s*,\s*/).forEach((ref) => {
        const s = sources?.find((x) => x.ref === ref);
        if (s) parts.push(<a key={`${m.index}-${ref}`} className="ai-ref" href={s.url} title={s.title} target={s.url.startsWith('/api/') ? '_blank' : undefined} rel="noopener noreferrer">{ref.slice(1)}</a>);
      });
    } else if (t.startsWith('[')) {
      const [, label, href] = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(t);
      parts.push(href.startsWith('/') ? <Link key={m.index} to={href}>{label}</Link> : <a key={m.index} href={href} target="_blank" rel="noopener noreferrer nofollow">{label}</a>);
    } else {
      const lead = t.match(/^\s*/)[0];
      const path = t.trim();
      parts.push(lead, <Link key={m.index} to={path}>{path}</Link>);
    }
    last = m.index + t.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
};

const AiText = ({ text, sources }) => {
  const blocks = [];
  let list = null;
  text.split('\n').forEach((raw, i) => {
    const line = raw.trimEnd();
    const bullet = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
    if (bullet) {
      if (!list) { list = []; blocks.push({ type: 'ul', items: list, key: i }); }
      list.push(bullet[1]);
      return;
    }
    list = null;
    // The assistant is told not to write tables; if one slips through, show it as a table and not as raw "|" text.
    if (/^\s*\|.*\|\s*$/.test(line)) {
      const cells = line.trim().slice(1, -1).split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) return;
      const prev = blocks[blocks.length - 1];
      if (prev?.type === 'table') prev.rows.push(cells); else blocks.push({ type: 'table', rows: [cells], key: i });
      return;
    }
    if (!line.trim()) return;
    const h = /^#{1,4}\s+(.*)$/.exec(line);
    blocks.push(h ? { type: 'h', text: h[1], key: i } : { type: 'p', text: line, key: i });
  });
  return blocks.map((b) => (b.type === 'ul'
    ? <ul key={b.key}>{b.items.map((t, j) => <li key={j}><Inline text={t} sources={sources} /></li>)}</ul>
    : b.type === 'table' ? (
      <div key={b.key} className="ai-table"><table>
        <thead><tr>{b.rows[0].map((t, j) => <th key={j}><Inline text={t} sources={sources} /></th>)}</tr></thead>
        <tbody>{b.rows.slice(1).map((r, k) => <tr key={k}>{r.map((t, j) => <td key={j}><Inline text={t} sources={sources} /></td>)}</tr>)}</tbody>
      </table></div>
    ) : b.type === 'h' ? <h4 key={b.key}><Inline text={b.text} sources={sources} /></h4> : <p key={b.key}><Inline text={b.text} sources={sources} /></p>));
};

const Feedback = ({ id, convoKey }) => {
  const [state, setState] = useState(null);
  const send = async (helpful) => {
    setState(helpful ? 'up' : 'down');
    try { await api(`/ai/messages/${id}/feedback`, { method: 'POST', body: { helpful }, headers: convoKey ? { 'x-ai-key': convoKey } : undefined }); } catch { /* best-effort */ }
  };
  return (
    <span className="ai-feedback">
      <button type="button" aria-pressed={state === 'up'} className={state === 'up' ? 'on' : ''} onClick={() => send(true)} aria-label="Helpful"><ThumbsUp size={13} /></button>
      <button type="button" aria-pressed={state === 'down'} className={state === 'down' ? 'on' : ''} onClick={() => send(false)} aria-label="Not helpful"><ThumbsDown size={13} /></button>
    </span>
  );
};

const CopyButton = ({ text }) => {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* clipboard blocked */ }
  };
  return <button type="button" className="ai-tool" onClick={copy} aria-label={done ? 'Copied' : 'Copy answer'} title={done ? 'Copied' : 'Copy'}>{done ? <Check size={13} /> : <Copy size={13} />}</button>;
};

const AiChat = ({ onClose }) => {
  const { pathname } = useLocation();
  const saved = useRef(load()).current;
  const [convo, setConvo] = useState({ id: saved?.id || null, key: saved?.key || null });
  const [messages, setMessages] = useState(saved?.messages || []);
  const [input, setInput] = useState('');
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [lastAsk, setLastAsk] = useState(null);
  const [status, setStatus] = useState(null);
  const threadRef = useRef(null);
  const abortRef = useRef(null);
  const inputRef = useRef(null);
  const phone = businessConfig.phoneNumber;

  useEffect(() => { api('/ai/status').then(setStatus).catch(() => setStatus({ configured: false })); }, []);
  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => { save({ ...convo, messages }); }, [convo, messages]);
  // Keep the newest message in view inside the thread only (never scroll the page).
  useEffect(() => { const t = threadRef.current; if (t) t.scrollTop = t.scrollHeight; }, [messages, busy, error]);

  useEffect(() => () => abortRef.current?.abort(), []);
  const stop = () => abortRef.current?.abort();
  const reset = () => { stop(); setConvo({ id: null, key: null }); setMessages([]); setError(null); setLastAsk(null); inputRef.current?.focus(); };

  const ask = async (text, retryPhoto) => {
    const ph = retryPhoto !== undefined ? retryPhoto : photo;
    if (busy) return;
    const q = (text ?? input).trim();
    if (!q && !ph) return;
    setError(null);
    setLastAsk({ text: q, photo: ph });
    setMessages((m) => [...m, { role: 'user', content: q || 'What pest is this?', photo: ph?.preview }]);
    setInput('');
    setPhoto(null);
    setBusy(true);
    const body = { message: q || (ph ? 'What pest is this?' : ''), image: ph?.dataUrl, page: pathname, conversationId: convo.id, stream: true };
    const ctl = new AbortController();
    abortRef.current = ctl;
    // The answer appears word by word in a placeholder message.
    let streamed = '';
    const onEvent = (name, data) => {
      if (name !== 'delta') return;
      if (!streamed) setMessages((m) => [...m, { role: 'assistant', content: '', streaming: true }]);
      streamed += data.t;
      const now = streamed;
      setMessages((m) => m.map((x, i) => (i === m.length - 1 && x.streaming ? { ...x, content: now } : x)));
    };
    const send = (b, headers) => apiStream('/ai/chat', { body: b, headers, signal: ctl.signal, onEvent });
    try {
      let r;
      try {
        r = await send(body, convo.key ? { 'x-ai-key': convo.key } : undefined);
      } catch (e) {
        // The saved conversation is gone (e.g. signed in or out since): start a fresh one.
        if (e.status !== 404 || !convo.id) throw e;
        r = await send({ ...body, conversationId: null });
      }
      setConvo({ id: r.conversationId, key: r.conversationKey || (r.conversationId === convo.id ? convo.key : null) });
      setMessages((m) => [...m.filter((x) => !x.streaming), r.message]);
    } catch (e) {
      if (e.name === 'AbortError') {
        // Stopped by the visitor: keep what was written so far.
        setMessages((m) => m.filter((x) => !x.streaming || x.content).map((x) => (x.streaming ? { ...x, streaming: false, stopped: true } : x)));
      } else {
        setMessages((m) => m.filter((x) => !x.streaming));
        setError(e);
      }
    }
    abortRef.current = null;
    setBusy(false);
  };

  const pick = async (file) => {
    if (!file) return;
    try { setPhoto(await shrinkPhoto(file)); inputRef.current?.focus(); } catch (e) { setError(e); }
  };

  const off = status && !status.configured;
  const lastQuestion = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const team = waLink(businessConfig.whatsappNumber, `Namaste PestKill, I was asking PestKill AI on your website:\n${lastQuestion}`.trim());
  const suggestions = suggestionsFor(pathname);
  const streaming = messages.some((m) => m.streaming);
  const retryable = error && ['AI_BUSY', 'AI_RATE_LIMIT', 'AI_UPSTREAM', 'AI_CONNECTION'].includes(error.code || '') || error?.status === 0;

  return (
    <div className="ai-panel-inner">
      <header className="ai-head">
        <span className="ai-orb" aria-hidden="true"><Sparkles size={16} /></span>
        <div>
          <h2 id="pk-ai-title">PestKill AI</h2>
          <p>{off ? 'Offline right now' : 'Pest help in English, Hindi or Hinglish'}</p>
        </div>
        {messages.length > 0 && <button type="button" className="ai-icon-btn" onClick={reset} aria-label="New chat" title="New chat"><RotateCcw size={16} /></button>}
        <button type="button" className="ai-icon-btn" onClick={onClose} aria-label="Close chat"><X size={18} /></button>
      </header>

      <div className="ai-thread" ref={threadRef} aria-live="polite" aria-busy={busy} data-lenis-prevent>
        {messages.length === 0 && (
          <div className="ai-empty">
            <p className="ai-hello">Namaste! Main PestKill AI hoon.</p>
            <p>Pest, treatment, prices, booking ya products ke baare mein poochiye.</p>
            <ul className="ai-caps">
              <li><IndianRupee size={14} /> Rates & estimates</li>
              <li><Camera size={14} /> Photo se pest pehchaan</li>
              <li><CalendarCheck size={14} /> Booking & tracking</li>
              <li><Languages size={14} /> Hindi · English · Hinglish</li>
            </ul>
            {off ? (
              <p className="ai-off">AI answers are switched off right now. Please <a href={`tel:${phone}`}>call {phone}</a> or use WhatsApp.</p>
            ) : (
              <div className="ai-suggest">{suggestions.map((s) => <button type="button" key={s} onClick={() => ask(s)}>{s}</button>)}</div>
            )}
          </div>
        )}
        {messages.map((m, i) => (m.role === 'user' ? (
          <div key={i} className="ai-msg user">
            {m.photo && <img src={m.photo} alt="Your photo" />}
            {m.hadImage && !m.photo ? <small>Photo sent</small> : null}
            <p>{m.content}</p>
          </div>
        ) : (
          <div key={i} className={`ai-msg assistant${m.streaming ? ' streaming' : ''}`}>
            <div className="ai-body"><AiText text={m.content} sources={m.sources} />{m.streaming && <span className="ai-caret" aria-hidden="true" />}</div>
            {m.truncated && <p className="ai-warn">The answer was cut short. Ask me to continue.</p>}
            {m.stopped && <p className="ai-warn">Stopped.</p>}
            {m.sources?.length > 0 && (
              <div className="ai-sources">{m.sources.map((s) => <a key={s.ref} href={s.url} target={s.url.startsWith('/api/') ? '_blank' : undefined} rel="noopener noreferrer"><b>{s.ref.slice(1)}</b> {s.title}</a>)}</div>
            )}
            {!m.streaming && (
              <div className="ai-msg-foot">
                {i === messages.length - 1 && !busy && (
                  <span className="ai-actions">
                    <Link className="ai-chip" to="/book" onClick={onClose}><CalendarCheck size={13} /> Book a visit</Link>
                    <Link className="ai-chip" to="/pricing" onClick={onClose}><IndianRupee size={13} /> Rate list</Link>
                    <a className="ai-chip ai-team" href={team} target="_blank" rel="noopener noreferrer"><MessageCircle size={13} /> Talk to our team</a>
                  </span>
                )}
                <CopyButton text={m.content} />
                {m.id && <Feedback id={m.id} convoKey={convo.key} />}
              </div>
            )}
          </div>
        )))}
        {busy && !streaming && <div className="ai-msg assistant typing" role="status" aria-label="PestKill AI is typing"><span /><span /><span /></div>}
        {error && (
          <div className="ai-error" role="alert">
            <AlertTriangle size={16} /> <span>{error.message || String(error)}</span>
            {retryable && lastAsk && (
              <button type="button" className="ai-retry" disabled={busy} onClick={() => { setMessages((m) => m.slice(0, -1)); ask(lastAsk.text, lastAsk.photo || null); }}>Try again</button>
            )}
          </div>
        )}
      </div>

      <form className="ai-composer" onSubmit={(e) => { e.preventDefault(); ask(); }}>
        {photo && (
          <span className="ai-photo-chip"><img src={photo.preview} alt="Selected photo" /><button type="button" aria-label="Remove photo" onClick={() => setPhoto(null)}><X size={12} /></button></span>
        )}
        <label className="ai-attach" title="Send a photo of the pest">
          <ImagePlus size={18} /><span className="sr-only">Send a photo of the pest</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} disabled={off} />
        </label>
        <textarea ref={inputRef} rows={1} value={input} onChange={(e) => setInput(e.target.value)} maxLength={2000} disabled={off}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } }}
          placeholder={photo ? 'Kahan dikha? (optional)' : 'Apna sawal likhiye…'} aria-label="Your question" />
        {busy ? (
          <button type="button" className="ai-send ai-stop" onClick={stop} aria-label="Stop answer" title="Stop"><Square size={14} fill="currentColor" /></button>
        ) : (
          <button type="submit" className="ai-send" disabled={off || (!input.trim() && !photo)} aria-label="Send"><Send size={17} /></button>
        )}
      </form>
      <p className="ai-disclaimer">AI can make mistakes. Don't share personal details. Labels and our team have the final word. <a href={`tel:${phone}`}><Phone size={11} /> {phone}</a></p>
    </div>
  );
};

export default AiChat;
