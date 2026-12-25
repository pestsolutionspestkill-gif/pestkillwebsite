// Single source of truth for PestKill service prices (rate list 2026–27), used across the
// website (rate list page, rate cards, service and city pages, booking, FAQs, structured data)
// and by PestKill AI on the server.
// All prices EXCLUDE GST; applicable GST is charged separately. Rates are indicative; the final
// quotation is given after site inspection.

export const RATE_LIST_YEAR = '2026–27';

export const RATES = {
  // Anti-termite (unchanged PestKill rates)
  termitePost: { min: 7, max: 9 },
  termitePre: { min: 12, max: 15 },
  porousPipe: { min: 22, max: 27 },
  // General pest control for homes (also used as "home pest control from")
  home: { '1BHK': 1200, '2BHK': 1500, '3BHK': 1800 },
};

/** Residential rates per service, per home size. `slug` links to the service in catalog.js. */
export const RESIDENTIAL = [
  { key: 'general', slug: 'general-pest-control', name: 'General Pest Control', tiers: RATES.home },
  { key: 'cockroach', slug: 'cockroach-control', name: 'Cockroach Control', tiers: { '1BHK': 900, '2BHK': 1200, '3BHK': 1500 } },
  { key: 'ant', slug: 'general-pest-control', name: 'Ant Control', tiers: { '1BHK': 800, '2BHK': 1000, '3BHK': 1300 } },
  { key: 'bedbug', slug: 'bed-bugs', name: 'Bed Bug Treatment', tiers: { '1BHK': 1800, '2BHK': 2500, '3BHK': 3200 } },
  { key: 'mosquito', slug: 'mosquito-control', name: 'Mosquito Treatment', tiers: { '1BHK': 1000, '2BHK': 1300, '3BHK': 1600 } },
  { key: 'lizard', slug: 'lizard-control', name: 'Lizard Control', tiers: { '1BHK': 900, '2BHK': 1200, '3BHK': 1500 } },
  { key: 'silverfish', slug: 'general-pest-control', name: 'Silverfish Treatment', tiers: { '1BHK': 1000, '2BHK': 1300, '3BHK': 1600 } },
  { key: 'rodent', slug: 'rodent-control', name: 'Rodent Control', tiers: { '1BHK': 1200, '2BHK': 1600, '3BHK': 2000 } },
];
export const residentialRate = (key) => RESIDENTIAL.find((r) => r.key === key);

/** Commercial & industrial rates. `from` = "onwards" (starting price). */
export const COMMERCIAL = [
  { key: 'general', name: 'General Pest Control', unit: 'per 1,000 sq.ft.', price: 1500 },
  { key: 'cockroach', name: 'Cockroach Control', unit: 'per 1,000 sq.ft.', price: 1200 },
  { key: 'rodent', name: 'Rodent Management', unit: 'per visit', price: 2000, from: true },
  { key: 'mosquito', name: 'Mosquito Fogging (ULV / thermal)', unit: 'per acre', price: 2500, from: true },
  { key: 'fly', name: 'Fly Control', unit: 'per visit', price: 2000, from: true },
  { key: 'warehouse', name: 'Warehouse Pest Control', unit: 'per 1,000 sq.ft.', price: 1800 },
  { key: 'office', name: 'Restaurant / Office Pest Control', unit: 'per visit', price: 1500, from: true },
];
export const commercialRate = (key) => COMMERCIAL.find((r) => r.key === key);

/** Specialised services. Either a price range with a unit, or `quote` (after site inspection). */
export const SPECIALISED = [
  { key: 'bird-net', name: 'Bird Net Installation', note: 'Nets that stop pigeons and other birds', min: 18, max: 30, unit: 'per sq.ft.' },
  { key: 'bird-spike', name: 'Bird Spike Installation', note: 'Spikes on ledges, AC units and rooftops', min: 120, max: 180, unit: 'per running ft.' },
  { key: 'bee-hive', name: 'Bee Hive Removal', note: 'Safe, controlled removal from homes and premises', min: 1500, max: 5000, unit: 'per hive' },
  { key: 'wood-borer', name: 'Wood Borer Treatment', note: 'Doors, frames and furniture', min: 15, max: 25, unit: 'per sq.ft.' },
  { key: 'snake', name: 'Snake Rescue & Removal', note: 'Safe capture and removal from premises', quote: 'Inspection based' },
  { key: 'fumigation', name: 'Fumigation', note: 'Stored products, warehouses and large areas', quote: 'After site inspection' },
  { key: 'wildlife', name: 'Wildlife Removal', note: 'Monkeys, birds and other unwanted wildlife', quote: 'After site inspection' },
];

