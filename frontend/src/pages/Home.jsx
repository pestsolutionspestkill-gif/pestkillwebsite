import { useState } from 'react';
import { Link } from 'react-router-dom';
import businessConfig from '../data/businessConfig';
import {
  Phone, MapPin, ArrowRight, ArrowUpRight, CheckCircle,
  Bug, BedDouble, ShieldCheck, Zap, Shield, Users, Wrench, Leaf, Tag,
  ClipboardList, Search, BadgeCheck, Award, Star, MessageSquare, Building2, Layers, Plus, Minus,
  Home as HomeIcon, Hotel, Hospital, Warehouse, UtensilsCrossed, HardHat,
} from 'lucide-react';
import { pests, RATES, homeFrom } from '../data/catalog';
import { FounderSection, founder } from '../components/Founder';
import PestSlider from '../components/PestSlider';
import Credentials from '../components/Credentials';
import OnlyAtPestKill from '../components/OnlyAtPestKill';
import { submitLead } from '../lib/api';
import { media, pestMedia, sectorMedia } from '../data/media';
import './Home.css';
import { HOME_FAQS as faqs } from '../data/homeFaqs';
import { CITIES, cityPath } from '../data/rajasthan';
import FormError from '../components/FormError';
import { REDIRECTS } from '../seo/redirects';
import HomeShop from '../components/HomeShop';
import StoreVisit from '../components/StoreVisit';
import HomeBusiness from '../components/HomeBusiness';
import WarrantyTerms from '../components/WarrantyTerms';
import ClientList from '../components/ClientList';

const services = [
  { name: 'Anti-Termite Piping System', slug: 'anti-termite-piping', icon: Layers, desc: 'For new construction: a porous pipe network laid under your foundation. It can be recharged from outside later, with no drilling and no broken floors.', tag: 'New · Pre-construction' },
  { name: 'Termite Treatment', slug: 'termite-control', icon: Bug, desc: 'Pre & post-construction anti-termite treatment with soil barrier and wood protection.', tag: 'Pre & post-construction' },
  { name: 'Cockroach Control', slug: 'cockroach-control', icon: Zap, desc: 'Odourless gel baiting and residual spray for kitchens, homes and restaurants.', tag: 'Gel + spray' },
  { name: 'Rodent Control', slug: 'rodent-control', icon: Shield, desc: 'Proofing, tamper-proof bait stations and monitoring for homes and godowns.', tag: 'Proofing + bait stations' },
  { name: 'Bed Bug Treatment', slug: 'bed-bugs', icon: BedDouble, desc: 'Combined heat, steam and chemical treatment that reaches every life stage.', tag: 'Two-visit protocol' },
  { name: 'General Pest Control', slug: 'general-pest-control', icon: ShieldCheck, desc: 'Annual maintenance contracts covering ants, spiders, flies and crawling insects.', tag: 'Annual contract' },
];

// Every service shown on the home page, for the free-inspection form.
const inspectionOptions = [
  ...services.map((s) => s.name),
  'Mosquito Control', 'Fly Control', 'Ant Control', 'Bird Netting', 'Bird Spikes', 'Bee Hive Removal', 'Wildlife Management',
  'Not sure / other',
];

const whyChooseUs = [
  { title: 'Trained Technicians', text: 'Trained staff carry out every treatment and explain what was done.', icon: Users },
  { title: 'Professional Equipment', text: 'Industrial sprayers, drilling rigs and ULV foggers.', icon: Wrench },
  { title: 'Label-Directed Use', text: 'Registered products used as the label directs, with safety advice for your household.', icon: Leaf },
  { title: 'Service Across India', text: 'Teams dispatched from Jaipur; visits scheduled by location and availability.', icon: Zap },
  { title: 'Licensed & Documented', text: 'Licensed operator; every job gets a written treatment report.', icon: BadgeCheck },
  { title: 'Transparent Pricing', text: 'Fixed written quote after inspection. No surprises.', icon: Tag },
];

const process = [
  { icon: ClipboardList, title: 'Book', text: 'Call, WhatsApp or fill the form. We call back to confirm availability and a slot.' },
  { icon: Search, title: 'Inspect', text: 'An expert surveys the site and identifies pest type and severity.' },
  { icon: Tag, title: 'Quote', text: 'You receive a fixed, itemised written quotation. No hidden costs.' },
  { icon: CheckCircle, title: 'Treat & Protect', text: 'Professional treatment, follow-up advice and a written treatment report.' },
];

