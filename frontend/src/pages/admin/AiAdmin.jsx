// Owner: PestKill AI — overview and connection test, settings (on/off, daily limits, retention),
// notes the assistant answers from, and the conversations visitors had with it.
import { useEffect, useState } from 'react';
import { CheckCircle, AlertTriangle, Zap, ThumbsUp, ThumbsDown, Plus, Pencil, Trash2, X, Search, Download, Image as ImageIcon } from 'lucide-react';
import { api } from '../../lib/api';
import { useLoad, State, fmtDate, label, downloadCsv, csvName } from './shared';

const SECTIONS = [['overview', 'Overview'], ['settings', 'Settings'], ['notes', 'Knowledge notes'], ['chats', 'Conversations']];

/* Overview ------------------------------------------------------------------------------------ */

const DailyBars = ({ days }) => {
  if (!days?.length) return null;
  const max = Math.max(1, ...days.map((d) => d.answers + d.errors));
  return (
    <div className="ai-bars" role="img" aria-label={`Answers per day: ${days.map((d) => `${d.day} ${d.answers}`).join(', ')}`}>
      {days.map((d) => (
        <div key={d.day} className="ai-bar" title={`${d.day}: ${d.answers} answers, ${d.errors} errors`}>
          <span className="err" style={{ height: `${(d.errors / max) * 100}%` }} />
          <span className="ok" style={{ height: `${(d.answers / max) * 100}%` }} />
          <small>{d.day.slice(8)}</small>
        </div>
      ))}
    </div>
  );
};

