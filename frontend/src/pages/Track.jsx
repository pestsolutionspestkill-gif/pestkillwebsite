import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, CircleCheck, Circle, CircleX, CalendarDays, Clock, Home, ShieldCheck, Phone, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import businessConfig from '../data/businessConfig';
import './Verify.css';
import './Track.css';

const STEPS = [
  { key: 'new', label: 'Request received', note: 'We have your request.' },
  { key: 'contacted', label: 'We called you', note: 'Availability and details checked.' },
  { key: 'scheduled', label: 'Visit scheduled', note: 'A technician is booked for you.' },
  { key: 'in_progress', label: 'Treatment in progress', note: 'Our team is at work.' },
  { key: 'completed', label: 'Completed', note: 'Treatment done and report filed.' },
];

const when = (s, withTime = false) => {
  if (!s) return null;
  const d = new Date(String(s).includes('T') ? s : `${String(s).replace(' ', 'T')}${/\d{2}:\d{2}/.test(s) ? 'Z' : ''}`);
  if (Number.isNaN(d.getTime())) return String(s);
  return d.toLocaleString('en-IN', withTime
    ? { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }
    : { day: 'numeric', month: 'long', year: 'numeric' });
};

// Public page: a customer checks the progress of a request with its reference and mobile number.
const Track = () => {
  const [params] = useSearchParams();
  const [ref, setRef] = useState(params.get('ref') || '');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState({ loading: false, data: null, error: '' });

  useEffect(() => { const r = params.get('ref'); if (r) setRef(r); }, [params]);

  const submit = async (e) => {
    e.preventDefault();
    setState({ loading: true, data: null, error: '' });
    try {
      const data = await api('/leads/track', { method: 'POST', body: { ref: ref.trim(), phone: phone.trim() } });
      setState({ loading: false, data, error: '' });
    } catch (err) {
      setState({ loading: false, data: null, error: err.message || 'Could not check right now. Please try again.' });
    }
  };

  const d = state.data;
  const cancelled = d?.status === 'cancelled';
  const at = d ? STEPS.findIndex((s) => s.key === d.status) : -1;
  const phoneNumber = businessConfig.phoneNumber;

  return (
    <div className="verify-page track-page">
      <div className="verify-card">
        <span className="verify-badge"><Search size={15} /> Track my request</span>
        <h1>Where is my booking?</h1>
        <p className="verify-muted">Enter the reference you got after booking (for example PK1AB23CD) and the mobile number you booked with. No account needed.</p>

        <form className="track-form" onSubmit={submit}>
          <label>
            <span>Request reference</span>
            <input className="form-input" value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} placeholder="PK1AB23CD" autoComplete="off" required maxLength={40} />
          </label>
          <label>
            <span>Mobile number</span>
            <input className="form-input" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" autoComplete="tel" required maxLength={16} />
          </label>
          <button type="submit" className="btn btn-primary" disabled={state.loading}>{state.loading ? 'Checking…' : 'Track'} {!state.loading && <ArrowRight size={16} />}</button>
        </form>

        {state.error && <div className="verify-result bad" role="alert"><CircleX size={30} /><div><h2>Not found</h2><p>{state.error}</p></div></div>}

        {d && (
          <section className="track-result" aria-live="polite">
            <header className="track-head">
              <div>
                <small>Reference {d.ref}</small>
                <h2>{d.service || 'Inspection request'}</h2>
              </div>
              <span className={`track-pill s-${d.status}`}>{cancelled ? 'Cancelled' : STEPS[at]?.label}</span>
            </header>

            {cancelled ? (
              <p className="track-cancel">This request was cancelled. If that is a mistake, call us on <a href={`tel:${phoneNumber}`}>{phoneNumber}</a> and we will set it up again.</p>
            ) : (
              <ol className="track-steps">
                {STEPS.map((s, i) => {
                  const done = i < at || d.status === 'completed';
                  const cur = i === at && d.status !== 'completed';
                  return (
                    <li key={s.key} className={done ? 'done' : cur ? 'current' : ''} aria-current={cur ? 'step' : undefined}>
                      <span className="track-dot">{done ? <CircleCheck size={20} /> : <Circle size={20} />}</span>
                      <div><strong>{s.label}</strong><span>{s.note}</span></div>
                    </li>
                  );
                })}
              </ol>
            )}

            <dl className="verify-grid">
              {d.property && <div><dt><Home size={13} /> Property</dt><dd>{d.property}</dd></div>}
              {d.preferred_date && <div><dt><CalendarDays size={13} /> Preferred</dt><dd>{when(d.preferred_date)}{d.preferred_slot ? ` · ${d.preferred_slot}` : ''}</dd></div>}
              {d.scheduled_at && <div><dt><Clock size={13} /> Scheduled visit</dt><dd>{when(d.scheduled_at, true)}</dd></div>}
              {d.completed_at && <div><dt><CircleCheck size={13} /> Completed on</dt><dd>{when(d.completed_at)}</dd></div>}
              {d.warranty_status && (
                <div className={`span-2 warranty ${d.warranty_status.active ? 'on' : ''}`}>
                  <dt><ShieldCheck size={13} /> Warranty</dt>
                  <dd>{d.warranty_status.active ? `${d.warranty_status.days_left} days left · until ${when(d.warranty_status.until)}` : `Ended on ${when(d.warranty_status.until)}`}</dd>
                </div>
              )}
              <div className="span-2"><dt>Requested on</dt><dd>{when(d.created_at)}</dd></div>
            </dl>

            <div className="track-actions">
              {d.status === 'completed' && <Link to={`/verify/${d.ref}`} className="btn btn-outline btn-sm"><ShieldCheck size={15} /> Verify certificate</Link>}
              <a href={`tel:${phoneNumber}`} className="btn btn-outline btn-sm"><Phone size={15} /> Call us</a>
              <Link to="/register" className="btn btn-navy btn-sm">Create account for photos &amp; report</Link>
            </div>
          </section>
        )}

        <p className="verify-foot">Lost your reference? Call <a href={`tel:${phoneNumber}`}>{phoneNumber}</a>. With an account, every booking, report and invoice is in <Link to="/dashboard">My account</Link>.</p>
      </div>
    </div>
  );
};

export default Track;
