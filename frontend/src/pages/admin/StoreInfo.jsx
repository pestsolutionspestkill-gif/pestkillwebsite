// Owner: delivery days per zone (used by the PIN code check) and the "Visit us" office section.
// The same information can be edited in the PestKill Super app; both edit this one record.
import { useEffect, useState } from 'react';
import { Truck, Building2, Upload, Trash2, Save } from 'lucide-react';
import { api, fileToDataUrl } from '../../lib/api';
import businessConfig from '../../data/businessConfig';
import DeliveryCheck from '../../components/DeliveryCheck';
import { useLoad, State, fmtDate } from './shared';

const StoreInfo = ({ notify }) => {
  const { data, error, loading, setData } = useLoad('/store/info');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) {
      setForm({
        delivery: { note: data.delivery.note || '', zones: data.delivery.zones.map((z) => ({ key: z.key, name: z.name, match: z.match, days: z.days || '', note: z.note || '', available: z.available !== false })) },
        showroom: { show: data.showroom.show !== false, title: data.showroom.title || '', text: data.showroom.text || '', hours: data.showroom.hours || '', landline: data.showroom.landline || '' },
      });
    }
  }, [data]);

  const zone = (key, patch) => setForm((f) => ({ ...f, delivery: { ...f.delivery, zones: f.delivery.zones.map((z) => (z.key === key ? { ...z, ...patch } : z)) } }));
  const room = (patch) => setForm((f) => ({ ...f, showroom: { ...f.showroom, ...patch } }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        delivery: { note: form.delivery.note, zones: form.delivery.zones.map(({ key, days, note, available }) => ({ key, days, note, available })) },
        showroom: form.showroom,
      };
      setData(await api('/store/info', { method: 'PUT', body }));
      notify('Store info saved. It is live on the website and in the app.');
    } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      setData(await api('/store/showroom-photo', { method: 'PUT', body: { dataUrl: await fileToDataUrl(file, { maxMb: 2 }) } }));
      notify('Photo uploaded');
    } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };
  const removePhoto = async () => {
    if (!window.confirm('Remove the office photo?')) return;
    setBusy(true);
    try { setData(await api('/store/showroom-photo', { method: 'DELETE' })); notify('Photo removed'); } catch (err) { notify(err.message, 'error'); }
    setBusy(false);
  };

  return (
    <State loading={loading} error={error}>
      {form && (
        <form onSubmit={save} className="store-admin">
          <section className="panel">
            <header className="panel-head"><h3><Truck size={18} /> Delivery days for product orders</h3></header>
            <p className="adm-muted">Shown when a customer checks their PIN code on the home page, product pages and cart. Leave the days empty where you are not sure: the site then says the delivery time is confirmed on WhatsApp.</p>
            <div className="table-wrap">
              <table className="adm-table">
                <thead><tr><th>Zone</th><th>Delivery days</th><th>We deliver</th><th>Note shown to customer</th></tr></thead>
                <tbody>
                  {form.delivery.zones.map((z) => (
                    <tr key={z.key}>
                      <td><strong>{z.name}</strong><br /><small className="adm-muted">{z.match}</small></td>
                      <td><input value={z.days} onChange={(e) => zone(z.key, { days: e.target.value })} maxLength={40} placeholder="e.g. 2-4 days" aria-label={`${z.name} delivery days`} /></td>
                      <td><input type="checkbox" checked={z.available} onChange={(e) => zone(z.key, { available: e.target.checked })} aria-label={`We deliver to ${z.name}`} /></td>
                      <td><input value={z.note} onChange={(e) => zone(z.key, { note: e.target.value })} maxLength={160} placeholder="Optional" aria-label={`${z.name} note`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <label className="store-field">General delivery note <small>(optional, shown under every PIN code answer)</small>
              <textarea rows="2" value={form.delivery.note} onChange={(e) => setForm({ ...form, delivery: { ...form.delivery, note: e.target.value } })} maxLength={300} />
            </label>
            <div className="store-try"><DeliveryCheck compact title="Try the PIN code check (uses the saved values)" /></div>
          </section>

          <section className="panel">
            <header className="panel-head"><h3><Building2 size={18} /> "Visit us" section</h3></header>
            <p className="adm-muted">Shown on the home page, the contact page and in the app. Address and mobile number come from the site settings: {businessConfig.officeAddress} · {businessConfig.phoneNumber}.</p>
            <label className="store-check"><input type="checkbox" checked={form.showroom.show} onChange={(e) => room({ show: e.target.checked })} /> Show this section</label>
            <div className="inv-grid">
              <label>Title<input value={form.showroom.title} onChange={(e) => room({ title: e.target.value })} maxLength={80} required /></label>
              <label>Opening hours<input value={form.showroom.hours} onChange={(e) => room({ hours: e.target.value })} maxLength={80} placeholder={businessConfig.workingHours} /></label>
              <label>Landline <small>(optional)</small><input value={form.showroom.landline} onChange={(e) => room({ landline: e.target.value })} maxLength={20} placeholder="e.g. 0141-2345678" inputMode="tel" /></label>
            </div>
            <label className="store-field">Description<textarea rows="3" value={form.showroom.text} onChange={(e) => room({ text: e.target.value })} maxLength={400} /></label>
            <div className="store-photo">
              {data.showroom.photo_url ? <img src={data.showroom.photo_url} alt="Office" /> : <div className="store-photo-empty">No photo yet. Upload a real photo of your office, counter or stock (JPG, PNG or WebP, up to 2 MB).</div>}
              <div className="store-photo-actions">
                <label className="btn btn-outline btn-sm file-btn"><Upload size={14} /> {data.showroom.photo_url ? 'Replace photo' : 'Upload photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { upload(e.target.files[0]); e.target.value = ''; }} hidden disabled={busy} />
                </label>
                {data.showroom.photo_url && <button type="button" className="text-btn danger" onClick={removePhoto} disabled={busy}><Trash2 size={14} /> Remove</button>}
              </div>
            </div>
          </section>

          <div className="store-save">
            {data.updated_at && <span className="adm-muted">Last saved {fmtDate(data.updated_at)}</span>}
            <button type="submit" className="btn btn-primary" disabled={busy}><Save size={15} /> {busy ? 'Saving…' : 'Save store info'}</button>
          </div>
        </form>
      )}
    </State>
  );
};

export default StoreInfo;
