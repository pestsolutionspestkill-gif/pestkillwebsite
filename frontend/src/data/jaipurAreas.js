/* ------------------------------------------------------------------
   Jaipur colony pages: one entry per page (/pest-control/jaipur/<slug>).
   Each colony has its own note, its own top pests with the local reason,
   and one local tip, so every page says something the others do not.
   Prices come from data/pricing.js; contact details from businessConfig.
   To stop listing a colony, delete its entry; links, sitemap and search update.
------------------------------------------------------------------- */
import { WARRANTY_SUMMARY } from './warranty.js';
import { areaExtras } from './jaipurAreaExtras.js';


const a = (slug, name, hi, zone, note, pests, tip, nearby) => ({ slug, name, hi, zone, note, pests, tip, nearby });

export const ZONES = {
  north: 'north Jaipur',
  south: 'south Jaipur',
  east: 'east Jaipur',
  west: 'west Jaipur',
  central: 'central Jaipur',
};

export const JAIPUR_AREAS = [
  a('vidhyadhar-nagar', 'Vidhyadhar Nagar', 'विद्याधर नगर', 'north',
    'Our office is in Balaji Tower on Sikar Road, Vidhyadhar Nagar, so this is the colony we reach fastest. The planned sectors mix independent houses, flats above shops on Central Spine and busy offices, and each needs a different plan.',
    [
      { slug: 'termites', why: 'Many sector houses have wooden doors, frames and fitted wardrobes, which termites reach from the soil through wall joints.' },
      { slug: 'cockroaches', why: 'Shops and eateries on Central Spine share drains with the flats above them, so cockroaches move between floors.' },
      { slug: 'mosquitoes', why: 'Desert coolers, overhead tanks and open plots between houses breed mosquitoes from June to October.' },
    ],
    'If you live above a shop or restaurant, ask for the whole building to be treated on the same day; treating one flat alone lets cockroaches come back from the drain line.',
    ['sikar-road', 'murlipura', 'shastri-nagar', 'jhotwara']),

  a('vaishali-nagar', 'Vaishali Nagar', 'वैशाली नगर', 'west',
    'Vaishali Nagar is one of west Jaipur\'s biggest residential colonies, with houses, apartment blocks and a long stretch of cafes, restaurants and shops. Restaurant kitchens and homes sit side by side, which keeps cockroach and rodent pressure high.',
    [
      { slug: 'cockroaches', why: 'Cafe and restaurant kitchens along the market roads keep German cockroach numbers high in the lanes behind them.' },
      { slug: 'rodents', why: 'Food waste behind eateries and open drains bring rats into nearby basements and parking areas.' },
      { slug: 'termites', why: 'Wooden flooring, modular kitchens and wardrobes in newer homes give termites plenty to eat.' },
    ],
    'Flats with modular kitchens should get a gel treatment inside the cabinets, not only a spray on the floor, because cockroaches hide in the hinges and drawer runners.',
    ['khatipura', 'nirman-nagar', 'shyam-nagar', 'sodala']),

  a('malviya-nagar', 'Malviya Nagar', 'मालवीय नगर', 'south',
    'Malviya Nagar in south-east Jaipur has busy markets, offices, hostels and PGs for students, and large residential sectors behind them. Shared rooms and food stalls bring their own pest problems.',
    [
      { slug: 'bed-bugs', why: 'PGs and hostels with students moving in and out carry bed bugs from room to room in bags and mattresses.' },
      { slug: 'cockroaches', why: 'Food stalls, tiffin kitchens and restaurants around the markets keep cockroaches active all year.' },
      { slug: 'rodents', why: 'Shops with stock in back rooms and basements see rats gnawing packaging and wiring.' },
    ],
    'PG owners get the best result when every room on a floor is treated together, with a second visit after about two weeks for eggs that hatch later.',
    ['jagatpura', 'durgapura', 'jawahar-nagar', 'gopalpura']),

  a('mansarovar', 'Mansarovar', 'मानसरोवर', 'south',
    'Mansarovar is one of the largest residential colonies in Jaipur, with independent houses, housing board flats, many parks and the metro line along its edge. Most calls here are from families with older houses and gardens.',
    [
      { slug: 'termites', why: 'Older houses with wooden doors and frames, and homes next to parks and lawns, see termites coming up from the soil.' },
      { slug: 'mosquitoes', why: 'Parks, garden pots and coolers breed mosquitoes, especially in the monsoon.' },
      { slug: 'ants', why: 'Ant trails come in from lawns and garden beds into kitchens and pooja rooms.' },
    ],
    'If your house faces a park, keep a one-foot strip along the outer wall free of plants and wet soil; it is the path termites and ants use to reach the walls.',
    ['shyam-nagar', 'gopalpura', 'pratap-nagar', 'sanganer']),

  a('jagatpura', 'Jagatpura', 'जगतपुरा', 'south',
    'Jagatpura in south-east Jaipur is growing fast, with new apartment towers, colleges, hostels and plots still under construction. New buildings are the best time to stop termites before they start.',
    [
      { slug: 'termites', why: 'Construction sites disturb termite colonies in the soil, and new flats are attacked within a few years if the soil was not treated.' },
      { slug: 'mosquitoes', why: 'Construction pits, water tanks and basements hold standing water for weeks.' },
      { slug: 'bed-bugs', why: 'Student hostels and PGs near the colleges pick up bed bugs from luggage.' },
    ],
    'If you are building or buying a flat that is not finished yet, ask the builder whether pre-construction anti-termite treatment was done, and ask for the written warranty.',
    ['malviya-nagar', 'pratap-nagar', 'durgapura', 'sitapura']),

  a('c-scheme', 'C-Scheme', 'सी-स्कीम', 'central',
    'C-Scheme in central Jaipur has old bungalows with big trees, offices, banks, showrooms and restaurants. Old buildings and commercial kitchens need regular, discreet pest control.',
    [
      { slug: 'termites', why: 'Old bungalows have wooden beams, doors and furniture, and big trees nearby feed termite colonies in the soil.' },
      { slug: 'rodents', why: 'Offices and showrooms with false ceilings and cable ducts give rats safe paths to move and nest.' },
      { slug: 'cockroaches', why: 'Restaurant and cafe kitchens need monthly cockroach control to stay inspection-ready.' },
    ],
    'Offices can book treatment for Sunday or after working hours so staff are not disturbed; tell us when you book.',
    ['civil-lines', 'bani-park', 'raja-park', 'adarsh-nagar']),

  a('raja-park', 'Raja Park', 'राजा पार्क', 'central',
    'Raja Park is a busy market colony with sweet shops, food stalls, garment shops and homes in narrow lanes. Shops and houses share walls, so pests move easily between them.',
    [
      { slug: 'cockroaches', why: 'Sweet shops and food stalls keep cockroaches fed, and they spread through shared walls and drains.' },
      { slug: 'rodents', why: 'Stock rooms, godowns and open drains in the market bring rats into homes nearby.' },
      { slug: 'flies', why: 'Sweet shops and food waste attract house flies, especially in summer.' },
    ],
    'Shop owners should keep stock off the floor on racks with a gap from the wall; it lets bait stations work and shows rat activity early.',
    ['adarsh-nagar', 'jawahar-nagar', 'c-scheme', 'malviya-nagar']),

  a('bani-park', 'Bani Park', 'बनी पार्क', 'central',
    'Bani Park is close to Jaipur railway station and has many hotels, guest houses and old family bungalows. Travellers and old woodwork bring two different problems.',
    [
      { slug: 'bed-bugs', why: 'Hotels and guest houses near the station see bed bugs arriving in luggage almost every season.' },
      { slug: 'termites', why: 'Old bungalows with wooden ceilings, doors and furniture are at high risk of termite damage.' },
      { slug: 'cockroaches', why: 'Hotel and restaurant kitchens need regular cockroach control.' },
    ],
    'Hotels can ask for a room-by-room bed bug inspection between guests, so only the affected rooms are closed instead of the whole floor.',
    ['civil-lines', 'c-scheme', 'shastri-nagar', 'sodala']),

  a('jhotwara', 'Jhotwara', 'झोटवाड़ा', 'north',
    'Jhotwara in north-west Jaipur is a dense residential area next to an industrial area, with houses, small factories, workshops and godowns close together.',
    [
      { slug: 'rodents', why: 'Godowns, workshops and dense housing give rats food and shelter all year.' },
      { slug: 'cockroaches', why: 'Closely built houses and shared drains let cockroaches move from one home to the next.' },
      { slug: 'termites', why: 'Houses built on open land at the edge of the area are exposed to termites from the soil.' },
    ],
    'Small factories and godowns can start with a rodent programme of numbered bait stations, which also gives a record for buyers and audits.',
    ['murlipura', 'vidhyadhar-nagar', 'khatipura', 'shastri-nagar']),

  a('sodala', 'Sodala', 'सोडाला', 'west',
    'Sodala sits between Ajmer Road and the city centre, with older houses, flats and busy main roads full of shops. Older drainage and mixed buildings keep the usual pests active.',
    [
      { slug: 'cockroaches', why: 'Older drain lines and kitchens in flats give American cockroaches an easy way in.' },
      { slug: 'rodents', why: 'Shops along the main roads and old drains bring rats into nearby homes.' },
      { slug: 'mosquitoes', why: 'Coolers and water tanks on rooftops breed mosquitoes in the monsoon.' },
    ],
    'Put fine mesh on floor drains and bathroom traps; most cockroaches in older flats come up from the drain, not through the door.',
    ['shyam-nagar', 'nirman-nagar', 'bani-park', 'vaishali-nagar']),

  a('pratap-nagar', 'Pratap Nagar', 'प्रताप नगर', 'south',
    'Pratap Nagar in south Jaipur has large housing board sectors, new apartments and plots still being built, close to Sanganer and Tonk Road.',
    [
      { slug: 'termites', why: 'New houses and plots under construction are exposed to termites from the soil if pre-construction treatment was skipped.' },
      { slug: 'mosquitoes', why: 'Empty plots and construction pits hold rain water, and coolers breed mosquitoes in the monsoon.' },
      { slug: 'cockroaches', why: 'Housing board flats with shared drains see cockroaches moving between homes.' },
    ],
    'If you are building on a plot, the cheapest time for termite protection is before the floor is laid; soil treatment then costs far less than drilling the floor later.',
    ['sanganer', 'jagatpura', 'mansarovar', 'tonk-road']),

  a('sanganer', 'Sanganer', 'सांगानेर', 'south',
    'Sanganer is known for hand block printing, textiles and handmade paper, and it is also home to the airport and many residential colonies. Fabric and paper stock need protection from pests.',
    [
      { slug: 'rodents', why: 'Textile and paper godowns attract rats, which damage rolls of cloth and paper stock.' },
      { slug: 'termites', why: 'Termites eat paper, cardboard and wooden racks in godowns and old houses.' },
      { slug: 'cockroaches', why: 'Homes and eateries in the dense old town see steady cockroach problems.' },
    ],
    'Printing and textile units should keep cloth and paper on raised pallets away from walls, and check corners each week for mud tubes and droppings.',
    ['pratap-nagar', 'mansarovar', 'sitapura', 'durgapura']),

  a('tonk-road', 'Tonk Road', 'टोंक रोड', 'south',
    'Tonk Road is one of Jaipur\'s main roads, lined with offices, hospitals, hotels, showrooms and apartment towers on both sides. Commercial sites here usually need a written, regular programme.',
    [
      { slug: 'cockroaches', why: 'Hotel, hospital and office kitchens and pantries need regular cockroach control.' },
      { slug: 'rodents', why: 'Basements, parking levels and cable ducts in big buildings give rats room to nest.' },
      { slug: 'mosquitoes', why: 'Basement sumps and water tanks breed mosquitoes, especially in the monsoon.' },
    ],
    'Offices and hotels can ask for a service report after every visit; it is what auditors and inspectors usually want to see.',
    ['durgapura', 'gopalpura', 'malviya-nagar', 'pratap-nagar']),

  a('ajmer-road', 'Ajmer Road', 'अजमेर रोड', 'west',
    'Ajmer Road runs west out of the city with new townships, apartment projects, colleges, hotels and warehouses along the highway.',
    [
      { slug: 'termites', why: 'New townships are built on open land where termite colonies already live in the soil.' },
      { slug: 'rodents', why: 'Warehouses and open land along the highway bring rats and field mice to buildings nearby.' },
      { slug: 'mosquitoes', why: 'Construction sites and low-lying plots hold standing water after rain.' },
    ],
    'Before you move into a new township flat, ask for a termite inspection of the woodwork; early signs are easy to miss in a freshly painted home.',
    ['nirman-nagar', 'shyam-nagar', 'sodala', 'mansarovar']),

  a('sitapura', 'Sitapura', 'सीतापुरा', 'south',
    'Sitapura has one of Jaipur\'s main industrial areas, with factories, export units, warehouses and the exhibition and convention centre. Industrial sites need pest control that stands up to audits.',
    [
      { slug: 'rodents', why: 'Factories and warehouses with raw material and packed goods attract rats, which damage stock and wiring.' },
      { slug: 'flies', why: 'Food and packaging units need fly control to meet hygiene standards.' },
      { slug: 'pigeons', why: 'Large sheds and roof trusses give pigeons places to roost over production and storage areas.' },
    ],
    'Export units can ask for a pest control plan with site maps, numbered monitoring points and monthly reports, which buyers and auditors ask for.',
    ['sanganer', 'jagatpura', 'pratap-nagar', 'tonk-road']),

  a('walled-city', 'Walled City', 'परकोटा', 'central',
    'The old Walled City has havelis, old houses with wooden doors and balconies, and crowded bazaars where homes, shops and godowns share walls.',
    [
      { slug: 'termites', why: 'Old havelis have wooden doors, jharokhas, beams and furniture that termites eat from the inside.' },
      { slug: 'rodents', why: 'Bazaar godowns, old drains and connected buildings let rats move freely.' },
      { slug: 'pigeons', why: 'Courtyards, ledges and jharokhas give pigeons places to nest and make a mess.' },
    ],
    'For heritage woodwork, ask for treatment that is injected into the wood and frame joints instead of a surface spray, so the old finish is not damaged.',
    ['bani-park', 'c-scheme', 'shastri-nagar', 'amer']),

  a('sikar-road', 'Sikar Road', 'सीकर रोड', 'north',
    'Sikar Road runs north from our Vidhyadhar Nagar office past the Vishwakarma industrial area, with new colonies, warehouses, workshops and hotels along the highway.',
    [
      { slug: 'rodents', why: 'Warehouses and workshops in the industrial area attract rats that spread to nearby colonies.' },
      { slug: 'termites', why: 'New colonies on open land need termite protection from the start.' },
      { slug: 'cockroaches', why: 'Dhabas and hotels along the highway need regular kitchen treatment.' },
    ],
    'Sikar Road starts at our office, so visit slots here are among the earliest we can give; call in the morning to ask for the first free slot.',
    ['vidhyadhar-nagar', 'murlipura', 'jhotwara', 'shastri-nagar']),

  a('murlipura', 'Murlipura', 'मुरलीपुरा', 'north',
    'Murlipura in north Jaipur is a dense residential area near the Vishwakarma industrial area, with many independent houses, small shops and rented rooms.',
    [
      { slug: 'cockroaches', why: 'Closely built houses and shared drains let cockroaches spread from house to house.' },
      { slug: 'rodents', why: 'Nearby workshops and godowns bring rats into homes.' },
      { slug: 'bed-bugs', why: 'Rented rooms with tenants moving in and out pick up bed bugs from used furniture and luggage.' },
    ],
    'If you buy a second-hand bed or sofa, check the seams and joints for small brown spots before bringing it home; it is a common way bed bugs arrive.',
    ['vidhyadhar-nagar', 'sikar-road', 'jhotwara', 'shastri-nagar']),

  a('shastri-nagar', 'Shastri Nagar', 'शास्त्री नगर', 'north',
    'Shastri Nagar is an older residential area in north Jaipur, with family houses, small markets and narrow lanes close to Vidhyadhar Nagar.',
    [
      { slug: 'termites', why: 'Older houses with wooden doors, frames and almirahs are often attacked from the soil.' },
      { slug: 'cockroaches', why: 'Older kitchens and drain lines give cockroaches places to hide and breed.' },
      { slug: 'lizards', why: 'Older houses with gaps around windows and vents see many house lizards in summer.' },
    ],
    'Seal gaps around window frames and exhaust fans; it cuts down lizards and the insects they come to eat.',
    ['vidhyadhar-nagar', 'murlipura', 'bani-park', 'civil-lines']),

  a('civil-lines', 'Civil Lines', 'सिविल लाइन्स', 'central',
    'Civil Lines has large bungalows, government residences and gardens with big old trees. Big grounds and old buildings bring termites, rodents and mosquitoes.',
    [
      { slug: 'termites', why: 'Big trees and lawns support large termite colonies, and old bungalows have a lot of woodwork.' },
      { slug: 'mosquitoes', why: 'Gardens, fountains and water features breed mosquitoes in the monsoon.' },
      { slug: 'rodents', why: 'Large grounds, sheds and garages give rats shelter.' },
    ],
    'Large bungalows do best on an annual plan that covers the garden, the outer walls and the house together, rather than one-off visits.',
    ['c-scheme', 'bani-park', 'sodala', 'shastri-nagar']),

  a('shyam-nagar', 'Shyam Nagar', 'श्याम नगर', 'west',
    'Shyam Nagar in west Jaipur is a residential colony along the metro line, with houses, apartment buildings and markets close to Sodala and Mansarovar.',
    [
      { slug: 'cockroaches', why: 'Apartment buildings with shared shafts and drains let cockroaches move between flats.' },
      { slug: 'termites', why: 'Wooden doors, frames and furniture in houses are exposed to termites from the soil.' },
      { slug: 'mosquitoes', why: 'Rooftop tanks and coolers breed mosquitoes in the monsoon.' },
    ],
    'Apartment societies can book common-area treatment for shafts, basements and stairwells, which stops pests moving back into treated flats.',
    ['sodala', 'nirman-nagar', 'mansarovar', 'vaishali-nagar']),

  a('nirman-nagar', 'Nirman Nagar', 'निर्माण नगर', 'west',
    'Nirman Nagar sits off Ajmer Road in west Jaipur, with independent houses, flats and schools in planned blocks.',
    [
      { slug: 'termites', why: 'Independent houses with wooden doors and fitted cupboards are a common target for termites.' },
      { slug: 'cockroaches', why: 'Kitchens and drains in flats see cockroaches through the year.' },
      { slug: 'ants', why: 'Ants come in from gardens and cracks in floors into kitchens.' },
    ],
    'Schools can book treatment during holidays or on Sundays, so classrooms are aired out before children return.',
    ['shyam-nagar', 'ajmer-road', 'vaishali-nagar', 'sodala']),

  a('khatipura', 'Khatipura', 'खातीपुरा', 'west',
    'Khatipura is a growing area next to Vaishali Nagar, with new houses, apartment buildings and open plots still being developed.',
    [
      { slug: 'termites', why: 'New houses built on open land need termite protection, and old field soil holds termite colonies.' },
      { slug: 'mosquitoes', why: 'Open plots and construction pits hold rain water.' },
      { slug: 'rodents', why: 'Open land and construction material bring rats and mice close to new homes.' },
    ],
    'Clear construction waste and stacked wood from around a new house; it is where termites and rats settle first.',
    ['vaishali-nagar', 'jhotwara', 'nirman-nagar', 'shyam-nagar']),

  a('durgapura', 'Durgapura', 'दुर्गापुरा', 'south',
    'Durgapura in south Jaipur has residential colonies, a railway station, offices and shops along Tonk Road.',
    [
      { slug: 'cockroaches', why: 'Homes and eateries near the main road and railway station see steady cockroach activity.' },
      { slug: 'rodents', why: 'Rail lines, drains and shop stock bring rats into nearby houses.' },
      { slug: 'termites', why: 'Houses with wooden doors and furniture are exposed to termites from the soil.' },
    ],
    'If rats keep coming back, ask for the entry points to be found and blocked; bait alone does not stop new rats coming in.',
    ['tonk-road', 'malviya-nagar', 'gopalpura', 'jagatpura']),

  a('gopalpura', 'Gopalpura', 'गोपालपुरा', 'south',
    'Gopalpura and the area along Gopalpura bypass are full of coaching centres, student hostels, PGs and tiffin services, beside older residential colonies.',
    [
      { slug: 'bed-bugs', why: 'Hostels and PGs with students arriving from many cities pick up bed bugs in bags and mattresses.' },
      { slug: 'cockroaches', why: 'Tiffin kitchens, mess kitchens and food stalls keep cockroaches active all year.' },
      { slug: 'rodents', why: 'Food waste and crowded buildings bring rats into hostels and homes.' },
    ],
    'Students can carry a bed bug problem home at the end of term; wash bedding in hot water and check the bag seams before leaving the hostel.',
    ['mansarovar', 'tonk-road', 'durgapura', 'malviya-nagar']),

  a('adarsh-nagar', 'Adarsh Nagar', 'आदर्श नगर', 'central',
    'Adarsh Nagar is a dense, older residential area next to Raja Park, with family houses, small shops and narrow lanes.',
    [
      { slug: 'cockroaches', why: 'Older houses with shared walls and drains let cockroaches spread between homes.' },
      { slug: 'termites', why: 'Wooden doors, frames and almirahs in older houses are often attacked from the soil.' },
      { slug: 'rodents', why: 'Shops and old drains in the lanes bring rats into houses.' },
    ],
    'In joined houses, ask your neighbours to book on the same day; pests move back from an untreated house next door.',
    ['raja-park', 'jawahar-nagar', 'c-scheme', 'malviya-nagar']),

  a('jawahar-nagar', 'Jawahar Nagar', 'जवाहर नगर', 'east',
    'Jawahar Nagar in east Jaipur is an established residential area in planned sectors, with family houses, schools and markets.',
    [
      { slug: 'termites', why: 'Established houses with wooden doors, frames and furniture are a common target for termites.' },
      { slug: 'mosquitoes', why: 'Parks, coolers and water tanks breed mosquitoes in the monsoon.' },
      { slug: 'ants', why: 'Ants come into kitchens from gardens and cracks in older floors.' },
    ],
    'Check the bottom of wooden door frames every few months; termites usually start there, hidden behind the paint.',
    ['raja-park', 'adarsh-nagar', 'malviya-nagar', 'c-scheme']),

  a('amer', 'Amer', 'आमेर', 'north',
    'Amer, around the fort and the hills north of the city, has heritage houses, hotels, restaurants and homes close to open hill land.',
    [
      { slug: 'termites', why: 'Heritage houses and hotels have old woodwork, and the hill soil holds termite colonies.' },
      { slug: 'rodents', why: 'Open hill land and restaurants bring rats and mice into buildings.' },
      { slug: 'pigeons', why: 'Old buildings, ledges and courtyards give pigeons places to roost.' },
    ],
    'Hotels and restaurants near the fort can ask for treatment outside visiting hours, so guests are not disturbed.',
    ['walled-city', 'vidhyadhar-nagar', 'jhotwara', 'civil-lines']),
];

