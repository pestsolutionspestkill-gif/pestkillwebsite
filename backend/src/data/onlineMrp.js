// MRPs read on public product pages (25 Dec 2026) for packs that had no MRP. Arbuda figures come from
// pestobazaar.com, where the listed seller is Arbuda Agrochemicals Limited itself. Single packs only,
// never worked out from a combo pack. Applied once per version,
// only where the product still has no MRP: a figure entered by the Owner is never changed.
// Not marked as verified: the Owner checks each one against the printed pack (Admin → Products).
export const ONLINE_MRP_VERSION = 'online-mrp-2026-12-25';
export const ONLINE_MRP_CHECKED_ON = '2026-12-25';
const PB = 'https://pestobazaar.com/products/';
const TM = 'https://trumart.co/products/';

// [brand, name, pack, MRP, page, note when the figure needs one]
export const ONLINE_MRPS = [
  ['Envu', 'Premise SC', '5 L', 20929, `${PB}premise-sc-5-ltr`],
  ['Envu', 'Agenda EC', '500 ml', 1045, `${PB}agenda-ec-500-ml`],
  ['Envu', 'Agenda EC', '5 L', 9425, `${PB}agenda-ec-5-ltr`],
  ['Envu', 'Temprid SC', '500 ml', 2550, `${PB}temprid-sc-500-ml`],
  ['Envu', 'Responsar SC', '1 L', 1200, `${PB}responsar-sc-1-ltr`],
  ['Envu', 'K-Othrine Flow', '1 L', 1970, `${PB}kothrine-flow-1-ltr`],
  ['Envu', 'Kingfog ULV', '1 L', 3150, `${PB}kingfog-1-ltr`],
  ['Envu', 'Biflex TC', '5 L', 3625, `${PB}biflex-tc-5-ltr`],
  ['Envu', 'Maxforce Forte', '30 g', 920, `${TM}maxforce-forte-30gm`, 'shown there as the regular price'],
  ['Envu', 'Maxforce Fusion', '30 g', 680, `${TM}maxforce-fusion-30gm`, 'shown there as the regular price'],
  ['Envu', 'Maxforce Quantum', '30 g', 870, `${TM}envu-maxforce-quantum-30g`, 'shown there as the regular price'],
  ['Arbuda', 'Termi-Secure', '1 L', 850, `${PB}termi-secure-1-ltr`],
  ['Arbuda', 'Termi-Secure', '5 L', 5000, `${PB}termi-secure-5-ltr`],
  ['Arbuda', 'Termaout', '500 ml', 799, `${PB}termaout-500-ml`],
  ['Arbuda', 'Barricade', '1 L', 1800, `${PB}barricade-lambda-cyhalothrin-243-cs-1-ltr`],
  ['Arbuda', 'Invader', '1 L', 1800, `${PB}invader-1-ltr`],
  ['Arbuda', 'Mosquil', '1 L', 1800, `${PB}mosquil-1-ltr`],
  ['Arbuda', 'Pyrethra', '1 L', 2500, `${PB}pyrethra-pyrethrum-2-ec-natural-insecticide-1-ltr`],
  ['Arbuda', 'Rid-O-Pest', '250 ml', 165, `${PB}rid-o-pest-250-ml`],
  ['Arbuda', 'Armiphos', '1 L', 2500, `${PB}armiphos-1-ltr`],
  ['Arbuda', 'Deltafog', '1 L', 2800, `${PB}deltafog-1-ltr`],
  ['Arbuda', 'Armala', '1 L', 1250, `${PB}armala-1-ltr`],
  ['Arbuda', 'Attack', '1 L', 1870, `${PB}attack-1-ltr`],
  ['Arbuda', 'Strike-505', '1 L', 1400, `${PB}strike-505-1-ltr`],
  ['Arbuda', 'Argent', '1 L', 1720, `${PB}argent-1-ltr`],
  ['Arbuda', 'Lambdar-5', '1 L', 825, `${PB}lambdar-5-1-ltr`],
  ['Arbuda', 'Propunch-404', '1 L', 1250, `${PB}propunch-404-1-ltr`],
  ['Arbuda', 'Armethrin 10% EC', '1 L', 600, `${PB}armethrin-10-ec-1-ltr`],
  ['Arbuda', 'Armethrin 25% EC', '1 L', 950, `${PB}armethrin-25-ec-1-ltr`],
  ['Arbuda', 'Deltar', '1 L', 850, `${PB}deltar-1-ltr`],
  ['Arbuda', 'Fly Jack', '1 unit', 4500, `${PB}fly-jack-1-pcs`],
  ['Arbuda', 'Fly Guard', '1 unit', 8000, `${PB}flyguard-1-pcs`],
  ['Arbuda', 'Flycatcher Glue Board', 'Box of 15', 3000, `${PB}electric-fly-catcher-glue-board-pack-of-15-aalefcgb`],
  ['Arbuda', 'ULV Cold Fogger U240', '1 unit', 26000, `${PB}ulv-cold-fogger-u240-1-pcs`],
  ['Arbuda', 'Mini ULV', '1 unit', 11000, `${PB}arbuda-mini-ulv-sprayer-1-pcs`],
  ['Arbuda', 'Cordless ULV Sprayer', '1 unit', 45000, `${PB}arbuda-cordless-ulv-sprayer-1-pcs`],
  ['Arbuda', 'Plastic RBS', '1 pc', 750, `${PB}arbuda-rodent-bait-station-plastic-heavy-duty-reusable-rat-bait-box-with-secure-lock-key-rat-mouse-control-for-home-warehouse-outdoor-use-aalrbsp1pcs`],
  ['Arbuda', 'Snake Catcher Stick', '130 cm', 4000, `${PB}snake-catcher-stick-130-cm-heavy-duty-imported-aluminum-snake-grabber-tool-with-non-slip-grip-130-cm`],
];
