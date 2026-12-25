/* ------------------------------------------------------------------
   Commercial (business) pages: the business enquiry form, the AMC page,
   the sample audit documents and the Jaipur commercial pages
   (/commercial-pest-control-jaipur/<slug>).
   Prices come from data/pricing.js; contact details from businessConfig.
   Nothing here names a client, a certificate or a result: add real ones
   only when the owner provides them.
------------------------------------------------------------------- */

import { tidy } from './serviceGuides.js';
import { GST_NOTE, commercialRate, commercialLabel, AMC, inr, amcVisits, amcBedBugs } from './pricing';

export const COMMERCIAL_HUB_PATH = '/commercial-pest-control-jaipur';
export const commercialPath = (slug) => `${COMMERCIAL_HUB_PATH}/${slug}`;
export const QUOTE_PATH = '/business/quote';
export const AMC_PATH = '/business/amc-plans';
export const SAMPLES_PATH = '/business/sample-reports';

/** Business types offered in the enquiry form. `match` = sector or Jaipur page slugs that preselect it. */
export const BUSINESS_TYPES = [
  { value: 'Restaurant / cafe / cloud kitchen', match: ['restaurants-cafes', 'hospitality'] },
  { value: 'Hotel / resort / guest house', match: ['hotels'] },
  { value: 'Hospital / clinic / lab', match: ['hospitals-clinics', 'healthcare'] },
  { value: 'Food factory / processing unit', match: ['food-processing'] },
  { value: 'Pharma unit', match: ['pharmaceuticals'] },
  { value: 'Warehouse / godown / cold storage', match: ['warehouses-godowns', 'warehousing'] },
  { value: 'Factory / industrial unit', match: ['factories-industrial'] },
  { value: 'Office / IT / bank', match: ['offices-showrooms', 'offices'] },
  { value: 'School / college / hostel', match: ['education'] },
  { value: 'Housing society / builder', match: ['builders'] },
  { value: 'Shop / showroom / mall', match: ['malls-retail'] },
  { value: 'Government office / PSU', match: [] },
  { value: 'Other', match: [] },
];
export const businessTypeFor = (slug) => BUSINESS_TYPES.find((t) => t.match.includes(slug))?.value || '';

export const VISIT_OPTIONS = ['Monthly', 'Every 2 months', 'Every 3 months', 'One-time treatment', 'Not sure, please advise'];
export const AUDIT_OPTIONS = ['FSSAI inspection', 'HACCP / ISO 22000', 'NABH / hospital quality', 'GMP (pharma)', 'Brand or customer audit', 'Government records', 'No audit'];
export const PEST_OPTIONS = ['Cockroaches', 'Rats / mice', 'Flies', 'Termites', 'Mosquitoes', 'Bed bugs', 'Pigeons / birds', 'Stored-grain insects', 'Lizards', 'General prevention'];

/** What every commercial contract includes (same promises as the For Business page). */
export const AMC_INCLUDES = [
  { title: 'Free site survey', text: 'A specialist walks your premises, marks risk zones and entry points, and recommends the visit frequency.' },
  { title: 'Written proposal', text: 'Scope, visit schedule, treatments and price are written down before any work starts.' },
  { title: 'Scheduled visits', text: 'Visits are planned around your operating hours and kept to the agreed schedule.' },
  { title: 'Service report every visit', text: 'Areas treated, pests seen, products used and the follow-up actions you should take.' },
  { title: 'Chemical records with MSDS', text: 'Product name, active ingredient and dose on record, with the safety data sheet for each product.' },
  { title: 'One point of contact', text: 'One supervisor answers for your account, quality checks and complaints.' },
];

export const AMC_STEPS = [
  ['Tell us about your site', 'Fill the business enquiry form or call us. We call you back.'],
  ['Free site survey', 'We inspect the premises and note pests, entry points, drains, waste areas and storage.'],
  ['Written proposal', 'You get the scope, visit frequency and price in writing, with GST shown separately.'],
  ['Regular visits and reports', 'Each visit ends with a service report. Records stay ready for your audits.'],
  ['Review', 'We look at the sighting records with you and change the plan when a problem keeps coming back.'],
];

