/* ------------------------------------------------------------------
   Home page shop section: "most searched termite chemicals" links and the
   3-step product finder. Slugs are real product pages in the catalogue
   (backend test "home page product links" checks each one exists).
------------------------------------------------------------------- */

export const TERMITE_LINKS = [
  { slug: 'envu-premise-sc-1-l', label: 'Envu Premise SC' },
  { slug: 'envu-biflex-tc-1-l', label: 'Envu Biflex TC' },
  { slug: 'envu-agenda-ec-100-ml', label: 'Envu Agenda EC' },
  { slug: 'envu-durmet-tc-1-l', label: 'Envu Durmet TC' },
  { slug: 'syngenta-zevictra-tc-1-l', label: 'Syngenta Zevictra TC' },
  { slug: 'syngenta-exsectra-3-ec-100-ml', label: 'Syngenta Exsectra' },
  { slug: 'heranba-termifinn-tc-1-l', label: 'Heranba Termifinn-TC' },
  { slug: 'arbuda-termi-secure-1-l', label: 'Arbuda Termi-Secure' },
];

// Step 1: the pest. Keys match the shop's pest filter; 'woodborer' goes to the wood treatment page.
export const FINDER_PESTS = [
  { key: 'termite', label: 'Termites', hi: 'दीमक' },
  { key: 'cockroach', label: 'Cockroaches', hi: 'कॉकरोच' },
  { key: 'mosquito', label: 'Mosquitoes', hi: 'मच्छर' },
  { key: 'rodent', label: 'Rats & mice', hi: 'चूहे' },
  { key: 'fly', label: 'Flies', hi: 'मक्खी' },
  { key: 'ant', label: 'Ants', hi: 'चींटी' },
  { key: 'bedbug', label: 'Bed bugs', hi: 'खटमल' },
  { key: 'woodborer', label: 'Wood borer', hi: 'लकड़ी का घुन' },
];

// Step 2: where the problem is.
export const FINDER_PLACES = [
  { key: 'home', label: 'My home' },
  { key: 'business', label: 'Shop, office, hotel or factory' },
  { key: 'construction', label: 'New construction site' },
  { key: 'wood', label: 'Plywood, furniture or handicraft unit' },
  { key: 'pco', label: 'I am a pest control operator (PCO)' },
];

/** Step 3: what to show for a pest and a place. */
export const finderAdvice = (pest, place) => {
  const wood = pest === 'woodborer' || place === 'wood';
  const shopPest = pest === 'woodborer' ? 'termite' : pest;
  const out = {
    products: wood ? '/products?q=wood%20borer&limit=6' : `/products?pest=${shopPest}&priced=1&limit=6`,
    shopLink: wood ? '/wood-borer-treatment' : `/shop/pest/${shopPest}`,
    shopLabel: wood ? 'Wood borer & plywood treatment' : 'See all products for this pest',
    tips: [],
  };
  if (place === 'home') out.tips.push({ to: '/book', label: 'Book a treatment by our team instead', note: 'Professional products are for trained applicators. We can treat your home with a written report.' });
  if (place === 'business') out.tips.push({ to: '/business', label: 'Commercial pest control programmes', note: 'Scheduled visits, monitoring and audit-ready reports for your premises.' });
  if (place === 'construction') {
    out.products = '/products?pest=termite&priced=1&limit=6';
    out.shopLink = '/shop/pest/termite';
    out.shopLabel = 'Pre-construction termiticides';
    out.tips.push({ to: '/services/anti-termite-piping', label: 'Anti-termite piping for new buildings', note: 'A refillable pipe system laid before flooring, with 10 to 15 years of protection.' });
  }
  if (wood) out.tips.push({ to: '/wood-borer-treatment', label: 'Wood treatment calculator', note: 'Work out how much chemical a dip tank or glue mix needs.' });
  if (place === 'pco') out.tips.push({ to: '/pco-account', label: 'Open a PCO account', note: 'Upload your licence once to order professional products and see PCO prices.' });
  return out;
};
