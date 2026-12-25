import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import './OnlyAtPestKill.css';

// Customer tools that come with every PestKill job.
const FEATURES = [
  { title: 'Warranty Wallet', text: 'See how many warranty days are left and ask for a free re-treatment from your account.', to: '/dashboard', cta: 'Open my account' },
  { title: 'Photo proof of the visit', text: 'Before and after photos, what was treated and which product was used.', to: '/dashboard', cta: 'See my service proof' },
  { title: 'QR-verified certificate', text: 'Landlords, buyers and food-safety auditors can scan the code and check it.', to: '/verify', cta: 'Verify a certificate' },
  { title: 'Safe Home plan', text: 'A checklist and a re-entry timer for homes with children, pets, elders or asthma.', to: '/book', cta: 'Book with Safe Home' },
];

const OnlyAtPestKill = () => (
  <section className="section only-section">
    <div className="container only-layout">
      <div className="only-lead">
        <h2>Check our work yourself</h2>
        <p>Every job leaves a record you can open on your phone.</p>
        <Link to="/pest-identifier" className="only-id">
          <strong>Kaunsa keeda hai?</strong>
          <span>Answer five questions to find the likely pest, how serious it is and the price to treat it.</span>
          <span className="link-more light">Try the Pest Identifier <ArrowRight size={16} /></span>
        </Link>
      </div>
      <ul className="only-list">
        {FEATURES.map(({ title, text, to, cta }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
            <Link to={to} className="link-more">{cta} <ArrowRight size={16} /></Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default OnlyAtPestKill;
