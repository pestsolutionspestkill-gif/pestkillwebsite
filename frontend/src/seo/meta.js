/* ------------------------------------------------------------------
   Search metadata for every public page: title, description, canonical
   path, robots and structured data (JSON-LD).
   Used in three places, so they always agree:
     • RouteSeo (browser) updates <head> on every navigation,
     • scripts/prerender.mjs writes it into the pre-rendered HTML,
     • the sitemap lists every path in PRERENDER_PATHS.
   Canonical URLs are written with the placeholder SITE_URL_TOKEN; the
   server swaps in the real domain (SITE_URL) when it sends the page.
------------------------------------------------------------------- */
import businessConfig from '../data/businessConfig';
import { services, pests, sectors, getService, getPest, getSector, RATES } from '../data/catalog';
import { RESIDENTIAL, RATE_LIST_YEAR, residentialRate, AMC } from '../data/pricing';
import { JAIPUR_COMMERCIAL, getJaipurCommercial, commercialPath, commercialFaqs, rateLinesFor, AMC_FAQS, HUB_FAQS, COMMERCIAL_HUB_PATH, QUOTE_PATH, AMC_PATH, SAMPLES_PATH } from '../data/commercial';
import { HOME_AMC_PATH, HOME_AMC_FAQS } from '../data/homeAmc';
import { extraServices } from '../data/extraServices';
import { CITIES, REGIONS, getCity, cityPath, cityFaqs } from '../data/rajasthan';
import { JAIPUR_AREAS, getJaipurArea, jaipurAreaPath, areaFaqs } from '../data/jaipurAreas';
import { BLOG_INDEX, getBlogMeta } from '../data/blogIndex';
import { HOME_FAQS } from '../data/homeFaqs';
import { GUIDES, getGuide } from '../data/knowledge';
import { PEST_LANDING, BRAND_LANDING, CATEGORY_LANDING, landingApiPath, SHOP_LANDING_PATHS } from '../data/shopLanding';
import { pestMedia, serviceMedia, sectorMedia, media, photoFor } from '../data/media';
import { WOOD_FAQS, WOOD_RATE } from '../data/woodBorer';
import { getServiceGuide, PRICE_FAQS } from '../data/serviceGuides';

export const SITE_URL_TOKEN = '__PK_SITE_URL__';
export const SITE_NAME = 'PestKill Pest Solutions';
const abs = (p) => `${SITE_URL_TOKEN}${p}`;
const inr = (n) => `₹${n.toLocaleString('en-IN')}`;
const homeFrom = inr(RATES.home['1BHK']);
const termiteFrom = `₹${RATES.termitePost.min}/sq.ft`;
const DEFAULT_IMAGE = media.technician.src;
const from1 = (key) => inr(residentialRate(key).tiers['1BHK']);
const amcFrom = inr(Math.min(...AMC.filter((a) => a.price).map((a) => a.price)));

