/* Extra detail for the Jaipur colonies people search by name: the roads and landmarks our teams
   use to plan visits, the jobs asked for there, and questions that belong to that colony only. */
import { tidy } from './serviceGuides.js';
import { RATES, residentialRate, commercialRate, commercialLabel, SPECIALISED, specialisedLabel, inr, rangeLabel } from './pricing.js';

const t = (k) => residentialRate(k).tiers;
const net = SPECIALISED.find((s) => s.key === 'bird-net');
const termite = `${rangeLabel(RATES.termitePost)} per sq.ft.`;

export const AREA_EXTRAS = tidy({
  'vidhyadhar-nagar': {
    places: ['Sectors 1 to 10', 'Central Spine', 'Sikar Road', 'Ambabari', 'Alankar Plaza side', 'Murlipura side'],
    jobs: [
      { title: 'Visit our office and shop', text: 'You can walk in at F-52, Balaji Tower 1st, Sikar Road to talk about a problem, see products or collect a sealed pack.', to: '/contact' },
      { title: 'Shops and offices on Central Spine', text: `Office and restaurant pest control is ${commercialLabel(commercialRate('office'))}. We plan visits for before opening or after closing.`, to: '/commercial-pest-control-jaipur/offices-showrooms' },
    ],
    faqs: [
      { q: 'Which pest control company is near Vidhyadhar Nagar, Jaipur?', a: 'PestKill Pest Solutions has its office in Vidhyadhar Nagar itself: F-52, Balaji Tower 1st, Sikar Road, Jaipur 302039. We are open 24 hours, and you can call or WhatsApp 63753 38302.' },
      { q: 'What does cockroach pest control cost in Vidhyadhar Nagar?', a: `${inr(t('cockroach')['1BHK'])} for a 1BHK, ${inr(t('cockroach')['2BHK'])} for a 2BHK and ${inr(t('cockroach')['3BHK'])} for a 3BHK, plus GST, with gel, spray and a follow-up visit.` },
    ],
  },
  mansarovar: {
    places: ['Madhyam Marg', 'Shipra Path', 'Patel Marg', 'New Sanganer Road', 'Gopalpura Bypass side', 'Housing board sectors'],
    jobs: [
      { title: 'Pigeon nets for balconies', text: `Upper-floor flats near the parks get pigeons on balconies and AC ledges. Net installation is ${specialisedLabel(net)}.`, to: '/services/bird-control' },
      { title: 'Termites in housing board houses', text: `Older door frames and store rooms are checked first. Treatment is ${termite} with a 3-year warranty.`, to: '/termite-control' },
    ],
    faqs: [
      { q: 'What is the pest control price in Mansarovar, Jaipur?', a: `Home pest control is ${inr(t('general')['1BHK'])} (1BHK), ${inr(t('general')['2BHK'])} (2BHK) and ${inr(t('general')['3BHK'])} (3BHK), and termite treatment is ${termite}. GST is extra, and there is no added charge for Mansarovar.` },
      { q: 'Do you install pigeon nets in Mansarovar?', a: `Yes, at ${specialisedLabel(net)}. Send the width and height of the balcony with a photo on WhatsApp and we give an estimate the same way as for the rest of Jaipur.` },
    ],
  },
  'vaishali-nagar': {
    places: ['Amrapali Circle', 'Queens Road', 'Gandhi Path', 'Nursery Circle', 'Chitrakoot', 'Hanuman Nagar'],
    jobs: [
      { title: 'Cafes and restaurants', text: 'Gel inside equipment, drain treatment and rodent stations, with a report after each visit for your FSSAI file.', to: '/commercial-pest-control-jaipur/restaurants-cafes' },
      { title: 'Apartments with modular kitchens', text: `Cockroach gel in hinges and drawer runners, from ${inr(t('cockroach')['1BHK'])} for a 1BHK. No need to empty the kitchen.`, to: '/cockroach-control' },
    ],
    faqs: [
      { q: 'Is there a pest control price list for Vaishali Nagar, Jaipur?', a: `Yes, the same published list as all of Jaipur: home pest control from ${inr(t('general')['1BHK'])}, cockroach from ${inr(t('cockroach')['1BHK'])}, bed bugs from ${inr(t('bedbug')['1BHK'])}, rats from ${inr(t('rodent')['1BHK'])} and termites ${termite}. GST is extra.` },
      { q: 'Can you treat a cafe in Vaishali Nagar after closing time?', a: 'Yes. We are open 24 hours, and kitchen visits are planned for after closing or before opening.' },
    ],
  },
  'malviya-nagar': {
    places: ['Gaurav Tower side', 'Calgiri Road', 'Satkar Shopping Centre', 'Pradhan Marg', 'JLN Marg', 'Sectors 1 to 14'],
    jobs: [
      { title: 'PGs and hostels', text: 'All rooms on a floor are treated on one day, with a second visit after about 15 days. The price is given after inspection.', to: '/bed-bug-treatment' },
      { title: 'Clinics, coaching centres and offices', text: 'Low-odour treatment outside working hours, with a service report for the admin file.', to: '/commercial-pest-control-jaipur/offices-showrooms' },
    ],
    faqs: [
      { q: 'Do you treat PGs and hostels in Malviya Nagar for bed bugs?', a: 'Yes. We check every room, treat the whole floor together and return after about 15 days. Owners who want cover for the year can take a Standard or Premium AMC, which include bed bugs.' },
      { q: 'How much is pest control for a rented flat in Malviya Nagar?', a: `A 1BHK is ${inr(t('general')['1BHK'])} for general pest control or ${inr(t('cockroach')['1BHK'])} for cockroaches only, plus GST. You get a bill and report you can share with your landlord.` },
    ],
  },
  jagatpura: {
    places: ['Mahal Road', 'Ramnagaria', 'Jagatpura railway station side', 'Akshaya Patra side', 'Gated townships', 'Student housing'],
    jobs: [
      { title: 'New houses and builder floors', text: `Soil treatment before flooring is ${rangeLabel(RATES.termitePre)} per sq.ft., and the refillable pipe system ${rangeLabel(RATES.porousPipe)} per sq.ft.`, to: '/services/anti-termite-piping' },
      { title: 'High-rise balconies', text: `Pigeon nets are ${specialisedLabel(net)}. High floors are measured on site first.`, to: '/services/bird-control' },
    ],
    faqs: [
      { q: 'I am building a house in Jagatpura. When should I call for termite treatment?', a: 'Before the plinth is filled and well before the floor is laid. Soil treatment is done in stages with the construction, and the pipe system goes in just before flooring.' },
      { q: 'Do you serve gated societies in Jagatpura?', a: 'Yes. We treat single flats, and for the society we quote common areas such as parking, garbage rooms and drains, with fogging in the monsoon.' },
    ],
  },
  jhotwara: {
    places: ['Kalwar Road', 'Niwaru Road', 'Khatipura Road', 'Jhotwara Industrial Area', 'Panchyawala side', 'Vidhyadhar Nagar side'],
    jobs: [
      { title: 'Factories and godowns', text: `Warehouse pest control is ${commercialLabel(commercialRate('warehouse'))}, with numbered rodent stations and a report after each visit.`, to: '/commercial-pest-control-jaipur/factories-industrial' },
      { title: 'Homes next to industrial plots', text: `Rat control for homes starts at ${inr(t('rodent')['1BHK'])}, with the entry gaps closed.`, to: '/rodent-control' },
    ],
    faqs: [
      { q: 'Is there a pest control service near Jhotwara, Jaipur?', a: 'Yes. Our office is in the next colony, Vidhyadhar Nagar, so Jhotwara, Kalwar Road and Niwaru Road are among the closest areas for our teams.' },
      { q: 'Do you treat small factories in Jhotwara Industrial Area?', a: `Yes. After a free site survey you get a written proposal. Rodent management is ${commercialLabel(commercialRate('rodent'))} and general pest control ${commercialLabel(commercialRate('general'))}, plus GST.` },
    ],
  },
  sanganer: {
    places: ['Sanganer Bazaar', 'Jaipur Airport side', 'Muhana Mandi', 'Tonk Road', 'Pratap Nagar side', 'Printing units'],
    jobs: [
      { title: 'Fabric and block-printing units', text: 'Rats and silverfish damage cloth and paper stock. We set bait stations, treat racks and mark where stock should be raised off the floor.', to: '/commercial-pest-control-jaipur/factories-industrial' },
      { title: 'Shops and stores near the mandi', text: `Fly control is ${commercialLabel(commercialRate('fly'))} and rodent management ${commercialLabel(commercialRate('rodent'))}.`, to: '/services/fly-control' },
    ],
    faqs: [
      { q: 'Do you provide pest control near Sanganer, Jaipur, Rajasthan?', a: 'Yes, across Sanganer, the airport side, Muhana Mandi and Tonk Road, for homes, shops and units. Teams come from our Vidhyadhar Nagar office.' },
      { q: 'How do you protect cloth stock in Sanganer from pests?', a: 'We keep chemicals off the fabric. Treatment goes to walls, racks, floor edges and entry points, rats are handled with locked stations, and stock is kept raised with a gap from the wall.' },
    ],
  },
});

export const areaExtras = (slug) => AREA_EXTRAS[slug] || null;
