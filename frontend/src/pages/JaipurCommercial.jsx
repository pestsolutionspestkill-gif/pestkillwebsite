// Commercial pest control in Jaipur: the hub (/commercial-pest-control-jaipur) and one page per
// business type (/commercial-pest-control-jaipur/<slug>). Data: data/commercial.js.
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Phone, MessageCircle, FileText, ClipboardCheck, ChevronDown, Lightbulb, MapPin, CheckCircle, Building2 } from 'lucide-react';
import { JAIPUR_COMMERCIAL, getJaipurCommercial, commercialPath, commercialFaqs, rateLinesFor, COMMERCIAL_HUB_PATH, QUOTE_PATH, AMC_PATH, SAMPLES_PATH } from '../data/commercial';
import { AMC, GST_NOTE, inr, commercialRate, commercialLabel } from '../data/pricing';
import { getPest, getService, getSector } from '../data/catalog';
import { pestMedia } from '../data/media';
import businessConfig from '../data/businessConfig';
import Credentials from '../components/Credentials';
import './CityPage.css';
import './Commercial.css';

const amcFrom = inr(AMC.filter((a) => a.price).reduce((m, a) => Math.min(m, a.price), Infinity));
const hours = () => businessConfig.workingHours.replace(/^Mon-Sat:\s*/, 'Monday to Saturday, ');

const Hero = ({ crumbs, pill, title, hi, lead, waText }) => {
  const { phoneNumber, whatsappNumber } = businessConfig;
  return (
    <section className="city-hero">
      <div className="container">
        <nav className="city-crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span>/</span><Link to="/business">For business</Link>
          {crumbs.map(([name, to]) => <span key={name}><span>/</span>{to ? <Link to={to}>{name}</Link> : <span aria-current="page">{name}</span>}</span>)}
        </nav>
        <span className="city-pill"><MapPin size={14} /> {pill}</span>
        <h1>{title}</h1>
        <p className="city-hi" lang="hi">{hi}</p>
        <p className="city-lead">{lead}</p>
        <div className="city-actions">
          <Link to={QUOTE_PATH} className="btn btn-primary"><ClipboardCheck size={18} /> Free site survey</Link>
          <a href={`tel:${phoneNumber}`} className="btn btn-white"><Phone size={18} /> {phoneNumber}</a>
          <a href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><MessageCircle size={18} /> WhatsApp</a>
        </div>
        <p className="city-note">Licensed pest control operator · Service report after every visit · AMC from {amcFrom} per month + GST</p>
      </div>
    </section>
  );
};

const Faqs = ({ title, faqs }) => (
  <section className="section-sm bg-surface">
    <div className="container city-faq-wrap">
      <h2>{title}</h2>
      <div className="city-faq">
        {faqs.map((f) => (
          <details key={f.q}><summary>{f.q}<ChevronDown size={18} /></summary><p>{f.a}</p></details>
        ))}
      </div>
    </div>
  </section>
);

