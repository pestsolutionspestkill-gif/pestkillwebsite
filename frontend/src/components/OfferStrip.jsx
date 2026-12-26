// Active public coupon codes (Admin → Coupons, "Show on website"). Renders nothing when there are none.
import { useEffect, useState } from 'react';
import { BadgePercent } from 'lucide-react';
import { api } from '../lib/api';
import './CouponField.css';

const offerText = (c) => {
  const off = c.kind === 'percent' ? `${c.value}% off` : `₹${Number(c.value).toLocaleString('en-IN')} off`;
  const where = c.applies_to === 'shop' ? ' on PCO shop orders' : c.applies_to === 'services' ? ' on pest control services' : '';
  return `${c.title || off}${c.title ? ` (${off})` : ''}${where}`;
};
const endText = (d) => (d ? ` · till ${new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : '');

const OfferStrip = ({ className = '', scope = '' }) => {
  const [offers, setOffers] = useState([]);
  useEffect(() => {
    let live = true;
    api('/coupons/public').then((r) => { if (live && Array.isArray(r)) setOffers(scope ? r.filter((c) => c.applies_to === 'all' || c.applies_to === scope) : r); }).catch(() => {});
    return () => { live = false; };
  }, [scope]);
  if (!offers.length) return null;
  return (
    <aside className={`offer-strip ${className}`} aria-label="Current offers">
      {offers.map((c) => (
        <span key={c.code} className="offer">
          <BadgePercent size={16} /> {offerText(c)}: use code <code>{c.code}</code>
          <small>{c.min_amount ? ` · min ₹${Number(c.min_amount).toLocaleString('en-IN')}` : ''}{endText(c.ends_on)}</small>
        </span>
      ))}
    </aside>
  );
};

export default OfferStrip;
