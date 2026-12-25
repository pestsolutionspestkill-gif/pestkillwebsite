// The paper a business client gets after every visit, drawn from the same sample data as
// /business/sample-reports. Clearly marked as a sample.
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import businessConfig from '../data/businessConfig';
import { SAMPLE_REPORT, SAMPLES_PATH } from '../data/commercial';
import './ReportSheet.css';

const pick = ['Site', 'Date and time', 'Pests seen', 'Treatment done', 'Action for the client'];
const rows = SAMPLE_REPORT.rows.filter(([k]) => pick.includes(k));
const stations = [[34, 30], [150, 30], [262, 30], [262, 92], [150, 92], [34, 92]];

const ReportSheet = () => (
  <article className="sheet" aria-label="Sample service report">
    <header className="sheet-head">
      <img src="/images/brand/pestkill-emblem-192.png" alt="" width="36" height="36" />
      <div><strong>Service report</strong><span>Licence {businessConfig.licenceNumber}</span></div>
      <em>Sample</em>
    </header>
    <dl className="sheet-rows">
      {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
    <figure className="sheet-map">
      <svg viewBox="0 0 296 122" role="img" aria-label="Floor plan with six numbered bait stations, bait replaced at station 4">
        <g className="walls"><rect x="8" y="8" width="108" height="50" /><rect x="116" y="8" width="96" height="50" /><rect x="212" y="8" width="76" height="106" /><rect x="8" y="58" width="204" height="56" /></g>
        <g className="rooms"><text x="52" y="36">Kitchen</text><text x="168" y="36">Store</text><text x="60" y="98">Dining</text></g>
        {stations.map(([x, y], i) => (
          <g key={i} className={i === 3 ? 'st hit' : 'st'}><circle cx={x} cy={y} r="11" /><text x={x} y={y + 4} textAnchor="middle">{i + 1}</text></g>
        ))}
      </svg>
      <figcaption>6 bait stations checked, bait replaced at station 4</figcaption>
    </figure>
    <Link to={SAMPLES_PATH} className="link-more">See all sample documents <ArrowRight size={16} /></Link>
  </article>
);

export default ReportSheet;
