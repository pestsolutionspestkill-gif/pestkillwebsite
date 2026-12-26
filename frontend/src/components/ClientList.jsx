// Named clients (with their permission), on the home, business and About pages.
import businessConfig from '../data/businessConfig';
import './Trust.css';

const ClientList = () => (
  <section className="clients" id="clients">
    <div className="container clients-row">
      <h2>Institutions and companies we have worked for</h2>
      <ul>
        {businessConfig.clients.map((c) => (
          <li key={c.name}>
            {c.logo && <img src={c.logo} alt="" width={c.width} height={c.height} loading="lazy" />}
            <span>{c.name}{c.place ? `, ${c.place}` : ''}</span>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default ClientList;
