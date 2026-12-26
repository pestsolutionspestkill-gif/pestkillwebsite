import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, ArrowRight, CheckCircle, Plus, Minus } from 'lucide-react';
import { showOnMount } from '../components/SmoothScroll';
import businessConfig from '../data/businessConfig';
import { RATES, homeFrom } from '../data/catalog';
import { FounderStrip } from '../components/Founder';
import { submitLead } from '../lib/api';
import { media } from '../data/media';
import { HomeWork } from '../components/SiteWork';
import { HOME_SERVICES, OTHER_SERVICES } from '../data/homeServices';
import { HOME_FAQS as faqs } from '../data/homeFaqs';
import { CITIES, cityPath } from '../data/rajasthan';
import FormError from '../components/FormError';
import HomeShop from '../components/HomeShop';
import StoreVisit from '../components/StoreVisit';
import HomeBusiness from '../components/HomeBusiness';
import WarrantyTerms from '../components/WarrantyTerms';
import OfferStrip from '../components/OfferStrip';
import ClientList from '../components/ClientList';
import ReportSheet from '../components/ReportSheet';
import { AreaLinks } from '../components/ServiceGuide';
import './Home.css';

// Every service offered in the free-inspection form.
const inspectionOptions = [
  'Anti-Termite Piping System', 'Termite Treatment', 'Cockroach Control', 'Rodent Control', 'Bed Bug Treatment', 'General Pest Control',
  'Mosquito Control', 'Fly Control', 'Ant Control', 'Bird Netting', 'Bird Spikes', 'Bee Hive Removal', 'Wildlife Management',
  'Not sure / other',
];

const process = [
  { title: 'Book', text: 'Call, WhatsApp or fill the form. We call back to confirm a time.' },
  { title: 'Inspect', text: 'We check the site and note the pest, the entry points and how serious it is.' },
  { title: 'Quote', text: 'You get a fixed price in writing, item by item, before any work.' },
  { title: 'Treat and report', text: 'We treat, tell you what to do next and give you a written report.' },
];

const cityLinks = Object.fromEntries(CITIES.map((c) => [c.name, cityPath(c.slug)]));

const cityItem = (city) => <li key={city}>{cityLinks[city] ? <Link to={cityLinks[city]}>{city}</Link> : city}</li>;