export const AMC_FAQS = [
  { q: 'What are the pest control AMC charges?', a: `${AMC.filter((a) => a.price).map((a) => `${a.name}: ${inr(a.price)} a year, ${amcVisits(a)}, ${amcBedBugs(a).toLowerCase()}`).join('. ')}. GST is extra. Large sites are quoted after a free survey.` },
  { q: 'What should a pest control AMC format include?', a: 'Names and address of both parties, the pests and areas covered, number of visits with months, products to be used, price with GST and payment dates, what happens on a complaint between visits, what is not covered, and how either side can end it. Our blog has a format you can copy.' },
  { q: 'What is an AMC in pest control?', a: 'An annual maintenance contract (AMC) is a yearly plan with regular visits at a fixed schedule, instead of calling a pest control company only after a problem appears. Each visit is recorded in a service report.' },
  { q: 'What is the difference between Basic, Standard and Premium AMC?', a: 'Basic is 3 scheduled visits a year and does not cover bed bugs. Standard is 3 visits a year with bed bugs included. Premium is 4 visits a year with bed bugs included. You also get a free visit for any complaint during the year (on Basic, except bed bugs). The full scope is written into your quotation after the free site survey.' },
  { q: 'Which businesses need a customised AMC?', a: 'Factories, food plants, hotels, restaurants, hospitals, warehouses and multi-branch businesses usually need a plan made for the site, with monitoring points and audit records. These are quoted after a site survey.' },
  { q: 'Is GST included in AMC prices?', a: GST_NOTE },
  { q: 'Do you give records for FSSAI and other audits?', a: 'Yes. Every visit ends with a service report, and we keep the product records and safety data sheets (MSDS). See the sample documents page for the formats.' },
];


/* ---------- Jaipur commercial pages ---------- */
const c = (o) => o;