const clip = (s, n = 158) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 1))}…`);

// Blog titles: Google shows about 60-65 characters. A long post title keeps its first part
// (before a colon or bracket) so new posts from the blog routine stay short without extra work.
// A post can also set seoTitle to choose its own.
const blogTitle = (post) => {
  if (post.seoTitle) return post.seoTitle;
  const t = post.title;
  if (t.length <= 50) return `${t} | PestKill Blog`;
  if (t.length <= 65) return t;
  const head = t.split(/: | \(| - /)[0].trim();
  if (head.length >= 25 && head.length <= 54) return `${head} | PestKill`;
  if (head.length >= 25 && head.length <= 65) return head;
  return clip(t, 65);
};

/* ---------- Structured data ---------- */
const BUSINESS_ID = abs('/#business');
const phoneE164 = businessConfig.phoneNumber.replace(/[^0-9+]/g, '');
// Short business reference with its own name, phone and address, so pages that don't carry the
// full LocalBusiness block still tell Google who provides the service and where.
const PROVIDER = () => ({
  '@type': 'LocalBusiness',
  '@id': BUSINESS_ID,
  name: businessConfig.businessName,
  url: abs('/'),
  telephone: phoneE164,
  image: abs(DEFAULT_IMAGE),
  priceRange: `${homeFrom}+`,
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'F-52, Balaji Tower 1st, Sikar Road, Vidhyadhar Nagar',
    addressLocality: 'Jaipur', addressRegion: 'Rajasthan', postalCode: '302039', addressCountry: 'IN',
  },
});
// Publisher for articles: Google asks for the organisation's name and logo.
const PUBLISHER = () => ({
  '@type': 'Organization', '@id': BUSINESS_ID, name: businessConfig.businessName,
  logo: { '@type': 'ImageObject', url: abs('/images/brand/pestkill-emblem.png'), width: 512, height: 512 },
});

const business = () => ({
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'HomeAndConstructionBusiness'],
  '@id': BUSINESS_ID,
  name: businessConfig.businessName,
  alternateName: ['PestKill', 'Pest Kill', 'Pest Kill Solutions', 'PestKill Jaipur', 'पेस्ट किल', 'पेस्टकिल पेस्ट सॉल्यूशंस'],
  description: 'Licensed pest control company based in Jaipur. Pest control services across India, with teams dispatched from Jaipur, and professional pesticide supply with delivery across India.',
  url: abs('/'),
  logo: abs('/images/brand/pestkill-emblem.png'),
  image: abs(DEFAULT_IMAGE),
  telephone: phoneE164,
  email: businessConfig.email,
  priceRange: `${homeFrom}+`,
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'F-52, Balaji Tower 1st, Sikar Road, Vidhyadhar Nagar',
    addressLocality: 'Jaipur',
    addressRegion: 'Rajasthan',
    postalCode: '302039',
    addressCountry: 'IN',
  },
  geo: { '@type': 'GeoCoordinates', latitude: businessConfig.geo.lat, longitude: businessConfig.geo.lng },
  hasMap: businessConfig.googleMapLink,
  openingHoursSpecification: [{
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    opens: '00:00', closes: '23:59', // Google's form for open all day
  }],
  areaServed: [{ '@type': 'Country', name: 'India' }, { '@type': 'State', name: 'Rajasthan' }, ...CITIES.map((c) => ({ '@type': 'City', name: c.name }))],
  taxID: businessConfig.gstin || undefined,
  identifier: [{ '@type': 'PropertyValue', propertyID: 'GSTIN', value: businessConfig.gstin }, { '@type': 'PropertyValue', propertyID: 'Udyam', value: businessConfig.udyam }],
  founder: { '@type': 'Person', name: businessConfig.founder, jobTitle: businessConfig.founderTitle },
  knowsAbout: [
    'Pest control', 'Termite control', 'Anti-termite treatment', 'Cockroach control', 'Bed bug treatment', 'Rodent control', 'Mosquito control', 'Fumigation', 'Integrated pest management',
    // How people search in Hindi and Hinglish.
    'पेस्ट कंट्रोल', 'दीमक नियंत्रण', 'दीमक का इलाज', 'कॉकरोच कंट्रोल', 'खटमल का इलाज', 'चूहा नियंत्रण', 'मच्छर नियंत्रण',
    'Deemak treatment', 'Deemak control', 'Khatmal treatment', 'Chuha control', 'Machhar control',
  ],
  ...(businessConfig.socialProfiles?.length ? { sameAs: businessConfig.socialProfiles } : {}),
});

const website = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': abs('/#website'),
  name: SITE_NAME,
  url: abs('/'),
  inLanguage: 'en-IN',
  publisher: { '@id': BUSINESS_ID },
});

const breadcrumb = (trail) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'Home', path: '/' }, ...trail].map((t, i) => ({
    '@type': 'ListItem', position: i + 1, name: t.name, item: abs(t.path),
  })),
});

const faqPage = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

const offerFor = (svc) => {
  const p = svc?.pricing;
  if (!p) return undefined;
  if (p.unit === 'bhk') {
    const v = Object.values(p.tiers);
    // Published prices exclude GST.
    return { '@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: Math.min(...v), highPrice: Math.max(...v),
      priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'INR', valueAddedTaxIncluded: false } };
  }
  if (p.unit === 'visit') {
    return { '@type': 'Offer', priceCurrency: 'INR',
      priceSpecification: { '@type': 'UnitPriceSpecification', priceCurrency: 'INR', minPrice: p.from, unitText: 'per visit', valueAddedTaxIncluded: false } };
  }
  return {
    '@type': 'Offer', priceCurrency: 'INR',
    priceSpecification: { '@type': 'UnitPriceSpecification', priceCurrency: 'INR', minPrice: p.min, maxPrice: p.max, unitText: 'per sq.ft.', valueAddedTaxIncluded: false },
  };
};

const serviceSchema = ({ name, description, path, svc, area }) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name,
  serviceType: svc?.name || name,
  description,
  url: abs(path),
  provider: PROVIDER(),
  areaServed: area || { '@type': 'Country', name: 'India' },
  ...(offerFor(svc) ? { offers: offerFor(svc) } : {}),
});

/* ---------- Page table ---------- */
const svcPage = (slug, path, title, description) => {
  const svc = getService(slug);
  return {
    title, description, image: serviceMedia[slug]?.src,
    schema: [serviceSchema({ name: svc?.name || title, description, path, svc, area: [{ '@type': 'City', name: 'Jaipur' }, { '@type': 'Country', name: 'India' }] }),
      ...(getServiceGuide(slug)?.faqs.length ? [faqPage(getServiceGuide(slug).faqs)] : []), breadcrumb([{ name: 'Services', path: '/services' }, { name: svc?.short || title, path }])],
  };
};

const STATIC = {
  '/': {
    title: 'Pest Control in Jaipur & Across India | पेस्ट कंट्रोल | PestKill',
    description: `Licensed pest control in Jaipur & across India: दीमक (deemak), कॉकरोच, खटमल, चूहा, मच्छर. Homes from ${homeFrom} + GST, termite from ${termiteFrom}. Free inspection.`,
    schema: [business(), website(), faqPage(HOME_FAQS)],
  },
  '/pricing': {
    title: `Pest Control Price List Jaipur ${RATE_LIST_YEAR}: 1, 2, 3 BHK | PestKill`,
    description: `Pest control price in Jaipur: homes from ${inr(Math.min(...RESIDENTIAL.map((r) => r.tiers['1BHK'])))} (1BHK), cockroach ${from1('cockroach')}, bed bugs ${from1('bedbug')}, termite from ₹${RATES.termitePost.min}/sq.ft., AMC from ${amcFrom}/year. GST extra.`,
    schema: [faqPage(PRICE_FAQS)],
    crumbs: [{ name: 'Services', path: '/services' }, { name: 'Rate list', path: '/pricing' }],
  },
  '/services': {
    title: 'Pest Control Services in Jaipur with Prices | PestKill',
    description: `All pest control services with published prices: termite, porous pipe, cockroach, bed bug, rodent, mosquito, bird netting and fumigation. Homes from ${homeFrom}.`,
    crumbs: [{ name: 'Services', path: '/services' }],
  },
  '/services/anti-termite-piping': svcPage('anti-termite-piping', '/services/anti-termite-piping',
    'Anti-Termite Pipe System: Price & Installation, Jaipur | PestKill',
    `Anti-termite pipe (reticulation) system at ₹${RATES.porousPipe.min}–${RATES.porousPipe.max}/sq.ft. Pipes laid under the floor and refilled from outside, without drilling. Jaipur and across India.`),
  '/termite-control': svcPage('termite-control', '/termite-control',
    'Termite Treatment in Jaipur (दीमक का इलाज): Cost | PestKill',
    `Termite control in Jaipur, deemak ka ilaaj: finished homes ₹${RATES.termitePost.min}–${RATES.termitePost.max}/sq.ft., pre-construction from ₹${RATES.termitePre.min}/sq.ft. (+ GST), 3-year warranty. Free inspection.`),
  '/cockroach-control': svcPage('cockroach-control', '/cockroach-control',
    `Cockroach Pest Control in Jaipur from ${from1('cockroach')} (कॉकरोच) | PestKill`,
    `Odourless gel and spray cockroach treatment for kitchens, homes, hotels and restaurants. 1BHK ${from1('cockroach')}, 2BHK ${inr(residentialRate('cockroach').tiers['2BHK'])}, 3BHK ${inr(residentialRate('cockroach').tiers['3BHK'])} + GST.`),
  '/bed-bug-treatment': svcPage('bed-bugs', '/bed-bug-treatment',
    'Bed Bug Treatment in Jaipur: Price & Method (खटमल) | PestKill',
    `Bed bug (khatmal) treatment for homes, hostels, PGs and hotels in Jaipur: two visits, from ${from1('bedbug')} for a 1BHK + GST, written report and free re-visit up to 3 months.`),
  '/rodent-control': svcPage('rodent-control', '/rodent-control',
    'Rat & Rodent Control in Jaipur: Services & Price (चूहा) | PestKill',
    `Rat control services in Jaipur from ${from1('rodent')} (1BHK) + GST: traps, bait stations and closing the gaps, for homes, shops, restaurants and godowns.`),
  '/services/bird-control': svcPage('bird-control', '/services/bird-control',
    'Pigeon Net & Bird Netting in Jaipur: Price | कबूतर जाली | PestKill',
    'Pigeon net installation in Jaipur for balconies, ducts and shafts at ₹18–30 per sq.ft. + GST. Bird spikes ₹120–180 per running ft. Free site visit.'),
  '/services/mosquito-control': svcPage('mosquito-control', '/services/mosquito-control',
    'Mosquito Control & Fogging Services in Jaipur: Cost | PestKill',
    `Mosquito fogging in Jaipur from ₹2,500 per acre and home treatment from ${from1('mosquito')} (1BHK) + GST. Larvicide, residual spray and fogging for homes and societies.`),
  '/services/honey-bee-removal': svcPage('honey-bee-removal', '/services/honey-bee-removal',
    'Honey Bee Removal in Jaipur: Hive Removal Cost | PestKill',
    'Honey bee hive (मधुमक्खी का छत्ता) removal in Jaipur at ₹1,500–5,000 per hive + GST, from balconies, walls, trees and tanks. Free site visit.'),
  '/services/fumigation': svcPage('fumigation', '/services/fumigation',
    'Fumigation Services in Jaipur for Godowns & Stock | PestKill',
    'Fumigation in Jaipur for grain, godowns, containers and stored goods by trained operators, with a certificate. Price after a free site inspection.'),
  '/book': {
    title: 'Book Pest Control Online Across India: See the Price | PestKill',
    description: `Book pest control in two minutes. Choose a service, see the starting price, pick a date and time slot. Homes from ${homeFrom} + GST. We confirm availability for your location by phone.`,
    crumbs: [{ name: 'Book online', path: '/book' }],
  },
  '/pests': {
    title: 'Pest Library: Identify Common Pests in India | PestKill',
    description: 'How to identify termites, cockroaches, bed bugs, rodents, mosquitoes, flies, ants and more. Signs, health risks, prevention tips and the right treatment.',
    crumbs: [{ name: 'Pest library', path: '/pests' }],
  },
  '/knowledge': {
    title: 'Pest Knowledge Centre: Identify Pests in English & Hindi | PestKill',
    description: 'Species guides for German and American cockroaches, termites, Aedes, Culex and Anopheles mosquitoes, rodents, bed bugs and more: signs, life cycle, risks and treatment.',
    crumbs: [{ name: 'Knowledge Centre', path: '/knowledge' }],
  },
  '/privacy-policy': { title: 'Privacy Policy | PestKill Pest Solutions', description: 'What information PestKill Pest Solutions collects through this website, how it is used, who can see it and your choices.', crumbs: [{ name: 'Privacy policy', path: '/privacy-policy' }] },
  '/terms': { title: 'Terms & Conditions | PestKill Pest Solutions', description: 'Terms for pest control services and professional product orders: service area, appointments, prices exclusive of GST, warranty, cancellation and payment.', crumbs: [{ name: 'Terms & conditions', path: '/terms' }] },
  '/shipping-delivery': { title: 'Shipping & Delivery Policy | PestKill Pest Solutions', description: 'Professional pest control products delivered across India from Jaipur. Delivery timeline and any charges are confirmed before dispatch.', crumbs: [{ name: 'Shipping & delivery', path: '/shipping-delivery' }] },
  '/replacement-policy': { title: 'Product Replacement Policy | PestKill Pest Solutions', description: 'Products that were already expired when supplied are replaced with a fresh lot. How to report one with batch number, expiry date and photos.', crumbs: [{ name: 'Product replacement', path: '/replacement-policy' }] },
  '/disclaimer': { title: 'Disclaimer | PestKill Pest Solutions', description: 'Product information, dose calculator, technical references, guides and prices: what this website information can and cannot be relied on for.', crumbs: [{ name: 'Disclaimer', path: '/disclaimer' }] },
  '/technical-standards': {
    title: 'Anti-Termite Standards (IS 6313) Reference | PestKill',
    description: 'Indian Standards for anti-termite measures in buildings (IS 6313 Parts 1 to 3): scope, edition and how each detail was checked. Plus our pest control and pesticide sale licences.',
    crumbs: [{ name: 'Technical standards', path: '/technical-standards' }],
  },
  '/pest-identifier': {
    title: 'Pest Identifier: Which Pest Is It? Free 30-Second Check | PestKill',
    description: 'Kaunsa keeda hai? Answer five quick questions to find out which pest you have, how serious it is and what it costs to treat. Free, no sign-up.',
    crumbs: [{ name: 'Pest identifier', path: '/pest-identifier' }],
    schema: [{
      '@context': 'https://schema.org', '@type': 'WebApplication', name: 'PestKill Pest Identifier',
      applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', url: abs('/pest-identifier'),
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'INR' }, provider: PROVIDER(),
    }],
  },
  '/business': {
    title: 'Commercial Pest Control Across India for Businesses | PestKill',
    description: 'Audit-ready pest control for food plants, hotels, hospitals, pharma, warehouses, offices, schools and builders. Annual contracts, service reports and certificates.',
    crumbs: [{ name: 'For business', path: '/business' }],
  },
  [QUOTE_PATH]: {
    title: 'Business Pest Control Quote & Free Site Survey, Jaipur | PestKill',
    description: `Get a written pest control quotation for your restaurant, hotel, hospital, godown, factory or office. Free site survey, in Jaipur and across India. AMC from ${amcFrom} per year + GST.`,
    crumbs: [{ name: 'For business', path: '/business' }, { name: 'Business quote', path: QUOTE_PATH }],
  },
  [AMC_PATH]: {
    title: 'Pest Control AMC Charges & Plans in Jaipur | PestKill',
    description: `Annual pest control contracts (AMC) for businesses from ${amcFrom} per year + GST: 3 or 4 scheduled visits, a service report every visit and audit-ready records. Free site survey.`,
    crumbs: [{ name: 'For business', path: '/business' }, { name: 'AMC plans', path: AMC_PATH }],
    schema: [faqPage(AMC_FAQS)],
  },
  [HOME_AMC_PATH]: {
    title: `Home Pest Control AMC: Yearly Plans from ${amcFrom} | PestKill`,
    description: `Yearly pest control plans for homes from ${amcFrom} + GST: 3 or 4 visits a year, bed bug cover in Standard and Premium, and a free visit for any complaint.`,
    crumbs: [{ name: 'Services', path: '/services' }, { name: 'Home AMC plans', path: HOME_AMC_PATH }],
    schema: [faqPage(HOME_AMC_FAQS)],
  },
  [SAMPLES_PATH]: {
    title: 'Sample Pest Control Service Report & Audit Records | PestKill',
    description: 'See a sample pest control service report, pest sighting log, chemical record with MSDS and bait station map, plus an FSSAI audit checklist for pest control.',
    crumbs: [{ name: 'For business', path: '/business' }, { name: 'Sample documents', path: SAMPLES_PATH }],
  },
  [COMMERCIAL_HUB_PATH]: {
    title: 'Commercial Pest Control in Jaipur | व्यावसायिक पेस्ट कंट्रोल | PestKill',
    description: `Commercial pest control in Jaipur for restaurants, hotels, hospitals, godowns, factories and offices. AMC from ${amcFrom}/year + GST, audit-ready reports, free site survey.`,
    crumbs: [{ name: 'For business', path: '/business' }, { name: 'Commercial pest control in Jaipur', path: COMMERCIAL_HUB_PATH }],
    schema: [faqPage(HUB_FAQS)],
  },
  '/wood-borer-treatment': {
    title: 'Wood Borer Treatment in Jaipur: Price & Chemicals | PestKill',
    description: `Wood borer (घुन) treatment for doors, furniture and havelis from ₹${WOOD_RATE.min}–${WOOD_RATE.max}/sq.ft., and wood treatment chemicals for plywood, veneer and handicraft units, with a dose calculator.`,
    crumbs: [{ name: 'Services', path: '/services' }, { name: 'Wood borer & plywood', path: '/wood-borer-treatment' }],
    schema: [faqPage(WOOD_FAQS)],
  },
  '/integrated-pest-management': {
    title: 'Integrated Pest Management (IPM) Programmes | PestKill',
    description: 'Integrated pest management for commercial sites: inspection, monitoring, proofing, targeted treatment and reporting that stands up to audits.',
    crumbs: [{ name: 'Integrated pest management', path: '/integrated-pest-management' }],
  },
  '/locations': {
    title: `Pest Control Across Rajasthan: ${CITIES.length} Cities | राजस्थान | PestKill`,
    description: `Pest control in ${CITIES.slice(0, 6).map((c) => c.name).join(', ')} and every district of Rajasthan (राजस्थान में पेस्ट कंट्रोल). Head office in Jaipur. Free inspection.`,
    crumbs: [{ name: 'Rajasthan', path: '/locations' }],
  },
  '/careers': {
    title: 'Careers: Pest Control Technician Jobs in Jaipur | PestKill',
    description: 'Join PestKill as a pest control technician, supervisor or sales executive in Jaipur and Rajasthan. Training, safety equipment and growth.',
    crumbs: [{ name: 'Careers', path: '/careers' }],
  },
  '/about': {
    title: 'About PestKill Pest Solutions, Jaipur | Founder Prerit Mudgal',
    description: 'PestKill Pest Solutions is a licensed pest control company in Jaipur, founded by Prerit Mudgal, serving homes and businesses across India from Jaipur, and supplying professional products across India.',
    crumbs: [{ name: 'About', path: '/about' }],
  },
  '/contact': {
    title: 'Contact PestKill: Pest Control in Jaipur | Call or WhatsApp',
    description: `Call or WhatsApp ${businessConfig.phoneNumber} for pest control in Jaipur and across India. Office: Vidhyadhar Nagar, Jaipur. ${businessConfig.workingHours}.`,
    crumbs: [{ name: 'Contact', path: '/contact' }],
    schema: [business()],
  },
  '/blog': {
    title: 'Pest Control Tips & Guides for Indian Homes | PestKill Blog',
    description: 'Practical guides on termites, cockroaches, bed bugs, rodents and monsoon pests, plus pest control costs and prevention tips for homes and businesses.',
    crumbs: [{ name: 'Blog', path: '/blog' }],
  },
  '/shop': {
    title: 'Pest Control Chemicals Shop in Jaipur: Price List | PestKill',
    description: 'Pest control chemicals for termites, cockroaches, bed bugs and rats. Licensed operators can buy Envu, Syngenta, Heranba, Arbuda and Kalyani at MRP from Jaipur.',
    crumbs: [{ name: 'PCO shop', path: '/shop' }],
  },
  '/shop/dose-calculator': {
    title: 'Pesticide Dose Calculator for PCOs | PestKill Shop',
    description: 'Termite pre- and post-construction, cockroach, mosquito, larvicide and rodent calculations: areas, solution, product, packs and cost from verified label data. Printable report.',
    crumbs: [{ name: 'PCO shop', path: '/shop' }, { name: 'Dose calculator', path: '/shop/dose-calculator' }],
  },
  '/shop/library': {
    title: 'Datasheets, MSDS & Labels for Pest Control Products | PestKill',
    description: 'Download technical datasheets (TDS), safety data sheets (MSDS) and labels for Envu, Syngenta, Heranba, Arbuda and Kalyani products.',
    crumbs: [{ name: 'PCO shop', path: '/shop' }, { name: 'Downloads library', path: '/shop/library' }],
  },
  '/pco-account': {
    title: 'Open a PCO Buyer Account | PestKill Shop',
    description: 'Pest control operators can open a buyer account to order professional pest control products from PestKill, Jaipur.',
    crumbs: [{ name: 'PCO shop', path: '/shop' }, { name: 'Buyer account', path: '/pco-account' }],
  },
  '/track': {
    title: 'Track Your Pest Control Booking | PestKill',
    description: 'Check the progress of your PestKill booking or inspection request with your reference and mobile number. No account needed.',
    crumbs: [{ name: 'Track my request', path: '/track' }],
  },
  '/verify': {
    title: 'Verify a PestKill Treatment Certificate',
    description: 'Check whether a PestKill pest control certificate is genuine. Enter the certificate number or scan the QR code on the certificate.',
    crumbs: [{ name: 'Verify a certificate', path: '/verify' }],
  },
};

// Pages that must not appear in search results (accounts, cart, staff tools, documents).
const PRIVATE = [/^\/login$/, /^\/register$/, /^\/forgot-password$/, /^\/cart$/, /^\/dashboard(\/|$)/, /^\/admin(\/|$)/, /^\/print\//, /^\/verify\/.+/];
const PRIVATE_TITLES = { '/login': 'Log in', '/register': 'Create an account', '/forgot-password': 'Reset your password', '/cart': 'Your cart' };

// Alternate URLs that show the same page as a canonical one.
export { REDIRECTS } from './redirects';

// Hindi words people search with, added to service page titles.
const SERVICE_HI = {
  'mosquito-control': 'मच्छर', 'fly-control': 'मक्खी', 'general-pest-control': 'पेस्ट कंट्रोल', 'bird-control': 'कबूतर जाली', 'lizard-control': 'छिपकली',
  'honey-bee-removal': 'मधुमक्खी', 'cockroach-control': 'कॉकरोच', 'termite-control': 'दीमक', 'rodent-control': 'चूहा', 'bed-bugs': 'खटमल',
};

const dynamicPage = (path) => {
  let m;
  if ((m = /^\/pest-control\/jaipur\/([a-z-]+)$/.exec(path))) {
    const area = getJaipurArea(m[1]);
    if (!area) return null;
    const top = area.pests.slice(0, 2).map((p) => getPest(p.slug)?.name.toLowerCase()).filter(Boolean);
    const description = `${area.hi} में पेस्ट कंट्रोल: pest control in ${area.name}, Jaipur for ${top.join(' and ')}. Homes from ${homeFrom}, termites from ${termiteFrom}. Call ${businessConfig.phoneNumber.replace('+91-', '')}.`;
    const hours = businessConfig.workingHours.toLowerCase();
    return {
      title: `Pest Control in ${area.name}, Jaipur: Price from ${homeFrom} | PestKill`,
      description,
      image: pestMedia[area.pests[0].slug]?.src,
      schema: [
        serviceSchema({ name: `Pest control in ${area.name}, Jaipur`, description, path,
          area: { '@type': 'Place', name: `${area.name}, Jaipur`, containedInPlace: { '@type': 'City', name: 'Jaipur' } } }),
        faqPage(areaFaqs(area, RATES, residentialRate, hours)),
        breadcrumb([{ name: 'Rajasthan', path: '/locations' }, { name: 'Jaipur', path: cityPath('jaipur') }, { name: area.name, path }]),
      ],
    };
  }
  if ((m = /^\/pest-control\/([a-z-]+)$/.exec(path))) {
    const city = getCity(m[1]);
    if (!city) return null;
    const region = REGIONS[city.region];
    const top = region.pests.slice(0, 3).map((p) => getPest(p.slug)?.name.toLowerCase()).filter(Boolean);
    const description = `${city.hi} में पेस्ट कंट्रोल: pest control in ${city.name} for ${top.slice(0, 2).join(' and ')}. Homes from ${homeFrom}, termites from ${termiteFrom}. Call ${businessConfig.phoneNumber.replace('+91-', '')}.`;
    return {
      title: city.hq ? 'Pest Control in Jaipur: Services, Price & Contact | PestKill' : `Pest Control in ${city.name}: Price List & Contact | PestKill`,
      description,
      image: pestMedia[region.pests[0].slug]?.src,
      schema: [
        ...(city.hq ? [business()] : []),
        serviceSchema({ name: `Pest control in ${city.name}`, description, path, area: { '@type': 'City', name: city.name, containedInPlace: { '@type': 'State', name: 'Rajasthan' } } }),
        faqPage(cityFaqs(city, RATES)),
        breadcrumb([{ name: 'Rajasthan', path: '/locations' }, { name: city.name, path }]),
      ],
    };
  }
  if ((m = /^\/services\/([a-z-]+)$/.exec(path))) {
    const slug = m[1];
    const svc = getService(slug);
    if (!svc || svc.path !== path) return null;
    const extra = extraServices[slug];
    const hi = SERVICE_HI[slug] ? ` (${SERVICE_HI[slug]})` : '';
    return svcPage(slug, path, `${extra?.name || svc.name}${hi} in Jaipur & India | PestKill`, clip(`${extra?.desc || svc.summary} Written service report; teams dispatched from Jaipur.`));
  }
  if ((m = /^\/pests\/([a-z-]+)$/.exec(path))) {
    const pest = getPest(m[1]);
    if (!pest) return null;
    return {
      title: `${pest.name}: Signs, Risks & How to Get Rid of Them | PestKill`,
      description: clip(`${pest.intro} Learn the signs, health risks and prevention tips.`),
      image: pestMedia[pest.slug]?.src,
      crumbs: [{ name: 'Pest library', path: '/pests' }, { name: pest.name, path }],
    };
  }
  if ((m = /^\/commercial-pest-control-jaipur\/([a-z-]+)$/.exec(path))) {
    const page = getJaipurCommercial(m[1]);
    if (!page) return null;
    const description = `Pest control for ${page.short} in Jaipur: ${page.pests.map((p) => getPest(p.slug)?.name.toLowerCase()).filter(Boolean).join(', ')}. AMC from ${amcFrom}/year + GST, audit-ready reports, free site survey.`;
    const hours = businessConfig.workingHours.toLowerCase();
    return {
      title: `Pest Control for ${page.name} in Jaipur | PestKill`,
      description,
      image: pestMedia[page.pests[0].slug]?.src,
      schema: [
        serviceSchema({ name: `Pest control for ${page.short} in Jaipur`, description, path,
          area: { '@type': 'City', name: 'Jaipur' } }),
        faqPage(commercialFaqs(page, rateLinesFor(page), amcFrom, hours)),
        breadcrumb([{ name: 'For business', path: '/business' }, { name: 'Jaipur', path: COMMERCIAL_HUB_PATH }, { name: page.name, path }]),
      ],
    };
  }
  if ((m = /^\/business\/([a-z-]+)$/.exec(path))) {
    const sector = getSector(m[1]);
    if (!sector) return null;
    return {
      title: `Pest Control for ${sector.name} Across India | PestKill`,
      description: clip(`${sector.intro} ${sector.compliance || ''}`.trim()),
      image: sectorMedia[sector.slug]?.src,
      crumbs: [{ name: 'For business', path: '/business' }, { name: sector.name, path }],
    };
  }
  if ((m = /^\/blog\/category\/([a-z0-9-]+)$/.exec(path))) {
    return {
      title: 'Pest Control Guides by Topic | PestKill Blog', description: STATIC['/blog'].description,
      crumbs: [{ name: 'Blog', path: '/blog' }], dynamic: 'articles', apiPath: `/articles/category/${m[1]}`,
    };
  }
  if ((m = /^\/blog\/([a-z0-9-]+)$/.exec(path))) {
    const post = getBlogMeta(m[1]);
    // Not a built-in post: a blog library article, rendered by the server from backend/content/articles.
    if (!post) {
      return {
        title: 'Pest Control Guide | PestKill Blog', description: STATIC['/blog'].description, type: 'article',
        crumbs: [{ name: 'Blog', path: '/blog' }], dynamic: 'article', apiPath: `/articles/${m[1]}`,
      };
    }
    const article = {
      '@context': 'https://schema.org', '@type': 'BlogPosting',
      headline: post.title, description: post.excerpt, datePublished: post.date, dateModified: post.date,
      articleSection: post.category, inLanguage: /[\u0900-\u097F]/.test(post.title) ? 'hi-IN' : 'en-IN', mainEntityOfPage: abs(path),
      image: abs(photoFor(post.category).src),
      author: { '@type': 'Person', name: businessConfig.founder, jobTitle: businessConfig.founderTitle, url: abs('/about') },
      publisher: PUBLISHER(),
    };
    return {
      title: blogTitle(post),
      image: photoFor(post.category).src,
      description: clip(`${post.excerpt} Practical advice from PestKill's licensed pest control team in Jaipur.`), type: 'article',
      schema: [article, breadcrumb([{ name: 'Blog', path: '/blog' }, { name: post.title, path }])],
    };
  }
  if ((m = /^\/knowledge\/([a-z-]+)$/.exec(path))) {
    const g = getGuide(m[1]);
    if (!g) return null;
    return {
      // Google shows about 60-70 characters; drop the scientific name when the title would run longer.
      title: [`${g.en.name} (${g.scientific.split(/[,(]/)[0].trim()}): Identification & Control | PestKill`, `${g.en.name}: Identification & Control | PestKill`]
        .find((t) => t.length <= 70) || `${g.en.name}: Identification & Control`,
      description: clip(`${g.en.summary} Signs, life cycle, risks, prevention and treatment, in English and Hindi.`),
      image: pestMedia[g.image]?.src,
      type: 'article',
      schema: [
        { '@context': 'https://schema.org', '@type': 'Article', headline: `${g.en.name}: identification and control`, about: { '@type': 'Thing', name: g.en.name, alternateName: g.scientific },
          inLanguage: ['en-IN', 'hi-IN'], author: { '@type': 'Organization', name: 'PestKill Pest Solutions' }, publisher: PUBLISHER(), mainEntityOfPage: abs(path) },
        breadcrumb([{ name: 'Knowledge Centre', path: '/knowledge' }, { name: g.en.name, path }]),
      ],
    };
  }
  if ((m = /^\/shop\/category\/([a-z]+)$/.exec(path))) {
    const key = m[1];
    const info = CATEGORY_LANDING[key];
    if (!info) return null;
    return {
      title: `${info.name} for Pest Control | PCO Shop | PestKill`,
      description: `${info.short} for pest control professionals and businesses: prices, specifications and bulk orders. Genuine products with a GST invoice, dispatched from Jaipur.`,
      schema: [
        { '@context': 'https://schema.org', '@type': 'CollectionPage', name: info.name, url: abs(path), isPartOf: { '@id': abs('/#website') }, about: info.short, provider: PROVIDER() },
        breadcrumb([{ name: 'PCO shop', path: '/shop' }, { name: info.short, path }]),
      ],
      dynamic: 'shop-list', apiPath: landingApiPath('category', key),
    };
  }
  if ((m = /^\/shop\/(pest|brand)\/([a-z]+)$/.exec(path))) {
    const [, kind, key] = m;
    const info = kind === 'pest' ? PEST_LANDING[key] : BRAND_LANDING[key];
    if (!info) return null;
    const label = kind === 'pest' ? info.name : `${info.name} Pest Control Products`;
    const schema = [
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: label, url: abs(path), isPartOf: { '@id': abs('/#website') }, about: kind === 'pest' ? info.short : info.name, provider: PROVIDER() },
      breadcrumb([{ name: 'PCO shop', path: '/shop' }, { name: kind === 'pest' ? info.short : info.name, path }]),
    ];
    if (kind === 'pest' && info.faqs.length) schema.push(faqPage(info.faqs));
    return {
      title: kind === 'pest' ? `${info.name} Price List | Buy Online | PestKill` : `${info.name} Products Price List | PCO Shop | PestKill`,
      description: kind === 'pest'
        ? `${info.short} for licensed PCOs: ${info.ingredients.slice(0, 3).join(', ')} and more. MRP, pack sizes, TDS/MSDS and bulk price. Dispatched from Jaipur.`
        : `${info.name} professional pest control products with MRP and pack sizes. Genuine sealed packs for licensed PCOs, dispatched from Jaipur.`,
      schema, dynamic: 'shop-list', apiPath: landingApiPath(kind, key),
    };
  }
  if ((m = /^\/shop\/([a-z0-9-]+)$/.exec(path))) {
    // Product details come from the database; the server fills them in when it sends the page.
    return { title: 'Product | PestKill PCO Shop', description: STATIC['/shop'].description, dynamic: 'product', apiPath: `/products/${m[1]}` };
  }
  return null;
};

