// Rate list: every PestKill service price in one place (residential, anti-termite, commercial,
// specialised, AMC) with the terms. All figures come from data/pricing.js.
import { Link } from 'react-router-dom';
import { Home, Building2, Bug, Sparkles, CalendarCheck, ShieldCheck, Phone, ArrowRight, Star } from 'lucide-react';
import businessConfig from '../data/businessConfig';
import {
  RATES, RESIDENTIAL, COMMERCIAL, SPECIALISED, AMC, RATE_TERMS, GST_NOTE, inr, rangeLabel, amcVisits, amcBedBugs
} from '../data/pricing';
import { PRICE_FAQS } from '../data/serviceGuides';
import { GuideTable, FaqList, AreaLinks } from '../components/ServiceGuide';
import RateCalculator from '../components/RateCalculator';
import OfferStrip from '../components/OfferStrip';
import { HOME_AMC_PATH } from '../data/homeAmc';
import './Pricing.css';

const SECTIONS = [
  ['residential', 'Homes', Home],
  ['termite', 'Anti-termite', Bug],
  ['commercial', 'Commercial', Building2],
  ['specialised', 'Specialised', Sparkles],
  ['amc', 'AMC plans', CalendarCheck],
];

const SIZES = ['1BHK', '2BHK', '3BHK'];
const TERMITE = [
  { name: 'Post-construction anti-termite', note: 'Drill-fill treatment for existing homes and buildings', rate: RATES.termitePost, link: '/termite-control', service: 'termite-control' },
  { name: 'Pre-construction anti-termite', note: 'Soil treatment while the building is being constructed', rate: RATES.termitePre, link: '/termite-control', service: 'pre-construction-termite' },
  { name: 'Porous pipe anti-termite system', note: 'Refillable pipes laid under the floor before flooring', rate: RATES.porousPipe, link: '/services/anti-termite-piping', service: 'anti-termite-piping' },
];

const Head = ({ id, icon: Icon, title, text }) => (
  <header className="rl-head" id={id}>
    <span className="rl-icon" aria-hidden="true"><Icon size={20} /></span>
    <div><h2>{title}</h2>{text && <p>{text}</p>}</div>
  </header>
);

