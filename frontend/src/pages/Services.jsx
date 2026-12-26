import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import businessConfig from '../data/businessConfig';
import { Tag, Clock, CheckCircle, ArrowRight, Home as HomeIcon, Hotel, Hospital, Building2, Warehouse, GraduationCap, HardHat, UtensilsCrossed } from 'lucide-react';
import { scrollToId, showOnMount } from '../components/SmoothScroll';
import { submitLead } from '../lib/api';
import { RATES, sqftLabel, GST_NOTE } from '../data/catalog';
import { residentialRate, AMC, inr, amcVisits, amcBedBugs } from '../data/pricing';
import { WARRANTY_SUMMARY } from '../data/warranty';

import './Services.css';
import Credentials, { LicenceLine } from '../components/Credentials';
import FormError from '../components/FormError';
import { AreaLinks } from '../components/ServiceGuide';
import { media, serviceMedia } from '../data/media';
import { REDIRECTS } from '../seo/redirects';

const MORE_SERVICES = [
  ['Mosquito control and fogging', '/services/mosquito-control'],
  ['Pigeon net and bird netting', '/services/bird-control'],
  ['Honey bee and hive removal', '/services/honey-bee-removal'],
  ['Wood borer treatment', '/wood-borer-treatment'],
  ['Fumigation', '/services/fumigation'],
  ['Fly control', '/services/fly-control'],
  ['Lizard control', '/services/lizard-control'],
  ['Disinfection', '/services/disinfection'],
  ['Commercial pest control in Jaipur', '/commercial-pest-control-jaipur'],
];

const photoOf = (slug) => serviceMedia[slug] || media.foundation;
const fromRate = (k) => `From ${inr(residentialRate(k).tiers['1BHK'])} (1BHK)`;