export const JAIPUR_COMMERCIAL = [
  c({
    slug: 'restaurants-cafes',
    name: 'Restaurants & Cafes',
    short: 'restaurants and cafes',
    hi: 'रेस्टोरेंट और कैफ़े',
    sector: 'hospitality',
    rateKeys: ['office', 'cockroach', 'rodent', 'fly'],
    intro: 'A single cockroach seen by a guest, or by a food safety officer, costs more than a year of pest control. We run kitchen programmes for restaurants, cafes, sweet shops and cloud kitchens across Jaipur, with records you can show at an inspection.',
    where: 'MI Road, C-Scheme, Vaishali Nagar, Malviya Nagar, Raja Park, Mansarovar, Tonk Road and the walled city',
    pests: [
      { slug: 'cockroaches', why: 'German cockroaches breed inside warm kitchen equipment, behind tiles and in drain lines, and come back if only the floor is sprayed.' },
      { slug: 'rodents', why: 'Rats follow food waste and enter through drains, back doors and gaps around pipes into stores and basements.' },
      { slug: 'flies', why: 'Flies breed in waste bins and drains and carry germs straight onto food-contact surfaces.' },
    ],
    programme: [
      'Gel baiting inside equipment, cabinets and hinges, not just a floor spray',
      'Drain and waste-area treatment so pests do not return from outside',
      'Rodent bait stations at entry points and stores',
      'Fly control around waste, back doors and dish areas',
      'Visits timed before or after service hours',
    ],
    docs: ['Service report after every visit', 'Record of products used with dates, for FSSAI Schedule 4', 'Repair list: holes, gaps and doors that let pests in'],
    tip: 'Ask for the gel to be placed inside equipment and cabinets. Most repeat cockroach problems in restaurants come from untreated motor housings, fridge seals and drawer runners.',
  }),
  c({
    slug: 'hotels',
    name: 'Hotels & Guest Houses',
    short: 'hotels and guest houses',
    hi: 'होटल और गेस्ट हाउस',
    sector: 'hospitality',
    rateKeys: ['general', 'cockroach', 'rodent'],
    intro: 'Jaipur hotels host guests from everywhere, and bed bugs travel in luggage. We protect rooms, kitchens and gardens for hotels, heritage properties and guest houses so rooms stay in service.',
    where: 'MI Road, Bani Park, C-Scheme, the walled city, Amer Road, Tonk Road and Jaipur Airport area',
    pests: [
      { slug: 'bed-bugs', why: 'Bed bugs arrive in guest luggage and spread room to room through linen trolleys and shared walls.' },
      { slug: 'cockroaches', why: 'Hotel kitchens, banquet areas and staff canteens run long hours and keep cockroach pressure high.' },
      { slug: 'pigeons', why: 'Pigeons nest on ledges, AC units and courtyards, and their droppings damage facades and terraces.' },
    ],
    programme: [
      'Room inspections and targeted bed bug treatment, room by room',
      'Kitchen and banquet programme with regular follow-ups',
      'Garden and lawn mosquito control',
      'Bird netting and spikes for ledges and courtyards',
      'Discreet visits that do not disturb guests',
    ],
    docs: ['Room-wise inspection record', 'Kitchen service reports for hygiene and brand audits', 'Treatment certificate with QR check'],
    tip: 'Busy tourist months bring the most bed bug complaints. Book a room inspection round before the season starts so a problem is found before a guest finds it.',
  }),
  c({
    slug: 'hospitals-clinics',
    name: 'Hospitals, Clinics & Labs',
    short: 'hospitals, clinics and labs',
    hi: 'अस्पताल, क्लिनिक और लैब',
    sector: 'healthcare',
    rateKeys: ['general', 'cockroach', 'mosquito'],
    intro: 'Patients, wards and sterile areas need pest control that is strict about chemicals and timing. We work with hospitals, nursing homes, clinics, diagnostic labs and pharmacies across Jaipur.',
    where: 'Malviya Nagar, Jawahar Lal Nehru Marg, Durgapura, Mansarovar, Vaishali Nagar, Sodala and Vidhyadhar Nagar',
    pests: [
      { slug: 'cockroaches', why: 'Cockroaches in pantries, canteens and drains can carry germs into wards.' },
      { slug: 'rodents', why: 'Rats in basements, stores and cable shafts damage wiring and supplies.' },
      { slug: 'mosquitoes', why: 'Mosquitoes breed in open drains, AC trays and campus water, a risk to patients and staff.' },
    ],
    programme: [
      'Low-odour, low-toxicity formulations chosen for patient areas',
      'Zone-wise schedule around wards, OTs and ICUs',
      'Rodent stations in basements, stores and kitchens',
      'Campus mosquito control and breeding-point checks',
      'Detailed service reports for the quality team',
    ],
    docs: ['Zone-wise service reports', 'Product list with MSDS for your infection-control file', 'Pest sighting log for quality audits'],
    tip: 'Keep a pest sighting register at each nursing station. Staff entries tell us exactly where to look on the next visit.',
  }),
  c({
    slug: 'warehouses-godowns',
    name: 'Warehouses, Godowns & Cold Storage',
    short: 'warehouses, godowns and cold storage',
    hi: 'गोदाम और वेयरहाउस',
    sector: 'warehousing',
    rateKeys: ['warehouse', 'rodent'],
    intro: 'Stock damaged by rats or insects is money lost, and buyers reject infested goods. We protect godowns, warehouses, cold storage and logistics hubs around Jaipur.',
    where: 'Transport Nagar, Sitapura, Vishwakarma Industrial Area (VKIA), Sanganer, Kanakpura, Ajmer Road and Sikar Road',
    pests: [
      { slug: 'rodents', why: 'Rats chew packaging, wiring and stock, and contaminate goods with droppings.' },
      { slug: 'pigeons', why: 'Pigeons nest in high roof trusses and soil stock and floors with droppings.' },
      { slug: 'termites', why: 'Termites attack wooden pallets, racks and stored paper or wooden goods.' },
    ],
    programme: [
      'Numbered rodent stations on the perimeter and inside',
      'Fumigation of stock and containers, after site inspection',
      'Bird netting for roof trusses',
      'Anti-termite treatment for floors and pallets',
      'Monthly inspection with a written report',
    ],
    docs: ['Bait station map and monthly activity record', 'Fumigation certificate when fumigation is done', 'Service log for buyer and client audits'],
    tip: 'Keep stock on pallets with a gap from the walls. A clear strip along the walls lets bait stations work and shows rat activity early.',
  }),
  c({
    slug: 'factories-industrial',
    name: 'Factories & Industrial Units',
    short: 'factories and industrial units',
    hi: 'फैक्ट्री और औद्योगिक इकाई',
    sector: 'food-processing',
    rateKeys: ['general', 'rodent', 'fly', 'warehouse'],
    intro: 'Food plants, packaging units and other factories face customer and regulatory audits. We set up documented pest programmes for units in Jaipur\'s industrial areas.',
    where: 'Vishwakarma Industrial Area (VKIA), Sitapura, Sanganer, Bagru, Mahindra World City and Jhotwara',
    pests: [
      { slug: 'rodents', why: 'Rats move between raw-material stores, canteens and loading bays.' },
      { slug: 'flies', why: 'Flies around waste and processing lines are a food safety and audit risk.' },
      { slug: 'cockroaches', why: 'Cockroaches hide in drains, canteens and warm machine areas.' },
    ],
    programme: [
      'Site map with numbered monitoring points',
      'Rodent stations at the perimeter, stores and loading bays',
      'Fly control near production and waste areas',
      'Approved product list with MSDS on file',
      'Trend review and corrective actions',
    ],
    docs: ['Site map with station numbers', 'Service reports and trend records', 'Chemical list with MSDS for HACCP, ISO or customer audits'],
    tip: 'Before an audit, ask for the last three months of reports in one file. Auditors look for a steady record, not a treatment done the week before.',
  }),
  c({
    slug: 'offices-showrooms',
    name: 'Offices, Banks & Showrooms',
    short: 'offices, banks and showrooms',
    hi: 'ऑफिस, बैंक और शोरूम',
    sector: 'offices',
    rateKeys: ['general', 'office', 'cockroach'],
    intro: 'A pest-free workplace protects staff, equipment and your brand. We look after offices, bank branches, coaching centres, showrooms and IT spaces across Jaipur.',
    where: 'C-Scheme, Malviya Nagar, Tonk Road, Vaishali Nagar, Mahindra World City, Sitapura and Vidhyadhar Nagar',
    pests: [
      { slug: 'cockroaches', why: 'Pantries and cafeterias give cockroaches food and warmth.' },
      { slug: 'rodents', why: 'Rats in false ceilings and cable shafts chew wiring and data cables.' },
      { slug: 'mosquitoes', why: 'Mosquitoes breed in AC trays, planters and landscaped areas.' },
    ],
    programme: [
      'Odourless gel treatment in pantries',
      'Rodent proofing of cable shafts and false ceilings',
      'Mosquito control around planters and terraces',
      'Visits planned around office hours',
      'One supervisor for all your branches',
    ],
    docs: ['Visit report for the admin or facility team', 'One contract and report format for many branches', 'Treatment certificate with QR check'],
    tip: 'If you have several branches, put them on one AMC. One schedule and one report format makes it easier to check that every branch was serviced.',
  }),
  c({
    slug: 'malls-retail',
    name: 'Malls, Shops & Retail Stores',
    short: 'malls, shops and retail stores',
    hi: 'मॉल, दुकान और रिटेल स्टोर',
    sector: 'offices',
    rateKeys: ['general', 'cockroach', 'rodent', 'fly'],
    intro: 'A mall is many businesses under one roof, so a pest in one shop is a pest for all. We plan common areas, food courts, basements and individual stores together for malls, markets and retail chains in Jaipur.',
    where: 'Malviya Nagar, JLN Marg, Vaishali Nagar, C-Scheme, MI Road, Raja Park, Vidhyadhar Nagar and the walled city markets',
    pests: [
      { slug: 'rodents', why: 'Rats use service corridors, false ceilings and garbage rooms to move between shops.' },
      { slug: 'cockroaches', why: 'Food court kitchens share drains, so one untreated outlet keeps the others infested.' },
      { slug: 'flies', why: 'Open food counters and waste points draw flies in the hot months.' },
    ],
    programme: [
      'Zone plan: food court, stores, basement, garbage room and washrooms',
      'Visits after closing time, floor by floor',
      'Numbered rodent stations in service corridors and basements',
      'Drain treatment for the full food court on the same night',
      'One report for facility management, with shop-wise remarks',
    ],
    docs: ['Zone-wise service report', 'Bait station map and activity record', 'Product list with MSDS for tenants'],
    tip: 'Treat every food court outlet on the same night. If one kitchen is skipped, cockroaches move there and come back within weeks.',
  }),
];

