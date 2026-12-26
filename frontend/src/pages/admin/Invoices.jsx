import { useEffect, useState } from 'react';
import { Plus, Search, X, Printer, Trash2, Pencil, Download, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useLoad, State, Badge, fmtDay, inr, parseDate, downloadCsv, csvName, label } from './shared';

const emptyItem = { description: '', qty: 1, unit: 'nos', rate: '' };
// Invoice date in the Indian calendar (YYYY-MM-DD) for the date field.
const istDay = (s) => (s ? new Date(parseDate(s).getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10) : '');
const today = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

// Warranty choices on the invoice; "custom" shows a free-text period such as "18 months".
export const WARRANTY_PRESETS = ['30 days', '90 days', '6 months', '1 year', '2 years', '3 years', '5 years', '10 years'];
export const DEFAULT_WARRANTY_TERMS = 'Free re-treatment within the warranty period if the treated pest returns, after inspection by PestKill. '
  + 'Valid only when the treated areas are not structurally altered, no other chemical treatment is done in between, and recurrence is reported promptly. '
  + 'The warranty covers the treated pest(s) and premises named on this invoice.';
const presetOf = (w) => (!w ? '' : WARRANTY_PRESETS.includes(w) ? w : 'custom');
// Days in a warranty text ("1 year", "90 days"); same rule as the server.
const warrantyDays = (text) => {
  const m = /(\d+(?:\.\d+)?)\s*-?\s*(day|week|month|year|yr)s?/i.exec(String(text || ''));
  if (!m) return null;
  const unit = m[2].toLowerCase() === 'yr' ? 'year' : m[2].toLowerCase();
  return Math.round(Number(m[1]) * { day: 1, week: 7, month: 30, year: 365 }[unit]);
};
// Calendar dates (YYYY-MM-DD) shown as "3 Dec 2027" in every browser and time zone.
export const dayLabel = (d) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

/** "1 year · till 03 Dec 2027" with an active / ended badge, for lists. */
export const WarrantyNote = ({ inv }) => {
  if (!inv.warranty) return <small className="adm-muted">No warranty</small>;
  const w = inv.warranty_status;
  return (
    <span className="inv-warranty">
      <ShieldCheck size={14} /> {inv.warranty}
      {w && <small className={w.active ? 'ok' : 'ended'}>{w.active ? `till ${dayLabel(w.until)} · ${w.days_left} days left` : `ended ${dayLabel(w.until)}`}</small>}
    </span>
  );
};

