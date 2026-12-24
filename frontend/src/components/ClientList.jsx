// Named clients (with their permission), on the home, business and About pages.
import businessConfig from '../data/businessConfig';
import './Trust.css';

const ClientList = () => (
  <section className="section-sm" id="clients">
    <div className="container">
      <div className="section-head">
        <span className="eyebrow">Our clients</span>
        <h2 className="section-title">Institutions and companies <span className="text-gradient">we have worked for</span></h2>
      </div>
      <ul className="trust-grid">
        {businessConfig.clients.map((c) => (
          <li key={c.name} className="trust-card client">
            <strong>{c.name}</strong>
            {c.place && <span>{c.place}</span>}
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default ClientList;