/* Checklists and questions that belong to one business type only. */
const EXTRAS = tidy({
  'restaurants-cafes': {
    checklist: {
      title: 'Pest control checklist for a restaurant kitchen',
      text: 'Go through this once a week. It covers what a food safety officer usually looks at first.',
      items: ['No gaps under back doors; doors close on their own', 'Drains covered with mesh and scrubbed', 'Food off the floor and in closed containers', 'Bins covered and emptied every night', 'No grease behind the range, fridge and dishwasher', 'Fly screens on open windows', 'Pest sighting log filled in by staff', 'Latest service report and product record in the file'],
      link: ['See sample reports and logs', '/business/sample-reports'],
    },
    faqs: [
      { q: 'Do I get a pest control certificate for my restaurant?', a: 'Yes. You get a treatment certificate with a QR code that anyone can check on our website, plus a service report for each visit. FSSAI looks at the record over time, so keep every report, not only the certificate.' },
      { q: 'What does pest control cost for a small cafe?', a: `A single visit starts at ${commercialLabel(commercialRate('office'))}. For a year, plans start at ${inr(AMC[0].price)} (${AMC[0].visits} visits). GST is extra.` },
    ],
  },
  hotels: {
    checklist: {
      title: 'Pest control checklist for a hotel',
      text: 'For housekeeping, kitchen and maintenance teams.',
      items: ['Mattress seams and headboards checked when a room is turned over', 'Luggage racks and sofa joints checked for bed bugs', 'Used linen carried in closed bags', 'Room with a complaint closed, with the rooms beside, above and below checked', 'Kitchen drains and grease points cleaned nightly', 'Lawn, fountain and AC trays free of standing water', 'Ledges and ducts netted against pigeons', 'Room-wise record kept with dates'],
      link: ['Hotel and restaurant checklist in detail', '/blog/hotel-restaurant-pest-control-checklist'],
    },
    faqs: [
      { q: 'Do you give a pest control certificate for hotels?', a: 'Yes. Each treatment has a certificate with a QR check, and the room-wise record and kitchen reports go in your file for brand and hygiene audits.' },
      { q: 'A guest has complained of bed bugs. What should we do first?', a: 'Move the guest and wash their clothes hot, close the room, do not shift its bedding to another room, and call us. We check that room and the ones around it, treat them and return after about 15 days.' },
    ],
  },
  'warehouses-godowns': {
    checklist: {
      title: 'Pest control procedure (SOP) for a warehouse',
      text: 'The same steps, in the same order, on every visit.',
      items: ['Check incoming goods and pallets before they are stacked', 'Keep stock 45 cm from walls and off the floor', 'Inspect every numbered bait station and note activity', 'Look for droppings, gnawing, webbing and live insects', 'Treat floor edges, drains and dock doors as the label directs', 'Fumigate only infested stock, sealed and signed', 'Record findings and repairs needed, with dates', 'Review the record each month and move stations if needed'],
      link: ['Full warehouse SOP and checklist', '/blog/warehouse-pest-control-sop-checklist'],
    },
    faqs: [
      { q: 'What does warehouse pest control cost in Jaipur?', a: `${commercialLabel(commercialRate('warehouse'))}, plus GST. Rodent management is ${commercialLabel(commercialRate('rodent'))}, and fumigation is quoted after inspection.` },
      { q: 'Can you share a pest control SOP for our warehouse?', a: 'Yes. The steps above are a starting point. After the site survey we write one for your building, with a station map and visit dates.' },
    ],
  },
  'offices-showrooms': {
    faqs: [
      { q: 'Is there a smell after office pest control?', a: 'Gel in pantries and desks has no smell. Where a spray is needed, we do it after hours or before a weekly off, so the office is aired before staff return.' },
      { q: 'What does pest control for an office near me cost?', a: `A visit starts at ${commercialLabel(commercialRate('office'))}, or ${commercialLabel(commercialRate('general'))} by area. Yearly plans start at ${inr(AMC[0].price)}. GST is extra.` },
    ],
  },
  'factories-industrial': {
    faqs: [
      { q: 'Do you provide industrial pest control in VKIA and Sitapura?', a: 'Yes, in Vishwakarma Industrial Area, Sitapura, Jhotwara, Bagru and Mahindra World City. VKIA is a few minutes from our Vidhyadhar Nagar office.' },
      { q: 'Can your team follow our gate pass and safety rules?', a: 'Yes. Send us your entry, PPE and permit rules before the survey, and we include them in the proposal.' },
    ],
  },
  'malls-retail': {
    faqs: [
      { q: 'Do you provide pest control services for malls in Jaipur?', a: 'Yes, for mall management and for single stores. After a survey we quote common areas and tenant units separately, so each party knows its share.' },
      { q: 'Can a single shop take pest control?', a: `Yes. General pest control is ${commercialLabel(commercialRate('general'))} and cockroach control ${commercialLabel(commercialRate('cockroach'))}, plus GST.` },
    ],
  },
});
JAIPUR_COMMERCIAL.forEach((p) => Object.assign(p, EXTRAS[p.slug]));

