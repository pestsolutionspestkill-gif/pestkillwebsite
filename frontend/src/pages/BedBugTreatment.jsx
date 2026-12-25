import { Link } from 'react-router-dom';
import { Phone, AlertCircle, Droplets, BedDouble, Search, Trash2, Luggage, Bug } from 'lucide-react';
import RateCards from '../components/RateCards';
import './ServiceDetail.css';
import CityLinks from '../components/CityLinks';
import Credentials from '../components/Credentials';

const BedBugTreatment = () => {
  return (
    <div className="service-page">
      <section className="service-hero">
        <div className="container">
          <h1>Professional Bed Bug Treatment in Jaipur, Rajasthan</h1>
          <p className="hero-desc">Two treatment visits for mattresses, beds, furniture and cracks, with a written report.</p>
          <div className="hero-buttons">
            <Link to="/contact" className="btn btn-primary">Get a free quote</Link>
            <a href="tel:+916375338302" className="btn btn-outline"><Phone size={16} /> Call now</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="service-content">
            <h2>Bed Bug Treatment in Jaipur and across Rajasthan</h2>
            <p>Bed bugs hide by day in mattress seams, bed frames and cracks, and come out at night to feed. One spray rarely reaches the eggs, so our <strong>professional bed bug treatment in Rajasthan</strong> is planned as two visits.</p>
            
            <h3>Signs of Bed Bug Infestation</h3>
            <div className="symptoms-grid">
              <div className="symptom-card">
                <span className="symptom-icon"><AlertCircle size={28} /></span>
                <h4>Bite Marks</h4>
                <p>Red itchy bites in a line</p>
              </div>
              <div className="symptom-card">
                <span className="symptom-icon"><Droplets size={28} /></span>
                <h4>Blood Stains</h4>
                <p>On sheets, pillows</p>
              </div>
              <div className="symptom-card">
                <span className="symptom-icon"><AlertCircle size={28} /></span>
                <h4>Dark Spots</h4>
                <p>Fecal spots on mattress</p>
              </div>
              <div className="symptom-card">
                <span className="symptom-icon"><Bug size={28} /></span>
                <h4>Live Insects</h4>
                <p>Seeing bugs or shed skins</p>
              </div>
            </div>

            <h3>How We Treat Bed Bugs</h3>
            <div className="service-features">
              <div className="feature-card">
                <div className="feature-header">
                  <span className="station">1</span>
                  <h4>Find and prepare</h4>
                </div>
                <p>We check every hiding place and tell you what to wash, empty or move.</p>
                <ul>
                  <li>Mattress seams and bed joints</li>
                  <li>Sofas, chairs and curtains</li>
                  <li>Skirting, sockets and wall cracks</li>
                  <li>Wash bedding in hot water</li>
                </ul>
              </div>
              <div className="feature-card">
                <div className="feature-header">
                  <span className="station">2</span>
                  <h4>First treatment</h4>
                </div>
                <p>Registered insecticide is applied where the bugs hide, as the product label directs.</p>
                <ul>
                  <li>Seams, slats and headboards</li>
                  <li>Furniture joints</li>
                  <li>Cracks and crevices</li>
                  <li>Safety advice for the household</li>
                </ul>
              </div>
              <div className="feature-card">
                <div className="feature-header">
                  <span className="station">3</span>
                  <h4>Second visit</h4>
                </div>
                <p>We return after about 15 days for the bugs that have hatched since the first visit.</p>
                <ul>
                  <li>Re-check of every room</li>
                  <li>Treatment of fresh activity</li>
                  <li>Advice to keep them out</li>
                  <li>Written report</li>
                </ul>
              </div>
            </div>

            <h3>Bed Bug Treatment Pricing</h3>
            <RateCards rate="bedbug" includes={['Insecticide treatment', 'Mattress & furniture', 'Follow-up visit']} />

            <h3>Prevention Tips</h3>
            <div className="tips-list">
              <div className="tip-item">
                <span className="tip-icon"><BedDouble size={24} /></span>
                <div>
                  <h4>Regular Mattress Care</h4>
                  <p>Use mattress encasements and wash bedding weekly in hot water</p>
                </div>
              </div>
              <div className="tip-item">
                <span className="tip-icon"><Search size={24} /></span>
                <div>
                  <h4>Regular Inspection</h4>
                  <p>Check mattresses, furniture, and cracks regularly for signs</p>
                </div>
              </div>
              <div className="tip-item">
                <span className="tip-icon"><Trash2 size={24} /></span>
                <div>
                  <h4>Reduce Clutter</h4>
                  <p>Keep your home clean and reduce hiding spots for bed bugs</p>
                </div>
              </div>
              <div className="tip-item">
                <span className="tip-icon"><Luggage size={24} /></span>
                <div>
                  <h4>Careful Travel</h4>
                  <p>Check hotel rooms and wash clothes after traveling</p>
                </div>
              </div>
            </div>

            <h3>Frequently Asked Questions</h3>
            <div className="faq-section">
              <div className="faq-item">
                <h4>How long does bed bug treatment take?</h4>
                <p>About 2 to 3 hours for each visit, depending on the number of rooms. We tell you how long to keep the rooms closed afterwards.</p>
              </div>
              <div className="faq-item">
                <h4>Do I need to throw away my mattress?</h4>
                <p>Usually not. We treat the seams and joints of the mattress. Only badly infested items may need to go.</p>
              </div>
              <div className="faq-item">
                <h4>Are bed bugs visible to naked eye?</h4>
                <p>Adult bed bugs are visible (about 5mm). They're reddish-brown and hide in tiny cracks during the day.</p>
              </div>
              <div className="faq-item">
                <h4>Can I treat bed bugs myself?</h4>
                <p>DIY methods often fail. Professional treatment reaches hiding places and every life stage, with a follow-up visit.</p>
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

export default BedBugTreatment;