// "What will it cost?" on the rate list page: pick the job and the size, see the published price.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { waLink } from '../lib/api';
import businessConfig from '../data/businessConfig';
import { CALC_GROUPS, HOME_SIZES, calcOptions, calcRate, areaUnit } from '../lib/rateCalc';
import './RateCalculator.css';

const RateCalculator = () => {
  const [group, setGroup] = useState('home');
  const [key, setKey] = useState('general');
  const [size, setSize] = useState('2BHK');
  const [area, setArea] = useState('');
  const options = calcOptions(group);
  const picked = options.find((o) => o.key === key) || options[0];
  const unit = areaUnit(group, picked.key);
  const r = calcRate({ group, key: picked.key, size, area });
  const pick = (g) => { setGroup(g); setKey(calcOptions(g)[0].key); setArea(''); };
  const ask = `Hi PestKill, I checked the price on your website: ${picked.name}${group === 'home' ? `, ${size}` : ''}${unit && area ? `, ${area} ${unit}` : ''}. Price shown: ${r.price} + GST. Please call me.`;

  return (
    <div className="calc" role="group" aria-labelledby="calc-title">
      <h2 id="calc-title">What will it cost?</h2>
      <div className="calc-groups" role="group" aria-label="Type of job">
        {CALC_GROUPS.map((g) => (
          <button key={g.key} type="button" className={group === g.key ? 'active' : ''} aria-pressed={group === g.key} onClick={() => pick(g.key)}>{g.label}</button>
        ))}
      </div>
      <div className="calc-row">
        <label className="calc-field">
          <span>{group === 'amc' ? 'Plan' : 'Service'}</span>
          <select className="form-input" value={picked.key} onChange={(e) => { setKey(e.target.value); setArea(''); }}>
            {options.map((o) => <option key={o.key} value={o.key}>{o.name}</option>)}
          </select>
        </label>
        {group === 'home' && (
          <div className="calc-field">
            <span id="calc-size">Home size</span>
            <div className="calc-sizes" role="group" aria-labelledby="calc-size">
              {HOME_SIZES.map((s) => <button key={s} type="button" className={size === s ? 'active' : ''} aria-pressed={size === s} onClick={() => setSize(s)}>{s.replace('BHK', ' BHK')}</button>)}
            </div>
          </div>
        )}
        {unit && (
          <label className="calc-field">
            <span>Area in {unit}</span>
            <input className="form-input" type="number" inputMode="numeric" min="1" max="10000000" placeholder="e.g. 1200" value={area} onChange={(e) => setArea(e.target.value)} />
          </label>
        )}
      </div>
      <div className="calc-result" aria-live="polite">
        <div>
          <strong>{r.price}</strong>
          <span>{r.note}</span>
          <small>+ GST. Inspection is free, and the final price is given in writing before work starts.</small>
        </div>
        <div className="calc-actions">
          <Link to={r.book} className="btn btn-primary">{group === 'amc' ? 'See the plans' : group === 'business' ? 'Get a written quote' : group === 'special' || r.price.startsWith('After') ? 'Book free inspection' : 'Book this'} <ArrowRight size={16} /></Link>
          <a href={waLink(businessConfig.whatsappNumber, ask)} target="_blank" rel="noopener noreferrer" className="btn btn-outline"><MessageCircle size={16} /> Send on WhatsApp</a>
        </div>
      </div>
    </div>
  );
};

export default RateCalculator;
