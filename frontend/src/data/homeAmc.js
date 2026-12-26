// Home AMC page (/home-amc-plans). Plan prices and visits come from data/pricing.js.
import { AMC, RATES, GST_NOTE, inr, amcVisits, amcBedBugs } from './pricing.js';

export const HOME_AMC_PATH = '/home-amc-plans';
export const HOME_AMC_PLANS = AMC.filter((a) => a.price);
const basic = HOME_AMC_PLANS.find((a) => a.key === 'basic');

/** Three separate general treatments against the Basic plan, by home size. */
export const AMC_COMPARE = ['1BHK', '2BHK', '3BHK'].map((s) => [s.replace('BHK', ' BHK'), inr(RATES.home[s]), inr(RATES.home[s] * basic.visits)]);

export const HOME_AMC_STEPS = [
  ['Free inspection', 'We look at the kitchen, bathrooms, store, balcony and wood, and ask which pests you see and when.'],
  ['Written plan', 'You get the plan, the pests and rooms covered, the visit months and the price, with GST shown separately.'],
  ['First visit', 'The first treatment is done on the date you choose. You get a service report.'],
  ['Visits through the year', 'We call before each scheduled visit to fix a time that suits your family.'],
  ['Complaint in between', 'Call or WhatsApp at any time of the day. The visit for a complaint is free during the contract year.'],
];

export const HOME_AMC_FAQS = [
  { q: 'What does a home pest control AMC cost?', a: `${HOME_AMC_PLANS.map((a) => `${a.name}: from ${inr(a.price)} a year with ${amcVisits(a)}, ${amcBedBugs(a).toLowerCase()}`).join('. ')}. ${GST_NOTE}` },
  { q: 'Which plan should I choose for my home?', a: 'Choose Basic if bed bugs have never been a problem. Choose Standard if you travel often, have guests or tenants, or have seen bed bugs before. Choose Premium if you want a visit every season.' },
  { q: 'Are bed bugs covered?', a: 'Bed bugs are covered in Standard and Premium. Basic does not cover them; a bed bug treatment is then booked and charged separately.' },
  { q: 'What if I see cockroaches again two weeks after a visit?', a: 'Tell us. A visit for a complaint is free all through the contract year and does not use up one of your scheduled visits.' },
  { q: 'Is the price the same for a flat and a villa?', a: 'The prices shown are starting prices. After the free inspection you get one written price for your home, so a large home knows its cost before saying yes.' },
  { q: 'Can I take an AMC outside Jaipur?', a: 'Yes, we work across India with teams sent from Jaipur. For homes outside Jaipur we first confirm the visit dates with you on a call.' },
];
