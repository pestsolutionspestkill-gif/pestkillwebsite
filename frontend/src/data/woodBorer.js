/* ------------------------------------------------------------------
   Wood borer and plywood/handicraft wood treatment (/wood-borer-treatment).
   The service price is the site's published rate (data/pricing.js).
   The only dose used by the calculator is printed in Heranba's own
   brochure for Termifinn-TC (Bifenthrin 2.5% EC):
     "Wood borer: 1 litre in 99 litre water (0.025% solution) — glue-line
      poisoning/dipping for plywood, dipping for veneer, dipping/brushing for wood."
   Other products: follow the dilution printed on their own label.
------------------------------------------------------------------- */
import { SPECIALISED } from './pricing.js';

export const WOOD_RATE = SPECIALISED.find((r) => r.key === 'wood-borer');

export const WOOD_DOSE = {
  product: 'Heranba Termifinn-TC',
  technical: 'Bifenthrin 2.5% EC',
  slug: 'heranba-termifinn-tc-1-l',
  productPerHundred: 1, // litres of product in 100 litres of finished solution (1 L + 99 L water)
  strength: '0.025% a.i.',
  uses: 'Glue-line poisoning or dipping for plywood, dipping for veneer, dipping or brushing for wood',
  source: 'Heranba Termifinn-TC product brochure',
};

/** Litres of finished solution → product and water needed (both in millilitres). */
export const woodMix = (solutionLitres) => {
  const l = Number(solutionLitres);
  if (!Number.isFinite(l) || l <= 0) return null;
  const productMl = (l * 1000 * WOOD_DOSE.productPerHundred) / 100;
  return { productMl, waterMl: l * 1000 - productMl };
};

/** Millilitres of product on hand → litres of finished solution it makes. */
export const woodSolutionFrom = (productMl) => {
  const ml = Number(productMl);
  if (!Number.isFinite(ml) || ml <= 0) return null;
  return (ml * 100) / WOOD_DOSE.productPerHundred / 1000;
};

export const WOOD_FAQS = [
  { q: 'What is the price of wood borer treatment?', a: `₹${WOOD_RATE.min}–${WOOD_RATE.max} per sq.ft. of wood surface, plus GST. A door of 7 × 3 ft treated on both sides is 42 sq.ft., so about ₹${WOOD_RATE.min * 42}–${WOOD_RATE.max * 42}. The final price follows an inspection.` },
  { q: 'Can I treat wood borer at home myself?', a: 'For one small item, a ready-to-use wood preservative can be brushed on and injected in the holes, following its label, outdoors and with gloves. Beams, doors and built-in furniture need proper injection, as the larvae live deep inside.' },
  { q: 'लकड़ी में घुन लग जाए तो क्या करें?', a: 'लकड़ी के नीचे आटे जैसा बुरादा और छोटे गोल छेद घुन की पहचान हैं। उस सामान को बाकी लकड़ी से अलग रखें, बुरादा साफ़ करें और छेदों में दवा भरवाएँ। PestKill जयपुर में घुन का इलाज प्रति वर्ग फुट के हिसाब से करता है।' },
  { q: 'How do I know if it is wood borer and not termites?', a: 'Wood borers (powder-post beetles, ghun) leave small round exit holes and fine, flour-like powder below the wood. Termites leave mud tubes and soil-filled galleries and usually come up from the ground. Both can damage furniture, so a correct inspection matters before treatment.' },
  { q: 'Can finished furniture and doors be treated?', a: 'Yes. Our technicians treat doors, frames, beams and furniture in place by brushing and injecting the chemical into the holes, as directed on the product label. The price is per square foot of wood surface treated.' },
  { q: 'Do you supply chemicals to plywood, veneer and handicraft units?', a: 'Yes. We supply sealed packs of wood treatment chemicals with a GST invoice and dispatch from Jaipur. Licensed operators can open a PCO account; for bulk or regular supply ask for a trade price on WhatsApp.' },
  { q: 'Is the calculator dose right for every product?', a: 'No. The calculator uses the wood borer dilution printed by Heranba for Termifinn-TC (Bifenthrin 2.5% EC): 1 litre in 99 litres of water. For any other product, use the dilution printed on its own label.' },
];