/** Questions on the main commercial page. */
export const HUB_FAQS = tidy([
  { q: 'What is commercial pest control?', a: 'Pest control for places of work: restaurants, hotels, hospitals, godowns, factories, shops and offices. It runs on a schedule, is done around working hours, and leaves records that an auditor can check.' },
  { q: 'How do I choose the best commercial pest control company in Jaipur?', a: 'Ask for the pest control licence, a sample service report, the names of products with safety data sheets, a written visit schedule, and who answers when there is a complaint between visits. Then compare prices.' },
  { q: 'What do commercial pest control companies near me charge in Jaipur?', a: `General pest control is ${commercialLabel(commercialRate('general'))}, cockroach control ${commercialLabel(commercialRate('cockroach'))}, warehouses ${commercialLabel(commercialRate('warehouse'))} and restaurants or offices ${commercialLabel(commercialRate('office'))}. GST is extra, and the site survey is free.` },
  { q: 'Do you serve malls and shopping complexes?', a: 'Yes. Common areas, food courts, basements and stores are planned as one programme, with visits after closing time.' },
]);

export const getJaipurCommercial = (slug) => JAIPUR_COMMERCIAL.find((x) => x.slug === slug);

/** The page's commercial rates as one line of text. */
export const rateLinesFor = (page) => page.rateKeys.map(commercialRate).filter(Boolean).map((r) => `${r.name} ${commercialLabel(r)}`).join('; ');

