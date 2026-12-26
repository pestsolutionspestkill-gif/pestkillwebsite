// Site search used by the search box in the header (components/SearchPalette.jsx).
// Plain data and functions, so it can be tested without a browser.
import { services, pests, sectors } from '../data/catalog.js';
import { CITIES } from '../data/rajasthan.js';
import { JAIPUR_AREAS, jaipurAreaPath } from '../data/jaipurAreas.js';
import { BLOG_INDEX } from '../data/blogIndex.js';

// The words people actually type: Hindi, Hinglish spellings and common names. Searched, never shown.
const PEST_WORDS = {
  termite: 'termite termites deemak dimak deemag udai दीमक दीमक का इलाज anti-termite antitermite white ant',
  cockroach: 'cockroach cockroaches cocroach kockroach kakroach tilchatta tilchatte कॉकरोच कोकरोच तिलचट्टा',
  bedbug: 'bed bug bedbug bedbugs khatmal khatmal ka ilaj खटमल',
  rodent: 'rat rats mouse mice rodent chuha chuhe chuhaa choohe चूहा चूहे',
  mosquito: 'mosquito mosquitoes machhar machar macchar dengue fogging मच्छर',
  fly: 'fly flies housefly makkhi makhi मक्खी',
  ant: 'ant ants cheenti chinti चींटी',
  lizard: 'lizard lizards chipkali छिपकली',
  spider: 'spider spiders makdi makri मकड़ी',
  bird: 'bird birds pigeon pigeons kabutar kabootar net netting jaali spikes कबूतर जाली',
  bee: 'bee bees honey bee hive madhumakhi madhumakkhi shahad मधुमक्खी',
  wood: 'wood borer ghun ghoon lakdi ka keeda furniture plywood घुन लकड़ी',
  general: 'general pest control keede keeda insects silverfish spider कीड़े पेस्ट कंट्रोल',
  disinfection: 'disinfection sanitisation sanitization sanitize sanitizer virus germs',
  fumigation: 'fumigation godown warehouse grain container',
};
const SERVICE_WORDS = {
  'anti-termite-piping': PEST_WORDS.termite + ' pipe piping pipeline porous new house construction',
  'pre-construction-termite': PEST_WORDS.termite + ' pre construction new house foundation soil',
  'termite-control': PEST_WORDS.termite + ' post construction drill fill',
  'cockroach-control': PEST_WORDS.cockroach + ' gel',
  'bed-bugs': PEST_WORDS.bedbug,
  'rodent-control': PEST_WORDS.rodent,
  'mosquito-control': PEST_WORDS.mosquito,
  'general-pest-control': PEST_WORDS.general + ' ' + PEST_WORDS.ant,
  'fly-control': PEST_WORDS.fly,
  'lizard-control': PEST_WORDS.lizard,
  'bird-control': PEST_WORDS.bird,
  'honey-bee-removal': PEST_WORDS.bee,
  disinfection: PEST_WORDS.disinfection,
  fumigation: PEST_WORDS.fumigation,
};
const PEST_PAGE_WORDS = {
  termites: PEST_WORDS.termite, cockroaches: PEST_WORDS.cockroach, rodents: PEST_WORDS.rodent, 'bed-bugs': PEST_WORDS.bedbug,
  mosquitoes: PEST_WORDS.mosquito, flies: PEST_WORDS.fly, ants: PEST_WORDS.ant, lizards: PEST_WORDS.lizard,
  spiders: PEST_WORDS.spider, pigeons: PEST_WORDS.bird,
};

