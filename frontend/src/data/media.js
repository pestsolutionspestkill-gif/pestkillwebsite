// Every photo used on the site, with its source and licence.
// Unsplash photos: Unsplash License (free commercial use, no attribution required — credited anyway).
// CDC / USDA photos: U.S. Government works, public domain.

const unsplash = (by) => ({ credit: by, source: 'Unsplash', license: 'Unsplash License' });
const publicDomain = (by, source) => ({ credit: by, source, license: 'Public domain (U.S. Government)' });

export const media = {
  technician: { src: '/images/technician.jpg', width: 1400, height: 933, alt: 'Professional pressure sprayer applying treatment', ...unsplash('MESTO Sprayers') },
  constructionSite: { src: '/images/construction-site.jpg', width: 1400, height: 788, alt: 'Aerial view of a new house being built on open soil', ...unsplash('Iain') },
  foundation: { src: '/images/foundation.jpg', width: 933, height: 1400, alt: 'Concrete foundation and plinth of a building under construction', ...unsplash('d c') },
};

// PestKill's own job photos and clips (supplied by the owner, Dec 2026).
const own = { credit: 'PestKill', source: 'our own site work', license: 'Owned by PestKill' };
export const soilWork = [
  { src: '/work/soil-holes.jpg', video: '/work/soil-holes.mp4', width: 800, height: 600, alt: 'Video: rods pushed into the soil along a wall to make holes for termiticide', caption: 'Holes are made in the soil along the wall with steel rods', ...own },
  { src: '/work/soil-fill.jpg', video: '/work/soil-fill.mp4', width: 800, height: 600, alt: 'Video: mixed termiticide in a drum, then pumped by hose over the soil', caption: 'The mixed chemical is pumped from the drum and soaks into the soil', ...own },
  { src: '/work/soil-site.jpg', width: 1080, height: 810, alt: 'Treated soil inside a plinth with column steel standing, before the floor is laid', caption: 'Plinth soil at the treatment stage, before the floor is laid', ...own },
];
export const pipeWork = [
  { src: '/work/pipe-grid.jpg', width: 1080, height: 809, alt: 'Porous pipes laid in a grid across the floor of an industrial shed', caption: 'Pipe grid across the full floor of a shed', ...own },
  { src: '/work/pipe-boxes.jpg', width: 1080, height: 788, alt: 'Three refill boxes on a wall with black pipes running down to the floor', caption: 'Refill boxes on the wall, with pipes running down to the floor', ...own },
  { src: '/work/pipe-riser.jpg', width: 1080, height: 810, alt: 'Porous pipes running along two walls and rising into a refill box in the corner', caption: 'Pipes follow both walls and rise into a refill box', ...own },
  { src: '/work/pipe-hall.jpg', width: 1080, height: 809, alt: 'Porous pipe grid clipped to the floor of a large hall', caption: 'Lines clipped down so they stay in place under the flooring', ...own },
  { src: '/work/pipe-levels.jpg', width: 1080, height: 809, alt: 'Porous pipes laid around a change in floor level while building work continues', caption: 'Laid around a change in floor level while other work continues', ...own },
];

export const pestMedia = {
  termites: { src: '/images/pests/termites.jpg', width: 933, height: 1400, alt: 'Subterranean termite workers and soldiers', ...publicDomain('Scott Bauer', 'USDA Agricultural Research Service') },
  cockroaches: { src: '/images/pests/cockroaches.jpg', width: 1400, height: 933, alt: 'American cockroach on a floor', ...unsplash('Cecep Rahmat') },
  rodents: { src: '/images/pests/rodents.jpg', width: 1400, height: 933, alt: 'Roof rat peeking over a wooden beam', ...unsplash('Joshua J. Cotten') },
  'bed-bugs': { src: '/images/pests/bed-bugs.jpg', width: 1400, height: 982, alt: 'Adult bed bug (Cimex lectularius) on human skin', ...publicDomain('Piotr Naskrecki', 'CDC Public Health Image Library') },
  mosquitoes: { src: '/images/pests/mosquitoes.jpg', width: 1400, height: 933, alt: 'Aedes mosquito biting human skin', ...unsplash('NIAID') },
  flies: { src: '/images/pests/flies.jpg', width: 1400, height: 1050, alt: 'House flies on a white surface', ...unsplash('Nikoletta Bódis') },
  ants: { src: '/images/pests/ants.jpg', width: 1400, height: 933, alt: 'Worker ant close-up', ...unsplash('Peter F. Wolf') },
  lizards: { src: '/images/pests/lizards.jpg', width: 1400, height: 933, alt: 'House gecko resting on a window ledge', ...unsplash('Rishu Bhosale') },
  spiders: { src: '/images/pests/spiders.jpg', width: 1400, height: 1113, alt: 'Spider on its web near a window', ...unsplash('Julia Fiander') },
  pigeons: { src: '/images/pests/pigeons.jpg', width: 1400, height: 1316, alt: 'Pigeons perched on a balcony ledge', ...unsplash('Sojhal Mehtab') },
};

