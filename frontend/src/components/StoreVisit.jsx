// "Visit us" section: the office/showroom with address, hours, phones and directions.
// Title, description, landline, hours and the photo are kept by the Owner in Admin → Store info
// (or in the PestKill Super app). Until then it shows the office facts the site already has.
import { useEffect, useState } from 'react';
import { MapPin, Clock, Phone, Navigation, MessageCircle, Building2 } from 'lucide-react';
import { api } from '../lib/api';
import businessConfig from '../data/businessConfig';
import './StoreVisit.css';

export const DEFAULT_SHOWROOM = {
  show: true,
  title: 'Visit our Jaipur office',
  text: 'Meet our team at our Jaipur office to discuss your site, a treatment plan or a product order.',
  landline: '',
  hours: '',
  photo_url: null,
};

/** Loads the store info once per page view. */
export const useStoreInfo = () => {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    let live = true;
    api('/store/info').then((d) => live && setInfo(d)).catch(() => {});
    return () => { live = false; };
  }, []);
  return info;
};

const StoreVisit = ({ compact = false }) => {
  const info = useStoreInfo();
  const s = { ...DEFAULT_SHOWROOM, ...(info?.showroom || {}) };
  if (!s.show) return null;
  const { officeAddress, phoneNumber, whatsappNumber, googleMapLink, workingHours } = businessConfig;
  const tel = (n) => `tel:${n.replace(/[^0-9+]/g, '')}`;
  return (
    <section className={`visit ${compact ? 'compact' : 'section-sm'}`} id="visit">
      <div className={compact ? '' : 'container'}>
        <div className="visit-card">
          <div className="visit-media">
            {s.photo_url
              ? <img src={s.photo_url} alt={`${businessConfig.businessName} office, Jaipur`} loading="lazy" width="640" height="420" />
              : <div className="visit-placeholder" aria-hidden="true"><Building2 size={56} /><span>PestKill Pest Solutions</span><small>Vidhyadhar Nagar, Jaipur</small></div>}
          </div>
          <div className="visit-body">
            <span className="eyebrow">Visit us</span>
            <h2>{s.title}</h2>
            {s.text && <p className="visit-text">{s.text}</p>}
            <ul className="visit-facts">
              <li><MapPin size={17} /><span>{officeAddress}</span></li>
              <li><Clock size={17} /><span>{s.hours || workingHours}</span></li>
              <li><Phone size={17} /><span>
                <a href={tel(phoneNumber)}>{phoneNumber}</a>
                {s.landline && <> · <a href={tel(s.landline)}>{s.landline}</a> (landline)</>}
              </span></li>
            </ul>
            <div className="visit-actions">
              <a href={googleMapLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary"><Navigation size={16} /> Get directions</a>
              <a href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent('Hello PestKill, I would like to visit your Jaipur office.')}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline"><MessageCircle size={16} /> Plan a visit</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StoreVisit;
