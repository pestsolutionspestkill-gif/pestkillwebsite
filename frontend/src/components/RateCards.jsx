import { Link } from 'react-router-dom';
import { RATES, GST_NOTE } from '../data/catalog';
import { residentialRate } from '../data/pricing';

const inr = (n) => `₹${n.toLocaleString('en-IN')}`;

/**
 * Home rate cards (1BHK / 2BHK / 3BHK) for one service (`rate`, a key of RESIDENTIAL in
 * data/pricing.js; general pest control by default), optionally with an anti-termite card.
 */
const RateCards = ({ includes = ['Inspection', 'Complete treatment', 'Follow-up support'], withTermite = false, rate = 'general' }) => {
  const tiers = residentialRate(rate)?.tiers || RATES.home;
  return (
  <>
    <div className="pricing-grid">
      <div className="pricing-card">
        <h4>1 BHK</h4>
        <div className="price">{inr(tiers['1BHK'])}<span>/home</span></div>
        <ul>{includes.map((i) => <li key={i}>{i}</li>)}</ul>
      </div>
      <div className="pricing-card popular">
        <span className="popular-badge">Most booked</span>
        <h4>2 BHK</h4>
        <div className="price">{inr(tiers['2BHK'])}<span>/home</span></div>
        <ul>{includes.map((i) => <li key={i}>{i}</li>)}</ul>
      </div>
      {withTermite ? (
        <div className="pricing-card">
          <h4>Anti-Termite</h4>
          <div className="price">₹{RATES.termitePost.min}–{RATES.termitePost.max}<span>/sq.ft.</span></div>
          <ul>
            <li>Existing buildings</li>
            <li>Pre-construction ₹{RATES.termitePre.min}–{RATES.termitePre.max}/sq.ft.</li>
            <li><Link to="/termite-control">Termite details →</Link></li>
          </ul>
        </div>
      ) : (
        <div className="pricing-card">
          <h4>3 BHK</h4>
          <div className="price">{inr(tiers['3BHK'])}<span>/home</span></div>
          <ul>{includes.map((i) => <li key={i}>{i}</li>)}</ul>
        </div>
      )}
    </div>
    <p className="rate-note">
      {withTermite ? `3 BHK homes are also ${inr(tiers['3BHK'])}. ` : ''}
      Larger homes, villas and commercial sites are quoted after inspection. {GST_NOTE}{' '}
      <Link to="/pricing">Full rate list →</Link>
    </p>
  </>
  );
};

export default RateCards;
