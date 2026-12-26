// Admin → Coupons: create, edit, expire and track coupon / offer codes. Customers apply them on the
// booking form (services) and PCO buyers at checkout (shop); invoices can carry them too.
import { useMemo, useState } from 'react';
import { Plus, Search, X, Pencil, Trash2, Download, Ban, Copy } from 'lucide-react';
import { api } from '../../lib/api';
import { useLoad, State, fmtDay, fmtDate, inr, label, downloadCsv, csvName } from './shared';

const TONE = { active: 'success', scheduled: 'info', expired: 'neutral', used_up: 'warning', inactive: 'neutral' };
const SCOPE = { all: 'Services and shop', services: 'Pest control services', shop: 'PCO shop orders' };
const empty = {
  code: '', title: '', description: '', kind: 'percent', value: '', appliesTo: 'all', minAmount: '', maxDiscount: '',
  startsOn: '', endsOn: '', usageLimit: '', perPhoneLimit: '', isActive: true, showOnSite: false,
};
const fromRow = (c) => ({
  code: c.code, title: c.title || '', description: c.description || '', kind: c.kind, value: c.value, appliesTo: c.applies_to,
  minAmount: c.min_amount ?? '', maxDiscount: c.max_discount ?? '', startsOn: c.starts_on || '', endsOn: c.ends_on || '',
  usageLimit: c.usage_limit ?? '', perPhoneLimit: c.per_phone_limit ?? '', isActive: Boolean(c.is_active), showOnSite: Boolean(c.show_on_site),
});
export const offerLabel = (c) => (c.kind === 'percent' ? `${c.value}% off` : `₹${Number(c.value).toLocaleString('en-IN')} off`);

const CouponForm = ({ coupon, onClose, onSaved, notify }) => {
  const [form, setForm] = useState(coupon ? fromRow(coupon) : empty);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, code: form.code.trim().toUpperCase() };
      const row = await api(coupon ? `/coupons/${coupon.id}` : '/coupons', { method: coupon ? 'PUT' : 'POST', body });
      notify(coupon ? `Coupon ${row.code} saved` : `Coupon ${row.code} created`);
      onSaved(row);
    } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  const used = coupon?.used_count > 0;
  return (
    <div className="drawer-scrim" onMouseDown={onClose}>
      <aside className="drawer" onMouseDown={(e) => e.stopPropagation()} data-lenis-prevent>
        <header className="drawer-head">
          <div><span className="mono">{coupon ? coupon.code : 'New coupon'}</span><h3>{coupon ? 'Edit coupon' : 'Create coupon'}</h3></div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <form className="inv-form" onSubmit={submit}>
          <div className="inv-grid">
            <label>Code<input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '') })}
              required minLength={3} maxLength={30} placeholder="e.g. WINTER10" disabled={used} title={used ? 'A used coupon keeps its code' : ''} /></label>
            <label>Title <small>(shown to customers)</small><input value={form.title} onChange={set('title')} maxLength={80} placeholder="e.g. Winter offer" /></label>
            <label className="span-2">Description <small>(optional)</small><input value={form.description} onChange={set('description')} maxLength={300} placeholder="e.g. On home pest control bookings in Jaipur" /></label>
            <label>Discount type<select value={form.kind} onChange={set('kind')}><option value="percent">Percent (%)</option><option value="flat">Flat amount (₹)</option></select></label>
            <label>{form.kind === 'percent' ? 'Discount %' : 'Discount ₹'}<input type="number" min="0.01" max={form.kind === 'percent' ? 100 : undefined} step="0.01" value={form.value} onChange={set('value')} required /></label>
            <label>Applies to<select value={form.appliesTo} onChange={set('appliesTo')}>{Object.entries(SCOPE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label>Minimum amount ₹ <small>(optional)</small><input type="number" min="0" step="1" value={form.minAmount} onChange={set('minAmount')} /></label>
            {form.kind === 'percent' && <label>Maximum discount ₹ <small>(optional)</small><input type="number" min="0" step="1" value={form.maxDiscount} onChange={set('maxDiscount')} /></label>}
            <label>Starts on <small>(optional)</small><input type="date" value={form.startsOn} onChange={set('startsOn')} /></label>
            <label>Ends on <small>(optional)</small><input type="date" value={form.endsOn} min={form.startsOn || undefined} onChange={set('endsOn')} /></label>
            <label>Total uses allowed <small>(optional)</small><input type="number" min="1" step="1" value={form.usageLimit} onChange={set('usageLimit')} placeholder="No limit" /></label>
            <label>Uses per mobile number <small>(optional)</small><input type="number" min="1" step="1" value={form.perPhoneLimit} onChange={set('perPhoneLimit')} placeholder="No limit" /></label>
            <label className="check-row span-2"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Active (customers can use it)</label>
            <label className="check-row span-2"><input type="checkbox" checked={form.showOnSite} onChange={set('showOnSite')} /> Show on the website as a current offer</label>
          </div>
          <p className="adm-muted">Bookings are priced after inspection, so a services coupon is noted on the booking and the discount is applied on the invoice. Shop coupons reduce the order total at checkout. Every change is written to the audit log.</p>
          <div className="drawer-foot">
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saving…' : coupon ? 'Save coupon' : 'Create coupon'}</button>
          </div>
        </form>
      </aside>
    </div>
  );
};

