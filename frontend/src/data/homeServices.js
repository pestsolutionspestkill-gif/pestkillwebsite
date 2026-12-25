// Services shown on the home page, one card each. `to` is a real page, or the contact form
// pre-filled with the subject for work that is handled on enquiry.
import { pestMedia } from './media';

export const HOME_SERVICES = [
  { key: 'termite', title: 'Termite Control', hi: 'दीमक नियंत्रण', text: 'Before construction, or drill-and-fill in a finished building. 3-year written warranty.', photo: pestMedia.termites, to: '/termite-control' },
  { key: 'cockroach', title: 'Cockroach Control', hi: 'कॉकरोच नियंत्रण', text: 'Odourless gel for kitchens, homes and restaurants.', photo: pestMedia.cockroaches, to: '/cockroach-control' },
  { key: 'rodent', title: 'Rodent Control', hi: 'चूहा नियंत्रण', text: 'Bait stations, traps and proofing for shops and godowns.', photo: pestMedia.rodents, to: '/rodent-control' },
  { key: 'bedbug', title: 'Bed Bug Control', hi: 'खटमल नियंत्रण', text: 'Two visits, for homes, hostels, PGs and hotels.', photo: pestMedia['bed-bugs'], to: '/bed-bug-treatment' },
  { key: 'mosquito', title: 'Mosquito Control', hi: 'मच्छर नियंत्रण', text: 'Larvicide, residual spray and fogging.', photo: pestMedia.mosquitoes, to: '/services/mosquito-control' },
  { key: 'fly', title: 'Fly Control', hi: 'मक्खी नियंत्रण', text: 'Source control and baits for kitchens and dairies.', photo: pestMedia.flies, to: '/services/fly-control' },
  { key: 'ant', title: 'Ant Control', hi: 'चींटी नियंत्रण', text: 'Gel baits that reach the colony.', photo: pestMedia.ants, to: '/pests/ants' },
  { key: 'bird', title: 'Bird Netting & Spikes', hi: 'बर्ड नेटिंग और स्पाइक्स', text: 'For balconies, ducts, ledges and shafts.', photo: pestMedia.pigeons, to: '/services/bird-control' },
  { key: 'general', title: 'General Pest Control', hi: 'सामान्य कीट नियंत्रण', text: 'Yearly cover for crawling and flying pests.', photo: pestMedia.spiders, to: '/services/general-pest-control' },
];

export const OTHER_SERVICES = [
  { title: 'Bee Hive Removal', to: '/contact?subject=Bee%20hive%20removal' },
  { title: 'Wildlife Management', to: '/contact?subject=Wildlife%20management' },
  { title: 'Lizard Control', to: '/services/lizard-control' },
  { title: 'Disinfection', to: '/services/disinfection' },
  { title: 'Fumigation', to: '/services/fumigation' },
  { title: 'Wood Borer Treatment', to: '/wood-borer-treatment' },
];