export const INDEX = [
  ...services.map((s) => ({ type: 'Service', title: s.name, sub: s.summary, path: s.path, words: SERVICE_WORDS[s.slug] || '' })),
  ...pests.map((p) => ({ type: 'Pest', title: p.name, sub: p.tag, path: `/pests/${p.slug}`, words: PEST_PAGE_WORDS[p.slug] || '' })),
  ...sectors.map((s) => ({ type: 'Industry', title: s.name, sub: 'Business solutions', path: `/business/${s.slug}`, words: 'business commercial' })),
  ...CITIES.map((c) => ({ type: 'City', title: `Pest control in ${c.name}`, sub: 'Local service page', path: `/pest-control/${c.slug}`, words: `${c.hi} pest control near me` })),
  ...JAIPUR_AREAS.map((x) => ({ type: 'Colony', title: `Pest control in ${x.name}, Jaipur`, sub: 'Jaipur colony page', path: jaipurAreaPath(x.slug), words: `${x.hi} jaipur near me` })),
  ...[
    ['Rate list 2026–27', 'Prices for homes, termites, offices and AMC', '/pricing', 'price prices rate rates charges cost kitna kharcha daam dam 1bhk 2bhk 3bhk चार्ज कीमत रेट'],
    ['Book Online', 'Schedule a treatment', '/book', 'booking appointment visit inspection'],
    ['Home AMC plans', 'Yearly pest control for homes', '/home-amc-plans', 'amc home ghar annual yearly plan saalana flat apartment villa'],
    ['Business AMC plans', 'Yearly contracts: 3 or 4 visits a year', '/business/amc-plans', 'amc annual contract yearly maintenance saalana'],
    ['PCO Shop', 'Professional chemicals at MRP', '/shop', 'shop buy chemical chemicals dawa dawai medicine product products दवा'],
    ['Dose calculator', 'How much product for your area', '/shop/dose-calculator', 'dose dosage calculator'],
    ['Datasheets & MSDS', 'TDS, MSDS and product labels', '/shop/library', 'msds sds datasheet label'],
    ['For Business', 'Commercial pest management', '/business', 'commercial office restaurant hotel factory'],
    ['Pest Library', 'Identify your pest', '/pests', 'identify pehchan'],
    ['Identify your pest', 'Five quick questions', '/pest-identifier', 'photo identify pehchan'],
    ['Track my request', 'Check a booking with its reference', '/track', 'track status booking'],
    ['Verify a certificate', 'Check a treatment certificate', '/verify', 'certificate verify qr'],
    ['Integrated Pest Management', 'Our IPM approach', '/integrated-pest-management', 'ipm'],
    ['Wood borer & plywood treatment', 'Treatment, chemicals and dose calculator', '/wood-borer-treatment', PEST_WORDS.wood],
    ['Sprayers & equipment', 'PCO shop category', '/shop/category/equipment', 'sprayer machine fogging equipment pump'],
    ['All Locations', 'Cities we serve', '/locations', 'city cities locations near me'],
    ['Careers', 'Open positions', '/careers', 'job jobs naukri career'],
    ['Blog', 'Guides and tips', '/blog', 'article guide tips'],
    ['About Us', 'Our story', '/about', 'about company licence'],
    ['Contact', 'Get in touch', '/contact', 'phone call whatsapp address email office'],
  ].map(([title, sub, path, words]) => ({ type: 'Page', title, sub, path, words })),
  ...BLOG_INDEX.map((b) => ({ type: 'Guide', title: b.title, sub: 'Blog', path: `/blog/${b.slug}`, words: b.slug.replace(/-/g, ' ') })),
];

// Small spelling slips still match: "cockroch" finds "cockroach", "termit" finds "termite".
const near = (word, hay) => {
  if (hay.includes(word)) return true;
  if (word.length < 5) return false;
  return hay.split(/[^\p{L}\p{N}]+/u).some((h) => {
    if (Math.abs(h.length - word.length) > 1 || h[0] !== word[0]) return false;
    let i = 0, j = 0, edits = 0;
    while (i < h.length && j < word.length) {
      if (h[i] === word[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (h.length > word.length) i++; else if (h.length < word.length) j++; else { i++; j++; }
    }
    return edits + (h.length - i) + (word.length - j) <= 1;
  });
};

export const searchSite = (query) => {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);
  const found = INDEX
    .map((r) => {
      const title = r.title.toLowerCase();
      const hay = `${title} ${r.sub} ${r.type} ${r.words || ''}`.toLowerCase();
      if (!words.every((w) => near(w, hay))) return null;
      const typeRank = { Service: 0, Page: 1, Pest: 2, Colony: 3, City: 3, Guide: 4, Industry: 5 }[r.type] ?? 6;
      return { ...r, score: (title.startsWith(q) ? 0 : title.includes(q) ? 10 : 20) + typeRank };
    })
    .filter(Boolean)
    .sort((a, b) => a.score - b.score)
    .slice(0, 8);
  // Product names, brands and active ingredients live in the shop: always offer its search.
  found.push({ type: 'Guide', title: `Search all guides for “${query.trim()}”`, sub: '900+ articles in English and Hinglish', path: `/blog?q=${encodeURIComponent(query.trim())}` });
  found.push({ type: 'Shop', title: `Search the shop for “${query.trim()}”`, sub: 'Products, brands and active ingredients', path: `/shop?q=${encodeURIComponent(query.trim())}` });
  return found;
};

