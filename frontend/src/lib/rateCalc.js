// Rate calculator maths (rate list page). Uses only the published rates in data/pricing.js.
import { RATES, RESIDENTIAL, COMMERCIAL, SPECIALISED, AMC, inr, amcVisits, amcBedBugs } from '../data/pricing.js';

export const HOME_SIZES = ['1BHK', '2BHK', '3BHK', 'Bigger'];
export const CALC_GROUPS = [
  { key: 'home', label: 'Home', ask: 'size' },
  { key: 'termite', label: 'Termite', ask: 'area', unit: 'sq.ft.' },
  { key: 'business', label: 'Business', ask: 'area', unit: 'sq.ft.' },
  { key: 'special', label: 'Birds, bees, wood', ask: 'area' },
  { key: 'amc', label: 'Yearly plan (AMC)' },
];
const TERMITE = [
  { key: 'post', name: 'Existing home or building', rate: RATES.termitePost, service: 'termite-control' },
  { key: 'pre', name: 'Building under construction', rate: RATES.termitePre, service: 'pre-construction-termite' },
  { key: 'pipe', name: 'Porous pipe system (new floor)', rate: RATES.porousPipe, service: 'anti-termite-piping' },
];
export const calcOptions = (group) => ({
  home: RESIDENTIAL, termite: TERMITE, business: COMMERCIAL, special: SPECIALISED, amc: AMC.filter((a) => a.price),
}[group] || []);

const AREA_MAX = 10000000;
const readArea = (v) => { const n = Number(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) && n > 0 && n <= AREA_MAX ? n : 0; };
/** What the area box measures for this choice, or null when no area is needed. */
export const areaUnit = (group, key) => {
  if (group === 'termite') return 'sq.ft.';
  if (group === 'business') return /1,000/.test(COMMERCIAL.find((c) => c.key === key)?.unit || '') ? 'sq.ft.' : null;
  if (group === 'special') { const u = SPECIALISED.find((s) => s.key === key)?.unit || ''; return /sq\.ft/.test(u) ? 'sq.ft.' : /running/.test(u) ? 'running ft.' : null; }
  return null;
};

/** { price, note, book } for one choice. `price` is the text to show large. */
export const calcRate = ({ group, key, size = '2BHK', area = '' }) => {
  const o = calcOptions(group).find((x) => x.key === key);
  if (!o) return null;
  const a = readArea(area);
  const range = (r, unit) => (a
    ? { price: `${inr(Math.round(a * r.min))} – ${inr(Math.round(a * r.max))}`, note: `${a.toLocaleString('en-IN')} ${unit} at ₹${r.min}–${r.max} per ${unit}` }
    : { price: `₹${r.min}–${r.max}`, note: `per ${unit} Enter the area to see your total.` });
  if (group === 'home') {
    const p = o.tiers[size];
    const book = `/book?service=${o.slug}&for=${o.key}`;
    return p ? { price: inr(p), note: `${o.name} for a ${size.replace('BHK', ' BHK')} home, one treatment`, book } : { price: 'After free inspection', note: 'Homes bigger than 3 BHK and villas are measured first.', book };
  }
  if (group === 'termite') return { ...range(o.rate, 'sq.ft.'), book: `/book?service=${o.service}` };
  if (group === 'amc') return { price: `${inr(o.price)} a year`, note: `${amcVisits(o)}. ${amcBedBugs(o)}. Starting price; the final price for your home or site is in the written quotation.`, book: '/home-amc-plans' };
  if (group === 'business') {
    if (areaUnit(group, key) && a >= 1000) return { price: inr(Math.round((a / 1000) * o.price)), note: `${a.toLocaleString('en-IN')} sq.ft. at ${inr(o.price)} per 1,000 sq.ft.`, book: '/business/quote' };
    return { price: inr(o.price), note: `${o.from ? 'onwards, ' : ''}${o.unit}`, book: '/business/quote' };
  }
  if (o.quote) return { price: o.quote, note: o.note, book: '/#inspect' };
  const unit = areaUnit(group, key);
  return unit ? { ...range(o, unit), book: '/#inspect' } : { price: `${inr(o.min)}–${inr(o.max)}`, note: o.unit, book: '/#inspect' };
};
