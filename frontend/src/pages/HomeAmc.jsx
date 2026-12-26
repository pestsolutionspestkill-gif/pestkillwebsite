// Yearly pest control plans for homes. Same plans and prices as businesses (data/pricing.js).
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle, Phone } from 'lucide-react';
import { waLink } from '../lib/api';
import { inr, amcVisits, amcBedBugs, GST_NOTE } from '../data/pricing';
import { HOME_AMC_PLANS, AMC_COMPARE, HOME_AMC_STEPS, HOME_AMC_FAQS } from '../data/homeAmc';
import { AMC_PATH } from '../data/commercial';
import { GuideTable, FaqList } from '../components/ServiceGuide';
import OfferStrip from '../components/OfferStrip';
import businessConfig from '../data/businessConfig';
import './Hub.css';
import './Commercial.css';

const WHO = {
  basic: 'For a home that mainly sees cockroaches, ants or lizards.',
  standard: 'For families with guests, tenants, hostel-going children or frequent travel.',
  premium: 'For a visit in every season, with all the cover of Standard.',
};
const planLink = (a) => `/contact?subject=${encodeURIComponent(`${a.name} for my home`)}`;

const HomeAmc = () => {
  const { phoneNumber, whatsappNumber } = businessConfig;
  const from = inr(Math.min(...HOME_AMC_PLANS.map((a) => a.price)));
  return (
    <div className="hub-page biz-page">
      <section className="page-hero">
        <div className="container">
          <h1>Home pest control AMC: one plan for the whole year</h1>
          <p>3 or 4 planned visits a year and a free visit whenever you have a complaint. Plans for homes start from {from} a year + GST.</p>
          <div className="hub-hero-actions">
            <a href={waLink(whatsappNumber, 'Hi PestKill, I want a yearly pest control plan (AMC) for my home.')} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg"><MessageCircle size={18} /> Ask on WhatsApp</a>
            <a href={`tel:${phoneNumber}`} className="btn btn-ghost btn-lg"><Phone size={18} /> {phoneNumber}</a>
          </div>
        </div>
      </section>
      <OfferStrip scope="services" />

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Plans and prices</h2>
            <p className="section-subtitle">{GST_NOTE} These are starting prices. The rooms and pests covered are written in your quotation after a free inspection.</p>
          </div>
          <div className="amc-grid">
            {HOME_AMC_PLANS.map((a) => (
              <div key={a.key} className={`amc-card${a.tier === 2 ? ' featured' : ''}`}>
                <h3>{a.name}</h3>
                <span className="amc-freq">{amcVisits(a)}</span>
                <span className="amc-price">{inr(a.price)}<small>per year onwards + GST</small></span>
                <p>{WHO[a.key]} <strong>{amcBedBugs(a)}.</strong> Free visit for any {a.bedBugs ? '' : 'other '}complaint during the year.</p>
                <Link to={planLink(a)} className={`btn btn-block ${a.tier === 2 ? 'btn-primary' : 'btn-outline'}`}>Choose {a.name.replace(' AMC', '')}</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-surface">
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Yearly plan or one treatment at a time?</h2>
            <p className="section-subtitle">If your home needs general pest control three times a year, this is what separate bookings cost at our rate list. The Basic plan starts from {from} for three visits.</p>
          </div>
          <GuideTable label="Cost of three separate treatments" head={['Home', 'One general treatment', 'Three separate treatments']} rows={AMC_COMPARE} />
          <p className="biz-muted" style={{ marginTop: 16 }}>If you only have one pest, once, a single treatment is enough. See the <Link to="/pricing">full rate list</Link>.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head"><h2 className="section-title">How the year works</h2></div>
          <ol className="biz-steps">{HOME_AMC_STEPS.map(([t, d]) => <li key={t}><strong>{t}</strong><span>{d}</span></li>)}</ol>
        </div>
      </section>

      <section className="section bg-surface">
        <div className="container">
          <div className="section-head"><h2 className="section-title">Questions about home AMC</h2></div>
          <FaqList faqs={HOME_AMC_FAQS} />
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="biz-cta-band">
            <div><h2>Not sure which plan fits?</h2><p>Book a free inspection and decide after you see the written plan. For shops, offices and hotels, see <Link to={AMC_PATH} style={{ color: 'var(--emerald-400)' }}>business AMC plans</Link>.</p></div>
            <div className="actions"><Link to="/#inspect" className="btn btn-primary">Book free inspection <ArrowRight size={17} /></Link></div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomeAmc;
