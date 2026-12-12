import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Star, BadgeCheck, MessageSquareText, EyeOff, Eye, HelpCircle } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import './ProductReviews.css';

const WORDS = ['', 'Very bad', 'Bad', 'Good', 'Very good', 'Excellent'];
const day = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/** Green "4.3 ★" pill (red below 2, amber below 3), with an optional count. */
export const RatingPill = ({ avg, count, large = false }) => {
  if (avg == null) return null;
  const tone = avg >= 3 ? 'good' : avg >= 2 ? 'mid' : 'bad';
  return (
    <span className={`rp ${large ? 'rp-lg' : ''}`}>
      <span className={`rp-pill ${tone}`}>{Number(avg).toFixed(1)} <Star size={large ? 14 : 11} fill="currentColor" strokeWidth={0} /></span>
      {count != null && <span className="rp-count">({count.toLocaleString('en-IN')})</span>}
    </span>
  );
};

const Stars = ({ value, onChange }) => (
  <div className="rv-stars" role="radiogroup" aria-label="Your rating">
    {[1, 2, 3, 4, 5].map((n) => (
      <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
        className={n <= value ? 'on' : ''} onClick={() => onChange(n)}>
        <Star size={30} fill={n <= value ? 'currentColor' : 'none'} />
      </button>
    ))}
    {value > 0 && <span className="rv-word">{WORDS[value]}</span>}
  </div>
);

