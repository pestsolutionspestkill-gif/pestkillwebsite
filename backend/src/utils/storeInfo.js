// Store information the Owner keeps up to date: delivery zones (shown by the PIN code check) and the
// "Visit us" office/showroom section. Nothing here is a promise until the Owner fills it in:
// delivery days and the landline start empty, and the site then says "confirmed on WhatsApp".
import { ValidationError } from './validate.js';

/* ---------------- PIN code → state ----------------
   Indian PIN codes are allotted by region: the first digits name the postal circle (state).
   Three-digit prefixes are checked first, then two-digit ones. Army Post Office PINs start with 9. */
const PIN3 = {
  160: 'Chandigarh', 246: 'Uttarakhand', 248: 'Uttarakhand', 249: 'Uttarakhand', 263: 'Uttarakhand',
  396: 'Gujarat', 403: 'Goa', 605: 'Puducherry', 737: 'Sikkim', 744: 'Andaman & Nicobar Islands',
  790: 'Arunachal Pradesh', 791: 'Arunachal Pradesh', 792: 'Arunachal Pradesh', 793: 'Meghalaya', 794: 'Meghalaya',
  795: 'Manipur', 796: 'Mizoram', 797: 'Nagaland', 798: 'Nagaland', 799: 'Tripura',
  814: 'Jharkhand', 815: 'Jharkhand', 816: 'Jharkhand', 822: 'Jharkhand', 825: 'Jharkhand', 826: 'Jharkhand',
  827: 'Jharkhand', 828: 'Jharkhand', 829: 'Jharkhand', 831: 'Jharkhand', 832: 'Jharkhand', 833: 'Jharkhand',
  834: 'Jharkhand', 835: 'Jharkhand',
  500: 'Telangana', 501: 'Telangana', 502: 'Telangana', 503: 'Telangana', 504: 'Telangana', 505: 'Telangana',
  506: 'Telangana', 507: 'Telangana', 508: 'Telangana', 509: 'Telangana',
};
const PIN2 = {
  11: 'Delhi', 12: 'Haryana', 13: 'Haryana', 14: 'Punjab', 15: 'Punjab', 16: 'Punjab', 17: 'Himachal Pradesh',
  18: 'Jammu & Kashmir', 19: 'Jammu & Kashmir',
  20: 'Uttar Pradesh', 21: 'Uttar Pradesh', 22: 'Uttar Pradesh', 23: 'Uttar Pradesh', 24: 'Uttar Pradesh',
  25: 'Uttar Pradesh', 26: 'Uttar Pradesh', 27: 'Uttar Pradesh', 28: 'Uttar Pradesh',
  30: 'Rajasthan', 31: 'Rajasthan', 32: 'Rajasthan', 33: 'Rajasthan', 34: 'Rajasthan',
  36: 'Gujarat', 37: 'Gujarat', 38: 'Gujarat', 39: 'Gujarat',
  40: 'Maharashtra', 41: 'Maharashtra', 42: 'Maharashtra', 43: 'Maharashtra', 44: 'Maharashtra',
  45: 'Madhya Pradesh', 46: 'Madhya Pradesh', 47: 'Madhya Pradesh', 48: 'Madhya Pradesh', 49: 'Chhattisgarh',
  51: 'Andhra Pradesh', 52: 'Andhra Pradesh', 53: 'Andhra Pradesh',
  56: 'Karnataka', 57: 'Karnataka', 58: 'Karnataka', 59: 'Karnataka',
  60: 'Tamil Nadu', 61: 'Tamil Nadu', 62: 'Tamil Nadu', 63: 'Tamil Nadu', 64: 'Tamil Nadu',
  67: 'Kerala', 68: 'Kerala', 69: 'Kerala',
  70: 'West Bengal', 71: 'West Bengal', 72: 'West Bengal', 73: 'West Bengal', 74: 'West Bengal',
  75: 'Odisha', 76: 'Odisha', 77: 'Odisha', 78: 'Assam',
  80: 'Bihar', 81: 'Bihar', 82: 'Bihar', 83: 'Bihar', 84: 'Bihar', 85: 'Bihar',
};

/** State for a PIN code, or null when the prefix is not a known postal circle. */
export const stateForPin = (pin) => {
  const s = String(pin);
  if (!/^[1-9]\d{5}$/.test(s)) return null;
  if (s[0] === '9') return 'Army Post Office';
  return PIN3[s.slice(0, 3)] || PIN2[s.slice(0, 2)] || null;
};

/* ---------------- Delivery zones ---------------- */
export const NEARBY_STATES = ['Delhi', 'Haryana', 'Punjab', 'Chandigarh', 'Gujarat', 'Madhya Pradesh', 'Uttar Pradesh', 'Uttarakhand'];

// Fixed zone keys; the Owner sets the delivery days, a note and whether we deliver there.
export const ZONES = [
  { key: 'jaipur', name: 'Jaipur city', match: 'PIN codes starting 302' },
  { key: 'rajasthan', name: 'Rest of Rajasthan', match: 'PIN codes starting 30 to 34' },
  { key: 'nearby', name: 'Nearby states', match: NEARBY_STATES.join(', ') },
  { key: 'india', name: 'Rest of India', match: 'All other states' },
];

