// Warranty periods in three cards (home, services and AMC pages).
import { WARRANTY, WARRANTY_NOTE } from '../data/warranty';
import './Trust.css';

const WarrantyTerms = () => (
  <section className="section" id="warranty">
    <div className="container">
      <div className="section-head">
        <span className="eyebrow">Warranty</span>
        <h2 className="section-title">If the pest comes back, <span className="text-gradient">so do we</span></h2>
        <p className="section-subtitle">{WARRANTY_NOTE}</p>
      </div>
      <div className="trust-grid">
        {WARRANTY.map((w) => (
          <div key={w.key} className="trust-card">
            <strong className="trust-period">{w.period}</strong>
            <h3>{w.name}</h3>
            <p>{w.text}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default WarrantyTerms;
