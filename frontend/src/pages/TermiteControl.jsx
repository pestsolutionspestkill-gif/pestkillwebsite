import { Link } from 'react-router-dom';
import { Phone, Layers, TreeDeciduous, Bug, AlertTriangle } from 'lucide-react';
import { RATES, GST_NOTE } from '../data/catalog';
import './ServiceDetail.css';
import { PipeWork, SoilWork } from '../components/SiteWork';
import CityLinks from '../components/CityLinks';
import ServiceGuide from '../components/ServiceGuide';
import Credentials from '../components/Credentials';

const TermiteControl = () => {
  return (
    <div className="service-page">
      <section className="service-hero">
        <div className="container">
          <h1>Termite control and deemak treatment in Jaipur</h1>
          <p className="hero-desc">Treatment before construction, or drill-and-fill in a finished building. 3-year warranty and a written treatment report.</p>
          <div className="hero-buttons">
            <Link to="/contact" className="btn btn-primary">Get a free quote</Link>
            <a href="tel:+916375338302" className="btn btn-outline"><Phone size={16} /> Call now</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="service-content">
            <h2>Termite Control in Jaipur and across Rajasthan</h2>
            <p>Termites eat wood from the inside, so the damage is often found late. We provide <strong>professional termite control treatment across India</strong>, with teams dispatched from Jaipur and a written report for every job.</p>
            
            <h3>Signs of Termite Infestation</h3>
            <div className="symptoms-grid">
              <div className="symptom-card">
                <span className="symptom-icon"><Layers size={28} /></span>
                <h4>Mud Tubes</h4>
                <p>On walls or foundations</p>
              </div>
              <div className="symptom-card">
                <span className="symptom-icon"><TreeDeciduous size={28} /></span>
                <h4>Hollow Wood</h4>
                <p>Wood sounds hollow when tapped</p>
              </div>
              <div className="symptom-card">
                <span className="symptom-icon"><Bug size={28} /></span>
                <h4>Swarmers</h4>
                <p>Winged termites after the first rains</p>
              </div>
              <div className="symptom-card">
                <span className="symptom-icon"><AlertTriangle size={28} /></span>
                <h4>Wood Damage</h4>
                <p>Visible galleries or tunnels</p>
              </div>
            </div>

            <h3>Our Termite Control Services</h3>
            <div className="service-features">
              <div className="feature-card">
                <div className="feature-header">
                  <span className="station">1</span>
                  <h4>Pre-Construction Treatment</h4>
                </div>
                <p>Chemical soil treatment done before foundation is laid. Creates a protective barrier around your foundation.</p>
                <ul>
                  <li>Soil treatment with Fipronil</li>
                  <li>Foundation barrier</li>
                  <li>Under-floor treatment</li>
                  <li>3-year written warranty</li>
                </ul>
              </div>
              <div className="feature-card">
                <div className="feature-header">
                  <span className="station">2</span>
                  <h4>Post-Construction Treatment</h4>
                </div>
                <p>For finished buildings with termite activity. Small holes are drilled, filled with termiticide and sealed.</p>
                <ul>
                  <li>Drilling & injection</li>
                  <li>Soil drenching</li>
                  <li>Wood treatment</li>
                  <li>3-year written warranty</li>
                </ul>
              </div>
              <div className="feature-card">
                <div className="feature-header">
                  <span className="station">3</span>
                  <h4>Furniture Treatment</h4>
                </div>
                <p>Specialized treatment for wooden furniture and antiques.</p>
                <ul>
                  <li>Injected treatment</li>
                  <li>Fumigation available</li>
                  <li>Surface coating</li>
                  <li>Tested on a small area first</li>
                </ul>
              </div>
            </div>

            <h3>Soil treatment on our sites</h3>
            <p>Before the floor is laid, holes are made in the soil and filled with termiticide. Videos have no sound.</p>
            <SoilWork />

            <h3>Porous pipe system on our sites</h3>
            <p>Pipes stay under the floor and are refilled from wall boxes. <Link to="/services/anti-termite-piping">See how the pipe system works</Link>.</p>
            <PipeWork limit={3} />

            <h3>Products We Use</h3>
            <div className="products-table" tabIndex={0} role="region" aria-label="Products we use">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Technical Name</th>
                    <th>Application</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Envu Agenda EC</td>
                    <td>Fipronil 2.92% EC</td>
                    <td>Soil treatment</td>
                  </tr>
                  <tr>
                    <td>Envu Premise SC</td>
                    <td>Imidacloprid 30.5% SC</td>
                    <td>Soil treatment</td>
                  </tr>
                  <tr>
                    <td>Arbuda Termi-Secure</td>
                    <td>Bifenthrin 2.5% EC</td>
                    <td>Soil and wood, also wood borers</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3>Termite Treatment Pricing in Rajasthan</h3>
            <div className="pricing-grid">
              <div className="pricing-card popular">
                <span className="popular-badge">Existing buildings</span>
                <h4>Post-Construction</h4>
                <div className="price">₹{RATES.termitePost.min}–{RATES.termitePost.max}<span>/sq.ft.</span></div>
                <ul>
                  <li>Drilling & injection</li>
                  <li>Wood treatment</li>
                  <li>3-year written warranty</li>
                </ul>
              </div>
              <div className="pricing-card">
                <h4>Pre-Construction</h4>
                <div className="price">₹{RATES.termitePre.min}–{RATES.termitePre.max}<span>/sq.ft.</span></div>
                <ul>
                  <li>Foundation treatment</li>
                  <li>Soil drenching</li>
                  <li>3-year written warranty</li>
                </ul>
              </div>
              <div className="pricing-card">
                <h4>Porous Pipe System</h4>
                <div className="price">₹{RATES.porousPipe.min}–{RATES.porousPipe.max}<span>/sq.ft.</span></div>
                <ul>
                  <li>Pipes laid before flooring</li>
                  <li>Refill from outside, no drilling</li>
                  <li><Link to="/services/anti-termite-piping">How it works →</Link></li>
                </ul>
              </div>
            </div>
            <p className="gst-note">{GST_NOTE} The final price is confirmed after inspection.</p>
          </div>
        </div>
      </section>

      <ServiceGuide id="termite-control" />

      <section className="section-sm">
        <div className="container">
          <div className="service-content">
            <h2>Cities we serve in Rajasthan</h2>
            <CityLinks />
          </div>
        </div>
      </section>

      <Credentials only={['pco']} compact title="Licensed pest management service" intro="Treatment is carried out under our pest control licence by trained technicians." />
    </div>
  );
};

export default TermiteControl;
