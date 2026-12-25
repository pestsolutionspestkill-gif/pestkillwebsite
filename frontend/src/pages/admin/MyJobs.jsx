// Technician's day: online attendance (check in / check out with location), assigned jobs with start and
// finish times at the customer's place, the visit report and the chemicals used (name, quantity, unit).
import { useState } from 'react';
import { Phone, MessageCircle, MapPin, Clock, Navigation, CheckCircle, Play, LogIn, LogOut, Plus, Trash2, Timer, FlaskConical } from 'lucide-react';
import { api, reviewRequestLink } from '../../lib/api';
import { currentLocation, mapLink } from '../../lib/location';
import { useLoad, State, Badge, fmtDate } from './shared';
import JobPhotos from './JobPhotos';

export const CHEMICAL_UNITS = ['ml', 'L', 'g', 'kg', 'nos', 'tube', 'sachet', 'station'];
const time = (s) => (s ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) || s.includes('T') ? s : `${s.replace(' ', 'T')}Z`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '—');
export const duration = (mins) => (mins == null ? '—' : mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h ${mins % 60} min`);

/* Attendance ---------------------------------------------------------------------------------- */

const Attendance = ({ notify }) => {
  const { data, setData, reload } = useLoad('/attendance/me');
  const [busy, setBusy] = useState(false);
  const today = data?.today;
  const act = async (kind, extra = {}) => {
    setBusy(true);
    const location = await currentLocation();
    try {
      const row = await api(`/attendance/${kind}`, { method: 'POST', body: { location, ...extra } });
      setData((d) => ({ ...d, today: row }));
      notify(kind === 'check-in' ? `Checked in at ${time(row.check_in)}${location ? '' : ' (location not shared)'}` : `Checked out at ${time(row.check_out)}`);
      reload();
    } catch (e) {
      if (e.status === 409 && /in progress/i.test(e.message) && window.confirm(`${e.message}\n\nCheck out anyway?`)) { setBusy(false); act(kind, { force: true }); return; }
      notify(e.message, 'error');
    }
    setBusy(false);
  };
  if (!data) return null;
  return (
    <section className="att-card" aria-label="Attendance">
      <div className="att-main">
        <span className={`att-dot ${today ? (today.open ? 'on' : 'off') : ''}`} aria-hidden="true" />
        <div>
          <strong>{!today ? 'Not checked in today' : today.open ? `Checked in at ${time(today.check_in)}` : `Day done: ${time(today.check_in)} – ${time(today.check_out)}`}</strong>
          <small>{today ? `Worked ${duration(today.worked_minutes)}${today.auto ? ' · checked in automatically at the first job' : ''}` : 'Check in when you start your day. Your location is saved if you allow it.'}</small>
        </div>
      </div>
      <dl className="att-stats">
        <div><dt>Jobs done today</dt><dd>{data.todayWork.jobs}</dd></div>
        <div><dt>Time at customers</dt><dd>{duration(data.todayWork.service_minutes)}</dd></div>
        <div><dt>Days this month</dt><dd>{data.history.filter((h) => h.day.slice(0, 7) === new Date().toISOString().slice(0, 7)).length}</dd></div>
      </dl>
      {!today && <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => act('check-in')}><LogIn size={15} /> {busy ? 'Checking in…' : 'Check in'}</button>}
      {today?.open && <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => act('check-out')}><LogOut size={15} /> {busy ? 'Checking out…' : 'Check out'}</button>}
    </section>
  );
};

/* Chemicals ----------------------------------------------------------------------------------- */

const ChemicalRows = ({ rows, setRows, names, disabled }) => {
  const set = (i, k, v) => setRows(rows.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)));
  return (
    <div className="chem-rows">
      <span className="chem-title"><FlaskConical size={14} /> Chemicals used</span>
      {rows.map((r, i) => (
        <div key={i} className="chem-row">
          <input list="pk-chemicals" value={r.name} onChange={(e) => set(i, 'name', e.target.value)} placeholder="Product / chemical" aria-label="Chemical name" disabled={disabled} />
          <input type="number" min="0" step="any" value={r.qty} onChange={(e) => set(i, 'qty', e.target.value)} placeholder="Qty" aria-label="Quantity used" disabled={disabled} />
          <select value={r.unit} onChange={(e) => set(i, 'unit', e.target.value)} aria-label="Unit" disabled={disabled}>{CHEMICAL_UNITS.map((u) => <option key={u}>{u}</option>)}</select>
          <button type="button" className="icon-btn danger" onClick={() => setRows(rows.filter((_, idx) => idx !== i))} aria-label="Remove chemical" disabled={disabled}><Trash2 size={14} /></button>
        </div>
      ))}
      {!disabled && <button type="button" className="link-btn" onClick={() => setRows([...rows, { name: '', qty: '', unit: 'ml' }])}><Plus size={14} /> Add chemical</button>}
      <datalist id="pk-chemicals">{names.map((n) => <option key={n} value={n} />)}</datalist>
    </div>
  );
};

/* Job card ------------------------------------------------------------------------------------ */

const JobCard = ({ job, onSaved, notify, names }) => {
  const [notes, setNotes] = useState(job.completion_notes || '');
  const [chem, setChem] = useState(job.chemicals?.length ? job.chemicals.map((c) => ({ ...c, qty: String(c.qty) })) : []);
  const [busy, setBusy] = useState(false);
  const done = job.status === 'completed';
  const chemicals = chem.filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), qty: Number(c.qty), unit: c.unit }));

  const save = async (body, msg, withLocation = false) => {
    setBusy(true);
    const location = withLocation ? await currentLocation() : null;
    try { onSaved(await api(`/jobs/${job.id}`, { method: 'PATCH', body: { ...body, ...(location ? { location } : {}) } })); notify(msg); } catch (e) { notify(e.message, 'error'); }
    setBusy(false);
  };
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([job.address, job.city].filter(Boolean).join(', '))}`;

  return (
    <article className={`job-card ${done ? 'done' : ''}`}>
      <header>
        <div>
          <span className="mono">{job.ref}</span>
          <h3>{job.service || 'Inspection'}</h3>
          <p className="job-when"><Clock size={14} /> {job.scheduled_at ? fmtDate(job.scheduled_at) : `${job.preferred_date || ''} ${job.preferred_slot || ''}`}</p>
        </div>
        <Badge value={job.status} />
      </header>
      <dl className="job-facts">
        <div><dt>Customer</dt><dd>{job.name}</dd></div>
        <div><dt>Property</dt><dd>{job.property || '—'}</dd></div>
        <div><dt>Address</dt><dd>{[job.address, job.city].filter(Boolean).join(', ') || '—'}</dd></div>
        {job.message && <div><dt>Customer note</dt><dd className="pre">{job.message}</dd></div>}
        {job.internal_notes && <div><dt>Office note</dt><dd className="pre">{job.internal_notes}</dd></div>}
      </dl>
      {(job.started_at || job.completed_at) && (
        <ul className="job-times">
          <li><Play size={13} /> Started <strong>{time(job.started_at)}</strong>{job.start_lat != null && <a href={mapLink(job.start_lat, job.start_lng)} target="_blank" rel="noopener noreferrer">location</a>}</li>
          {job.completed_at && <li><CheckCircle size={13} /> Finished <strong>{time(job.completed_at)}</strong>{job.end_lat != null && <a href={mapLink(job.end_lat, job.end_lng)} target="_blank" rel="noopener noreferrer">location</a>}</li>}
          {job.service_minutes != null && <li><Timer size={13} /> Time on site <strong>{duration(job.service_minutes)}</strong></li>}
        </ul>
      )}
      <div className="job-actions">
        <a className="btn btn-sm btn-navy" href={`tel:${job.phone}`}><Phone size={14} /> Call</a>
        <a className="btn btn-sm btn-outline" href={maps} target="_blank" rel="noopener noreferrer"><Navigation size={14} /> Directions</a>
        {job.status === 'scheduled' && <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => save({ status: 'in_progress' }, 'Job started: time and location saved', true)}><Play size={14} /> Start job at site</button>}
      </div>
      {!done ? (
        <div className="job-report">
          <label>Visit report<textarea rows="3" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Areas treated, infestation level, advice given…" /></label>
          <ChemicalRows rows={chem} setRows={setChem} names={names} />
          <div className="job-report-actions">
            <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => save({ completionNotes: notes, chemicals }, 'Report saved')}>Save report</button>
            <button type="button" className="btn btn-sm btn-primary" disabled={busy || !notes.trim()} onClick={() => save({ status: 'completed', completionNotes: notes, chemicals }, 'Job completed: time and location saved', true)}><CheckCircle size={14} /> Mark completed</button>
          </div>
        </div>
      ) : (
        <div className="job-done-note">
          <p><CheckCircle size={15} /> Completed {fmtDate(job.completed_at)}</p>
          {job.chemicals?.length ? <ul className="chem-list">{job.chemicals.map((c, i) => <li key={i}>{c.name} <strong>{c.qty} {c.unit}</strong></li>)}</ul> : <small>{job.chemicals_used || 'No chemicals noted'}</small>}
          <a className="btn btn-sm btn-outline" href={reviewRequestLink(job)} target="_blank" rel="noopener noreferrer"><MessageCircle size={14} /> Ask for Google review</a>
        </div>
      )}
      <JobPhotos jobId={job.id} notify={notify} />
      <a className="job-map-link" href={maps} target="_blank" rel="noopener noreferrer"><MapPin size={13} /> Open in Google Maps</a>
    </article>
  );
};

