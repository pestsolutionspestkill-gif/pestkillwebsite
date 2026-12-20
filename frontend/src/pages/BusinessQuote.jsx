// Business enquiry form: one form for AMC quotes and free site surveys.
// Saved as a website request of type "quote" (owner gets the usual email and WhatsApp alert,
// and it shows in the staff console). The business name is sent inside the request text,
// never as a field called "company" (that name is the spam trap on the server).
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle, ShieldCheck, FileText, ClipboardCheck, Phone, MessageCircle, CalendarCheck, BadgeCheck } from 'lucide-react';
import businessConfig from '../data/businessConfig';
import { BUSINESS_TYPES, VISIT_OPTIONS, AUDIT_OPTIONS, PEST_OPTIONS, businessTypeFor, AMC_PATH, SAMPLES_PATH } from '../data/commercial';
import { AMC, inr } from '../data/pricing';
import { submitLead } from '../lib/api';
import FormError from '../components/FormError';
import './Hub.css';
import './Commercial.css';

const amcFrom = AMC.filter((a) => a.price).reduce((m, a) => Math.min(m, a.price), Infinity);

const BusinessQuote = () => {
  const [params] = useSearchParams();
  const { phoneNumber, whatsappNumber, workingHours, licenceNumber } = businessConfig;
  const [form, setForm] = useState({
    name: '', phone: '', email: '', org: '', type: businessTypeFor(params.get('sector') || ''),
    city: 'Jaipur', locality: '', area: '', sites: '1', visits: VISIT_OPTIONS[VISIT_OPTIONS.length - 1],
    pests: [], audits: [], date: '', message: '', website: '',
  });
  const plan = AMC.find((a) => a.key === params.get('plan'));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const toggle = (k, v) => setForm({ ...form, [k]: form[k].includes(v) ? form[k].filter((x) => x !== v) : [...form[k], v] });

  const summary = () => [
    plan && `Plan asked about: ${plan.name}`,
    `Business: ${form.org}`,
    `Type: ${form.type}`,
    `Location: ${[form.locality, form.city].filter(Boolean).join(', ')}`,
    form.area && `Area: ${form.area} sq.ft.`,
    `Sites: ${form.sites}`,
    `Visits wanted: ${form.visits}`,
    form.pests.length && `Pests: ${form.pests.join(', ')}`,
    form.audits.length && `Audits: ${form.audits.join(', ')}`,
    form.date && `Survey date wanted: ${form.date}`,
    form.message && `Notes: ${form.message}`,
  ].filter(Boolean).join('\n');

  const submit = async (e) => {
    e.preventDefault();
    if (!form.org.trim() || !form.type) { setError('Please enter your business name and choose the type of business.'); return; }
    setSending(true);
    setError('');
    try {
      const res = await submitLead({
        type: 'quote',
        service: 'Business AMC / site survey',
        property: [form.type, form.area && `${form.area} sq.ft.`, `${form.sites} site${form.sites === '1' ? '' : 's'}`].filter(Boolean).join(' · ').slice(0, 120),
        preferredDate: form.date,
        name: form.name,
        phone: form.phone,
        email: form.email,
        address: form.locality,
        city: form.city,
        message: summary().slice(0, 2000),
        source: 'business-quote',
        // Spam trap: real visitors never see or fill this field.
        ...(form.website ? { company: form.website } : {}),
      }, {
        whatsappNumber,
        whatsappText: `Hello PestKill, I need a business pest control quote.\n\nName: ${form.name}\nPhone: ${form.phone}\n${summary()}`,
      });
      setDone(res || {});
    } catch (err) {
      setError(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="hub-page biz-page">
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow light">Business enquiry</span>
          <h1>Get a pest control quote <span className="text-gradient">for your business</span></h1>
          <p>Restaurants, hotels, hospitals, godowns, factories, offices and societies. Tell us about your site and we will call back to fix a free site survey and a written proposal.</p>
          <div className="biz-trust">
            <span><BadgeCheck size={16} /> Pest Control Licence {licenceNumber}</span>
            <span><FileText size={16} /> Service report after every visit</span>
            <span><CalendarCheck size={16} /> AMC from {inr(amcFrom)} per month + GST</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container biz-quote-layout">
          <div className="biz-form">
            {done ? (
              <div className="biz-done" role="status">
                <CheckCircle size={48} />
                <h2>Thank you, we have your enquiry</h2>
                {done.ref && <span className="biz-ref">Reference {done.ref}</span>}
                <p>We will call you during working hours ({workingHours}) to fix your free site survey.</p>
                <Link to={SAMPLES_PATH} className="btn btn-outline">See our sample audit documents</Link>
              </div>
            ) : (
              <form onSubmit={submit}>
                <h2>Tell us about your site</h2>
                <p>Takes about a minute. Fields marked * are needed.</p>
                <div className="biz-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-name">Your name *</label>
                    <input id="bq-name" className="form-input" autoComplete="name" value={form.name} onChange={set('name')} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-phone">Mobile number *</label>
                    <input id="bq-phone" type="tel" inputMode="tel" className="form-input" autoComplete="tel" value={form.phone} onChange={set('phone')} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-org">Business name *</label>
                    <input id="bq-org" className="form-input" autoComplete="organization" value={form.org} onChange={set('org')} required maxLength={120} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-email">Work email</label>
                    <input id="bq-email" type="email" className="form-input" autoComplete="email" value={form.email} onChange={set('email')} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-type">Type of business *</label>
                    <select id="bq-type" className="form-input" value={form.type} onChange={set('type')} required>
                      <option value="">Choose one</option>
                      {BUSINESS_TYPES.map((t) => <option key={t.value} value={t.value}>{t.value}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-city">City *</label>
                    <input id="bq-city" className="form-input" value={form.city} onChange={set('city')} required maxLength={60} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-locality">Area or industrial area</label>
                    <input id="bq-locality" className="form-input" placeholder="e.g. Sitapura, C-Scheme" value={form.locality} onChange={set('locality')} maxLength={200} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-area">Covered area (sq.ft.)</label>
                    <input id="bq-area" type="number" min="100" inputMode="numeric" className="form-input" placeholder="e.g. 5000" value={form.area} onChange={set('area')} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-sites">Number of sites or branches</label>
                    <select id="bq-sites" className="form-input" value={form.sites} onChange={set('sites')}>
                      {['1', '2', '3', '4', '5', '6-10', 'More than 10'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-visits">Visits you want</label>
                    <select id="bq-visits" className="form-input" value={form.visits} onChange={set('visits')}>
                      {VISIT_OPTIONS.map((v) => <option key={v} value={v}>{v}</option>)}
                    </select>
                  </div>
                  <fieldset className="biz-fieldset span-2">
                    <legend>Pests you are seeing</legend>
                    <div className="biz-chips">
                      {PEST_OPTIONS.map((p) => (
                        <label key={p} className="biz-chip"><input type="checkbox" checked={form.pests.includes(p)} onChange={() => toggle('pests', p)} />{p}</label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="biz-fieldset span-2">
                    <legend>Audits or inspections you face</legend>
                    <div className="biz-chips">
                      {AUDIT_OPTIONS.map((a) => (
                        <label key={a} className="biz-chip"><input type="checkbox" checked={form.audits.includes(a)} onChange={() => toggle('audits', a)} />{a}</label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="form-group">
                    <label className="form-label" htmlFor="bq-date">Preferred survey date</label>
                    <input id="bq-date" type="date" className="form-input" value={form.date} onChange={set('date')} />
                  </div>
                  <div className="form-group span-2">
                    <label className="form-label" htmlFor="bq-msg">Anything else we should know</label>
                    <textarea id="bq-msg" rows="3" className="form-input" value={form.message} onChange={set('message')} maxLength={1000} />
                  </div>
                  <div className="form-group" style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
                    <label htmlFor="bq-website">Website</label>
                    <input id="bq-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
                  </div>
                </div>
                <FormError error={error} />
                <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={sending}>
                  {sending ? 'Sending…' : <>Request free site survey <ArrowRight size={18} /></>}
                </button>
                <p className="biz-note">No obligation. We call back during working hours ({workingHours}).</p>
              </form>
            )}
          </div>

          <aside className="biz-side">
            <div className="biz-side-card dark">
              <h3>What happens next</h3>
              <ul>
                <li><Phone size={16} /> We call you back to understand the site.</li>
                <li><ClipboardCheck size={16} /> A specialist does a free site survey.</li>
                <li><FileText size={16} /> You get a written proposal with schedule and price.</li>
                <li><ShieldCheck size={16} /> Visits start, with a report after each one.</li>
              </ul>
            </div>
            <div className="biz-side-card">
              <h3>Before you decide</h3>
              <ul>
                <li><ArrowRight size={16} /> <Link to={AMC_PATH}>AMC plans and commercial rates</Link></li>
                <li><ArrowRight size={16} /> <Link to={SAMPLES_PATH}>Sample service report and audit records</Link></li>
                <li><ArrowRight size={16} /> <Link to="/business">Industries we serve</Link></li>
              </ul>
            </div>
            <div className="biz-side-card">
              <h3>Prefer to talk?</h3>
              <ul>
                <li><Phone size={16} /> <a href={`tel:${phoneNumber}`}>{phoneNumber}</a></li>
                <li><MessageCircle size={16} /> <a href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent('Hello PestKill, I need a pest control quote for my business.')}`} target="_blank" rel="noopener noreferrer">WhatsApp us</a></li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};

export default BusinessQuote;
