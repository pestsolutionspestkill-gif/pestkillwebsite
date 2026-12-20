// Home page band for business buyers: AMC price, audit records and links to the business pages.
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, FileText, FlaskConical, BadgeCheck } from 'lucide-react';
import businessConfig from '../data/businessConfig';
import { AMC, inr } from '../data/pricing';
import { JAIPUR_COMMERCIAL, commercialPath, QUOTE_PATH, AMC_PATH, SAMPLES_PATH } from '../data/commercial';
import '../pages/Commercial.css';

const amcFrom = inr(Math.min(...AMC.filter((a) => a.price).map((a) => a.price)));

const HomeBusiness = () => (
  <section className="home-biz-band" aria-labelledby="home-biz-title">
    <div className="container">
      <div className="home-biz">
        <div>
          <span className="eyebrow light">For businesses in Jaipur</span>
          <h2 id="home-biz-title">Pest control contracts that stand up to audits</h2>
          <p>Annual contracts (AMC) from {amcFrom} per month + GST, with a free site survey, a written proposal and a service report after every visit.</p>
          <div className="home-biz-chips">
            {JAIPUR_COMMERCIAL.map((p) => <Link key={p.slug} to={commercialPath(p.slug)}>{p.name}</Link>)}
          </div>
          <div className="home-biz-actions">
            <Link to={QUOTE_PATH} className="btn btn-primary">Get a business quote <ArrowRight size={17} /></Link>
            <Link to={AMC_PATH} className="btn btn-white">AMC plans</Link>
          </div>
        </div>
        <ul className="home-biz-list">
          <li><ClipboardCheck size={18} /><span><strong>Free site survey</strong> and a written proposal before any work</span></li>
          <li><FileText size={18} /><span><strong>Service report</strong> after every visit, ready for FSSAI and customer audits</span></li>
          <li><FlaskConical size={18} /><span><strong>Chemical records with MSDS</strong> for your audit file. <Link to={SAMPLES_PATH} style={{ color: 'var(--emerald-400)' }}>See samples</Link></span></li>
          <li><BadgeCheck size={18} /><span><strong>Licensed</strong> · Pest Control Licence {businessConfig.licenceNumber}</span></li>
        </ul>
      </div>
    </div>
  </section>
);

export default HomeBusiness;