const MyJobs = ({ notify }) => {
  const { data, setData, error, loading } = useLoad('/jobs/mine');
  const { data: catalogue } = useLoad('/products');
  // Chemical name suggestions from the shop catalogue (brand, name and active ingredient).
  const names = [...new Set((catalogue?.products || []).map((p) => `${p.brand} ${p.name}${p.technical ? ` (${p.technical})` : ''}`))].sort();
  const update = (job) => setData((rows) => rows.map((r) => (r.id === job.id ? job : r)));
  const open = (data || []).filter((j) => j.status !== 'completed');
  const done = (data || []).filter((j) => j.status === 'completed');
  return (
    <>
      <Attendance notify={notify} />
      <State loading={loading} error={error} empty={data?.length === 0 && 'No jobs assigned to you right now.'}>
        {open.length > 0 && <h3 className="group-title">Upcoming & in progress · {open.length}</h3>}
        <div className="job-grid">{open.map((j) => <JobCard key={j.id} job={j} onSaved={update} notify={notify} names={names} />)}</div>
        {done.length > 0 && <h3 className="group-title">Completed in the last 14 days · {done.length}</h3>}
        <div className="job-grid">{done.map((j) => <JobCard key={j.id} job={j} onSaved={update} notify={notify} names={names} />)}</div>
      </State>
    </>
  );
};

export default MyJobs;