const Overview = ({ openChat }) => {
  const { data, error, loading, reload } = useLoad('/ai/admin/overview');
  const [test, setTest] = useState(null);
  const [testing, setTesting] = useState(false);
  const run = async () => {
    setTesting(true); setTest(null);
    try { setTest(await api('/ai/admin/test', { method: 'POST' })); reload(); } catch (e) { setTest({ ok: false, message: e.message }); }
    setTesting(false);
  };
  const t = data?.totals;
  return (
    <State loading={loading && !data} error={error}>
      {data && (
        <>
          <div className="toolbar">
            <span className="toolbar-count">
              {!data.config.configured ? 'No GEMINI_API_KEY on the server: AI answers are off.'
                : !data.config.enabled ? 'Switched off in Settings: visitors see "offline".'
                  : <>Model <code>{data.config.model}</code>{data.config.fallbackModel ? <> · backup <code>{data.config.fallbackModel}</code></> : null}</>}
            </span>
            <button type="button" className="btn btn-primary btn-sm" onClick={run} disabled={testing}><Zap size={15} /> {testing ? 'Testing…' : 'Test connection'}</button>
          </div>
          {test && (
            <p className={`ai-test ${test.ok ? 'ok' : 'bad'}`} role="status">
              {test.ok ? <><CheckCircle size={15} /> Working: {test.model} answered in {(test.latency_ms / 1000).toFixed(1)} s.</> : <><AlertTriangle size={15} /> <span>{test.message || test.detail} {test.detail && test.message ? `(${test.detail})` : ''}{test.hint && <><br /><strong>{test.hint}</strong></>}</span></>}
            </p>
          )}
          <div className="kpi-grid" style={{ marginTop: 16 }}>
            <div className="kpi"><span>Answers, last 30 days</span><strong>{t.calls - t.errors}</strong><small>{t.people} people</small></div>
            <div className="kpi"><span>Errors</span><strong>{t.errors}</strong><small>busy, limits or key</small></div>
            <div className="kpi"><span>Average answer time</span><strong>{t.avg_latency ? `${(t.avg_latency / 1000).toFixed(1)} s` : '—'}</strong><small>free tier</small></div>
            <div className="kpi"><span>Feedback</span><strong>{data.feedback.up} <ThumbsUp size={18} /> {data.feedback.down} <ThumbsDown size={18} /></strong><small>helpful / not helpful</small></div>
          </div>
          {data.daily?.length > 0 && <div className="panel" style={{ marginBottom: 16 }}><div className="panel-head"><h3>Last 14 days</h3></div><DailyBars days={data.daily} /></div>}
          {data.errors.length > 0 && (
            <div className="table-wrap" style={{ marginBottom: 16 }}>
              <table className="adm-table static">
                <thead><tr><th>Error (30 days)</th><th>Times</th></tr></thead>
                <tbody>{data.errors.map((e) => <tr key={e.error}><td className="clip mono">{e.error}</td><td>{e.n}</td></tr>)}</tbody>
              </table>
            </div>
          )}
          <State empty={data.recent.length === 0 && 'No questions yet. They appear here once visitors use the chat button.'}>
            <div className="table-wrap">
              <table className="adm-table">
                <thead><tr><th>When</th><th>Question</th><th>Answer</th><th /></tr></thead>
                <tbody>
                  {data.recent.map((r, i) => (
                    <tr key={i} onClick={() => openChat(r.conversation_id)} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') openChat(r.conversation_id); }}>
                      <td className="nowrap">{fmtDate(r.created_at)}</td>
                      <td>{r.question}</td>
                      <td className="clip">{r.answer.slice(0, 220)}{r.answer.length > 220 ? '…' : ''}</td>
                      <td>{r.rating === 1 ? <ThumbsUp size={15} aria-label="Helpful" /> : r.rating === -1 ? <ThumbsDown size={15} aria-label="Not helpful" /> : null}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </State>
        </>
      )}
    </State>
  );
};

/* Settings ------------------------------------------------------------------------------------ */

const Settings = ({ notify }) => {
  const { data, setData, error, loading } = useLoad('/ai/admin/settings');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setForm({ enabled: data.enabled, visitor: data.limits.visitor, user: data.limits.user, staff: data.limits.staff, retentionDays: data.retentionDays }); }, [data]);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api('/ai/admin/settings', { method: 'PUT', body: { enabled: form.enabled, retentionDays: Number(form.retentionDays),
        limits: { visitor: Number(form.visitor), user: Number(form.user), staff: Number(form.staff) } } });
      setData(r);
      notify('AI settings saved');
    } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  const num = (k, lbl, hint, max = 5000, min = 0) => (
    <label>{lbl}<input type="number" min={min} max={max} step="1" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} required /><small>{hint}</small></label>
  );
  return (
    <State loading={loading && !data} error={error}>
      {form && (
        <form className="panel inv-form ai-settings" onSubmit={save}>
          <label className="ai-switch-row">
            <input type="checkbox" className="switch" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
            <span><strong>PestKill AI is {form.enabled ? 'on' : 'off'}</strong><small>When off, the chat shows your phone number instead of answering. No redeploy needed.</small></span>
          </label>
          <h4>Questions per day</h4>
          <div className="inv-grid three">
            {num('visitor', 'Visitors (not signed in)', 'Per internet connection')}
            {num('user', 'Customers (signed in)', 'Per account')}
            {num('staff', 'Staff', 'Per account')}
          </div>
          <h4>Privacy</h4>
          <div className="inv-grid">
            {num('retentionDays', 'Keep chats for (days)', 'Older chats are deleted automatically every day. 7 to 730 days.', 730, 7)}
          </div>
          <div className="drawer-foot"><button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></div>
        </form>
      )}
    </State>
  );
};

/* Knowledge notes ----------------------------------------------------------------------------- */

const NoteForm = ({ note, onClose, onSaved, notify }) => {
  const [form, setForm] = useState({ title: note?.title || '', body: note?.body || '', active: note ? Boolean(note.is_active) : true });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api(note ? `/ai/admin/notes/${note.id}` : '/ai/admin/notes', { method: note ? 'PUT' : 'POST', body: form });
      notify(note ? 'Note updated' : 'Note added');
      onSaved(r);
    } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <div className="drawer-scrim" onMouseDown={onClose}>
      <aside className="drawer" onMouseDown={(e) => e.stopPropagation()} data-lenis-prevent>
        <header className="drawer-head">
          <div><span className="mono">PestKill AI</span><h3>{note ? 'Edit note' : 'New note'}</h3></div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <form className="inv-form" onSubmit={submit}>
          <label>Title<input value={form.title} maxLength={120} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Diwali offer, Sunday timings" required /></label>
          <label>What the AI should know<textarea rows="8" value={form.body} maxLength={1500} onChange={(e) => setForm({ ...form, body: e.target.value })}
            placeholder="Write plain facts. e.g. From 1 to 15 November, 10% off general pest control for 2BHK and 3BHK homes in Jaipur. Book on /book." required />
            <small>{form.body.length}/1500 · The AI quotes this as a verified PestKill notice. It never overrides the safety rules (doses, prices from the price list).</small></label>
          <label className="ai-switch-row"><input type="checkbox" className="switch" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /><span><strong>{form.active ? 'Active' : 'Paused'}</strong><small>Paused notes are not used.</small></span></label>
          <div className="drawer-foot">
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save note'}</button>
          </div>
        </form>
      </aside>
    </div>
  );
};