// Create an invoice (from a booking or blank), or, with `invoice`, edit one (owner only).
export const InvoiceForm = ({ lead, invoice, onClose, onCreated, onSaved, notify }) => {
  const editing = Boolean(invoice);
  const [form, setForm] = useState(editing ? {
    customerName: invoice.customer_name || '', customerPhone: invoice.customer_phone || '', customerEmail: invoice.customer_email || '',
    customerAddress: invoice.customer_address || '', customerGstin: invoice.customer_gstin || '', gstRate: invoice.gst_rate, notes: invoice.notes || '',
    status: invoice.status, issuedOn: istDay(invoice.issued_at),
    warranty: invoice.warranty || '', warrantyStart: invoice.warranty_start || '', warrantyTerms: invoice.warranty_terms || '',
    couponCode: invoice.coupon_code || '', discount: invoice.coupon_code ? '' : (invoice.discount ?? ''),
  } : {
    customerName: lead?.name || '', customerPhone: lead?.phone || '', customerEmail: lead?.email || '',
    customerAddress: [lead?.address, lead?.city].filter(Boolean).join(', '), customerGstin: '', gstRate: 18, notes: '',
    warranty: lead?.warranty || '', warrantyStart: istDay(lead?.completed_at) || today(), warrantyTerms: lead?.warranty ? DEFAULT_WARRANTY_TERMS : '',
    couponCode: lead?.coupon_code || '', discount: '',
  });
  const [preset, setPreset] = useState(presetOf(form.warranty));
  const days = warrantyDays(form.warranty);
  const chooseWarranty = (v) => {
    setPreset(v);
    if (v === '') setForm({ ...form, warranty: '' });
    else setForm({ ...form, warranty: v === 'custom' ? (presetOf(form.warranty) === 'custom' ? form.warranty : '') : v,
      warrantyStart: form.warrantyStart || today(), warrantyTerms: form.warrantyTerms || DEFAULT_WARRANTY_TERMS });
  };
  const [items, setItems] = useState(editing
    ? invoice.items.map((it) => ({ description: it.description, qty: it.qty, unit: it.unit || 'nos', rate: it.rate }))
    : [lead ? { description: lead.service || 'Pest control service', qty: lead.area_sqft || 1, unit: lead.area_sqft ? 'sq.ft.' : 'nos', rate: lead.area_sqft ? '' : (lead.amount || '') } : { ...emptyItem }]);
  const [busy, setBusy] = useState(false);

  const gross = items.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.rate) || 0), 0);
  // Coupon terms for the preview; the server works out the same discount when the invoice is saved.
  const [couponInfo, setCouponInfo] = useState(null);
  const code = String(form.couponCode || '').trim().toUpperCase();
  useEffect(() => {
    if (!code) { setCouponInfo(null); return undefined; }
    let live = true;
    const t = setTimeout(() => api(`/coupons/lookup/${encodeURIComponent(code)}`).then((c) => live && setCouponInfo(c)).catch(() => live && setCouponInfo({ missing: true })), 350);
    return () => { live = false; clearTimeout(t); };
  }, [code]);
  const couponOff = couponInfo && !couponInfo.missing && !(couponInfo.min_amount != null && gross < couponInfo.min_amount)
    ? Math.min(gross, couponInfo.max_discount != null ? Math.min(couponInfo.max_discount, couponInfo.kind === 'percent' ? gross * couponInfo.value / 100 : couponInfo.value) : (couponInfo.kind === 'percent' ? gross * couponInfo.value / 100 : couponInfo.value))
    : 0;
  const discount = code ? couponOff : Math.min(gross, Number(form.discount) || 0);
  const subtotal = gross - discount;
  const gst = (subtotal * Number(form.gstRate)) / 100;
  const setItem = (i, k, v) => setItems((rows) => rows.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        if (preset === 'custom' && form.warranty && !days) throw new Error('Write the warranty period with a number and unit, e.g. "18 months".');
        const inv = await api(`/invoices/${invoice.id}`, { method: 'PUT', body: { ...form, couponCode: code || null, discount: code ? null : form.discount, gstRate: Number(form.gstRate), items } });
        notify(`Invoice ${inv.number} updated`);
        onSaved(inv);
      } else {
        if (preset === 'custom' && form.warranty && !days) throw new Error('Write the warranty period with a number and unit, e.g. "18 months".');
        const inv = await api('/invoices', { method: 'POST', body: { ...form, couponCode: code || null, discount: code ? null : form.discount, leadId: lead?.id, gstRate: Number(form.gstRate), items } });
        notify(`Invoice ${inv.number} created`);
        onCreated(inv);
      }
    } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };

  return (
    <div className="drawer-scrim" onMouseDown={onClose}>
      <aside className="drawer wide" onMouseDown={(e) => e.stopPropagation()} data-lenis-prevent>
        <header className="drawer-head">
          <div><span className="mono">{editing ? invoice.number : lead ? lead.ref : 'New invoice'}</span><h3>{editing ? 'Edit invoice' : 'Create invoice'}</h3></div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <form className="inv-form" onSubmit={submit}>
          <div className="inv-grid">
            <label>Customer name<input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required /></label>
            <label>Mobile<input value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} required /></label>
            <label>Email<input type="email" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} /></label>
            <label>Customer GSTIN <small>(optional)</small><input value={form.customerGstin} onChange={(e) => setForm({ ...form, customerGstin: e.target.value })} /></label>
            <label className="span-2">Billing address<input value={form.customerAddress} onChange={(e) => setForm({ ...form, customerAddress: e.target.value })} /></label>
            {editing && <>
              <label>Invoice date<input type="date" value={form.issuedOn} max={today()} onChange={(e) => setForm({ ...form, issuedOn: e.target.value })} required /></label>
              <label>Status<select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="unpaid">Unpaid</option><option value="paid">Paid</option><option value="void">Void</option>
              </select></label>
            </>}
          </div>

          <h4>Line items</h4>
          <div className="inv-items">
            <div className="inv-item head"><span>Description</span><span>Qty</span><span>Unit</span><span>Rate (₹)</span><span>Amount</span><span /></div>
            {items.map((it, i) => (
              <div key={i} className="inv-item">
                <input value={it.description} onChange={(e) => setItem(i, 'description', e.target.value)} placeholder="Service description" required />
                <span className="cell-label">Qty</span><span className="cell-label">Unit</span><span className="cell-label">Rate (₹)</span>
                <input type="number" min="0" step="any" value={it.qty} onChange={(e) => setItem(i, 'qty', e.target.value)} required />
                <input value={it.unit} onChange={(e) => setItem(i, 'unit', e.target.value)} />
                <input type="number" min="0" step="any" value={it.rate} onChange={(e) => setItem(i, 'rate', e.target.value)} required />
                <span className="inv-amount">{inr((Number(it.qty) || 0) * (Number(it.rate) || 0))}</span>
                <button type="button" className="icon-btn danger" disabled={items.length === 1} onClick={() => setItems(items.filter((_, idx) => idx !== i))} aria-label="Remove line"><Trash2 size={14} /></button>
              </div>
            ))}
            <button type="button" className="link-btn" onClick={() => setItems([...items, { ...emptyItem }])}><Plus size={14} /> Add line</button>
          </div>

          <fieldset className="inv-warranty-box">
            <legend><ShieldCheck size={15} /> Warranty</legend>
            <div className="inv-grid">
              <label>Warranty period
                <select value={preset} onChange={(e) => chooseWarranty(e.target.value)} aria-label="Warranty period">
                  <option value="">No warranty</option>
                  {WARRANTY_PRESETS.map((w) => <option key={w} value={w}>{w}</option>)}
                  <option value="custom">Custom…</option>
                </select>
              </label>
              {preset === 'custom' && (
                <label>Custom period<input value={form.warranty} onChange={(e) => setForm({ ...form, warranty: e.target.value })} placeholder="e.g. 18 months" maxLength={80} required /></label>
              )}
              {preset && (
                <label>Warranty starts<input type="date" value={form.warrantyStart} onChange={(e) => setForm({ ...form, warrantyStart: e.target.value })} required /></label>
              )}
              {preset && days && form.warrantyStart && (
                <p className="inv-warranty-until">Valid till <strong>{dayLabel(addDays(form.warrantyStart, days))}</strong></p>
              )}
              {preset && (
                <label className="span-2">Warranty terms<textarea rows="3" value={form.warrantyTerms} maxLength={1500} onChange={(e) => setForm({ ...form, warrantyTerms: e.target.value })} /></label>
              )}
            </div>
            {lead?.warranty && <small className="adm-muted">Booking warranty: {lead.warranty}. The invoice warranty is also shown in the customer's warranty wallet when the booking has none.</small>}
          </fieldset>

          <div className="inv-bottom">
            <label>Notes<textarea rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Payment details, other notes…" /></label>
            <div className="inv-side">
            <div className="inv-discount">
              <label>Coupon code <small>(optional)</small><input value={form.couponCode} maxLength={30} onChange={(e) => setForm({ ...form, couponCode: e.target.value.toUpperCase() })} placeholder="e.g. WINTER10" /></label>
              {!code && <label>Or discount ₹ <small>(optional)</small><input type="number" min="0" step="0.01" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} /></label>}
              {code && couponInfo?.missing && <small className="form-error">No coupon with this code.</small>}
              {code && couponInfo && !couponInfo.missing && <small className="adm-muted">{couponInfo.kind === 'percent' ? `${couponInfo.value}% off` : `₹${couponInfo.value} off`}{couponInfo.max_discount != null ? ` (max ₹${couponInfo.max_discount})` : ''}{couponInfo.min_amount != null ? ` · min ₹${couponInfo.min_amount}` : ''}{lead?.coupon_code === code ? ' · used on this booking' : ''}{couponInfo.status !== 'active' && lead?.coupon_code !== code && invoice?.coupon_code !== code ? ` · ${couponInfo.status.replace('_', ' ')}` : ''}</small>}
            </div>
            <dl className="inv-totals">
              {discount > 0 && <div><dt>Amount</dt><dd>{inr(gross)}</dd></div>}
              {discount > 0 && <div><dt>Discount{code ? ` (${code})` : ''}</dt><dd>− {inr(discount)}</dd></div>}
              <div><dt>{discount > 0 ? 'Taxable value' : 'Subtotal'}</dt><dd>{inr(subtotal)}</dd></div>
              <div><dt>GST <select value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: e.target.value })}>{[18, 12, 5, 0].map((r) => <option key={r} value={r}>{r}%</option>)}{editing && ![18, 12, 5, 0].includes(Number(form.gstRate)) && <option value={form.gstRate}>{form.gstRate}%</option>}</select></dt><dd>{inr(gst)}</dd></div>
              <div className="grand"><dt>Total</dt><dd>{inr(subtotal + gst)}</dd></div>
            </dl>
            </div>
          </div>
          <div className="drawer-foot">
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{editing ? (busy ? 'Saving…' : 'Save changes') : (busy ? 'Creating…' : 'Create invoice')}</button>
          </div>
        </form>
      </aside>
    </div>
  );
};

