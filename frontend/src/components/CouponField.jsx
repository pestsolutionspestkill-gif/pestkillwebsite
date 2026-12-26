// "Apply coupon" field for the booking form and the shop checkout. Checks the code with the server
// (/api/coupons/check) and reports { code, discount, message } through onApplied; the server checks the
// code again when the booking or order is placed.
import { useState } from 'react';
import { BadgePercent, X } from 'lucide-react';
import { api } from '../lib/api';
import './CouponField.css';

const CouponField = ({ scope, amount = null, applied, onApplied }) => {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const apply = async () => {
    const c = code.trim().toUpperCase();
    if (!c) { setError('Enter a coupon code.'); return; }
    setBusy(true);
    setError('');
    try {
      const r = await api('/coupons/check', { method: 'POST', body: { code: c, scope, amount } });
      if (r.valid) { onApplied({ code: r.code, discount: r.discount, message: r.message, title: r.title }); setCode(''); }
      else setError(r.message || 'This coupon code is not valid.');
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  if (applied) {
    return (
      <div className="coupon-applied" role="status">
        <BadgePercent size={16} />
        <span><strong>{applied.code}</strong> {applied.message}</span>
        <button type="button" onClick={() => onApplied(null)} aria-label={`Remove coupon ${applied.code}`}><X size={15} /></button>
      </div>
    );
  }
  return (
    <div className="coupon-field">
      <label htmlFor={`coupon-${scope}`} className="form-label">Have a coupon code? <span className="optional">(optional)</span></label>
      <div className="coupon-row">
        <input id={`coupon-${scope}`} className="form-input" value={code} maxLength={30} autoComplete="off" placeholder="e.g. WINTER10"
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } }} />
        <button type="button" className="btn btn-outline" onClick={apply} disabled={busy}>{busy ? 'Checking…' : 'Apply'}</button>
      </div>
      {error && <p className="coupon-error" role="alert">{error}</p>}
    </div>
  );
};

export default CouponField;
