// AMC (annual maintenance contract) plans for businesses. Prices come from data/pricing.js.
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle, ChevronDown, FileText, Phone } from 'lucide-react';
import { AMC, COMMERCIAL, GST_NOTE, RATE_TERMS, inr, commercialLabel } from '../data/pricing';
import { AMC_INCLUDES, AMC_STEPS, AMC_FAQS, QUOTE_PATH, SAMPLES_PATH, COMMERCIAL_HUB_PATH } from '../data/commercial';
import businessConfig from '../data/businessConfig';
import './Hub.css';
import './Commercial.css';


const AmcPlans = () => {
  const fixed = AMC.filter((a) => a.price);
  const custom = AMC.filter((a) => !a.price);
  const { phoneNumber } = businessConfig;

  return (
    <div className="hub-page biz-page">
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow light">AMC plans</span>
          <h1>Annual pest control contracts <span className="text-gradient">for businesses</span></h1>
          <p>Monthly visits, a service report after every visit and records ready for audits. Plans start from {inr(fixed[0]?.price || 0)} per month + GST.</p>
          <div className="hub-hero-actions">
            <Link to={QUOTE_PATH} className="btn btn-primary btn-lg">Get an AMC quote <ArrowRight size={18} /></Link>
            <Link to={SAMPLES_PATH} className="btn btn-ghost btn-lg">See sample reports</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Plans</span>
            <h2 className="section-title">AMC starting <span className="text-gradient">prices</span></h2>
            <p className="section-subtitle">{GST_NOTE} The final scope and price are written into your quotation after a free site survey.</p>
          </div>
          <div className="amc-grid">
            {fixed.map((a) => (
              <div key={a.key} className={`amc-card${a.tier === 2 ? ' featured' : ''}`}>
                <h3>{a.name}</h3>
                <span className="amc-freq">{a.frequency} visits</span>
                <span className="amc-price">{inr(a.price)}<small>per month onwards + GST</small></span>
                <p>Scope, areas and pests covered are agreed in writing after the site survey.</p>
                <Link to={`${QUOTE_PATH}?plan=${a.key}`} className="btn btn-outline btn-block">Get this quote</Link>
              </div>
            ))}
          </div>
          <div className="amc-custom">
            {custom.map((a) => (
              <div key={a.key}><strong>{a.name}</strong><span>{a.frequency} plan · written quotation after site survey</span></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-surface">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Included</span>
            <h2 className="section-title">What every business contract <span className="text-gradient">includes</span></h2>
          </div>
          <div className="pillar-grid">
            {AMC_INCLUDES.map((i) => (
              <div key={i.title} className="pillar">
                <span className="pillar-icon"><CheckCircle size={22} /></span>
                <h3>{i.title}</h3>
                <p>{i.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Commercial rates</span>
            <h2 className="section-title">One-time and per-visit <span className="text-gradient">rates</span></h2>
          </div>
          <table className="biz-table">
            <thead><tr><th scope="col">Service</th><th scope="col">Starting rate</th></tr></thead>
            <tbody>
              {COMMERCIAL.map((r) => <tr key={r.key}><td>{r.name}</td><td>{commercialLabel(r)}</td></tr>)}
            </tbody>
          </table>
          <ul className="biz-muted">{RATE_TERMS.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </section>

      <section className="section bg-surface">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">How it works</span>
            <h2 className="section-title">From enquiry to <span className="text-gradient">regular service</span></h2>
          </div>
          <ol className="biz-steps">
            {AMC_STEPS.map(([t, d]) => <li key={t}><strong>{t}</strong><span>{d}</span></li>)}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Questions</span>
            <h2 className="section-title">AMC questions, <span className="text-gradient">answered</span></h2>
          </div>
          <div className="biz-faq" style={{ margin: '0 auto' }}>
            {AMC_FAQS.map((f) => (
              <details key={f.q}><summary>{f.q}<ChevronDown size={18} /></summary><p>{f.a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="biz-cta-band">
            <div>
              <h2>Want a plan for your site?</h2>
              <p>Free site survey in Jaipur. <Link to={COMMERCIAL_HUB_PATH} style={{ color: 'var(--emerald-400)' }}>See plans by business type</Link>.</p>
            </div>
            <div className="actions">
              <Link to={QUOTE_PATH} className="btn btn-primary"><FileText size={17} /> Get a quote</Link>
              <a href={`tel:${phoneNumber}`} className="btn btn-white"><Phone size={17} /> {phoneNumber}</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AmcPlans;