const Services = () => {
  const [searchParams] = useSearchParams();
  const preselectedService = searchParams.get('service');

  const [formData, setFormData] = useState({ 
    name: '', phone: '', message: preselectedService ? `I need ${preselectedService} service` : '' 
  });
  const [success, setSuccess] = useState(false);

  const services = [
    {
      slug: 'anti-termite-piping', name: 'Anti-Termite Piping (Porous Pipe)', link: '/services/anti-termite-piping', isNew: true,
      price: sqftLabel(RATES.porousPipe), duration: 'At foundation stage',
      description: 'Pre-construction porous pipe network laid under the foundation and floor. Termiticide can be refilled from outside for years, with no drilling and no floor breaking.',
      features: ['Porous pipe layout under plinth', 'External refill points', 'Re-treatment without drilling', '10–15 year protection', 'Ideal for new homes & projects'],
    },
    {
      slug: 'termite-control', name: 'Termite Treatment',
      price: `Post ₹${RATES.termitePost.min}–${RATES.termitePost.max} · Pre ₹${RATES.termitePre.min}–${RATES.termitePre.max} / sq.ft.`, duration: '1-3 days, by area',
      description: 'Treatment before construction, or drill-and-fill in a finished building, with a 3-year warranty.',
      features: ['Pre-construction treatment', 'Post-construction treatment', 'Soil treatment', 'Wood treatment', 'Written treatment report'],
      signs: ['Mud tubes on walls', 'Hollow sound in wood', 'Discarded wings', 'Blisters on wood surface'],
      process: ['Inspection → Soil treatment → Wood treatment → Barrier creation → Final inspection']
    },
    { 
      slug: 'cockroach-control', name: 'Cockroach Control',
      price: fromRate('cockroach'), duration: '1-2 hours',
      description: 'Gel baiting and spray treatment for homes and kitchens, with a follow-up visit.',
      features: ['Gel treatment', 'Spray application', 'Crack & crevice treatment', 'Follow-up visit'],
      signs: ['Droppings', 'Egg cases', 'Foul odor', 'Live insects'],
      process: ['Inspection → Identification → Gel application → Spray treatment → Follow-up']
    },
    { 
      slug: 'rodent-control', name: 'Rodent Control',
      price: fromRate('rodent'), duration: '1-3 hours',
      description: 'Rat and mouse control with baiting, traps and proofing of entry points.',
      features: ['Rat control', 'Mouse control', 'Proofing', 'Monitoring stations'],
      signs: ['Droppings', 'Gnaw marks', 'Urine stains', 'Scratching sounds'],
      process: ['Inspection → Rodent identification → Baiting → Proofing → Monitoring']
    },
    { 
      slug: 'bed-bugs', name: 'Bed Bug Treatment',
      price: fromRate('bedbug'), duration: '2-3 hours a visit',
      description: 'Two treatment visits for mattresses, beds, furniture and cracks.',
      features: ['Mattress and bed treatment', 'Furniture treatment', 'Crack and crevice treatment', 'Second visit'],
      signs: ['Bite marks', 'Blood stains', 'Egg casings', 'Musty odor'],
      process: ['Inspection → First treatment → Second visit → Report']
    },
    { 
      slug: 'general-pest-control', name: 'General Pest Control',
      price: fromRate('general'), duration: '1-2 hours',
      description: 'Annual pest control contract covering all common pests. Regular maintenance and emergency support.',
      features: ['Cockroach control', 'Ant control', 'Spider control', 'Annual contract', 'Emergency support'],
      signs: ['Various insects', 'Droppings', 'Live insects', 'Damage'],
      process: ['Inspection → Treatment plan → Implementation → Monitoring']
    }
  ];

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleServiceClick = (serviceName) => {
    setFormData({ ...formData, message: `I need ${serviceName} service` });
    scrollToId('book');
  };

  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setFormError('');
    try {
      await submitLead(
        { type: 'inspection', name: formData.name, phone: formData.phone, message: formData.message, source: 'services-page' },
        { whatsappNumber: businessConfig.whatsappNumber, whatsappText: `Hello PestKill, I'd like a free inspection.\nName: ${formData.name}\nPhone: ${formData.phone}\nDetails: ${formData.message}` },
      );
      setSuccess(true);
    } catch (err) {
      setFormError(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="services-page">
      {/* Hero */}
      <section className="services-hero">
        <div className="container">
          <h1>Pest control services in Jaipur</h1>
          <p>Termite, cockroach, rodent and bed bug control in Jaipur and across India, with published prices.</p>
          <div className="hero-actions">
            <Link to="/book" className="btn btn-primary">Book a visit <ArrowRight size={16} /></Link>
            <Link to="/pricing" className="btn btn-outline">See the rate list 2026–27</Link>
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="section">
        <div className="container">
          <p className="gst-note">{GST_NOTE} Larger homes, commercial, industrial and complex sites are quoted after inspection.</p>
          <div className="services-grid">
            {services.map((service, index) => (
              <div key={index} id={service.slug} className="service-card">
                <img className="service-photo" src={photoOf(service.slug).src} width={photoOf(service.slug).width} height={photoOf(service.slug).height} alt={photoOf(service.slug).alt} loading="lazy" />
                <div className="service-in">
                
                <h2>{service.name}</h2>
                <p className="service-desc">{service.description}</p>
                <div className="service-meta">
                  <span><Tag size={14} />{service.price}</span>
                  <span><Clock size={14} />{service.duration}</span>
                </div>
                <ul className="service-features">
                  {service.features.map((f, i) => <li key={i}><CheckCircle size={14} />{f}</li>)}
                </ul>
                <div className="service-actions">
                  <button className="btn btn-primary" onClick={() => handleServiceClick(service.name)}>Book</button>
                  <Link to={service.link || REDIRECTS[`/services/${service.slug}`] || `/services/${service.slug}`} className="btn btn-outline">Details <ArrowRight size={16} /></Link>
                </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container sg-inner">
          <div className="sg-more">
            <h2>More services</h2>
            <ul>
              {MORE_SERVICES.map(([label, to]) => <li key={to}><Link to={to}>{label} <ArrowRight size={14} aria-hidden="true" /></Link></li>)}
            </ul>
          </div>
          <AreaLinks title="Pest control by colony in Jaipur" />
        </div>
      </section>

      {/* Industries */}
      <section className="section bg-surface">
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Solutions for every property type</h2>
            <p className="section-subtitle">Every site gets a treatment plan matched to its layout, occupancy and hygiene requirements.</p>
          </div>
          <div className="industries-grid">
            {[
              { icon: HomeIcon, title: 'Homes & Apartments', text: 'Odourless gel where it suits, with clear advice for children and pets.' },
              { icon: HardHat, title: 'Builders & New Projects', text: 'Pre-construction soil treatment and porous pipe systems with completion certificates.' },
              { icon: Hotel, title: 'Hotels & Resorts', text: 'Discreet scheduled visits and bed bug protocols that keep rooms in service.' },
              { icon: UtensilsCrossed, title: 'Restaurants & Kitchens', text: 'Food-safe cockroach and rodent programmes with audit-ready service reports.' },
              { icon: Hospital, title: 'Hospitals & Clinics', text: 'Strict-hygiene treatments planned around patient areas and operation theatres.' },
              { icon: Building2, title: 'Offices & IT Parks', text: 'After-hours treatment and AMCs with minimal disruption to work.' },
              { icon: Warehouse, title: 'Warehouses & Godowns', text: 'Rodent bait stations, stored-grain pest control and fumigation support.' },
              { icon: GraduationCap, title: 'Schools & Institutions', text: 'Holiday-schedule treatments using registered products as the label directs.' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="industry-card">
                <span className="icon-tile"><Icon size={22} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AMC */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Year-round protection with an AMC</h2>
            <p className="section-subtitle">3 or 4 scheduled visits a year, plus a free visit for any complaint, for homes, offices and businesses. Starting prices below exclude GST; the scope and final price are agreed in writing after a site survey.</p>
          </div>
          <div className="amc-grid">
            {AMC.filter((a) => a.price).map((plan) => (
              <div key={plan.key} className="amc-card">
                <h3>{plan.name}</h3>
                <p className="amc-price"><strong>{inr(plan.price)}</strong><span>/year onwards</span></p>
                <p className="amc-visits">{amcVisits(plan)}<br />{amcBedBugs(plan)}</p>
                <button className="btn btn-outline btn-block" onClick={() => handleServiceClick(plan.name)}>Request quote</button>
              </div>
            ))}
          </div>
          <p className="amc-custom">
            Customised AMC with a written quotation: {AMC.filter((a) => !a.price).map((a) => a.name).join(' · ')}.{' '}
            <Link to="/home-amc-plans">Home AMC plans</Link> · <Link to="/pricing#amc">Full rate list</Link>
          </p>
        </div>
      </section>

      <Credentials only={['pco']} />

      {/* Form */}
      <section className="form-section section">
        <div className="container">
          <div className="form-card" id="book">
            <h2>Book a free inspection</h2>
            <p>Fill the form and we call you back.</p>
            
            {success ? (
              <div className="success-message" ref={showOnMount}>
                <CheckCircle size={48} />
                <h3>Request received</h3>
                <p>We'll call you shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="form-row">
                  <input type="text" name="name" placeholder="Your Name *" className="form-input" value={formData.name} onChange={handleChange} required />
                  <input type="tel" name="phone" placeholder="Phone Number *" className="form-input" value={formData.phone} onChange={handleChange} required />
                </div>
                <textarea name="message" placeholder="Tell us about your pest problem..." className="form-input" rows="3" value={formData.message} onChange={handleChange} />
                <FormError error={formError} />
                <button type="submit" className="btn btn-primary" disabled={sending}>{sending ? 'Sending…' : 'Get Free Quote'}</button>
                <p className="form-hours">{businessConfig.workingHours}</p>
                <LicenceLine kind="pco" />
              </form>
            )}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="faq-section section">
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Frequently asked questions</h2>
          </div>
          <div className="faq-grid">
            <div className="faq-item">
              <h3>Are the chemicals safe?</h3>
              <p>We use registered products, applied by trained technicians exactly as the label directs. Safety depends on the product and treatment: we tell you which rooms to keep closed, for how long, and what to do for children, pets and anyone with asthma before the visit.</p>
            </div>
            <div className="faq-item">
              <h3>How long does treatment take?</h3>
              <p>Cockroach and general treatment takes 1 to 2 hours, bed bugs 2 to 3 hours a visit, and termite drilling 1 to 3 days, depending on the area.</p>
            </div>
            <div className="faq-item">
              <h3>Do you provide warranty?</h3>
              <p>{WARRANTY_SUMMARY}</p>
            </div>
            <div className="faq-item">
              <h3>What areas do you serve?</h3>
              <p>We provide services across India. Our teams are dispatched from Jaipur, and appointments are scheduled according to location, distance and availability.</p>
            </div>
            <div className="faq-item">
              <h3>What is the porous pipe anti-termite system?</h3>
              <p>A network of porous pipes laid under the foundation before flooring. Termiticide is pumped in through external refill points, so the chemical barrier can be renewed for years without drilling the floor.</p>
            </div>
            <div className="faq-item">
              <h3>Do I need to leave the house during treatment?</h3>
              <p>For gel treatments, no. For spray, termite drilling or bed bug treatment we usually advise keeping the treated rooms closed for 2–4 hours.</p>
            </div>
            <div className="faq-item">
              <h3>Will I get a written report?</h3>
              <p>Yes. Every job comes with a service report stating the treatment and products used. Where a warranty applies, its period and terms are written on your quotation.</p>
            </div>
            <div className="faq-item">
              <h3>Do you offer GST invoices for businesses?</h3>
              <p>Yes. Commercial and institutional clients receive GST invoices and, on request, service logs for audits.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Services;