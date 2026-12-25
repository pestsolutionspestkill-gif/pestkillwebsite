import { Link, Navigate, useParams } from 'react-router-dom';
import { Phone, MapPin, ArrowRight, CalendarCheck, MessageCircle, ShieldCheck, Camera, QrCode, HeartHandshake, ChevronDown, Lightbulb, Clock } from 'lucide-react';
import { JAIPUR_AREAS, ZONES, getJaipurArea, jaipurAreaPath, areaFaqs } from '../data/jaipurAreas';
import { cityPath } from '../data/rajasthan';
import { RATES, getPest, getService, sqftLabel, GST_NOTE } from '../data/catalog';
import { residentialRate } from '../data/pricing';
import { pestMedia } from '../data/media';
import businessConfig from '../data/businessConfig';
import Credentials from '../components/Credentials';
import { areaExtras } from '../data/jaipurAreaExtras';
import './CityPage.css';

const inr = (n) => `₹${n.toLocaleString('en-IN')}`;

const AreaPage = () => {
  const { area: slug } = useParams();
  const area = getJaipurArea(slug);
  if (!area) return <Navigate to={cityPath('jaipur')} replace />;

  const { phoneNumber, whatsappNumber, workingHours, officeAddress } = businessConfig;
  const wa = `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi PestKill, I need pest control in ${area.name}, Jaipur.`)}`;
  const faqs = areaFaqs(area, RATES, residentialRate, workingHours.toLowerCase());
  const extra = areaExtras(area.slug);
  const nearby = area.nearby.map(getJaipurArea).filter(Boolean);
  const sameZone = JAIPUR_AREAS.filter((x) => x.zone === area.zone && x.slug !== area.slug && !area.nearby.includes(x.slug));
  const cockroach = residentialRate('cockroach').tiers;
  const bedbug = residentialRate('bedbug').tiers;

  const prices = [
    { label: 'Home pest control · 1BHK', value: inr(RATES.home['1BHK']) },
    { label: 'Home pest control · 2BHK', value: inr(RATES.home['2BHK']) },
    { label: 'Home pest control · 3BHK', value: inr(RATES.home['3BHK']) },
    { label: 'Cockroach control · 1BHK / 2BHK / 3BHK', value: `${inr(cockroach['1BHK'])} / ${inr(cockroach['2BHK'])} / ${inr(cockroach['3BHK'])}` },
    { label: 'Bed bug treatment · 1BHK / 2BHK / 3BHK', value: `${inr(bedbug['1BHK'])} / ${inr(bedbug['2BHK'])} / ${inr(bedbug['3BHK'])}` },
    { label: 'Rat control · 1BHK / 2BHK / 3BHK', value: Object.values(residentialRate('rodent').tiers).map(inr).join(' / ') },
    { label: 'Anti-termite · existing building', value: sqftLabel(RATES.termitePost) },
    { label: 'Anti-termite · pre-construction', value: sqftLabel(RATES.termitePre) },
  ];
  const hindiPests = area.pests.map((p) => ({ termites: 'दीमक', cockroaches: 'कॉकरोच', rodents: 'चूहे', 'bed-bugs': 'खटमल', mosquitoes: 'मच्छर', ants: 'चींटी', flies: 'मक्खी', lizards: 'छिपकली', pigeons: 'कबूतर' }[p.slug])).filter(Boolean).join(', ');

  return (
    <div className="city-page">
      <section className="city-hero">
        <div className="container">
          <nav className="city-crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link><span>/</span><Link to="/locations">Rajasthan</Link><span>/</span><Link to={cityPath('jaipur')}>Jaipur</Link><span>/</span><span aria-current="page">{area.name}</span>
          </nav>
          <span className="city-pill"><MapPin size={14} /> {area.name}, {ZONES[area.zone]}</span>
          <h1>Pest control in {area.name}, Jaipur</h1>
          <p className="city-hi" lang="hi">{area.hi}, जयपुर में पेस्ट कंट्रोल: {hindiPests} का इलाज</p>
          <p className="city-lead">{area.note}</p>
          <div className="city-actions">
            <Link to="/book" className="btn btn-primary"><CalendarCheck size={18} /> Book online</Link>
            <a href={`tel:${phoneNumber}`} className="btn btn-white"><Phone size={18} /> {phoneNumber}</a>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><MessageCircle size={18} /> WhatsApp</a>
          </div>
          <p className="city-note">Teams from our Vidhyadhar Nagar office · Written treatment report · Licensed pest control operator</p>
        </div>
      </section>

      <section className="section-sm">
        <div className="container">
          <div className="city-head">
            <span className="eyebrow">Common pests in {area.name}</span>
            <h2>What we treat most in {area.name}</h2>
          </div>
          <div className="city-pests">
            {area.pests.map(({ slug: pestSlug, why }) => {
              const pest = getPest(pestSlug);
              if (!pest) return null;
              const service = getService(pest.service);
              const photo = pestMedia[pestSlug];
              return (
                <article key={pestSlug} className="city-pest">
                  {photo && <img src={photo.src} alt={photo.alt} loading="lazy" width="480" height="300" />}
                  <div>
                    <h3>{pest.name} in {area.name}</h3>
                    <p>{why}</p>
                    <div className="city-pest-links">
                      {service && <Link to={service.path}>{service.group === 'termite' ? 'Termite Control' : service.short} <ArrowRight size={14} /></Link>}
                      <Link to={`/pests/${pestSlug}`}>How to spot {pest.name.toLowerCase()}</Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="city-season"><Lightbulb size={20} /><p><strong>Tip for {area.name}:</strong> {area.tip}</p></div>
        </div>
      </section>

      <section className="section-sm bg-surface">
        <div className="container city-two">
          <div>
            <span className="eyebrow">Prices in {area.name}</span>
            <h2>Clear starting prices</h2>
            <p className="city-muted">The same published rates apply in every part of Jaipur. {GST_NOTE} The final price is confirmed after inspection, before any work starts.</p>
            <table className="city-prices">
              <tbody>
                {prices.map((p) => <tr key={p.label}><th scope="row">{p.label}</th><td>{p.value}</td></tr>)}
              </tbody>
            </table>
            <Link to="/book" className="btn btn-primary">Get my exact price <ArrowRight size={16} /></Link>
            <p className="city-muted"><Link to="/pricing">See the full rate list</Link></p>
          </div>
          <div>
            <h2>What you get with every visit</h2>
            <ul className="city-perks">
              <li><ShieldCheck size={20} /><div><strong>Warranty Wallet</strong><span>See the days left on your warranty and request a free re-treatment in one tap.</span></div></li>
              <li><Camera size={20} /><div><strong>Photo proof</strong><span>Before and after photos and a visit report in your account.</span></div></li>
              <li><QrCode size={20} /><div><strong>QR-verified certificate</strong><span>Landlords, buyers and auditors can check it instantly.</span></div></li>
              <li><HeartHandshake size={20} /><div><strong>Safe Home plan</strong><span>Prep checklist and re-entry time for kids, pets and elders.</span></div></li>
              <li><Clock size={20} /><div><strong>Open all day</strong><span>{workingHours} · {officeAddress}</span></div></li>
            </ul>
          </div>
        </div>
      </section>

      {extra && (
        <section className="section-sm">
          <div className="container">
            <div className="city-block">
              <h2>Useful in {area.name}</h2>
              <div className="city-jobs">
                {extra.jobs.map((j) => <div key={j.title}><h3>{j.title}</h3><p className="city-muted">{j.text}</p><Link to={j.to}>Details <ArrowRight size={14} /></Link></div>)}
              </div>
            </div>
            <div className="city-block">
              <h2>Parts of {area.name} we cover</h2>
              <ul className="city-areas">{extra.places.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          </div>
        </section>
      )}

      <section className="section-sm">
        <div className="container">
          <div className="city-block">
            <h2>Pest control near {area.name}</h2>
            <div className="city-links">
              {[...nearby, ...sameZone].map((n) => <Link key={n.slug} to={jaipurAreaPath(n.slug)}>Pest control in {n.name}</Link>)}
              <Link to={cityPath('jaipur')} className="all">All of Jaipur <ArrowRight size={14} /></Link>
            </div>
          </div>
        </div>
      </section>

      <Credentials />

      <section className="section-sm bg-surface">
        <div className="container city-faq-wrap">
          <h2>Pest control in {area.name}: questions</h2>
          <div className="city-faq">
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}<ChevronDown size={18} /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <div className="city-hindi" lang="hi">
            <h2>{area.hi} में पेस्ट कंट्रोल सेवा</h2>
            <p>
              {area.hi}, जयपुर में घर, दुकान, ऑफिस और होटल के लिए {hindiPests} का पक्का इलाज। हमारी टीम विद्याधर नगर ऑफिस से आती है।
              घर का पेस्ट कंट्रोल 1BHK {inr(RATES.home['1BHK'])} से शुरू, दीमक उपचार ₹{RATES.termitePost.min}–{RATES.termitePost.max} प्रति वर्ग फुट से (GST अलग)।
              मुफ़्त निरीक्षण के बाद अंतिम कीमत तय होती है। बुकिंग के लिए कॉल या WhatsApp करें: {phoneNumber}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AreaPage;
