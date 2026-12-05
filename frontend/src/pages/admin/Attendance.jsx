// Office view of field staff: attendance (check-in / check-out with location), jobs completed, time spent
// at customers' places and chemicals used, for a date range. The owner can correct a day's times.
import { useState } from 'react';
import { Download, MapPin, Pencil, AlertTriangle, ChevronDown } from 'lucide-react';
import { api } from '../../lib/api';
import { mapLink } from '../../lib/location';
import { useAuth } from '../../context/AuthContext';
import { useLoad, State, downloadCsv, csvName } from './shared';
import { duration } from './MyJobs';

const istDay = (d = new Date()) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const daysAgo = (n) => istDay(new Date(Date.now() - n * 86400000));
const parse = (s) => (s ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) || s.includes('T') ? s : `${s.replace(' ', 'T')}Z`) : null);
const time = (s) => (s ? parse(s).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '—');
const hhmm = (s) => (s ? parse(s).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }) : '');
const dayLabel = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const Where = ({ lat, lng }) => (lat != null ? <a className="att-loc" href={mapLink(lat, lng)} target="_blank" rel="noopener noreferrer"><MapPin size={12} /> map</a> : <span className="adm-muted att-loc">no location</span>);

const RANGES = [['Today', 0], ['7 days', 6], ['30 days', 29]];

const EditTimes = ({ a, onSaved, onClose, notify }) => {
  const [form, setForm] = useState({ checkIn: hhmm(a.check_in), checkOut: hhmm(a.check_out), note: a.note || '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { onSaved(await api(`/attendance/${a.id}`, { method: 'PATCH', body: { ...form, checkOut: form.checkOut || null } })); notify('Attendance corrected'); } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <form className="att-edit" onSubmit={submit}>
      <label>Check-in<input type="time" value={form.checkIn} onChange={(e) => setForm({ ...form, checkIn: e.target.value })} required /></label>
      <label>Check-out<input type="time" value={form.checkOut} onChange={(e) => setForm({ ...form, checkOut: e.target.value })} /></label>
      <label className="grow">Note<input value={form.note} maxLength={200} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Reason for the correction" /></label>
      <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>Save</button>
      <button type="button" className="btn btn-sm btn-outline" onClick={onClose}>Cancel</button>
    </form>
  );
};

const Person = ({ p, isOwner, notify, onChanged }) => {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const s = p.summary;
  return (
    <article className="att-person panel">
      <button type="button" className="att-person-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div><h3>{p.name}</h3><small>{p.role === 'manager' ? 'Manager' : 'Technician'}{p.phone ? ` · ${p.phone}` : ''}</small></div>
        <dl>
          <div><dt>Days present</dt><dd>{s.days_present}</dd></div>
          <div><dt>Hours worked</dt><dd>{duration(s.worked_minutes)}</dd></div>
          <div><dt>Services done</dt><dd>{s.jobs_completed}</dd></div>
          <div><dt>Time at customers</dt><dd>{duration(s.service_minutes)}</dd></div>
        </dl>
        <ChevronDown size={18} className={open ? 'rot' : ''} />
      </button>
      {s.missing_check_out > 0 && <p className="att-warn"><AlertTriangle size={14} /> {s.missing_check_out} day{s.missing_check_out > 1 ? 's' : ''} without check-out.</p>}
      {open && (
        <div className="att-detail">
          {p.chemicals.length > 0 && (
            <div className="att-chem"><strong>Chemicals used</strong>
              <ul>{p.chemicals.map((c) => <li key={`${c.name}|${c.unit}`}>{c.name} <b>{c.qty} {c.unit}</b> <small>({c.jobs} job{c.jobs > 1 ? 's' : ''})</small></li>)}</ul>
            </div>
          )}
          {p.days.length === 0 && <p className="adm-muted">No attendance or completed jobs in this period.</p>}
          {p.days.map((d) => (
            <div key={d.day} className="att-day">
              <div className="att-day-head">
                <strong>{dayLabel(d.day)}</strong>
                {d.attendance ? (
                  <span>
                    In {time(d.attendance.check_in)} <Where lat={d.attendance.check_in_lat} lng={d.attendance.check_in_lng} />
                    {' · '}Out {d.attendance.check_out ? <>{time(d.attendance.check_out)} <Where lat={d.attendance.check_out_lat} lng={d.attendance.check_out_lng} /></> : <em>not checked out</em>}
                    {' · '}{duration(d.attendance.worked_minutes)}
                    {d.attendance.auto ? <small className="adm-muted"> · auto check-in</small> : null}
                    {d.attendance.edited_by ? <small className="adm-muted"> · corrected{d.attendance.note ? `: ${d.attendance.note}` : ''}</small> : null}
                  </span>
                ) : <span className="adm-muted">No check-in</span>}
                {isOwner && d.attendance && <button type="button" className="icon-btn" onClick={() => setEditing(d.attendance.id)} aria-label={`Correct times for ${p.name} on ${d.day}`}><Pencil size={14} /></button>}
              </div>
              {editing === d.attendance?.id && <EditTimes a={d.attendance} notify={notify} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); onChanged(); }} />}
              {d.jobs.length > 0 && (
                <table className="adm-table static att-jobs">
                  <thead><tr><th>Job</th><th>Started</th><th>Finished</th><th>On site</th><th>Chemicals</th></tr></thead>
                  <tbody>{d.jobs.map((j) => (
                    <tr key={j.id}>
                      <td><span className="mono">{j.ref}</span><small>{j.service}{j.city ? ` · ${j.city}` : ''}</small></td>
                      <td className="nowrap">{time(j.started_at)} {j.started_at && <Where lat={j.start_lat} lng={j.start_lng} />}</td>
                      <td className="nowrap">{time(j.completed_at)} <Where lat={j.end_lat} lng={j.end_lng} /></td>
                      <td className="nowrap">{duration(j.service_minutes)}</td>
                      <td>{j.chemicals.length ? j.chemicals.map((c) => `${c.name} ${c.qty} ${c.unit}`).join(', ') : (j.chemicals_used || '—')}</td>
                    </tr>
                  ))}</tbody>
                </table>
              )}
            </div>
          ))}
        </div>
      )}
    </article>
  );
};

