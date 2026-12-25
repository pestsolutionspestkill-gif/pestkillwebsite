// Home page section for business buyers: AMC price, what goes in the audit file and the business pages.
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AMC, inr } from '../data/pricing';
import { JAIPUR_COMMERCIAL, commercialPath, AMC_PATH, SAMPLES_PATH } from '../data/commercial';
import { sectorMedia } from '../data/media';
import './HomeBusiness.css';

const amcFrom = inr(Math.min(...AMC.filter((a) => a.price).map((a) => a.price)));
const PHOTOS = {
  'restaurants-cafes': 'food-processing', hotels: 'hospitality', 'hospitals-clinics': 'healthcare',
  'warehouses-godowns': 'warehousing', 'factories-industrial': 'pharmaceuticals', 'offices-showrooms': 'offices',
};

const HomeBusiness = () => (
  <section className="hb" aria-labelledby="home-biz-title">
    <div className="container hb-grid">
      <div className="hb-copy">
        <h2 id="home-biz-title">Pest control contracts that stand up to audits</h2>
        <p>Annual contracts (AMC) start at {amcFrom} per year + GST. The site survey is free and the proposal is in writing.</p>
        <ul>
          <li>A service report after every visit, ready for FSSAI and customer audits</li>
          <li>A record of every chemical used, with its safety data sheet (MSDS)</li>
          <li>Visits planned around your working hours</li>
        </ul>
        <div className="hb-actions">
          <Link to={AMC_PATH} className="btn btn-white">See AMC plans</Link>
          <Link to={SAMPLES_PATH} className="link-more light">Sample audit documents <ArrowRight size={16} /></Link>
        </div>
      </div>
      <ul className="hb-sectors">
        {JAIPUR_COMMERCIAL.slice(0, 6).map((p) => {
          const m = sectorMedia[PHOTOS[p.slug]] || sectorMedia.offices;
          return (
            <li key={p.slug}>
              <Link to={commercialPath(p.slug)}>
                <img src={m.src} width={m.width} height={m.height} alt="" loading="lazy" />
                <span>{p.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);

export default HomeBusiness;