const Home = () => {
  const { phoneNumber, whatsappNumber, serviceCoverage } = businessConfig;
  const cities = serviceCoverage.slice(0, 28);
  const [formData, setFormData] = useState({ name: '', phone: '', service: '' });
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setFormError('');
    try {
      await submitLead(
        { type: 'inspection', name: formData.name, phone: formData.phone, service: formData.service || null, source: 'home-hero' },
        { whatsappNumber, whatsappText: `Hello PestKill, I'd like a free inspection.\nName: ${formData.name}\nPhone: ${formData.phone}\nService: ${formData.service || 'Not specified'}` },
      );
      setSubmitted(true);
    } catch (err) {
      setFormError(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="home">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1 className="hero-kicker">PestKill · Pest control in Jaipur, and across India</h1>
            <p className="hero-title">Pest control contracts for Jaipur's hotels, hospitals and factories</p>
            <p className="hero-subtitle">
              Trained technicians, registered products and a written report after every visit. We treat homes too, from {homeFrom} + GST.
            </p>
            <div className="hero-actions">
              <Link to="/business/quote" className="btn btn-primary btn-lg">Get a business quote</Link>
              <Link to="/book" className="btn btn-outline btn-lg">Book for home</Link>
            </div>
            <p className="hero-proof">Pest Control Licence {businessConfig.licenceNumber}<br />{businessConfig.experienceYears} years in the pest control industry</p>
          </div>
          <div className="hero-visual">
            <img src={media.technician.src} width={media.technician.width} height={media.technician.height} alt={media.technician.alt} />
            <ReportSheet />
          </div>
        </div>
      </section>

      <OfferStrip />
      <ClientList />

      {/* SERVICES */}
      <section className="section" id="services">
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Which pest is troubling you?</h2>
            <p className="section-subtitle">Pick one to see the signs, the treatment and the price.</p>
          </div>
          <div className="svc-grid">
            {HOME_SERVICES.map((s, i) => (
              <Link key={s.key} to={s.to} className={`svc${i === 0 ? ' svc-lead' : ''}`}>
                <img src={s.photo.src} width={s.photo.width} height={s.photo.height} alt={s.photo.alt} loading="lazy" />
                <span className="svc-body">
                  <strong>{s.title}</strong>
                  <span lang="hi">{s.hi}</span>
                  <small>{s.text}</small>
                </span>
              </Link>
            ))}
          </div>
          <p className="svc-more">
            Also: {OTHER_SERVICES.map((o) => <Link key={o.title} to={o.to}>{o.title}</Link>)}
            <Link to="/pest-identifier">Not sure? Identify your pest</Link>
            <Link to="/services" className="link-more">All services <ArrowRight size={16} /></Link>
          </p>
        </div>
      </section>

      {/* INSPECTION FORM */}
      <section className="section bg-surface" id="inspect">
        <div className="container inspect">
          <div>
            <h2>Book a free inspection</h2>
            <p className="inspect-lead">Free for every service. Here is how it works.</p>
            <ol className="inspect-steps">
              {process.map(({ title, text }, i) => (
                <li key={title}><span className="station" aria-hidden="true">{i + 1}</span><p><strong>{title}.</strong> {text}</p></li>
              ))}
            </ol>
            <a href={`tel:${phoneNumber}`} className="inspect-phone"><Phone size={20} /> {phoneNumber}</a>
            <p className="inspect-hours">{businessConfig.workingHours}</p>
          </div>
          <div className="inspect-card">
            {submitted ? (
              <div className="success-message" ref={showOnMount}>
                <CheckCircle size={40} />
                <h3>Request received</h3>
                <p>Our team will contact you shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="form-group"><label className="form-label" htmlFor="i-name">Full name</label>
                  <input id="i-name" type="text" autoComplete="name" className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label" htmlFor="i-phone">Phone number</label>
                  <input id="i-phone" type="tel" autoComplete="tel" className="form-input" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label" htmlFor="i-service">Service needed</label>
                  <select id="i-service" className="form-input" value={formData.service} onChange={e => setFormData({ ...formData, service: e.target.value })}>
                    <option value="">Select a service</option>
                    {inspectionOptions.map((name) => <option key={name} value={name}>{name}</option>)}
                  </select></div>
                <FormError error={formError} />
                <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={sending}>{sending ? 'Sending…' : 'Request inspection'}</button>
              </form>
            )}
          </div>
        </div>
      </section>

      <HomeBusiness />

      {/* OUR OWN ANTI-TERMITE WORK, with the pipe system price */}
      <section className="section" id="our-work">
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Anti-termite work on our sites</h2>
            <p className="section-subtitle">Building a new home? Both treatments are done before the floor is laid. Videos have no sound.</p>
          </div>
          <HomeWork />
          <dl className="work-prices">
            <div><dt>Soil treatment</dt><dd>₹{RATES.termitePre.min}–{RATES.termitePre.max} per sq.ft. + GST</dd></div>
            <div><dt>Porous pipe system</dt><dd>₹{RATES.porousPipe.min}–{RATES.porousPipe.max} per sq.ft. + GST</dd></div>
          </dl>
          <Link to="/services/anti-termite-piping" className="btn btn-primary">See how the pipe system works</Link>
        </div>
      </section>

      <WarrantyTerms />

      {/* GOOGLE REVIEWS */}
      <section className="reviews" id="reviews">
        <div className="container">
          <div>
            <h2>Read our reviews on Google</h2>
            <p>From homes and businesses we have treated. You can add yours after your service.</p>
          </div>
          <div className="reviews-actions">
            <a href={businessConfig.googleReviewsLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Read Google reviews</a>
            <a href={businessConfig.googleWriteReviewLink} target="_blank" rel="noopener noreferrer" className="btn btn-outline">Write a review</a>
          </div>
        </div>
      </section>

      <HomeShop />

      <FounderStrip />

      {/* FAQ */}
      <section className="section">
        <div className="container faq-layout">
          <div>
            <h2 className="section-title">Common questions</h2>
            <p className="section-subtitle">Not here? Call us and ask.</p>
            <a href={`tel:${phoneNumber}`} className="btn btn-outline"><Phone size={16} /> {phoneNumber}</a>
          </div>
          <div className="faq-list">
            {faqs.map((f, i) => (
              <div key={f.q} className={`faq-row ${openFaq === i ? 'open' : ''}`}>
                <button className="faq-q" onClick={() => setOpenFaq(openFaq === i ? -1 : i)} aria-expanded={openFaq === i}>
                  <span>{f.q}</span>
                  {openFaq === i ? <Minus size={20} /> : <Plus size={20} />}
                </button>
                <div className="faq-a"><p>{f.a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <StoreVisit />

      {/* COVERAGE */}
      <section className="section bg-surface">
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Where we work</h2>
            <p className="section-subtitle">{businessConfig.dispatchNote}</p>
          </div>
          <AreaLinks title="Colonies in Jaipur" />
          <h2 className="coverage-title">Cities</h2>
          <ul className="coverage">{cities.slice(0, 8).map(cityItem)}</ul>
          <details className="coverage-more">
            <summary>Show all {cities.length} cities</summary>
            <ul className="coverage">{cities.slice(8).map(cityItem)}</ul>
          </details>
          <Link to="/book" className="link-more">Somewhere else in India? Check availability <ArrowRight size={16} /></Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