const normalise = (pathname) => {
  const p = (pathname || '/').split(/[?#]/)[0].replace(/\/{2,}/g, '/');
  return p.length > 1 ? p.replace(/\/+$/, '') : '/';
};

/**
 * Metadata for a path. Always returns an object; unknown paths get status 404 and noindex.
 * { path, title, description, image, type, noindex, status, schema[] }
 */
export const seoFor = (pathname) => {
  const path = normalise(pathname);
  if (PRIVATE.some((r) => r.test(path))) {
    const name = PRIVATE_TITLES[path] || (path.startsWith('/verify/') ? 'Certificate check' : path.startsWith('/admin') ? 'Staff console' : path.startsWith('/print') ? 'Document' : 'My account');
    return { path, title: `${name} | PestKill`, description: STATIC['/'].description, noindex: true, status: 200, schema: [] };
  }
  const page = STATIC[path] || dynamicPage(path);
  if (!page) {
    return { path, title: 'Page not found | PestKill', description: STATIC['/'].description, noindex: true, status: 404, schema: [] };
  }
  const schema = [...(page.schema || [])];
  if (page.crumbs && !schema.some((s) => s['@type'] === 'BreadcrumbList')) schema.push(breadcrumb(page.crumbs));
  return {
    path,
    // Keep titles short enough to show in full on Google; the brand suffix goes first.
    title: page.title.length > 65 ? page.title.replace(/ \| PestKill( Blog)?$/, '') : page.title,
    description: clip(page.description, 160),
    image: page.image || DEFAULT_IMAGE,
    type: page.type || 'website',
    noindex: false,
    status: 200,
    dynamic: page.dynamic,
    apiPath: page.apiPath,
    schema,
  };
};

/** Every indexable page that is pre-rendered at build time and listed in the sitemap. */
export const PRERENDER_PATHS = [
  ...Object.keys(STATIC),
  ...CITIES.map((c) => cityPath(c.slug)),
  ...JAIPUR_AREAS.map((x) => jaipurAreaPath(x.slug)),
  ...services.filter((s) => s.path === `/services/${s.slug}` && !STATIC[s.path]).map((s) => s.path),
  ...pests.map((p) => `/pests/${p.slug}`),
  ...sectors.map((s) => `/business/${s.slug}`),
  ...JAIPUR_COMMERCIAL.map((x) => commercialPath(x.slug)),
  ...BLOG_INDEX.map((p) => `/blog/${p.slug}`),
  ...GUIDES.map((g) => `/knowledge/${g.slug}`),
];

/** Built-in blog post slugs; a library article with the same slug is ignored. */
export const BLOG_SLUGS = BLOG_INDEX.map((p) => p.slug);

/** Database-backed pages rendered by the server on request (listed in the sitemap too). */
export const SERVER_RENDERED_PATHS = SHOP_LANDING_PATHS;

/** Pages the sitemap should rank higher. */
export const sitemapPriority = (path) => {
  if (path === '/') return '1.0';
  if (path.startsWith('/pest-control/') || path.startsWith(COMMERCIAL_HUB_PATH) || ['/pricing', HOME_AMC_PATH, '/services/bird-control', '/termite-control', '/cockroach-control', '/bed-bug-treatment', '/rodent-control', '/services/anti-termite-piping', '/book', '/locations'].includes(path)) return '0.9';
  if (path.startsWith('/services') || path.startsWith('/business') || path.startsWith('/shop/pest/') || path.startsWith('/shop/brand/')) return '0.8';
  return '0.6';
};

export const lastModFor = (path) => {
  const post = path.startsWith('/blog/') && getBlogMeta(path.slice(6));
  return post ? post.date : null;
};