const Pricing = () => {
  const phone = businessConfig.phoneNumber;
  return (
    <div className="rl-page">
      <section className="rl-hero">
        <div className="container">
          <h1>Pest control price list for Jaipur</h1>
          <p className="rl-lead">Every price in one place: 1, 2 and 3 BHK homes, termites, offices, restaurants, godowns and yearly plans. Prices exclude GST and are confirmed after a free inspection.</p>
          <div className="rl-hero-cta">
            <Link to="/book" className="btn btn-primary">Book a visit <ArrowRight size={16} /></Link>
            <a href={`tel:${phone}`} className="btn btn-outline"><Phone size={16} /> {phone}</a>
          </div>
          <nav className="rl-jump" aria-label="Rate list sections">
            {SECTIONS.map(([id, label, Icon]) => <a key={id} href={`#${id}`}><Icon size={15} /> {label}</a>)}
          </nav>
        </div>
      </section>

      <OfferStrip />
      <div className="container rl-body">
        <RateCalculator />
        {/* Residential */}
        <section className="rl-card">
          <Head id="residential" icon={Home} title="Residential pest control" text="Per home, by size. Larger homes and villas are quoted after inspection." />
          <div className="rl-table-wrap">
            <table className="rl-table">
              <thead><tr><th scope="col">Service</th>{SIZES.map((s) => <th key={s} scope="col" className="num">{s.replace('BHK', ' BHK')}</th>)}<th aria-label="Book" /></tr></thead>
              <tbody>
                {RESIDENTIAL.map((r) => (
                  <tr key={r.key}>
                    <th scope="row">{r.name}</th>
                    {SIZES.map((s) => <td key={s} className="num" data-label={s.replace('BHK', ' BHK')}>{inr(r.tiers[s])}</td>)}
                    <td className="rl-book"><Link to={`/book?service=${r.slug}&for=${r.key}`} aria-label={`Book ${r.name}`}>Book</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Anti-termite */}
        <section className="rl-card">
          <Head id="termite" icon={Bug} title="Anti-termite treatment" text="Per sq.ft. of built-up or plinth area." />
          <ul className="rl-list">
            {TERMITE.map((t) => (
              <li key={t.name}>
                <div><Link to={t.link}><strong>{t.name}</strong></Link><span>{t.note}</span></div>
                <b>{rangeLabel(t.rate)}<small> / sq.ft.</small></b>
              </li>
            ))}
          </ul>
        </section>

        {/* Commercial */}
        <section className="rl-card">
          <Head id="commercial" icon={Building2} title="Commercial & industrial" text="Offices, restaurants, warehouses, factories and campuses. A free site survey comes first." />
          <ul className="rl-list">
            {COMMERCIAL.map((c) => (
              <li key={c.key}>
                <div><strong>{c.name}</strong><span>{c.unit}</span></div>
                <b>{inr(c.price)}{c.from && <small> onwards</small>}</b>
              </li>
            ))}
          </ul>
        </section>

        {/* Specialised */}
        <section className="rl-card">
          <Head id="specialised" icon={Sparkles} title="Specialised services" />
          <ul className="rl-list">
            {SPECIALISED.map((s) => (
              <li key={s.key}>
                <div><strong>{s.name}</strong><span>{s.note}</span></div>
                {s.quote ? <b className="rl-quote">{s.quote}</b> : <b>{rangeLabel(s)}<small> {s.unit}</small></b>}
              </li>
            ))}
          </ul>
        </section>

        {/* AMC */}
        <section className="rl-card rl-amc-card">
          <Head id="amc" icon={CalendarCheck} title="Annual maintenance contracts (AMC)" text="For homes and businesses: 3 or 4 scheduled visits a year, plus a free visit for any complaint. The scope is agreed in writing after a site survey." />
          <div className="rl-amc">
            {AMC.filter((a) => a.price).map((a) => (
              <article key={a.key} className={`rl-plan`}>
                
                <span className="rl-stars" role="img" aria-label={`Level ${a.tier} of 3`}>{Array.from({ length: a.tier }, (_, i) => <Star key={i} size={14} fill="currentColor" />)}</span>
                <h3>{a.name}</h3>
                <p className="rl-plan-price"><strong>{inr(a.price)}</strong><span>/ year onwards</span></p>
                <p className="rl-plan-freq">{amcVisits(a)}<br />{amcBedBugs(a)}</p>
                <Link to={`/contact?subject=${encodeURIComponent(`${a.name} quotation`)}`} className={`btn btn-block ${a.key === 'standard' ? 'btn-primary' : 'btn-outline'}`}>Get a quote</Link>
              </article>
            ))}
          </div>
          <p className="rl-amc-links"><Link to={HOME_AMC_PATH}>AMC for homes</Link> · <Link to="/business/amc-plans">AMC for businesses</Link></p>
          <ul className="rl-custom">
            {AMC.filter((a) => !a.price).map((a) => <li key={a.key}><strong>{a.name}</strong><span>{a.frequency} · written quotation</span></li>)}
          </ul>
        </section>

        {/* What changes the price */}
        <section className="rl-card">
          <Head id="how" icon={ShieldCheck} title="What changes the price" text="So you can compare two quotations fairly." />
          <GuideTable label="What changes the price" head={['Point', 'Costs less', 'Costs more']} rows={[
            ['Size', 'A 1 BHK flat', 'A villa or a house with a garden'],
            ['How far it has spread', 'Seen in one room', 'Every room, or shared drains'],
            ['Type of pest', 'Ants, cockroaches', 'Bed bugs and termites, which need more work'],
            ['Access', 'Ground floor', 'High ledges, ducts, false ceilings'],
            ['Visits', 'One visit', 'Yearly plan, but less per visit'],
          ]} />
        </section>

        {/* Questions */}
        <section className="rl-card">
          <Head id="questions" icon={Home} title="Price questions" />
          <FaqList faqs={PRICE_FAQS} />
        </section>

        <section className="rl-card"><AreaLinks title="The same prices in every colony" /></section>

        {/* Terms */}
        <section className="rl-terms" aria-labelledby="rl-terms-title">
          <h2 id="rl-terms-title"><ShieldCheck size={18} /> Terms</h2>
          <ul>{RATE_TERMS.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="rl-gst">{GST_NOTE}</p>
        </section>

        <section className="rl-final">
          <div>
            <h2>Not sure what you need?</h2>
            <p>Book a free inspection. Our specialist checks the site and gives you a written quotation before any work starts.</p>
          </div>
          <div className="rl-final-cta">
            <Link to="/book" className="btn btn-primary">Book free inspection</Link>
            <button type="button" className="btn btn-ghost" data-open-ai>Ask PestKill AI</button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Pricing;