const Hub = () => (
  <div className="city-page">
    <Hero
      crumbs={[['Commercial pest control in Jaipur']]}
      pill="Jaipur and nearby industrial areas"
      title="Commercial pest control in Jaipur"
      hi="जयपुर में व्यावसायिक पेस्ट कंट्रोल: रेस्टोरेंट, होटल, अस्पताल, गोदाम, फैक्ट्री और ऑफिस"
      lead="Pest control contracts for Jaipur businesses, with a free site survey, a written proposal, scheduled visits and records ready for FSSAI, hospital, brand and customer audits. Our teams work from our office in Vidhyadhar Nagar."
      waText="Hi PestKill, I need commercial pest control in Jaipur."
    />
    <section className="section-sm">
      <div className="container">
        <div className="city-head">
          <span className="eyebrow">By business type</span>
          <h2>Choose your type of business</h2>
        </div>
        <div className="sector-grid">
          {JAIPUR_COMMERCIAL.map((p) => (
            <Link key={p.slug} to={commercialPath(p.slug)} className="sector-card">
              <span className="pest-card-icon"><Building2 size={24} /></span>
              <h3>{p.name}</h3>
              <p>{p.intro.split('. ')[0]}.</p>
              <span className="sector-link">Pest control for {p.short} <ArrowRight size={15} /></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
    <section className="section-sm bg-surface">
      <div className="container city-two">
        <div>
          <span className="eyebrow">Plans</span>
          <h2>Annual contracts (AMC)</h2>
          <p className="city-muted">{AMC.filter((a) => a.price).map((a) => `${a.name} from ${inr(a.price)} per month`).join(', ')}. Hotels, hospitals and factories get a customised plan. {GST_NOTE}</p>
          <Link to={AMC_PATH} className="btn btn-primary">See AMC plans <ArrowRight size={16} /></Link>
        </div>
        <div>
          <span className="eyebrow">Records</span>
          <h2>Ready for audits</h2>
          <p className="city-muted">Service report after every visit, chemical records with MSDS, sighting logs and bait station maps where your contract includes them.</p>
          <Link to={SAMPLES_PATH} className="btn btn-outline">See sample documents <ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>
    <Credentials />
  </div>
);

const Detail = ({ page }) => {
  const sector = getSector(page.sector);
  const faqs = commercialFaqs(page, rateLinesFor(page), amcFrom, hours());
  const rates = page.rateKeys.map(commercialRate).filter(Boolean);
  const others = JAIPUR_COMMERCIAL.filter((p) => p.slug !== page.slug);

  return (
    <div className="city-page">
      <Hero
        crumbs={[['Jaipur', COMMERCIAL_HUB_PATH], [page.name]]}
        pill={`For ${page.short}`}
        title={`Pest control for ${page.short} in Jaipur`}
        hi={`जयपुर में ${page.hi} के लिए पेस्ट कंट्रोल`}
        lead={page.intro}
        waText={`Hi PestKill, I need pest control for my business (${page.name}) in Jaipur.`}
      />

      <section className="section-sm">
        <div className="container">
          <div className="city-head">
            <span className="eyebrow">Common pests</span>
            <h2>What we deal with most in {page.short}</h2>
          </div>
          <div className="city-pests">
            {page.pests.map(({ slug, why }) => {
              const pest = getPest(slug);
              if (!pest) return null;
              const service = getService(pest.service);
              const photo = pestMedia[slug];
              return (
                <article key={slug} className="city-pest">
                  {photo && <img src={photo.src} alt={photo.alt} loading="lazy" width="480" height="300" />}
                  <div>
                    <h3>{pest.name}</h3>
                    <p>{why}</p>
                    <div className="city-pest-links">
                      {service && <Link to={service.path}>{service.short} <ArrowRight size={14} /></Link>}
                      <Link to={`/pests/${slug}`}>How to spot {pest.name.toLowerCase()}</Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="city-season"><Lightbulb size={20} /><p><strong>Tip:</strong> {page.tip}</p></div>
        </div>
      </section>

      <section className="section-sm bg-surface">
        <div className="container city-two">
          <div>
            <span className="eyebrow">Our programme</span>
            <h2>How we protect {page.short}</h2>
            <ul className="city-perks">
              {page.programme.map((p) => <li key={p}><CheckCircle size={20} /><div><span>{p}</span></div></li>)}
            </ul>
            <span className="eyebrow">Documents you get</span>
            <ul className="city-perks">
              {page.docs.map((d) => <li key={d}><FileText size={20} /><div><span>{d}</span></div></li>)}
            </ul>
            <Link to={SAMPLES_PATH} className="btn btn-outline">See sample documents <ArrowRight size={16} /></Link>
          </div>
          <div>
            <span className="eyebrow">Prices</span>
            <h2>Starting rates</h2>
            <p className="city-muted">{GST_NOTE} The final quotation is given after a free site survey.</p>
            <table className="city-prices">
              <tbody>
                {rates.map((r) => <tr key={r.key}><th scope="row">{r.name}</th><td>{commercialLabel(r)}</td></tr>)}
                <tr><th scope="row">Annual contract (AMC)</th><td>from {amcFrom} per month</td></tr>
              </tbody>
            </table>
            <Link to={`${QUOTE_PATH}?sector=${page.slug}`} className="btn btn-primary">Get my site's price <ArrowRight size={16} /></Link>
            <p className="city-muted"><Link to={AMC_PATH}>Compare AMC plans</Link></p>
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="city-block">
            <h2>Where we serve {page.short} in Jaipur</h2>
            <p className="city-muted">{page.where}, and every other part of Jaipur. Teams come from our office in Vidhyadhar Nagar.</p>
            <div className="city-links">
              {others.map((o) => <Link key={o.slug} to={commercialPath(o.slug)}>Pest control for {o.short}</Link>)}
              {sector && <Link to={`/business/${sector.slug}`}>{sector.name} programme</Link>}
              <Link to={COMMERCIAL_HUB_PATH} className="all">All business types <ArrowRight size={14} /></Link>
            </div>
          </div>
        </div>
      </section>

      <Credentials />

      <Faqs title={`Pest control for ${page.short}: questions`} faqs={faqs} />
    </div>
  );
};

const JaipurCommercial = () => {
  const { slug } = useParams();
  if (!slug) return <Hub />;
  const page = getJaipurCommercial(slug);
  if (!page) return <Navigate to={COMMERCIAL_HUB_PATH} replace />;
  return <Detail page={page} />;
};

export default JaipurCommercial;