/** Ratings & reviews and questions & answers for one product (all pack sizes share them). */
const ProductReviews = ({ product }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [d, setD] = useState(null);
  const [form, setForm] = useState(null); // { rating, title, body }
  const [ask, setAsk] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(() => {
    api(`/product-reviews/${product.id}`).then(setD).catch(() => setD({ summary: { avg: null, count: 0, stars: {} }, reviews: [], questions: [] }));
  }, [product.id]);
  useEffect(() => { setD(null); setForm(null); load(); }, [load]);

  const openForm = () => setForm({ rating: d?.mine?.rating || 0, title: d?.mine?.title || '', body: d?.mine?.body || '' });
  const save = async (e) => {
    e.preventDefault();
    if (!form.rating) { setErr('Tap the stars to rate.'); return; }
    setBusy(true); setErr('');
    try {
      await api(`/product-reviews/${product.id}`, { method: 'POST', body: form });
      setForm(null); setMsg('Thanks for your review!'); load();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const postQuestion = async (e) => {
    e.preventDefault();
    if (ask.trim().length < 5) { setErr('Write your question (at least 5 characters).'); return; }
    setBusy(true); setErr('');
    try {
      await api(`/product-reviews/${product.id}/questions`, { method: 'POST', body: { question: ask.trim() } });
      setAsk(''); setMsg('Question posted. Our team will answer soon.'); load();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const answer = async (q) => {
    const a = window.prompt(`Answer: ${q.question}`, q.answer || '');
    if (a == null) return;
    try { await api(`/product-reviews/questions/${q.id}/answer`, { method: 'POST', body: { answer: a } }); load(); } catch (x) { setErr(x.message); }
  };
  const moderate = async (r) => {
    const hide = r.status !== 'hidden';
    const reason = hide ? window.prompt('Why hide this review?') : null;
    if (hide && !reason) return;
    try { await api(`/product-reviews/reviews/${r.id}/moderate`, { method: 'POST', body: { hidden: hide, reason } }); load(); } catch (x) { setErr(x.message); }
  };

  const s = d?.summary;
  const count = s?.count || 0;
  const reviews = d?.reviews || [];
  const shown = showAll ? reviews : reviews.slice(0, 6);
  const login = <Link to="/login" state={{ from: location.pathname }}>Sign in</Link>;

  return (
    <div className="rv-wrap">
      <section className="rv-card" id="reviews" aria-labelledby="rv-h">
        <div className="rv-head">
          <h2 id="rv-h">Ratings &amp; Reviews</h2>
          {user ? <button type="button" className="btn btn-outline btn-sm" onClick={openForm} disabled={!d}>{d?.mine ? 'Edit your review' : 'Rate product'}</button>
            : <span className="rv-muted">{login} to rate this product</span>}
        </div>
        {msg && <p className="rv-ok" role="status">{msg}</p>}
        {err && <p className="form-error">{err}</p>}
        {!d && <span className="spinner" />}
        {d && count > 0 && (
          <div className="rv-summary">
            <div className="rv-big">
              <strong>{s.avg} <Star size={24} fill="currentColor" strokeWidth={0} /></strong>
              <span>{count.toLocaleString('en-IN')} rating{count === 1 ? '' : 's'}</span>
            </div>
            <div className="rv-bars">
              {[5, 4, 3, 2, 1].map((n) => (
                <div key={n} className="rv-bar">
                  <span>{n} ★</span>
                  <i><b className={n >= 3 ? 'good' : n === 2 ? 'mid' : 'bad'} style={{ width: `${count ? ((s.stars[n] || 0) / count) * 100 : 0}%` }} /></i>
                  <em>{s.stars[n] || 0}</em>
                </div>
              ))}
            </div>
          </div>
        )}
        {d && count === 0 && !form && <p className="rv-muted">No reviews yet. Used this product? Share your experience to help other buyers.</p>}

        {form && (
          <form className="rv-form" onSubmit={save}>
            <Stars value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
            <input placeholder="Title (optional)" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <textarea placeholder="What did you like or dislike? How did you use it? (optional)" maxLength={2000} rows={4}
              value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            <div className="rv-form-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Submit review'}</button>
            </div>
          </form>
        )}

        <ul className="rv-list">
          {shown.map((r) => (
            <li key={r.id} className={r.status === 'hidden' ? 'is-hidden' : ''}>
              <div className="rv-line">
                <RatingPill avg={r.rating} />
                {r.title && <strong>{r.title}</strong>}
                {d?.can_moderate && (
                  <button type="button" className="rv-mod" onClick={() => moderate(r)} title={r.status === 'hidden' ? 'Show again' : 'Hide'}>
                    {r.status === 'hidden' ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                )}
              </div>
              {r.body && <p>{r.body}</p>}
              <div className="rv-meta">
                <span>{r.author_name}</span>
                {r.verified_buyer && <span className="rv-verified"><BadgeCheck size={14} /> Verified buyer</span>}
                <span>{day(r.created_at)}</span>
                {r.status === 'hidden' && <span className="rv-hidden">Hidden{r.hidden_reason ? `: ${r.hidden_reason}` : ''}</span>}
              </div>
            </li>
          ))}
        </ul>
        {reviews.length > 6 && !showAll && <button type="button" className="text-btn" onClick={() => setShowAll(true)}>All {reviews.length} reviews</button>}
      </section>

      <section className="rv-card" aria-labelledby="qa-h">
        <div className="rv-head">
          <h2 id="qa-h"><MessageSquareText size={20} /> Questions &amp; Answers</h2>
        </div>
        {user ? (
          <form className="qa-ask" onSubmit={postQuestion}>
            <input placeholder="Have a question? e.g. Is it safe around pets?" maxLength={600} value={ask} onChange={(e) => setAsk(e.target.value)} />
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>Ask</button>
          </form>
        ) : <p className="rv-muted">{login} to ask a question — our experts answer.</p>}
        {d && d.questions.length === 0 && <p className="rv-muted">No questions yet.</p>}
        <ul className="qa-list">
          {(d?.questions || []).map((q) => (
            <li key={q.id}>
              <p className="qa-q"><HelpCircle size={15} /> <strong>Q:</strong> {q.question}</p>
              {q.answer ? <p className="qa-a"><strong>A:</strong> {q.answer}</p> : <p className="rv-muted qa-wait">Waiting for an answer from PestKill</p>}
              <div className="rv-meta">
                <span>{q.author_name}</span><span>{day(q.created_at)}</span>
                {d?.can_moderate && <button type="button" className="text-btn" onClick={() => answer(q)}>{q.answer ? 'Edit answer' : 'Answer'}</button>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default ProductReviews;