export const sectorMedia = {
  'food-processing': { src: '/images/sectors/food-processing.jpg', width: 1400, height: 991, alt: 'Stainless steel commercial kitchen', ...unsplash('Ricardo Gomez Angel') },
  hospitality: { src: '/images/sectors/hospitality.jpg', width: 1400, height: 933, alt: 'Hotel bedroom with garden view', ...unsplash('visualsofdana') },
  healthcare: { src: '/images/sectors/healthcare.jpg', width: 1400, height: 1050, alt: 'Clean hospital corridor', ...unsplash('Tasha Kostyuk') },
  pharmaceuticals: { src: '/images/sectors/pharmaceuticals.jpg', width: 933, height: 1400, alt: 'Laboratory technician in protective gear', ...unsplash('CDC') },
  warehousing: { src: '/images/sectors/warehousing.jpg', width: 1400, height: 933, alt: 'Warehouse aisle with high racking', ...unsplash('Lance Chang') },
  offices: { src: '/images/sectors/offices.jpg', width: 933, height: 1400, alt: 'Modern office lounge', ...unsplash('insung yoon') },
  education: { src: '/images/sectors/education.jpg', width: 1400, height: 788, alt: 'Empty classroom with desks and chalkboard', ...unsplash('Ivan Aleksic') },
  builders: { src: '/images/sectors/builders.jpg', width: 1050, height: 1400, alt: 'Residential apartment complex in India', ...unsplash('TSI') },
};

// Service slug → photo
export const serviceMedia = {
  'termite-control': pestMedia.termites,
  'cockroach-control': pestMedia.cockroaches,
  'rodent-control': pestMedia.rodents,
  'bed-bugs': pestMedia['bed-bugs'],
  'general-pest-control': pestMedia.ants,
  'mosquito-control': pestMedia.mosquitoes,
  'fly-control': pestMedia.flies,
  'lizard-control': pestMedia.lizards,
  'bird-control': pestMedia.pigeons,
  'honey-bee-removal': media.technician,
  disinfection: media.technician,
  fumigation: sectorMedia.warehousing,
};

/** Photo for a blog library article, from the `photo` key in its file. */
const articlePhotos = {
  ...pestMedia, ...sectorMedia, ...media,
  'soil-holes': soilWork[0], 'soil-site': soilWork[2], 'pipe-grid': pipeWork[0], 'pipe-boxes': pipeWork[1],
};
export const articlePhoto = (key) => (key && Object.hasOwn(articlePhotos, key) ? articlePhotos[key] : null);

export const creditLine = (m) => `Photo: ${m.credit} / ${m.source}`;

// A real pest or site photo for each category.
export const categoryPhoto = {
  'Termite Control': pestMedia.termites, 'Cockroach Control': pestMedia.cockroaches, 'Rodent Control': pestMedia.rodents, 'Bed Bugs': pestMedia['bed-bugs'],
  Seasonal: pestMedia.mosquitoes, Prevention: pestMedia.ants, Commercial: sectorMedia['food-processing'], FAQ: media.technician, Guide: media.foundation,
};
export const photoFor = (category) => categoryPhoto[category] || media.technician;
