import { RATES, homeRateLine } from './catalog';
import { residentialRate, inr } from './pricing';
import { WARRANTY_SUMMARY } from './warranty.js';

const from = (k) => inr(residentialRate(k).tiers['1BHK']);

// Home page questions. Also used for the home page FAQ structured data.
export const HOME_FAQS = [
  { q: 'Is there pest control near me that is open now?', a: 'If you are in Jaipur, yes. Our office is in Vidhyadhar Nagar and we are open 24 hours, all 7 days. Call or WhatsApp 63753 38302 for rats, cockroaches, bed bugs, termites or any other pest, and we give you the first free slot. Elsewhere in Rajasthan and India, we confirm a date by distance.' },
  { q: 'How much does pest control cost in Jaipur?', a: `General pest control is ${homeRateLine}. Single-pest treatments for a 1BHK start at ${from('ant')} (ants), ${from('cockroach')} (cockroaches), ${from('lizard')} (lizards), ${from('mosquito')} (mosquitoes), ${from('rodent')} (rodents) and ${from('bedbug')} (bed bugs); the full rate list is on /pricing. Anti-termite treatment is ₹${RATES.termitePost.min}–${RATES.termitePost.max} per sq.ft. for existing buildings, ₹${RATES.termitePre.min}–${RATES.termitePre.max} per sq.ft. before construction, and ₹${RATES.porousPipe.min}–${RATES.porousPipe.max} per sq.ft. for the porous pipe system. You always receive a written quotation before work begins.` },
  { q: 'Are your chemicals safe for children and pets?', a: 'We use registered products applied by trained technicians as the label directs. For gel treatments you can usually stay at home. For sprays we tell you which rooms to keep closed and for how long, based on the product used. Tell us about children, pets or anyone with asthma when you book.' },
  { q: 'I am building a new house. What should I do for termites?', a: 'Choose pre-construction treatment, ideally our porous pipe system. It is installed before flooring and can be recharged from outside later without drilling.' },
  { q: 'How long does termite treatment last?', a: 'It depends on the product, soil, construction and later disturbance of the treated soil. Our termite treatment carries a 3-year warranty, written on your quotation with its conditions. The porous pipe system can be recharged later without drilling.' },
  { q: 'What warranty do you give?', a: WARRANTY_SUMMARY },
  { q: 'Do you offer annual maintenance contracts?', a: 'Yes. Plans for homes and businesses start from ₹3,500 a year + GST with 3 or 4 scheduled visits, and a visit for any complaint is free during the contract year.' },
  { q: 'How quickly can you visit?', a: 'Our teams are dispatched from Jaipur. Visits in and around Jaipur are the easiest to schedule; other locations are planned by distance and team availability. We confirm the date with you on a call before anything is booked.' },
  { q: 'पेस्ट कंट्रोल सर्विस का चार्ज कितना है?', a: `जयपुर में घर का पेस्ट कंट्रोल ${homeRateLine.replace(', plus GST', '')} (GST अलग)। कॉकरोच ${from('cockroach')} से, खटमल ${from('bedbug')} से और दीमक ₹${RATES.termitePost.min}–${RATES.termitePost.max} प्रति वर्ग फुट। निरीक्षण जयपुर में मुफ़्त है।` },
];