const Notes = ({ notify }) => {
  const { data, setData, error, loading } = useLoad('/ai/admin/notes');
  const [editing, setEditing] = useState(null); // note, or {} for new
  const remove = async (n) => {
    if (!window.confirm(`Delete the note "${n.title}"? The AI stops using it at once.`)) return;
    try { await api(`/ai/admin/notes/${n.id}`, { method: 'DELETE' }); setData((rows) => rows.filter((x) => x.id !== n.id)); notify('Note deleted'); } catch (e) { notify(e.message, 'error'); }
  };
  return (
    <>
      <div className="toolbar">
        <span className="toolbar-count">Short facts the AI may answer from: current offers, timings, holidays, warranty policy, areas served.</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing({})}><Plus size={16} /> New note</button>
      </div>
      <State loading={loading && !data} error={error} empty={data?.length === 0 && 'No notes yet. Add one to teach the AI about an offer, timings or a policy.'}>
        <div className="ai-notes">
          {data?.map((n) => (
            <article key={n.id} className={`panel ai-note${n.is_active ? '' : ' paused'}`}>
              <header>
                <h3>{n.title}</h3>
                {!n.is_active && <span className="badge badge-neutral">Paused</span>}
                <button type="button" className="icon-btn" onClick={() => setEditing(n)} aria-label={`Edit note ${n.title}`}><Pencil size={15} /></button>
                <button type="button" className="icon-btn danger" onClick={() => remove(n)} aria-label={`Delete note ${n.title}`}><Trash2 size={15} /></button>
              </header>
              <p>{n.body}</p>
              <small className="adm-muted">Updated {fmtDate(n.updated_at)}</small>
            </article>
          ))}
        </div>
      </State>
      {editing && <NoteForm note={editing.id ? editing : null} notify={notify} onClose={() => setEditing(null)}
        onSaved={(r) => { setData((rows) => (editing.id ? rows.map((x) => (x.id === r.id ? r : x)) : [r, ...(rows || [])])); setEditing(null); }} />}
    </>
  );
};

/* Conversations ------------------------------------------------------------------------------- */

const Transcript = ({ id, onClose, onDeleted, notify }) => {
  const { data, error, loading } = useLoad(`/ai/admin/conversations/${id}`);
  const remove = async () => {
    if (!window.confirm('Delete this conversation permanently?')) return;
    try { await api(`/ai/admin/conversations/${id}`, { method: 'DELETE' }); notify('Conversation deleted'); onDeleted(id); } catch (e) { notify(e.message, 'error'); }
  };
  return (
    <div className="drawer-scrim" onMouseDown={onClose}>
      <aside className="drawer wide" onMouseDown={(e) => e.stopPropagation()} data-lenis-prevent>
        <header className="drawer-head">
          <div><span className="mono">Chat #{id}</span><h3>{data?.title || 'Conversation'}</h3></div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <State loading={loading && !data} error={error}>
          {data && (
            <>
              <p className="adm-muted">{data.user_name ? `${data.user_name} (${label(data.user_role)})` : 'Visitor (not signed in)'} · started {fmtDate(data.created_at)}</p>
              <div className="ai-transcript">
                {data.messages.map((m) => (
                  <div key={m.id} className={`ai-line ${m.role}`}>
                    <span className="who">{m.role === 'user' ? 'Visitor' : 'PestKill AI'} · {fmtDate(m.created_at)}{m.had_image ? <> · <ImageIcon size={12} /> photo</> : null}</span>
                    <p>{m.content}</p>
                    {m.role === 'assistant' && (m.rating || m.sources?.length > 0) && (
                      <small className="adm-muted">
                        {m.rating === 1 && <><ThumbsUp size={12} /> Helpful </>}
                        {m.rating === -1 && <><ThumbsDown size={12} /> Not helpful{m.note ? `: ${m.note}` : ''} </>}
                        {m.model ? ` · ${m.model}` : ''}
                      </small>
                    )}
                  </div>
                ))}
              </div>
              <div className="drawer-foot"><button type="button" className="btn btn-outline btn-sm danger" onClick={remove}><Trash2 size={14} /> Delete conversation</button></div>
            </>
          )}
        </State>
      </aside>
    </div>
  );
};