const Coupons = ({ notify }) => {
  const { data, setData, error, loading } = useLoad('/coupons');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState(null); // coupon row, 'new' or null
  const rows = useMemo(() => (data || []).filter((c) => (!status || c.status === status)
    && (!q || `${c.code} ${c.title || ''} ${c.description || ''}`.toLowerCase().includes(q.toLowerCase()))), [data, q, status]);

  const saved = (row) => {
    setData((list) => (list?.some((c) => c.id === row.id) ? list.map((c) => (c.id === row.id ? { ...c, ...row } : c)) : [row, ...(list || [])]));
    setEditing(null);
  };
  const expire = async (c) => {
    if (!window.confirm(`Expire ${c.code} now? It stops working today.`)) return;
    try { saved(await api(`/coupons/${c.id}/expire`, { method: 'POST' })); notify(`${c.code} expired`); } catch (e) { notify(e.message, 'error'); }
  };
  const remove = async (c) => {
    if (!window.confirm(`Delete ${c.code}? This cannot be undone.`)) return;
    try { const r = await api(`/coupons/${c.id}`, { method: 'DELETE' }); setData((list) => list.filter((x) => x.id !== c.id)); notify(r.message); } catch (e) { notify(e.message, 'error'); }
  };
  const copy = (code) => { navigator.clipboard?.writeText(code).then(() => notify(`${code} copied`)).catch(() => {}); };
  const active = (data || []).filter((c) => c.status === 'active').length;

  return (
    <>
      <div className="toolbar">
        <label className="search-field"><Search size={16} /><input placeholder="Search code or title" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>{Object.keys(TONE).map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
        <span className="toolbar-count">{data ? `${data.length} coupons · ${active} active` : ''}</span>
        <button type="button" className="btn btn-outline btn-sm" disabled={!data?.length} onClick={() => downloadCsv(csvName('coupons'),
          ['Code', 'Title', 'Status', 'Discount', 'Applies to', 'Min amount', 'Max discount', 'Starts', 'Ends', 'Uses', 'Use limit', 'Per mobile', 'Discount given', 'Last used', 'On website', 'Created by', 'Created'],
          data.map((c) => [c.code, c.title || '', label(c.status), offerLabel(c), SCOPE[c.applies_to], c.min_amount ?? '', c.max_discount ?? '', c.starts_on || '', c.ends_on || '',
            c.used_count, c.usage_limit ?? '', c.per_phone_limit ?? '', c.total_discount || 0, c.last_used_at ? fmtDate(c.last_used_at) : '', c.show_on_site ? 'Yes' : 'No', c.created_by_name || '', fmtDay(c.created_at)]))}>
          <Download size={15} /> Export CSV
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing('new')}><Plus size={16} /> New coupon</button>
      </div>
      <State loading={loading && !data} error={error} empty={data?.length === 0 && 'No coupons yet. Create one, for example WINTER10 for 10% off, and share the code with customers.'}>
        <div className="table-wrap">
          <table className="adm-table static">
            <thead><tr><th>Code</th><th>Offer</th><th>Valid</th><th>Uses</th><th>Status</th><th /></tr></thead>
            <tbody>{rows.map((c) => (
              <tr key={c.id}>
                <td><strong className="mono">{c.code}</strong><small>{c.title || ''}{c.show_on_site ? ' · on website' : ''}</small></td>
                <td><strong>{offerLabel(c)}</strong><small>{SCOPE[c.applies_to]}{c.min_amount ? ` · min ${inr(c.min_amount)}` : ''}{c.max_discount ? ` · max ${inr(c.max_discount)}` : ''}</small></td>
                <td className="nowrap">{c.starts_on || c.ends_on ? `${c.starts_on ? fmtDay(c.starts_on) : 'Now'} – ${c.ends_on ? fmtDay(c.ends_on) : 'no end'}` : 'Always'}</td>
                <td>{c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ''}<small>{c.total_discount ? `${inr(c.total_discount)} given` : ''}</small></td>
                <td><span className={`badge badge-${TONE[c.status] || 'neutral'}`}>{label(c.status)}</span></td>
                <td className="row-actions">
                  <button type="button" className="icon-btn" onClick={() => copy(c.code)} title="Copy code" aria-label={`Copy ${c.code}`}><Copy size={15} /></button>
                  <button type="button" className="icon-btn" onClick={() => setEditing(c)} title="Edit" aria-label={`Edit ${c.code}`}><Pencil size={15} /></button>
                  {['active', 'scheduled'].includes(c.status) && <button type="button" className="text-btn danger" onClick={() => expire(c)}><Ban size={14} /> Expire</button>}
                  {!c.used_count && <button type="button" className="icon-btn danger" onClick={() => remove(c)} title="Delete" aria-label={`Delete ${c.code}`}><Trash2 size={15} /></button>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </State>
      {editing && <CouponForm key={editing === 'new' ? 'new' : editing.id} coupon={editing === 'new' ? null : editing} notify={notify} onClose={() => setEditing(null)} onSaved={saved} />}
    </>
  );
};

export default Coupons;
