import { Link } from 'react-router-dom';
import { Phone, AlertCircle, Check } from 'lucide-react';
import RateCards from '../components/RateCards';
import './ServiceDetail.css';
import CityLinks from '../components/CityLinks';
import Credentials from '../components/Credentials';

const CockroachControl = () => {
  return (
    <div className="service-page">
      <section className="service-hero">
        <div className="container">
          <h1>Professional Cockroach Control Services in Jaipur, Rajasthan</h1>
          <p className="hero-desc">Gel and spray treatment for homes, kitchens and restaurants, with a follow-up visit.</p>
          <div className="hero-buttons">
            <Link to="/contact" className="btn btn-primary">Get a free quote</Link>
            <a href="tel:+916375338302" className="btn btn-outline"><Phone size={16} /> Call now</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="service-content">
            <h2>Cockroach Control in Jaipur and across Rajasthan</h2>
            <p>Cockroaches spread bacteria and can trigger asthma and allergies. Our <strong>professional cockroach control services in Rajasthan</strong> treat the places they breed, not only the floor.</p>
            
            <h3>Types of Cockroaches We Treat</h3>
            <div className="symptoms-grid">
              <div className="symptom-card">
                <span className="symptom-icon"><AlertCircle size={28} /></span>
                <h4>German Cockroach</h4>
                <p>Small, light brown. Common in kitchens</p>
              </div>
              <div className="symptom-card">
                <span className="symptom-icon"><AlertCircle size={28} /></span>
                <h4>American Cockroach</h4>
                <p>Large, reddish-brown. Found in drains</p>
              </div>
              <div className="symptom-card">
                <span className="symptom-icon"><AlertCircle size={28} /></span>
                <h4>Brown-Banded Cockroach</h4>
                <p>Small, prefers warm places</p>
              </div>
              <div className="symptom-card">
                <span className="symptom-icon"><AlertCircle size={28} /></span>
                <h4>Oriental Cockroach</h4>
                <p>Dark brown, prefers damp areas</p>
              </div>
            </div>

            <h3>Our Cockroach Control Solutions</h3>
            <div className="service-features">
              <div className="feature-card">
                <div className="feature-header">
                  <span className="station">1</span>
                  <h4>Gel Treatment</h4>
                </div>
                <p>Professional-grade cockroach gel applied in cracks and crevices. You can usually stay at home.</p>
                <ul>
                  <li>Targeted application</li>
                  <li>Spreads through the colony</li>
                  <li>Long-lasting results</li>
                  <li>Odourless</li>
                </ul>
              </div>
              <div className="feature-card">
                <div className="feature-header">
                  <span className="station">2</span>
                  <h4>Spray Treatment</h4>
                </div>
                <p>Residual spray treatment for immediate knockdown and long-term prevention.</p>
                <ul>
                  <li>Fast knockdown</li>
                  <li>Residual protection</li>
                  <li>Indoor & outdoor</li>
                  <li>Surface treatment</li>
                </ul>
              </div>
              <div className="feature-card">
                <div className="feature-header">
                  <span className="station">3</span>
                  <h4>Sealing and Prevention</h4>
                </div>
                <p>Seal entry points and provide preventive treatment to stop re-infestation.</p>
                <ul>
                  <li>Entry point sealing</li>
                  <li>Prevention tips</li>
                  <li>Maintenance plan</li>
                  <li>Follow-up visit</li>
                </ul>
              </div>
            </div>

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
                    <td>Arbuda Roach Away Gel</td>
                    <td>Fipronil 0.05% Gel</td>
                    <td>Cracks & crevices</td>
                  </tr>
                  <tr>
                    <td>Maxforce Forte</td>
                    <td>Fipronil 0.03% Gel</td>
                    <td>Bait stations</td>
                  </tr>
                  <tr>
                    <td>Heranba Heranil Gel</td>
                    <td>Fipronil Gel</td>
                    <td>Heavy infestation</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3>Cockroach Control Pricing</h3>
            <RateCards rate="cockroach" includes={['Gel + spray treatment', 'Kitchen & bathrooms', 'Follow-up visit']} />

            <h3>Why Choose Our Cockroach Control?</h3>
            <div className="benefits-grid">
              <div className="benefit-item">
                <span className="benefit-icon"><Check size={18} /></span>
                <div>
                  <h4>Follow-up included</h4>
                  <p>A follow-up visit is part of the treatment; any re-treatment terms are written on your quotation</p>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon"><Check size={18} /></span>
                <div>
                  <h4>Trained Technicians</h4>
                  <p>Gel and spray applied by trained staff</p>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon"><Check size={18} /></span>
                <div>
                  <h4>Label-Directed Use</h4>
                  <p>Registered products used as the label directs, with household safety advice</p>
                </div>
              </div>
              <div className="benefit-item">
                <span className="benefit-icon"><Check size={18} /></span>
                <div>
                  <h4>Service Across India</h4>
                  <p>Teams dispatched from Jaipur; visits scheduled by location</p>
                </div>
              </div>
            </div>

            <h3>Frequently Asked Questions</h3>
            <div className="faq-section">
              <div className="faq-item">
                <h4>How long does cockroach treatment take?</h4>
                <p>Treatment typically takes 1-2 hours depending on the size of the property. You can resume normal activities immediately after.</p>
              </div>
              <div className="faq-item">
                <h4>Is cockroach treatment safe for pets?</h4>
                <p>Gel is placed in cracks and hinges where pets and children cannot reach it, as the product label directs. Tell us about pets when you book and we will explain any precautions for the products used.</p>
              </div>
              <div className="faq-item">
                <h4>How do cockroaches enter my home?</h4>
                <p>Cockroaches can enter through cracks, drains, vents, gaps in doors, and even on clothing. We provide exclusion services to prevent re-entry.</p>
              </div>
              <div className="faq-item">
                <h4>Do you offer annual maintenance contracts?</h4>
                <p>Yes, we offer annual maintenance contracts with 3 or 4 scheduled visits a year. Contact us for a quote for your home or business.</p>
              </div>
            </div>

            <h3>Cities We Serve</h3>
            <CityLinks />
          </div>
        </div>
      </section>

      <Credentials only={['pco']} compact title="Licensed pest management service" intro="Treatment is carried out under our pest control licence by trained technicians." />
    </div>
  );
};

export default CockroachControl;