export const getJaipurArea = (slug) => JAIPUR_AREAS.find((x) => x.slug === slug);
export const jaipurAreaPath = (slug) => `/pest-control/jaipur/${slug}`;
/** Area name (as written on the Jaipur city page) → its page, for linking the "Areas we cover" list. */
export const jaipurAreaByName = Object.fromEntries(JAIPUR_AREAS.map((x) => [x.name, jaipurAreaPath(x.slug)]));

const inr = (n) => `₹${n.toLocaleString('en-IN')}`;
const PEST_WORDS = {
  termites: 'termite (deemak)', cockroaches: 'cockroach', rodents: 'rat and mouse', 'bed-bugs': 'bed bug (khatmal)',
  mosquitoes: 'mosquito', ants: 'ant', flies: 'fly', lizards: 'lizard', pigeons: 'pigeon',
};

/** Questions shown on each colony page; the same list feeds the FAQ structured data. */
export const areaFaqs = (area, RATES, rate, hours) => {
  const cockroach = rate('cockroach')?.tiers;
  const bedbug = rate('bedbug')?.tiers;
  const [first, second] = area.pests;
  const faqs = [
    { q: `How much does pest control cost in ${area.name}, Jaipur?`,
      a: `General home pest control in ${area.name} is ${inr(RATES.home['1BHK'])} for a 1BHK, ${inr(RATES.home['2BHK'])} for a 2BHK and ${inr(RATES.home['3BHK'])} for a 3BHK.${cockroach ? ` Cockroach control alone starts at ${inr(cockroach['1BHK'])} for a 1BHK.` : ''} Anti-termite treatment for an existing building is ₹${RATES.termitePost.min}–${RATES.termitePost.max} per sq.ft. Prices exclude GST, which is charged separately, and the final price is confirmed after inspection.` },
    { q: `How soon can a technician come to ${area.name}?`,
      a: area.slug === 'vidhyadhar-nagar'
        ? `Our office is in ${area.name}, so visits here are the quickest. Book online, call or WhatsApp us and we confirm a date and time slot. We are ${hours}.`
        : `Teams leave from our Vidhyadhar Nagar office. Book online, call or WhatsApp us and we confirm a date and time slot for ${area.name} when you book. We are ${hours}.` },
    { q: `Do you treat ${PEST_WORDS[first.slug] || first.slug} problems in ${area.name}?`,
      a: `Yes. ${first.why} We inspect first, explain what we found and treat the places where they live, not just where you see them.` },
    { q: `Is ${PEST_WORDS[second.slug] || second.slug} control in ${area.name} safe for children and pets?`,
      a: 'Yes, when the instructions are followed. Tell us about children, pets, elderly people or anyone with asthma when you book, and you get a Safe Home plan with what to do before the visit and when it is safe to go back into treated rooms.' },
    { q: `Do you give a warranty in ${area.name}?`,
      a: `Yes. ${WARRANTY_SUMMARY} You can see the days left and ask for a free re-treatment from your PestKill account.` },
  ];
  if (area.pests.some((p) => p.slug === 'bed-bugs') && bedbug) {
    faqs.splice(3, 0, { q: `How much is bed bug treatment in ${area.name}?`,
      a: `Bed bug treatment is ${inr(bedbug['1BHK'])} for a 1BHK, ${inr(bedbug['2BHK'])} for a 2BHK and ${inr(bedbug['3BHK'])} for a 3BHK, plus GST. Hostels and PGs get a quotation after inspection.` });
  }
  return [...(areaExtras(area.slug)?.faqs || []), ...faqs];
};