export const zoneForPin = (pin, knownState) => {
  const s = String(pin);
  const state = knownState || stateForPin(s);
  if (!state || state === 'Army Post Office') return null;
  if (s.startsWith('302')) return 'jaipur';
  if (state === 'Rajasthan') return 'rajasthan';
  if (NEARBY_STATES.includes(state)) return 'nearby';
  return 'india';
};

export const DEFAULT_STORE_INFO = {
  delivery: {
    note: '',
    zones: ZONES.map((z) => ({ key: z.key, days: '', available: true, note: '' })),
  },
  showroom: {
    show: true,
    title: 'Visit our Jaipur office',
    text: 'Meet our team at our Jaipur office to discuss your site, a treatment plan or a product order.',
    landline: '',
    hours: '',
  },
  updated_at: null,
};

const text = (v, field, max) => {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string' && typeof v !== 'number') throw new ValidationError(`${field} must be text.`);
  const s = String(v).replace(/\s+/g, ' ').trim();
  if (s.length > max) throw new ValidationError(`${field} is too long (max ${max} characters).`);
  return s;
};

/** Merges saved info over the defaults, so a newer site version with more fields still reads old data. */
export const normaliseStoreInfo = (saved) => {
  const s = saved && typeof saved === 'object' ? saved : {};
  const zonesIn = Array.isArray(s.delivery?.zones) ? s.delivery.zones : [];
  return {
    delivery: {
      note: typeof s.delivery?.note === 'string' ? s.delivery.note : '',
      zones: ZONES.map((z) => {
        const got = zonesIn.find((x) => x && x.key === z.key) || {};
        return { key: z.key, days: typeof got.days === 'string' ? got.days : '', available: got.available !== false, note: typeof got.note === 'string' ? got.note : '' };
      }),
    },
    showroom: { ...DEFAULT_STORE_INFO.showroom, ...(s.showroom && typeof s.showroom === 'object' ? s.showroom : {}), show: s.showroom?.show !== false },
    updated_at: s.updated_at || null,
  };
};

/** Validates an edit from the Owner (website Admin or the app). Missing parts keep their saved value. */
export const validateStoreInfo = (body, current) => {
  const b = body && typeof body === 'object' ? body : {};
  const out = normaliseStoreInfo(current);
  if (b.delivery !== undefined) {
    const d = b.delivery || {};
    if (d.note !== undefined) out.delivery.note = text(d.note, 'Delivery note', 300);
    if (d.zones !== undefined) {
      if (!Array.isArray(d.zones)) throw new ValidationError('Delivery zones must be a list.');
      for (const z of d.zones) {
        const zone = out.delivery.zones.find((x) => x.key === z?.key);
        if (!zone) throw new ValidationError('Unknown delivery zone.');
        if (z.days !== undefined) zone.days = text(z.days, `${ZONES.find((x) => x.key === zone.key).name} delivery days`, 40);
        if (z.note !== undefined) zone.note = text(z.note, `${ZONES.find((x) => x.key === zone.key).name} note`, 160);
        if (z.available !== undefined) zone.available = Boolean(z.available);
      }
    }
  }
  if (b.showroom !== undefined) {
    const r = b.showroom || {};
    if (r.show !== undefined) out.showroom.show = Boolean(r.show);
    if (r.title !== undefined) out.showroom.title = text(r.title, 'Title', 80) || DEFAULT_STORE_INFO.showroom.title;
    if (r.text !== undefined) out.showroom.text = text(r.text, 'Description', 400);
    if (r.hours !== undefined) out.showroom.hours = text(r.hours, 'Opening hours', 80);
    if (r.landline !== undefined) {
      const l = text(r.landline, 'Landline', 20);
      if (l && !/^\+?[0-9][0-9 -]{5,18}$/.test(l)) throw new ValidationError('Landline: use digits, spaces or dashes only, e.g. 0141-2345678.');
      out.showroom.landline = l;
    }
  }
  out.updated_at = new Date().toISOString();
  return out;
};

/** What the PIN code check answers. `place` is the India Post lookup ({ state, district, area }) when known. */
export const deliveryAnswer = (pin, info, place = null) => {
  const s = String(pin || '').trim();
  if (!/^[1-9]\d{5}$/.test(s)) return { ok: false, error: 'Enter a valid 6-digit PIN code.' };
  const state = (place?.state && s[0] !== '9' ? place.state : null) || stateForPin(s);
  if (!state) return { ok: false, error: 'This PIN code does not look right. Please check it.' };
  if (state === 'Army Post Office') {
    return { ok: true, pincode: s, state, zone: null, available: null, days: null, message: 'Army Post Office address: please confirm delivery with us on WhatsApp before ordering.' };
  }
  const key = zoneForPin(s, state);
  const all = normaliseStoreInfo(info);
  const zone = all.delivery.zones.find((z) => z.key === key);
  const name = ZONES.find((z) => z.key === key).name;
  let message;
  if (!zone.available) message = `We do not deliver products to ${state} at the moment. Message us on WhatsApp and we will try to help.`;
  else if (zone.days) message = `Usually delivered in ${zone.days} after dispatch from Jaipur.`;
  else message = `We dispatch from Jaipur. Delivery time to ${state} is confirmed on WhatsApp when you order.`;
  return { ok: true, pincode: s, state, district: place?.district || null, area: place?.area || null, zone: { key, name }, available: zone.available, days: zone.available && zone.days ? zone.days : null, note: zone.note || null, general_note: all.delivery.note || null, message };
};