const industries = [
  { icon: HomeIcon, title: 'Homes & Apartments' },
  { icon: HardHat, title: 'Builders & New Projects' },
  { icon: Hotel, title: 'Hotels & Resorts' },
  { icon: UtensilsCrossed, title: 'Restaurants & Food Units' },
  { icon: Hospital, title: 'Hospitals & Clinics' },
  { icon: Building2, title: 'Offices & IT Parks' },
  { icon: Warehouse, title: 'Warehouses & Godowns' },
  { icon: Award, title: 'Institutions & Campuses' },
];


const cityLinks = Object.fromEntries(CITIES.map((c) => [c.name, cityPath(c.slug)]));

const Home = () => {
  const { phoneNumber, whatsappNumber, serviceCoverage, brands } = businessConfig;
  const [formData, setFormData] = useState({ name: '', phone: '', service: '' });
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const pricesFrom = homeFrom;

  const stats = [
    // Only facts that can be checked: licences, registrations and what we sell.
    { value: `${businessConfig.experienceYears} years`, label: 'In the pest control industry' },
    { value: 'Licensed', label: 'Pest control & pesticide sale' },
    { value: 'Pan-India', label: 'Service, dispatched from Jaipur' },
    { value: 'GST', label: 'Invoice with every job and order' },
  ];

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
      {/* HERO */}
      <section className="hero">
        <div className="container hero-center">
          <h1 className="hero-kicker fade-up">PestKill · Pest control in Jaipur, and across India</h1>
          <p className="hero-title fade-up d1">
            Pest-free.<br /><span className="text-gradient">Done properly.</span>
          </p>
          <p className="hero-subtitle fade-up d2">
            Pest control contracts for restaurants, hotels, hospitals, godowns, factories and offices, and treatments for homes, by trained specialists with a written report after every visit.
          </p>
          <div className="hero-actions fade-up d3">
            <Link to="/business/quote" className="btn btn-primary btn-lg">Business quote</Link>
            <Link to="/book" className="btn btn-outline btn-lg">Book for home</Link>
            <a href="#inspect" className="link-more">Get a free inspection <ArrowRight size={17} /></a>
          </div>
          <div className="hero-proof fade-up d4">
            <span><strong>Licensed</strong> · Pest Control Licence {businessConfig.licenceNumber}</span>
          </div>
        </div>
        <div className="container fade-up d4">
          <figure className="hero-media photo-frame">
            <img src={media.technician.src} width={media.technician.width} height={media.technician.height} alt={media.technician.alt} />
            <figcaption className="hero-media-caption">
              <strong>From {pricesFrom} + GST</strong>
              <span>Inspection · Treatment · Written report · + GST</span>
            </figcaption>
            <Link to="/about" className="hero-founder">
              <img src={founder.portrait} alt={founder.name} width="64" height="64" />
              <span><em>“{founder.promise}”</em><strong>{founder.name}</strong><small>{founder.title}, PestKill Pest Solutions</small></span>
            </Link>
          </figure>
        </div>
      </section>

      <HomeBusiness />

      <PestSlider />

      {/* STATS */}
      <section className="stats-section">
        <div className="container">
          <div className="stats-grid">
            {stats.map((s) => (
              <div key={s.label} className="stat-item">
                <span className="stat-number">{s.value}</span>
                <span className="stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* INSPECTION TILE */}
      <OnlyAtPestKill />

      <section className="section-sm" id="inspect">
        <div className="container">
          <div className="inspect-tile">
            <div className="inspect-copy">
              <span className="eyebrow light">Free inspection</span>
              <h2>A specialist at your door. <span className="text-gradient">Scheduled for you.</span></h2>
              <p>Tell us what you're seeing. We'll call you back to check availability for your location and schedule an inspection.</p>
              <a href={`tel:${phoneNumber}`} className="link-more light"><Phone size={16} /> Or call {phoneNumber}</a>
            </div>
          <div className="hero-card">
            <div className="hero-card-head">
              <span className="icon-tile"><ShieldCheck size={22} /></span>
              <div>
                <h3>Book a free inspection</h3>
                <p>Open 24 hours, all 7 days.</p>
              </div>
            </div>
            {submitted ? (
              <div className="success-message">
                <CheckCircle size={44} />
                <h3>Request received</h3>
                <p>Our team will contact you shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="hero-form">
                <input type="text" placeholder="Full name" aria-label="Full name" autoComplete="name" className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                <input type="tel" placeholder="Phone number" aria-label="Phone number" autoComplete="tel" className="form-input" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} required />
                <select className="form-input" aria-label="Service needed" value={formData.service} onChange={e => setFormData({ ...formData, service: e.target.value })}>
                  <option value="">Select a service</option>
                  {inspectionOptions.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
                <FormError error={formError} />
                <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={sending}>{sending ? 'Sending…' : <>Request Inspection <ArrowRight size={18} /></>}</button>
                <p className="hero-form-note"><BadgeCheck size={14} /> No obligation. Free across Jaipur.</p>
              </form>
            )}
          </div>
          </div>
        </div>
      </section>

      {/* AUDIENCE SPLIT */}
      <section className="section-sm audience-section">
        <div className="container audience-grid">
          <Link to="/business" className="audience-card dark">
            <span className="icon-tile"><Building2 size={24} /></span>
            <div>
              <span className="audience-kicker">For your business</span>
              <h3>Commercial pest management</h3>
              <p>Audit-ready programmes for food, healthcare, hospitality, warehouses and offices.</p>
            </div>
            <span className="audience-cta">Explore business solutions <ArrowRight size={16} /></span>
          </Link>
          <Link to="/services" className="audience-card">
            <span className="icon-tile"><HomeIcon size={24} /></span>
            <div>
              <span className="audience-kicker">For your home</span>
              <h3>Residential pest control</h3>
              <p>Gel and spray treatments with published starting prices and online booking.</p>
            </div>
            <span className="audience-cta">Explore home services <ArrowRight size={16} /></span>
          </Link>
        </div>
      </section>

      {/* SERVICES */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Our Expertise</span>
            <h2 className="section-title">Complete pest management, <span className="text-gradient">done right</span></h2>
            <p className="section-subtitle">Targeted treatments for every pest, backed by proven chemistry and documented warranties.</p>
          </div>
          <div className="home-services">
            {services.map(({ icon: Icon, ...s }, i) => (
              <Link key={s.slug} to={REDIRECTS[`/services/${s.slug}`] || `/services/${s.slug}`} className={`home-service ${i === 0 ? 'featured' : ''}`}>
                <div className="home-service-top">
                  <span className="icon-tile"><Icon size={24} /></span>
                  <ArrowUpRight size={20} className="home-service-arrow" />
                </div>
                <h3>{s.name}</h3>
                <p>{s.desc}</p>
                <span className="home-service-tag">{s.tag}</span>
              </Link>
            ))}
            <Link to="/services" className="home-service home-service-cta">
              <span className="eyebrow light">Not sure?</span>
              <h3>Talk to an expert</h3>
              <p>Describe the problem and we'll recommend the right treatment.</p>
              <span className="btn btn-white btn-sm">View all services <ArrowRight size={16} /></span>
            </Link>
          </div>
        </div>
      </section>

      {/* SHOP: popular products, termite chemicals, product finder, delivery check */}
      <HomeShop />

      {/* WHY */}
      <section className="section bg-surface">
        <div className="container why-layout">
          <div className="why-visual">
            <img src={sectorMedia['food-processing'].src} width={sectorMedia['food-processing'].width} height={sectorMedia['food-processing'].height} alt={sectorMedia['food-processing'].alt} loading="lazy" />
            <div className="why-badge">
              <Award size={28} />
              <div>
                <strong>Homes to large sites</strong>
                <span>Residential, commercial and institutional work</span>
              </div>
            </div>
          </div>
          <div>
            <div className="section-head left">
              <span className="eyebrow">Why PestKill</span>
              <h2 className="section-title">The standard others are <span className="text-gradient">measured by</span></h2>
              <p className="section-subtitle">We combine industrial-grade equipment with genuine products from India's leading manufacturers — and stand behind every job in writing.</p>
            </div>
            <div className="why-grid">
              {whyChooseUs.map(({ icon: Icon, title, text }) => (
                <div key={title} className="why-card">
                  <span className="why-icon"><Icon size={20} /></span>
                  <div>
                    <h4>{title}</h4>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">How It Works</span>
            <h2 className="section-title">Four steps to a <span className="text-gradient">pest-free</span> space</h2>
          </div>
          <div className="process-grid">
            {process.map(({ icon: Icon, title, text }, i) => (
              <div key={title} className="process-card">
                <div className="process-num">0{i + 1}</div>
                <span className="process-icon"><Icon size={24} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CLIENTS + WARRANTY */}
      <ClientList />
      <WarrantyTerms />

      {/* PIPING HIGHLIGHT */}
      <section className="section-sm">
        <div className="container">
          <Link to="/services/anti-termite-piping" className="piping-band">
            <div className="piping-band-copy">
              <span className="eyebrow light">Building a new home?</span>
              <h2>Anti-termite treatment using <span className="text-gradient">porous pipe system</span></h2>
              <p>A refillable chemical barrier installed under the foundation before flooring. It gives 10–15 years of protection, and future re-treatment never needs drilling.</p>
              <span className="btn btn-primary">Explore the system <ArrowRight size={16} /></span>
            </div>
            <ul className="piping-band-points">
              <li><strong>10–15 yrs</strong><span>Protection with refills</span></li>
              <li><strong>₹{RATES.porousPipe.min}–{RATES.porousPipe.max}</strong><span>Per sq.ft. + GST</span></li>
              <li><strong>0</strong><span>Floor drilling ever</span></li>
            </ul>
          </Link>
        </div>
      </section>

      {/* INDUSTRIES */}
      <section className="section bg-surface">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Industries We Serve</span>
            <h2 className="section-title">From family homes to <span className="text-gradient">large campuses</span></h2>
            <p className="section-subtitle">Each property gets a treatment plan built around its layout, occupancy and hygiene standards.</p>
          </div>
          <div className="industries-grid">
            {industries.map(({ icon: Icon, title }) => (
              <div key={title} className="industry-item">
                <span className="icon-tile"><Icon size={22} /></span>
                <span>{title}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PEST LIBRARY */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Pest Library</span>
            <h2 className="section-title">Know what you're <span className="text-gradient">dealing with</span></h2>
            <p className="section-subtitle">Identify common pests, spot the warning signs early and learn how to prevent them.</p>
          </div>
          <div className="pest-strip">
            {pests.map((p) => (
              <Link key={p.slug} to={`/pests/${p.slug}`} className="pest-chip">
                <img className="pest-chip-photo" src={pestMedia[p.slug].src} width={pestMedia[p.slug].width} height={pestMedia[p.slug].height} alt={pestMedia[p.slug].alt} loading="lazy" />
                <strong>{p.name}</strong>
                <small>{p.tag}</small>
              </Link>
            ))}
          </div>
          <div className="center-cta"><Link to="/pests" className="btn btn-outline">Open the pest library <ArrowRight size={16} /></Link></div>
        </div>
      </section>

      <FounderSection />

      <Credentials />

      {/* BRANDS */}
      <section className="brands-strip">
        <div className="container">
          <p>We use only genuine, registered products from</p>
          <div className="brands-row">
            {brands.map(b => <span key={b}>{b}</span>)}
          </div>
        </div>
      </section>

      {/* GOOGLE REVIEWS */}
      <section className="section-sm" id="reviews">
        <div className="container">
          <div className="home-reviews">
            <div>
              <span className="eyebrow">Customer reviews</span>
              <h2 className="section-title">What our customers say <span className="text-gradient">on Google</span></h2>
              <p className="section-subtitle">Read real reviews from homes and businesses we have treated, or share your own experience after your service.</p>
            </div>
            <div className="home-reviews-actions">
              <a href={businessConfig.googleReviewsLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg">
                <Star size={18} /> Read Google reviews
              </a>
              <a href={businessConfig.googleWriteReviewLink} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-lg">
                <MessageSquare size={18} /> Write a review
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* VISIT US */}
      <StoreVisit />

      {/* FAQ */}
      <section className="section">
        <div className="container faq-layout">
          <div className="section-head left">
            <span className="eyebrow">FAQ</span>
            <h2 className="section-title">Questions, <span className="text-gradient">answered</span></h2>
            <p className="section-subtitle">Can't find what you're looking for? Our specialists are a call away.</p>
            <a href={`tel:${phoneNumber}`} className="btn btn-navy"><Phone size={16} /> {phoneNumber}</a>
          </div>
          <div className="faq-list">
            {faqs.map((f, i) => (
              <div key={f.q} className={`faq-row ${openFaq === i ? 'open' : ''}`}>
                <button className="faq-q" onClick={() => setOpenFaq(openFaq === i ? -1 : i)} aria-expanded={openFaq === i}>
                  <span>{f.q}</span>
                  {openFaq === i ? <Minus size={18} /> : <Plus size={18} />}
                </button>
                <div className="faq-a"><p>{f.a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COVERAGE */}
      <section className="section bg-surface">
        <div className="container coverage-layout">
          <div className="section-head left">
            <span className="eyebrow">Service Coverage</span>
            <h2 className="section-title">Across India, <span className="text-gradient">from Jaipur</span></h2>
            <p className="section-subtitle">{businessConfig.dispatchNote}</p>
            <Link to="/contact" className="btn btn-navy">Check your area <ArrowRight size={16} /></Link>
          </div>
          <div className="coverage-grid">
            {serviceCoverage.slice(0, 12).map((city) => {
              const path = cityLinks[city];
              const inner = <><MapPin size={15} /> {city}</>;
              return path
                ? <Link key={city} to={path} className="coverage-item linked">{inner}<ArrowUpRight size={14} className="cov-arrow" /></Link>
                : <div key={city} className="coverage-item">{inner}</div>;
            })}
            <Link to="/book" className="coverage-item more"><Building2 size={15} /> Anywhere else in India: check availability</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
