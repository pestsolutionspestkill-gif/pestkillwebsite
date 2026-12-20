// Sample audit documents: what a business client receives. Every document is marked SAMPLE and
// uses a made-up site; nothing here is a real client record.
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle, Printer, QrCode } from 'lucide-react';
import businessConfig from '../data/businessConfig';
import { SAMPLE_SITE, SAMPLE_REPORT, SAMPLE_SIGHTINGS, SAMPLE_CHEMICALS, QUOTE_PATH, AMC_PATH } from '../data/commercial';
import './Hub.css';
import './Commercial.css';

const DOCS = [
  ['service-report', 'Service report'],
  ['sighting-log', 'Pest sighting log'],
  ['chemical-record', 'Chemical record'],
  ['station-map', 'Bait station map'],
];

const CHECKLIST = [
  'Pest control done by a licensed agency, with the licence number on record',
  'A service report for every visit, kept for at least one year',
  'A record of the products used, with dates, doses and areas',
  'Safety data sheets (MSDS) for every product used',
  'A pest sighting log that your own staff fill in',
  'A map of bait stations and monitoring points, for larger sites',
  'A list of repairs that stop pests getting in, and what was done about them',
  'A treatment certificate you can show to inspectors and customers',
];

const Head = ({ title, sub }) => (
  <div className="sample-head">
    <div>
      <h2>{title}</h2>
      <p>{businessConfig.businessName} · Pest Control Licence {businessConfig.licenceNumber} · {SAMPLE_SITE}</p>
      {sub && <p>{sub}</p>}
    </div>
    <span className="sample-tag">SAMPLE</span>
  </div>
);

const Table = ({ head, rows }) => (
  <div style={{ overflowX: 'auto' }}>
    <table className="biz-table">
      <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r.join('|')}>{r.map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
    </table>
  </div>
);

const stations = [[70, 60], [330, 60], [560, 60], [560, 230], [330, 230], [70, 230]];

const SampleReports = () => (
  <div className="hub-page biz-page">
    <section className="page-hero">
      <div className="container">
        <span className="eyebrow light">Audit-ready records</span>
        <h1>Sample documents <span className="text-gradient">our business clients get</span></h1>
        <p>See the records before you sign. These are samples for a made-up restaurant; your documents carry your own site, dates and findings. The exact set depends on your contract.</p>
        <div className="hub-hero-actions">
          <Link to={QUOTE_PATH} className="btn btn-primary btn-lg">Get a quote for your site <ArrowRight size={18} /></Link>
        </div>
      </div>
    </section>

    <section className="section">
      <div className="container">
        <nav className="sample-nav" aria-label="Documents">
          {DOCS.map(([id, name]) => <a key={id} href={`#${id}`} className="chip-link">{name}</a>)}
        </nav>

        <article className="sample-doc" id="service-report">
          <Head title="Service report" sub="Given after every visit" />
          <table className="biz-table">
            <tbody>{SAMPLE_REPORT.rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>
          </table>
          <div className="sample-sign">
            <div>Technician name and signature</div>
            <div>Client representative name and signature</div>
          </div>
        </article>

        <article className="sample-doc" id="sighting-log">
          <Head title="Pest sighting log" sub="Kept at your site and filled in by your staff between visits" />
          <Table head={['Date', 'Where', 'Pest', 'How many', 'Seen by', 'Action']} rows={SAMPLE_SIGHTINGS} />
        </article>

        <article className="sample-doc" id="chemical-record">
          <Head title="Chemical use record" sub="Products used, with the safety data sheet (MSDS) for each" />
          <Table head={['Date', 'Product type', 'Active ingredient', 'Dose', 'Where used']} rows={SAMPLE_CHEMICALS} />
          <p className="biz-muted">Safety data sheets are on the product pages of our <Link to="/shop">shop</Link> wherever the brand publishes one.</p>
        </article>

        <article className="sample-doc" id="station-map">
          <Head title="Bait station map" sub="Numbered stations, checked and recorded at every visit" />
          <svg className="sample-map" viewBox="0 0 640 300" role="img" aria-label="Sample floor plan with six numbered bait stations">
            <rect className="room" x="20" y="20" width="250" height="120" rx="6" />
            <text x="40" y="100">Kitchen</text>
            <rect className="room" x="280" y="20" width="200" height="120" rx="6" />
            <text x="300" y="100">Store</text>
            <rect className="room" x="490" y="20" width="130" height="260" rx="6" />
            <text x="505" y="160">Back yard</text>
            <rect className="room" x="20" y="150" width="460" height="130" rx="6" />
            <text x="40" y="270">Dining</text>
            {stations.map(([x, y], i) => (
              <g key={i} className="station"><circle cx={x} cy={y} r="14" /><text x={x} y={y + 4} textAnchor="middle">{i + 1}</text></g>
            ))}
          </svg>
          <div className="sample-legend">
            <span>● Station number</span>
            <span>Activity at each station is written in the service report</span>
          </div>
        </article>

        <div className="sample-print no-print">
          <button type="button" className="btn btn-outline" onClick={() => window.print()}><Printer size={17} /> Print these samples</button>
        </div>
      </div>
    </section>

    <section className="section bg-surface">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Checklist</span>
          <h2 className="section-title">What an auditor usually asks <span className="text-gradient">about pest control</span></h2>
          <p className="section-subtitle">Use this list to check your file before an FSSAI inspection or a customer audit.</p>
        </div>
        <ul className="sample-checklist">
          {CHECKLIST.map((c) => <li key={c}><CheckCircle size={18} />{c}</li>)}
        </ul>
        <p className="biz-muted" style={{ textAlign: 'center', marginTop: 24 }}>
          <QrCode size={14} style={{ verticalAlign: '-2px' }} /> Our treatment certificates carry a QR code that anyone can check on the <Link to="/verify">certificate check page</Link>.
          {' '}<Link to={AMC_PATH}>See AMC plans</Link>.
        </p>
      </div>
    </section>
  </div>
);

export default SampleReports;