const Attendance = ({ notify }) => {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';
  const [from, setFrom] = useState(daysAgo(6));
  const [to, setTo] = useState(istDay());
  const [who, setWho] = useState('');
  const qs = new URLSearchParams(Object.entries({ from, to, userId: who }).filter(([, v]) => v)).toString();
  const { data, error, loading, reload } = useLoad(`/attendance/report?${qs}`);
  const { data: all } = useLoad('/attendance/report?from=' + daysAgo(0));
  const staff = all?.people || [];
  const setRange = (n) => { setFrom(daysAgo(n)); setTo(istDay()); };

  const exportCsv = () => downloadCsv(csvName(`attendance-${from}-to-${to}`),
    ['Name', 'Role', 'Date', 'Check-in', 'Check-out', 'Hours worked', 'Auto check-in', 'Jobs completed', 'Time at customers (min)', 'Job refs', 'Chemicals'],
    data.people.flatMap((p) => p.days.map((d) => [p.name, p.role, d.day, d.attendance ? time(d.attendance.check_in) : '', d.attendance?.check_out ? time(d.attendance.check_out) : '',
      d.attendance?.worked_minutes != null ? (d.attendance.worked_minutes / 60).toFixed(2) : '', d.attendance?.auto ? 'yes' : '', d.jobs.length,
      d.jobs.reduce((s, j) => s + (j.service_minutes || 0), 0), d.jobs.map((j) => j.ref).join(' '),
      d.jobs.flatMap((j) => j.chemicals.map((c) => `${c.name} ${c.qty} ${c.unit}`)).join('; ')])));

  return (
    <>
      <div className="toolbar">
        <div className="seg" role="tablist" aria-label="Period">
          {RANGES.map(([t, n]) => <button key={t} type="button" className={from === daysAgo(n) && to === istDay() ? 'active' : ''} onClick={() => setRange(n)}>{t}</button>)}
        </div>
        <label className="att-date">From<input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
        <label className="att-date">To<input type="date" value={to} min={from} max={istDay()} onChange={(e) => e.target.value && setTo(e.target.value)} /></label>
        <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Staff member"><option value="">All field staff</option>{staff.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <button type="button" className="btn btn-outline btn-sm" disabled={!data?.people?.length} onClick={exportCsv}><Download size={15} /> Export CSV</button>
      </div>
      <State loading={loading && !data} error={error} empty={data?.people?.length === 0 && 'No technicians or managers yet. Add them in Team.'}>
        <div className="att-people">
          {data?.people?.map((p) => <Person key={p.id} p={p} isOwner={isOwner} notify={notify} onChanged={reload} />)}
        </div>
      </State>
    </>
  );
};

export default Attendance;