/** Annual maintenance contracts: starting price per year, or a quotation. */
// Plan prices are for the whole year (confirmed by the owner, 25 Dec 2026), for homes and businesses.
export const AMC = [
  { key: 'basic', name: 'Basic AMC', tier: 1, visits: 3, bedBugs: false, price: 3500 },
  { key: 'standard', name: 'Standard AMC', tier: 2, visits: 3, bedBugs: true, price: 5500 },
  { key: 'premium', name: 'Premium AMC', tier: 3, visits: 4, bedBugs: true, price: 8000 },
  { key: 'industrial', name: 'Industrial AMC', frequency: 'Customised' },
  { key: 'hotel', name: 'Hotel & Restaurant AMC', frequency: 'Customised' },
  { key: 'hospital', name: 'Hospital & Healthcare AMC', frequency: 'Customised' },
];

export const RATE_TERMS = [
  'Rates are indicative; the final quotation is given after site inspection.',
  'GST is charged additionally as applicable.',
  'Warranty: termite treatment 3 years; other single services free re-visit up to 3 months; AMC free complaint visits all year. Period and conditions are written on your quotation or invoice.',
  'Treatment method and chemical selection depend on the site assessment and applicable safety requirements.',
];

export const GST_NOTE = 'Prices are exclusive of GST. Applicable GST will be charged separately.';

/* Formatting helpers shared by the pages and the AI knowledge base. */
export const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
export const rangeLabel = (r) => `${inr(r.min)}–${inr(r.max)}`;
export const commercialLabel = (c) => `${inr(c.price)}${c.from ? ' onwards' : ''} ${c.unit}`;
export const specialisedLabel = (s) => (s.quote ? s.quote : `${rangeLabel(s)} ${s.unit}`);
export const amcVisits = (a) => `${a.visits} scheduled visits a year`;
export const amcBedBugs = (a) => (a.bedBugs ? 'Bed bugs included' : 'Bed bugs not included');
export const tiersLabel = (t) => `${inr(t['1BHK'])} (1BHK) · ${inr(t['2BHK'])} (2BHK) · ${inr(t['3BHK'])} (3BHK)`;

/** The whole rate list as plain text (PestKill AI source and structured data). */
export const rateListText = () => [
  `PestKill rate list ${RATE_LIST_YEAR}. ${GST_NOTE}`,
  `Residential (per home): ${RESIDENTIAL.map((r) => `${r.name} ${tiersLabel(r.tiers)}`).join('; ')}.`,
  `Anti-termite: post-construction (existing buildings) ${inr(RATES.termitePost.min)}–${inr(RATES.termitePost.max)} per sq.ft.; pre-construction ${inr(RATES.termitePre.min)}–${inr(RATES.termitePre.max)} per sq.ft.; porous pipe system ${inr(RATES.porousPipe.min)}–${inr(RATES.porousPipe.max)} per sq.ft.`,
  `Commercial & industrial: ${COMMERCIAL.map((c) => `${c.name} ${commercialLabel(c)}`).join('; ')}.`,
  `Specialised: ${SPECIALISED.map((s) => `${s.name} ${specialisedLabel(s)}`).join('; ')}.`,
  `Annual maintenance contracts (AMC): ${AMC.map((a) => `${a.name} ${a.price ? `from ${inr(a.price)} per year (${amcVisits(a)}, ${amcBedBugs(a).toLowerCase()})` : 'customised quotation'}`).join('; ')}.`,
  `Terms: ${RATE_TERMS.join(' ')} Homes larger than 3BHK, villas and complex sites are quoted after inspection.`,
].join('\n');