/** FAQs for a Jaipur commercial page. Rates are passed in so prices always match the rate list. */
export const commercialFaqs = (page, rateLines, amcFrom, hours) => [
  ...(page.faqs || []),
  {
    q: `How much does pest control cost for ${page.short} in Jaipur?`,
    a: `PestKill's commercial rates start at ${rateLines.replace(/\.$/, "")}. Annual maintenance contracts (AMC) start from ${amcFrom} per year. All prices exclude GST, and the final quotation is given after a free site survey.`,
  },
  {
    q: 'How often should a business get pest control?',
    a: 'It depends on the risk at your site. After the free site survey we recommend a visit frequency, and write it into your contract.',
  },
  {
    q: 'Do you give documents for audits and inspections?',
    a: 'Yes. You get a service report after every visit, and we keep a record of the products used with their safety data sheets (MSDS). Sighting logs and bait station maps are added where your contract includes them.',
  },
  {
    q: 'Can you treat outside our working hours?',
    a: `Visits are planned around your operating hours and agreed in your schedule. We are ${hours}.`,
  },
  {
    q: 'Is PestKill licensed?',
    a: 'Yes. PestKill holds a Pest Control Licence and a Pesticide Sale Licence from the Jaipur authority. The licence numbers are shown on this website.',
  },
];

/* ---------- Sample audit documents (clearly marked SAMPLE) ---------- */
export const SAMPLE_SITE = 'Sample Restaurant, C-Scheme, Jaipur';

export const SAMPLE_REPORT = {
  rows: [
    ['Site', SAMPLE_SITE],
    ['Visit', 'Visit 2 of 4 · AMC'],
    ['Date and time', '12 March · 7:30 AM to 9:00 AM'],
    ['Areas covered', 'Kitchen, store, dish area, dining, washrooms, back yard, drains'],
    ['Pests seen', 'Cockroaches: low, behind the dish washer. Rats: no activity. Flies: low, near the waste bins.'],
    ['Treatment done', 'Gel bait in equipment and cabinets; drain treatment; bait stations checked and refilled'],
    ['Bait stations', '6 checked · 0 with activity · 1 bait replaced (station 4)'],
    ['Action for the client', 'Seal the gap under the back door. Keep waste bins closed and wash them daily.'],
    ['Next visit', 'Second week of June'],
  ],
};

export const SAMPLE_SIGHTINGS = [
  ['02 Mar', 'Kitchen, near tandoor', 'Cockroach', '1', 'Chef on duty', 'Reported at next visit'],
  ['07 Mar', 'Store room', 'Rat droppings', '—', 'Store keeper', 'Called PestKill, station added'],
  ['12 Mar', 'Back yard bins', 'Flies', 'Few', 'PestKill technician', 'Bins to be closed'],
];

export const SAMPLE_CHEMICALS = [
  ['12 Mar', 'Cockroach gel bait', 'Fipronil 0.05%', 'Small spots, as per label', 'Kitchen equipment, cabinets'],
  ['12 Mar', 'Residual spray', 'Imidacloprid 30.5% SC', 'As per label dilution', 'Drains, back yard'],
  ['12 Mar', 'Rodent bait block', 'Bromadiolone 0.005%', 'Inside locked stations only', 'Stations 1 to 6'],
];
