import { useState } from 'react';
import { Link } from 'react-router-dom';
import businessConfig from '../data/businessConfig';
import { LicenceLine } from './Credentials';
import { Phone, MessageCircle, Mail, MapPin, Clock, ShieldCheck, Award, Leaf, Plus, Minus } from 'lucide-react';
import { Logo } from './Navbar';
import { services as catalogServices } from '../data/catalog';
import './Footer.css';
import { CITIES, cityPath } from '../data/rajasthan';
import { getJaipurArea, jaipurAreaPath } from '../data/jaipurAreas';

const quickLinks = [
  { label: 'Book Online', path: '/book' },
  { label: 'Rate list 2026–27', path: '/pricing' },
  { label: 'Track my request', path: '/track' },
  { label: 'For Business', path: '/business' },
  { label: 'Business quote', path: '/business/quote' },
  { label: 'Home AMC plans', path: '/home-amc-plans' },
  { label: 'Business AMC plans', path: '/business/amc-plans' },
  { label: 'Commercial pest control Jaipur', path: '/commercial-pest-control-jaipur' },
  { label: 'Pest Library', path: '/pests' },
  { label: 'Knowledge Centre', path: '/knowledge' },
  { label: 'Technical standards', path: '/technical-standards' },
  { label: 'Dosage calculator', path: '/shop/dose-calculator' },
  { label: 'Wood borer & plywood', path: '/wood-borer-treatment' },
  { label: 'Sprayers & equipment', path: '/shop/category/equipment' },
  { label: 'Integrated Pest Management', path: '/integrated-pest-management' },
  { label: 'About Us', path: '/about' },
  { label: 'Locations', path: '/locations' },
  { label: 'Careers', path: '/careers' },
  { label: 'Blog', path: '/blog' },
  { label: 'Contact', path: '/contact' },
];

const cities = CITIES.slice(0, 8).map((c) => ({ label: c.name, path: cityPath(c.slug) })).concat({ label: 'All Rajasthan cities', path: '/locations' });

const areas = ['vidhyadhar-nagar', 'mansarovar', 'vaishali-nagar', 'malviya-nagar', 'jagatpura', 'jhotwara', 'sanganer'].map((s) => ({ label: getJaipurArea(s).name, path: jaipurAreaPath(s) })).concat({ label: 'All of Jaipur', path: cityPath('jaipur') });

// Developer credit: the name opens WhatsApp chat with the developer.
const DEV_WA = 'https://wa.me/916375338302';
export const LEGAL = [
  { label: 'Privacy policy', path: '/privacy-policy' },
  { label: 'Terms & conditions', path: '/terms' },
  { label: 'Shipping & delivery', path: '/shipping-delivery' },
  { label: 'Product replacement', path: '/replacement-policy' },
  { label: 'Disclaimer', path: '/disclaimer' },
];

// Link lists fold on phones. The links are always in the page, so search engines and tests see them.
const FooterList = ({ title, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`footer-col footer-list${open ? ' is-open' : ''}`}>
      <h4 className="footer-heading">
        <span>{title}</span>
        <button type="button" aria-expanded={open} aria-label={`${title} links`} onClick={() => setOpen(!open)}>{open ? <Minus size={18} /> : <Plus size={18} />}</button>
      </h4>
      {children}
    </div>
  );
};

const Footer = () => {
  const year = new Date().getFullYear();
  const { businessName, tagline, phoneNumber, whatsappNumber, email, officeAddress, workingHours, googleMapLink, brands } = businessConfig;
  const wa = `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}`;

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-cta">
          <div>
            <h2>Seen a pest? Book a free inspection</h2>
            <p>Free for every service. You get a fixed quote in writing before any work starts.</p>
          </div>
          <div className="footer-cta-actions">
            <Link to="/#inspect" className="btn btn-white btn-lg">Book an inspection</Link>
            <a href={`tel:${phoneNumber}`} className="btn btn-ghost btn-lg"><Phone size={18} /> {phoneNumber}</a>
          </div>
        </div>

        <div className="footer-grid">
          <div className="footer-about">
            <Logo />
            <p className="footer-tagline">{tagline}. Pest control services across India, with teams dispatched from our Jaipur office. Professional products delivered across India.</p>
            <ul className="footer-trust">
              <li><LicenceLine kind="pco" /></li>
              <li><LicenceLine kind="sale" /></li>
              <li><ShieldCheck size={16} /> GSTIN {businessConfig.gstin}</li>
              <li><Award size={16} /> Udyam {businessConfig.udyam}</li>
              {businessConfig.pmarMember && <li><Leaf size={16} /> Member, PMAR{businessConfig.pmarNumber ? ` (${businessConfig.pmarNumber})` : ''}</li>}
            </ul>
          </div>

          <FooterList title="Explore">
            <ul>
              {quickLinks.map(item => <li key={item.path}><Link to={item.path}>{item.label}</Link></li>)}
            </ul>
          </FooterList>

          <FooterList title="Services">
            <ul>
              {catalogServices.filter((s) => s.slug !== 'disinfection').map(s => <li key={s.slug}><Link to={s.path}>{s.short}</Link></li>)}
            </ul>
          </FooterList>

          <FooterList title="Areas we serve">
            <ul>
              {areas.map(c => <li key={c.path}><Link to={c.path}>{c.label}</Link></li>)}
              {cities.slice(1).map(c => <li key={c.path}><Link to={c.path}>{c.label}</Link></li>)}
            </ul>
          </FooterList>

          <div className="footer-col footer-contact">
            <h4 className="footer-heading">Get in touch</h4>
            <a href={`tel:${phoneNumber}`} className="contact-row"><Phone size={16} /><span>{phoneNumber}</span></a>
            <a href={wa} className="contact-row"><MessageCircle size={16} /><span>WhatsApp us</span></a>
            <a href={`mailto:${email}`} className="contact-row"><Mail size={16} /><span>{email}</span></a>
            <a href={googleMapLink} target="_blank" rel="noopener noreferrer" className="contact-row"><MapPin size={16} /><span>{officeAddress}</span></a>
            <div className="contact-row"><Clock size={16} /><span>{workingHours}</span></div>
          </div>
        </div>

        <div className="footer-brands">
          <span>Authorised products from</span>
          <div>{brands.map(b => <strong key={b}>{b}</strong>)}</div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container">
          <nav className="footer-legal" aria-label="Policies">
            {LEGAL.map((l) => <Link key={l.path} to={l.path}>{l.label}</Link>)}
            <Link to="/login">Staff login</Link>
          </nav>
          <div className="footer-copy">
            <p>&copy; {year} {businessName}. All Rights Reserved.</p>
            <p className="footer-credit">
              Designed &amp; Created By{' '}
              <a href={DEV_WA} target="_blank" rel="noopener noreferrer" aria-label="Prerit Mudgal, designer and developer: chat on WhatsApp (opens in a new tab)">Prerit Mudgal</a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