const Invoices = ({ notify, prefillLead, clearPrefill }) => {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';
  const [editing, setEditing] = useState(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(Boolean(prefillLead));
  useEffect(() => { if (prefillLead) setCreating(true); }, [prefillLead]);
  useEffect(() => { const t = setTimeout(() => setQuery(q), 300); return () => clearTimeout(t); }, [q]);
  const qs = new URLSearchParams(Object.entries({ q: query, status }).filter(([, v]) => v)).toString();
  const { data, setData, error, loading } = useLoad(`/invoices${qs ? `?${qs}` : ''}`);

  const setStatusFor = async (inv, s) => {
    if (s === 'void' && !window.confirm(`Void invoice ${inv.number}? This cannot be undone.`)) return;
    try {
      const updated = await api(`/invoices/${inv.id}`, { method: 'PATCH', body: { status: s } });
      setData((rows) => rows.map((r) => (r.id === inv.id ? updated : r)));
      notify(`Invoice marked ${s}`);
    } catch (e) { notify(e.message, 'error'); }
  };

  const remove = async (inv) => {
    if (!window.confirm(`Delete invoice ${inv.number} (${inv.customer_name}, ${inr(inv.total)}) permanently?\n\nThis cannot be undone. The number ${inv.number} will not be used again.`)) return;
    try {
      const r = await api(`/invoices/${inv.id}`, { method: 'DELETE' });
      setData((rows) => rows.filter((x) => x.id !== inv.id));
      notify(r.message);
    } catch (e) { notify(e.message, 'error'); }
  };

  const close = () => { setCreating(false); clearPrefill?.(); };
  const totals = (data || []).filter((i) => i.status !== 'void').reduce((a, i) => ({ all: a.all + i.total, due: a.due + (i.status === 'unpaid' ? i.total : 0) }), { all: 0, due: 0 });

  return (
    <>
      <div className="toolbar">
        <label className="search-field"><Search size={16} /><input placeholder="Search invoice no., customer, phone" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option><option value="unpaid">Unpaid</option><option value="paid">Paid</option><option value="void">Void</option>
        </select>
        <span className="toolbar-count">{inr(totals.all)} billed · {inr(totals.due)} due</span>
        <button type="button" className="btn btn-outline btn-sm" disabled={!data?.length} onClick={() => downloadCsv(csvName('invoices'),
          ['Number', 'Issued', 'Status', 'Paid on', 'Customer', 'Phone', 'Email', 'GSTIN', 'Address', 'Coupon', 'Discount', 'Subtotal', 'GST %', 'GST amount', 'Total', 'Items', 'Warranty', 'Warranty from', 'Warranty till', 'Notes'],
          data.map((inv) => [inv.number, fmtDay(inv.issued_at), label(inv.status), inv.paid_at ? fmtDay(inv.paid_at) : '', inv.customer_name, inv.customer_phone, inv.customer_email,
            inv.customer_gstin, inv.customer_address, inv.coupon_code || '', inv.discount || '', inv.subtotal, inv.gst_rate, inv.gst_amount, inv.total,
            (inv.items || []).map((i) => `${i.description} × ${i.qty} @ ${i.rate}`).join('; '),
            inv.warranty || '', inv.warranty_start ? dayLabel(inv.warranty_start) : '', inv.warranty_status ? dayLabel(inv.warranty_status.until) : '', inv.notes]))}>
          <Download size={15} /> Export CSV
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreating(true)}><Plus size={16} /> New invoice</button>
      </div>
      <State loading={loading && !data} error={error} empty={data?.length === 0 && 'No invoices yet. Create one from a completed booking or start a new one.'}>
        <div className="table-wrap">
          <table className="adm-table static">
            <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Total</th><th>Warranty</th><th>Status</th><th /></tr></thead>
            <tbody>{data?.map((inv) => (
              <tr key={inv.id}>
                <td className="mono">{inv.number}</td>
                <td><strong>{inv.customer_name}</strong><small>{inv.customer_phone}</small></td>
                <td className="nowrap">{fmtDay(inv.issued_at)}</td>
                <td><strong>{inr(inv.total)}</strong><small>incl. GST {inv.gst_rate}%</small></td>
                <td><WarrantyNote inv={inv} /></td>
                <td><Badge value={inv.status} /></td>
                <td className="row-actions">
                  <a className="icon-btn" href={`/print/invoice/${inv.id}`} target="_blank" rel="noopener noreferrer" title="Print / PDF"><Printer size={15} /></a>
                  {inv.status === 'unpaid' && <button type="button" className="text-btn" onClick={() => setStatusFor(inv, 'paid')}>Mark paid</button>}
                  {inv.status !== 'void' && <button type="button" className="text-btn danger" onClick={() => setStatusFor(inv, 'void')}>Void</button>}
                  {isOwner && <button type="button" className="icon-btn" onClick={() => setEditing(inv)} title="Edit invoice" aria-label={`Edit invoice ${inv.number}`}><Pencil size={15} /></button>}
                  {isOwner && <button type="button" className="icon-btn danger" onClick={() => remove(inv)} title="Delete invoice" aria-label={`Delete invoice ${inv.number}`}><Trash2 size={15} /></button>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </State>
      {creating && <InvoiceForm lead={prefillLead} notify={notify} onClose={close} onCreated={(inv) => { setData((rows) => [inv, ...(rows || [])]); close(); }} />}
      {editing && <InvoiceForm key={editing.id} invoice={editing} notify={notify} onClose={() => setEditing(null)} onSaved={(inv) => { setData((rows) => rows.map((r) => (r.id === inv.id ? inv : r))); setEditing(null); }} />}
    </>
  );
};

export default Invoices;