const Chats = ({ notify, open, setOpen }) => {
  const [rating, setRating] = useState('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => { const t = setTimeout(() => setQuery(q), 300); return () => clearTimeout(t); }, [q]);
  const qs = new URLSearchParams(Object.entries({ rating, q: query }).filter(([, v]) => v)).toString();
  const { data, setData, error, loading } = useLoad(`/ai/admin/conversations${qs ? `?${qs}` : ''}`);
  return (
    <>
      <div className="toolbar">
        <label className="search-field"><Search size={16} /><input placeholder="Search questions and answers" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="seg" role="tablist" aria-label="Filter">
          <button type="button" className={rating === '' ? 'active' : ''} onClick={() => setRating('')}>All</button>
          <button type="button" className={rating === 'down' ? 'active' : ''} onClick={() => setRating('down')}><ThumbsDown size={13} /> Not helpful</button>
        </div>
        <button type="button" className="btn btn-outline btn-sm" disabled={!data?.length} onClick={() => downloadCsv(csvName('ai-chats'),
          ['Chat', 'Started', 'Last message', 'Person', 'First question', 'Questions', 'Helpful', 'Not helpful'],
          data.map((c) => [c.id, fmtDate(c.created_at), fmtDate(c.updated_at), c.user_name ? `${c.user_name} (${c.user_role})` : 'Visitor', c.title, c.questions, c.up, c.down]))}>
          <Download size={15} /> Export CSV
        </button>
      </div>
      <State loading={loading && !data} error={error} empty={data?.length === 0 && (rating || query ? 'No conversations match.' : 'No conversations yet.')}>
        <div className="table-wrap">
          <table className="adm-table">
            <thead><tr><th>Last message</th><th>First question</th><th>Person</th><th>Questions</th><th>Feedback</th></tr></thead>
            <tbody>
              {data?.map((c) => (
                <tr key={c.id} onClick={() => setOpen(c.id)} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(c.id); }}>
                  <td className="nowrap">{fmtDate(c.updated_at)}</td>
                  <td className="clip">{c.title}</td>
                  <td>{c.user_name ? <>{c.user_name}<small>{label(c.user_role)}</small></> : <span className="adm-muted">Visitor</span>}</td>
                  <td>{c.questions}</td>
                  <td className="nowrap">{c.up > 0 && <><ThumbsUp size={13} /> {c.up} </>}{c.down > 0 && <><ThumbsDown size={13} /> {c.down}</>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </State>
      {open && <Transcript id={open} notify={notify} onClose={() => setOpen(null)} onDeleted={(id) => { setData((rows) => rows?.filter((c) => c.id !== id)); setOpen(null); }} />}
    </>
  );
};

/* Page ---------------------------------------------------------------------------------------- */

const AiAdmin = ({ notify = () => {} }) => {
  const [section, setSection] = useState('overview');
  const [openChat, setOpenChat] = useState(null);
  const showChat = (id) => { setOpenChat(id); setSection('chats'); };
  return (
    <>
      <div className="seg ai-sections" role="tablist" aria-label="PestKill AI">
        {SECTIONS.map(([id, text]) => (
          <button key={id} type="button" role="tab" aria-selected={section === id} className={section === id ? 'active' : ''} onClick={() => setSection(id)}>{text}</button>
        ))}
      </div>
      {section === 'overview' && <Overview openChat={showChat} />}
      {section === 'settings' && <Settings notify={notify} />}
      {section === 'notes' && <Notes notify={notify} />}
      {section === 'chats' && <Chats notify={notify} open={openChat} setOpen={setOpenChat} />}
    </>
  );
};

export default AiAdmin;
