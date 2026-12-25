// Prices, method and questions for one service (data/serviceGuides.js), shown on its page.
import { Link } from 'react-router-dom';
import { ChevronDown, MapPin, ArrowRight } from 'lucide-react';
import { getServiceGuide } from '../data/serviceGuides';
import { JAIPUR_AREAS, jaipurAreaPath } from '../data/jaipurAreas';
import './ServiceGuide.css';

const isHindi = (s) => /[\u0900-\u097F]/.test(s);

export const GuideTable = ({ head, rows, label }) => (
  <div className="sg-table-wrap" tabIndex={0} role="region" aria-label={label}>
    <table className="sg-table">
      <thead><tr>{head.map((h, i) => <th key={h || i} scope="col">{h}</th>)}</tr></thead>
      <tbody>
        {rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i === 0 ? <th key={i} scope="row">{c}</th> : <td key={i}>{c}</td>))}</tr>)}
      </tbody>
    </table>
  </div>
);

export const FaqList = ({ faqs }) => (
  <div className="sg-faq">
    {faqs.map((f) => (
      <details key={f.q} lang={isHindi(f.q) ? 'hi' : undefined}>
        <summary>{f.q}<ChevronDown size={18} aria-hidden="true" /></summary>
        <p>{f.a}</p>
      </details>
    ))}
  </div>
);

/** Links to every Jaipur colony page. */
export const AreaLinks = ({ title = 'Pest control in your colony' }) => (
  <div className="sg-areas">
    <h2>{title}</h2>
    <ul>
      {JAIPUR_AREAS.map((a) => <li key={a.slug}><Link to={jaipurAreaPath(a.slug)}><MapPin size={14} aria-hidden="true" />{a.name}</Link></li>)}
    </ul>
  </div>
);

const ServiceGuide = ({ id, areas = true }) => {
  const g = getServiceGuide(id);
  if (!g) return null;
  return (
    <section className="section sg" aria-label={`${g.name}: price, method and questions`}>
      <div className="container sg-inner">
        <h2>{g.name} at a glance</h2>
        <dl className="sg-glance">
          {g.glance.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <p className="sg-small">Prices exclude GST. <Link to="/pricing">Full rate list</Link>{g.book && <> or <Link to={`/book?service=${g.book}`}>book a visit</Link></>}.</p>

        {g.sections.map((s) => (
          <div key={s.h} className="sg-block">
            <h2>{s.h}</h2>
            {s.p?.map((p) => <p key={p}>{p}</p>)}
            {s.table && <GuideTable {...s.table} label={s.h} />}
            {s.list && <ul className="sg-list">{s.list.map((l) => <li key={l}>{l}</li>)}</ul>}
            {s.note && <p className="sg-small">{s.note}</p>}
          </div>
        ))}

        {g.faqs.length > 0 && (
          <div className="sg-block">
            <h2>{g.name}: your questions</h2>
            <FaqList faqs={g.faqs} />
          </div>
        )}

        <div className="sg-block sg-more">
          <h2>Read next</h2>
          <ul>{g.links.map(([label, to]) => <li key={to}><Link to={to}>{label} <ArrowRight size={14} aria-hidden="true" /></Link></li>)}</ul>
        </div>
        {areas && <AreaLinks title={`${g.name} in your part of Jaipur`} />}
      </div>
    </section>
  );
};

export default ServiceGuide;
