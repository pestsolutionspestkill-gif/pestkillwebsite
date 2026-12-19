// PIN code delivery check for product orders. Answers come from /api/store/delivery/:pin: the state
// from the PIN, the post office area when India Post answers, and the delivery days the Owner set for
// that zone (or "confirmed on WhatsApp" until the Owner sets them). Used on the home page, product pages and the cart.
import { useEffect, useState } from 'react';
import { Truck, MapPin, MessageCircle } from 'lucide-react';
import { api } from '../lib/api';
import businessConfig from '../data/businessConfig';
import './DeliveryCheck.css';

const PIN_KEY = 'pk_pin';
const readPin = () => { try { return localStorage.getItem(PIN_KEY) || ''; } catch { return ''; } };
const savePin = (p) => { try { localStorage.setItem(PIN_KEY, p); } catch { /* private mode */ } };
const wa = (text) => `https://wa.me/${businessConfig.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

/**
 * @param {string} [pincode]  a PIN already known (e.g. typed in the cart); checked automatically
 * @param {string} [title]    heading above the box
 * @param {boolean} [compact] smaller layout for product pages and the cart
 */
const DeliveryCheck = ({ pincode, title = 'Check delivery to your PIN code', compact = false }) => {
  const [pin, setPin] = useState(pincode || '');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const check = async (value) => {
    const p = String(value || '').trim();
    setError('');
    if (!/^[1-9]\d{5}$/.test(p)) { setResult(null); setError('Enter a valid 6-digit PIN code.'); return; }
    setBusy(true);
    try {
      const r = await api(`/store/delivery/${p}`);
      setResult(r);
      savePin(p);
    } catch (e) {
      setResult(null);
      setError(e.message);
    }
    setBusy(false);
  };

  // A PIN passed in (the cart) is checked as soon as it is complete; otherwise the last PIN checked is filled in.
  useEffect(() => {
    if (pincode !== undefined) {
      setPin(pincode);
      if (/^[1-9]\d{5}$/.test(pincode)) check(pincode); else setResult(null);
    } else if (!pin) {
      setPin(readPin());
    }
  }, [pincode]); // eslint-disable-line react-hooks/exhaustive-deps

  const where = result ? [result.area, result.district, result.state].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ') : '';
  return (
    <div className={`dcheck ${compact ? 'compact' : ''}`}>
      <div className="dcheck-head"><Truck size={compact ? 16 : 18} /> <strong>{title}</strong></div>
      {pincode === undefined && (
        <form className="dcheck-form" onSubmit={(e) => { e.preventDefault(); check(pin); }}>
          <label className="sr-only" htmlFor={compact ? 'dcheck-pin-c' : 'dcheck-pin'}>PIN code</label>
          <input id={compact ? 'dcheck-pin-c' : 'dcheck-pin'} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric" autoComplete="postal-code" placeholder="6-digit PIN code" maxLength={6} />
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Checking…' : 'Check'}</button>
        </form>
      )}
      {error && <p className="dcheck-error" role="alert">{error}</p>}
      {result && (
        <div className={`dcheck-result ${result.available === false ? 'no' : 'yes'}`} aria-live="polite">
          {where && <p className="dcheck-where"><MapPin size={14} /> {result.pincode} · {where}</p>}
          <p>{result.message}</p>
          {result.note && <p className="dcheck-note">{result.note}</p>}
          {result.general_note && <p className="dcheck-note">{result.general_note}</p>}
          {(!result.days || result.available === false) && (
            <a className="dcheck-wa" href={wa(`Hello PestKill, how many days does product delivery take to PIN code ${result.pincode}?`)} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={14} /> Ask on WhatsApp
            </a>
          )}
        </div>
      )}
    </div>
  );
};

export default DeliveryCheck;
