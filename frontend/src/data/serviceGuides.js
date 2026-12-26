/* ------------------------------------------------------------------
   Service guides: the prices, facts and questions shown on every service
   page (components/ServiceGuide.jsx) and used for its FAQ structured data
   (seo/meta.js). Questions are the ones customers really type, in English,
   Hindi and Hinglish.
   Prices always come from data/pricing.js. Nothing here is a claim about
   results, clients or certificates we do not hold.
------------------------------------------------------------------- */
import { RATES, RESIDENTIAL, residentialRate, commercialRate, commercialLabel, SPECIALISED, specialisedLabel, AMC, inr, rangeLabel, GST_NOTE } from './pricing.js';

const tiers = (key) => residentialRate(key).tiers;
const bhk = (key) => { const t = tiers(key); return `${inr(t['1BHK'])} for a 1BHK, ${inr(t['2BHK'])} for a 2BHK and ${inr(t['3BHK'])} for a 3BHK`; };
const bhkHi = (key) => { const t = tiers(key); return `1BHK ${inr(t['1BHK'])}, 2BHK ${inr(t['2BHK'])}, 3BHK ${inr(t['3BHK'])}`; };
const special = (key) => SPECIALISED.find((s) => s.key === key);
const amcFrom = inr(Math.min(...AMC.filter((a) => a.price).map((a) => a.price)));
const sqft = (r) => `${rangeLabel(r)} per sq.ft.`;
const total = (r, area) => `${inr(r.min * area)}–${inr(r.max * area)}`;
const perSqm = (r) => `₹${Math.round(r.min * 10.764)}–${Math.round(r.max * 10.764)} per sq.m.`;
const PHONE = '63753 38302';
const REVISIT = 'If the treated pest comes back within the period on your invoice, up to 3 months, the re-visit is free.';
const homeRow = (key) => { const t = tiers(key); return [residentialRate(key).name, inr(t['1BHK']), inr(t['2BHK']), inr(t['3BHK'])]; };
const net = special('bird-net');
const bee = special('bee-hive');
const wood = special('wood-borer');

// "per sq.ft." at the end of a sentence would leave two full stops.
export const tidy = (v) => (typeof v === 'string' ? v.replace(/\.\.(?!\.)/g, '.') : Array.isArray(v) ? v.map(tidy) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tidy(x)])) : v);

export const SERVICE_GUIDES = tidy({
  'termite-control': {
    name: 'Termite treatment', book: 'termite-control',
    glance: [
      ['Finished building', sqft(RATES.termitePost)], ['Before construction', sqft(RATES.termitePre)], ['Porous pipe system', sqft(RATES.porousPipe)],
      ['Time on site', '1 to 3 days, by area'], ['Warranty', '3 years, in writing'],
    ],
    sections: [
      { h: 'Termite treatment cost by house size', p: ['Anti-termite work is priced on the built-up or plinth area. This is what the published rate comes to:'],
        table: { head: ['Area', 'Finished building', 'Before construction', 'Porous pipe'], rows: [500, 1000, 1500, 2000].map((a) => [`${a.toLocaleString('en-IN')} sq.ft.`, total(RATES.termitePost, a), total(RATES.termitePre, a), total(RATES.porousPipe, a)]) },
        note: `In square metres: finished building ${perSqm(RATES.termitePost)}, before construction ${perSqm(RATES.termitePre)} ${GST_NOTE}` },
      { h: 'How the treatment is done in a finished house', list: [
        'We inspect doors, frames, wardrobes, bathrooms and outer walls, and mark the live mud tubes.',
        'Small holes are drilled along the joint of floor and wall, about 30 cm apart, the spacing given in IS 6313 (Part 3).',
        'Each hole is filled with termiticide mixed at the label rate, so the soil below becomes a barrier.',
        'Affected wood is treated separately by injection or brushing.',
        'Holes are sealed, and you get a written report with the product used.',
      ] },
      { h: 'Which type of anti-termite treatment do you need?', table: { head: ['Your building', 'Treatment', 'Rate'], rows: [
        ['Foundation or plinth stage', 'Soil treatment before the floor is laid', sqft(RATES.termitePre)],
        ['New house, and you want refills later', 'Porous pipe system under the floor', sqft(RATES.porousPipe)],
        ['Ready house, flat, shop or office', 'Drill-and-fill treatment', sqft(RATES.termitePost)],
        ['Furniture or doors with powder, not mud', 'Wood borer treatment', specialisedLabel(wood)],
      ] } },
    ],
    faqs: [
      { q: 'What is the cost of termite treatment in Jaipur?', a: `Termite treatment in a finished building is ${sqft(RATES.termitePost)}, so a 1,000 sq.ft. house comes to ${total(RATES.termitePost, 1000)} plus GST. Pre-construction treatment is ${sqft(RATES.termitePre)} and the porous pipe system ${sqft(RATES.porousPipe)}. The final price is confirmed after a free inspection.` },
      { q: 'How long does termite treatment take?', a: 'A finished building takes 1 to 3 days, depending on the area. Pre-construction treatment is done in stages while the foundation and plinth are being built.' },
      { q: 'Can termites come back after treatment?', a: 'They can, because the colony lives in the soil outside the building. A good treatment puts a barrier between the soil and your house. Ours carries a 3-year warranty: if termites come back in that time, we inspect and re-treat.' },
      { q: 'What kills termites immediately?', a: 'A spray kills the termites it touches, but the colony in the soil survives and comes up somewhere else. That is why the soil around and below the walls has to be treated, not only the wood you can see.' },
      { q: 'Which chemical is used for anti-termite treatment?', a: 'Common soil termiticides are Imidacloprid 30.5% SC, Fipronil 2.92% EC, Bifenthrin 2.5% EC and Chlorpyrifos 20% EC. We choose by site and soil, and write the product name on your report.' },
      { q: 'Is anti-termite treatment done as per an IS code?', a: 'The Indian Standard is IS 6313: Part 1 covers construction measures, Part 2 treatment before construction and Part 3 treatment of existing buildings. It gives the volume of mixed chemical per square metre and the spacing of holes. Our guide on the blog explains the figures.' },
      { q: 'Is termite treatment safe for children and pets?', a: 'Yes, when the instructions are followed. We tell you which rooms to stay out of and for how long, based on the product label. Tell us about children, pets or anyone with asthma when you book.' },
      { q: 'What causes termites in a house?', a: 'Damp walls, wood touching soil, cracks at floor level, and cardboard or old wood stored against a wall. Fixing leaks and keeping furniture a little away from walls makes the treatment last better.' },
      { q: 'Deemak kaise hataye, aur deemak marne ki dawa kaun si hai?', a: 'Pehle deemak ka rasta dhoondhein: deewar par mitti ki nali, darwaze ki chaukhat, almari ke peeche. Sirf nali tod dene ya spray karne se colony nahi marti, kyunki woh zameen mein hoti hai. Pakka tareeka hai deewar aur farsh ke jod par drill karke mitti mein dawa bharna. PestKill mein iska rate ₹7–9 per sq.ft. hai aur 3 saal ki warranty milti hai. Mitti ke liye Imidacloprid, Fipronil ya Bifenthrin wali dawa lagti hai, jo licence wale operator hi lagate hain.' },
      { q: 'दीमक का इलाज कितने में होता है?', a: `बने हुए घर में दीमक का इलाज ₹${RATES.termitePost.min}–${RATES.termitePost.max} प्रति वर्ग फुट है (GST अलग)। नए मकान में नींव के समय ₹${RATES.termitePre.min}–${RATES.termitePre.max} प्रति वर्ग फुट। निरीक्षण जयपुर में मुफ़्त है और 3 साल की वारंटी लिखित में मिलती है।` },
      { q: 'What is the meaning of anti-termite treatment in Hindi?', a: 'Anti-termite treatment ko Hindi mein दीमक रोधी उपचार kehte hain: ghar ki mitti, neev aur lakdi mein dawa dalna, taaki deemak andar na aa sake.' },
    ],
    links: [['Porous pipe anti-termite system', '/services/anti-termite-piping'], ['Anti-termite treatment as per IS 6313', '/blog/anti-termite-treatment-is-code-guide'], ['दीमक मारने की दवा', '/blog/deemak-marne-ki-dawa'], ['Deemak ka ilaaj: poori guide', '/blog/termite-treatment-jaipur-guide'], ['Termite chemicals and prices', '/shop/pest/termite'], ['Wood borer treatment', '/wood-borer-treatment']],
  },

  'anti-termite-piping': {
    name: 'Anti-termite pipe system', book: 'anti-termite-piping',
    glance: [['Price', sqft(RATES.porousPipe)], ['When', 'After plinth filling, before flooring'], ['Refill', 'From wall boxes, no drilling'], ['Warranty', '3 years, in writing']],
    sections: [
      { h: 'Anti-termite pipe price by plot size', table: { head: ['Ground floor area', 'Pipe system'], rows: [800, 1000, 1500, 2500].map((a) => [`${a.toLocaleString('en-IN')} sq.ft.`, total(RATES.porousPipe, a)]) }, note: `${GST_NOTE} The pipe layout is planned from your drawing, and the quotation is given after we see it.` },
    ],
    faqs: [
      { q: 'What is an anti-termite pipe reticulation system?', a: 'It is a network of porous pipes laid under the floor of a new building and joined to refill boxes on the wall. Termiticide is pumped in from the boxes and seeps out evenly into the soil. When the barrier needs renewing, the pipes are filled again without breaking the floor.' },
      { q: 'What is the price of anti-termite pipe installation?', a: `${sqft(RATES.porousPipe)} plus GST, on the area covered. A 1,000 sq.ft. ground floor comes to ${total(RATES.porousPipe, 1000)}. Ordinary soil treatment without pipes is ${sqft(RATES.termitePre)}.` },
      { q: 'Deemak wali pipe kab lagti hai?', a: 'Jab plinth ki mitti bhar jaye aur farsh ya PCC dalna baaki ho. Farsh ban jane ke baad pipe lagana tabhi possible hai jab poora farsh hataya ja raha ho. Isliye neev ke time hi humein call karein.' },
      { q: 'Do you install anti-termite pipe near me?', a: 'Our teams work from Vidhyadhar Nagar, Jaipur, and travel across India for pipe work. Send us your drawing or site location on WhatsApp and we confirm a date.' },
    ],
    links: [['All termite treatments', '/termite-control'], ['Anti-termite treatment as per IS 6313', '/blog/anti-termite-treatment-is-code-guide'], ['Pest control for builders', '/business/builders'], ['Termite chemicals', '/shop/pest/termite']],
  },

  'cockroach-control': {
    name: 'Cockroach control', book: 'cockroach-control',
    glance: [['1 BHK', inr(tiers('cockroach')['1BHK'])], ['2 BHK', inr(tiers('cockroach')['2BHK'])], ['3 BHK', inr(tiers('cockroach')['3BHK'])], ['Time on site', '1 to 2 hours'], ['Warranty', 'Free re-visit, up to 3 months']],
    sections: [
      { h: 'Gel or spray: which one does your home need?', table: { head: ['', 'Gel treatment', 'Spray treatment'], rows: [
        ['Best for', 'Kitchen cabinets, fridge, hinges, drawers', 'Drains, bathrooms, store rooms, outside walls'],
        ['Smell', 'None', 'Light, clears with airing'],
        ['Do you empty the kitchen?', 'No', 'Cover or move food and utensils'],
        ['How it works', 'Cockroaches eat it and carry it to others', 'Kills on contact with the treated surface'],
      ] }, note: 'Most homes need both: gel in the kitchen and spray at the drains. Do not wash or spray over the gel dots, or the cockroaches stop eating them.' },
      { h: 'Before and after the visit', list: ['Clear the space under the sink and tell us about pets or anyone with asthma.', 'Clean grease from the stove and slab, because the gel has to be the tastiest thing in the room.', 'You will see some dead or slow cockroaches for a few days. That is the bait working.', 'Leave the gel dots where they are, and mop around the treated edges, not over them.'] },
    ],
    faqs: [
      { q: 'What is the price of cockroach pest control in Jaipur?', a: `Cockroach control is ${bhk('cockroach')}, plus GST. Restaurants and offices are ${commercialLabel(commercialRate('cockroach'))}. The price includes gel and spray, with a follow-up visit.` },
      { q: 'How do I get rid of cockroaches for good?', a: 'Treat where they live, then take away their food and water. That means gel inside cabinets and hinges, treatment of drains, sealed gaps around pipes and a dry sink at night. In flats, cockroaches also come from shared drains, so neighbours should be treated together where possible.' },
      { q: 'What kills cockroaches immediately?', a: 'A contact spray kills the ones it touches, but the nest behind the cabinets survives and eggs hatch later. Gel bait is slower, over a few days, and reaches the ones you never see.' },
      { q: 'Can Dettol kill cockroaches?', a: 'Dettol is a disinfectant, not an insecticide. It cleans the surface and removes smell and germs, but it does not treat an infestation. Never mix cleaning liquids together to make a stronger one, as this can release harmful gas.' },
      { q: 'How long does cockroach treatment take?', a: 'About 1 to 2 hours for a home. For gel you can stay at home. For spray, keep children and pets out of the treated rooms until they are dry and aired.' },
      { q: 'Is cockroach treatment safe for pets?', a: 'Gel is placed inside cracks and hinges where pets and children cannot reach. Tell us about pets when you book, and move fish tanks and bird cages out of rooms that will be sprayed.' },
      { q: 'How do cockroaches get into a clean home?', a: 'Through drains, gaps around pipes, shared ducts, grocery cartons and second-hand appliances. A clean home gives them less to eat, but it does not keep them out.' },
      { q: 'Which chemical is used for cockroach pest control?', a: 'Gels with Fipronil 0.05% or Imidacloprid 2.15%, and sprays such as Alphacypermethrin or Beta-cyfluthrin for drains and cracks. The product used is written on your service report.' },
      { q: 'Cockroach marne ka sabse achha tarika kya hai?', a: `Kitchen mein gel, naali aur bathroom mein spray, aur raat ko sink sookha rakhna. Teeno saath karne se hi farak padta hai. PestKill Jaipur mein rate: ${bhkHi('cockroach')} (GST alag).` },
    ],
    links: [['Cockroach marne ka tarika', '/blog/cockroach-marne-ka-tarika'], ['Gel ya spray?', '/blog/cockroach-control-gel-vs-spray'], ['Maxforce gel: use and price', '/blog/maxforce-gel-use-price'], ['Cockroach gel and spray prices', '/shop/pest/cockroach'], ['Restaurant pest control', '/commercial-pest-control-jaipur/restaurants-cafes'], ['German cockroach guide', '/knowledge/german-cockroach']],
  },

  'bed-bugs': {
    name: 'Bed bug treatment', book: 'bed-bugs',
    glance: [['1 BHK', inr(tiers('bedbug')['1BHK'])], ['2 BHK', inr(tiers('bedbug')['2BHK'])], ['3 BHK', inr(tiers('bedbug')['3BHK'])], ['Visits', 'Two, about 15 days apart'], ['Warranty', 'Free re-visit, up to 3 months']],
    sections: [
      { h: 'How to prepare for bed bug treatment', list: ['Wash sheets, covers and curtains in hot water and dry them in strong sun.', 'Seal clean clothes in bags. Do not carry bedding to another room, as this spreads the bugs.', 'Empty the bed box and side tables, and pull the bed away from the wall.', 'Tell us about babies, pets, asthma or pregnancy in the home before the visit.', 'Keep the treated rooms closed for the time we tell you, then air them well.'] },
      { h: 'Hostels, PGs and hotels', p: ['One untreated room brings bed bugs back to the rest. We treat every room on the floor together, then return after about two weeks. These jobs are quoted after inspection, and a Standard or Premium AMC includes bed bugs for the year.'] },
    ],
    faqs: [
      { q: 'What does a bed bug treatment cost in Jaipur?', a: `Bed bug treatment is ${bhk('bedbug')}, plus GST, for both visits. Hostels, PGs and hotels get a quotation after inspection.` },
      { q: 'What kills bed bugs 100 percent?', a: 'No single spray does. Eggs survive most sprays, which is why we plan two visits: the first for adults and young bugs, the second about 15 days later for those that have hatched since.' },
      { q: 'How long does bed bug treatment take?', a: 'About 2 to 3 hours for each visit, depending on the number of rooms. We tell you how long to keep the rooms closed.' },
      { q: 'Do I need to throw away my mattress?', a: 'Usually not. We treat the seams and joints. Only a badly infested mattress may need to go, and then it should be wrapped before it is carried out.' },
      { q: 'Can bed bugs survive in an AC room?', a: 'Yes. A cool room slows them down but does not kill them, and they can live for months without feeding. AC is not a treatment.' },
      { q: 'Do home remedies work on bed bugs?', a: 'Hot washing, strong sun and vacuuming the seams reduce the number and are worth doing. They do not reach bugs inside the bed frame, sockets and wall cracks. Kerosene and similar liquids are a fire risk and should never be used on a bed.' },
      { q: 'Can I see bed bugs with my eyes?', a: 'Yes. Adults are about 5 mm, flat and reddish-brown. By day look in mattress seams, bed joints and behind the headboard.' },
      { q: 'Khatmal ke katne se kya hota hai?', a: 'Laal, khujli wale nishaan, aksar ek line mein. US health agency CDC ke mutabik khatmal se bimari phailne ka saboot nahi hai, lekin khujane se skin infection ho sakta hai. Zyada soojan, allergy ya bukhar ho to doctor ko dikhayein.' },
      { q: 'Khatmal kaise bhagaye?', a: `Chadar garam paani mein dhoyein, gadde ki silaai vacuum karein aur dhoop dikhayein. Bed ke jod aur deewar ki daraar mein professional spray karwayein, aur 15 din baad doosri visit zaroor lein. Jaipur mein rate: ${bhkHi('bedbug')} (GST alag).` },
    ],
    links: [['Khatmal marne ki dawa', '/blog/khatmal-marne-ki-dawa'], ['Khatmal ka pakka ilaaj', '/blog/bed-bug-treatment-hostel-pg-home'], ['Hotel pest control', '/commercial-pest-control-jaipur/hotels'], ['Bed bug chemicals', '/shop/pest/bedbug'], ['How to spot bed bugs', '/pests/bed-bugs']],
  },

  'rodent-control': {
    name: 'Rat and rodent control', book: 'rodent-control',
    glance: [['1 BHK', inr(tiers('rodent')['1BHK'])], ['2 BHK', inr(tiers('rodent')['2BHK'])], ['3 BHK', inr(tiers('rodent')['3BHK'])], ['Shops, godowns', `${commercialLabel(commercialRate('rodent'))}`], ['Warranty', 'Free re-visit, up to 3 months']],
    sections: [
      { h: 'Where rats enter a Jaipur home', list: ['Gaps under doors and shutters', 'Holes around AC, water and drain pipes', 'Broken drain covers and bathroom outlets', 'Trees and cables that touch the roof', 'False ceilings and cable shafts shared with the next flat'], note: 'A mouse can pass through a gap of about 6 mm. Closing these gaps matters as much as catching the rats inside.' },
      { h: 'Trap, glue board or bait?', table: { head: ['Method', 'Best place', 'Good to know'], rows: [
        ['Snap or cage trap', 'Kitchens and homes', 'You find and remove the rat, so there is no smell later'],
        ['Glue board', 'Behind appliances, false ceilings', 'Check it every day'],
        ['Bait in a locked station', 'Godowns, shops, outer walls', 'Kept away from children, pets and food'],
      ] } },
    ],
    faqs: [
      { q: 'What is the price of rat control in Jaipur?', a: `Rodent control for homes is ${bhk('rodent')}, plus GST. For shops, restaurants and godowns it is ${commercialLabel(commercialRate('rodent'))}, after a free site survey.` },
      { q: 'How long does rodent control take?', a: 'The first visit takes about 1 to 3 hours. Clearing an infestation usually takes 1 to 2 weeks, because rats are careful about new objects and need time to use traps or bait.' },
      { q: 'Are rat baits safe for children and pets?', a: 'Only inside a locked, tamper-resistant station. In homes with children or pets we prefer traps and closing the gaps. If a child or pet ever eats bait, go to a doctor or vet at once and take the pack with you.' },
      { q: 'Do you give a warranty on rodent control?', a: `${REVISIT} The terms depend on the gaps being closed, and are written on your invoice.` },
      { q: 'Do you do rodent control for restaurants?', a: 'Yes. We use numbered stations at doors, stores and drains, keep a map of them, and give a report after each visit that you can show at an FSSAI inspection.' },
      { q: 'Chuha ko ghar se kaise bhagaye?', a: `Pehle raste band karein: darwaze ke neeche ka gap, pipe ke aas-paas ke chhed, naali ki jaali. Khana band dabbe mein rakhein. Phir pinjra ya glue board deewar ke saath lagayein, kyunki chuha deewar ke saath chalta hai. Professional service: ${bhkHi('rodent')} (GST alag).` },
      { q: 'Chuha ke katne se kya hota hai?', a: 'Zakhm ko turant saaf paani aur sabun se achhi tarah dhoyein aur usi din doctor ko dikhayein. Infection, rat-bite fever aur tetanus ka khatra ho sakta hai, aur tetanus ya kisi aur injection ki zaroorat doctor batate hain.' },
    ],
    links: [['Chuha bhagane ka upay', '/blog/chuha-bhagane-ka-upay'], ['Godown pest control', '/commercial-pest-control-jaipur/warehouses-godowns'], ['Rat bait prices', '/shop/pest/rodent'], ['How to spot rodents', '/pests/rodents']],
  },

  'mosquito-control': {
    name: 'Mosquito control', book: 'mosquito-control',
    glance: [['1 BHK', inr(tiers('mosquito')['1BHK'])], ['2 BHK', inr(tiers('mosquito')['2BHK'])], ['3 BHK', inr(tiers('mosquito')['3BHK'])], ['Fogging, open areas', commercialLabel(commercialRate('mosquito'))]],
    sections: [
      { h: 'Fogging, spray or larvicide?', table: { head: ['Method', 'What it does', 'Where'], rows: [
        ['Fogging (thermal or ULV)', 'Knocks down flying mosquitoes', 'Societies, lawns, event grounds, factories'],
        ['Residual spray', 'Kills mosquitoes that rest on treated walls', 'Rooms, stairs, parking'],
        ['Larvicide', 'Stops larvae in water from becoming adults', 'Drains, sumps, fountains, pits'],
      ] }, note: 'Fogging alone gives short relief, because new mosquitoes hatch every week. Water has to be treated too.' },
    ],
    faqs: [
      { q: 'What is the cost of mosquito fogging in Jaipur?', a: `Mosquito fogging is ${commercialLabel(commercialRate('mosquito'))}, plus GST. Treatment inside a home is ${bhk('mosquito')}.` },
      { q: 'Do you do mosquito fogging for societies and events?', a: 'Yes, for housing societies, schools, factories, farmhouses and event grounds. Evening is the usual time. Tell us the area and date, and we confirm a slot.' },
      { q: 'How long does fogging last?', a: 'Fogging kills the mosquitoes flying at that time and has little lasting effect. For longer relief we combine it with larvicide in standing water and residual spray on walls, and repeat it through the monsoon.' },
      { q: 'Is fogging safe for people?', a: 'Stay indoors with windows closed while it is being done, cover food and water, and come out after the fog clears. People with asthma should stay away from the area.' },
      { q: 'Ghar mein machhar kaise kam karein?', a: 'Hafte mein ek baar cooler, gamle ki plate, tanki aur chhat ka ruka paani khaali karein. Khidki par jaali lagayein. Uske baad deewar par residual spray aur naali mein larvicide karwayein.' },
    ],
    links: [['Fogging chemicals', '/shop/pest/mosquito'], ['How to spot mosquitoes', '/pests/mosquitoes'], ['Dengue mosquito guide', '/knowledge/aedes-mosquito'], ['Office pest control', '/commercial-pest-control-jaipur/offices-showrooms']],
  },

  'bird-control': {
    name: 'Pigeon net and bird netting', book: 'bird-control',
    glance: [['Pigeon net', specialisedLabel(net)], ['Bird spikes', specialisedLabel(special('bird-spike'))], ['Site visit', 'Free']],
    sections: [
      { h: 'Pigeon net price for a balcony', p: ['The net is priced on the opening it covers, width × height. Fixing is part of the rate.'],
        table: { head: ['Opening', 'Area', 'Net price'], rows: [[8, 7], [10, 8], [15, 9], [20, 10]].map(([w, h]) => [`${w} × ${h} ft`, `${w * h} sq.ft.`, total(net, w * h)]) },
        note: `${GST_NOTE} High floors, ducts and very small openings are quoted after a site visit.` },
      { h: 'How we install a pigeon net', list: ['We measure the opening and look for nests. A nest with eggs or chicks should be left until the young have flown.', 'Old droppings should be wetted before they are cleaned, because the dry dust is harmful to breathe.', 'Hooks are fixed around the opening and the net is pulled tight, so birds cannot push in.', 'We check the corners and AC pipes for gaps before we leave.'] },
      { h: 'Net or spikes?', p: ['Choose a net for balconies, ducts, shafts and open windows. Choose spikes for narrow ledges, sign boards, AC units and parapets where birds only sit.'] },
    ],
    faqs: [
      { q: 'What is the price of a pigeon net in Jaipur?', a: `Bird net installation is ${specialisedLabel(net)}, plus GST. A 10 × 8 ft balcony comes to about ${total(net, 80)}. Bird spikes are ${specialisedLabel(special('bird-spike'))}.` },
      { q: 'Do you install pigeon nets in Mansarovar and other colonies?', a: 'Yes, in Mansarovar, Vaishali Nagar, Malviya Nagar, Jagatpura, Vidhyadhar Nagar and every other part of Jaipur. Send a photo of the balcony with its width and height on WhatsApp for a quick estimate.' },
      { q: 'What is the contact number for pigeon net service?', a: `Call or WhatsApp PestKill on ${PHONE}. We are open 24 hours, all 7 days.` },
      { q: 'Will the net spoil the view or stop air?', a: 'The mesh is open, so air and light come through. From a few steps back a tight net is hard to notice.' },
      { q: 'Does netting hurt the birds?', a: 'No. It only blocks the space. We do not poison or trap pigeons.' },
      { q: 'Kabootar jaali lagane ka kharcha kitna hai?', a: `Kabootar jaali ${rangeLabel(net)} per sq.ft. (GST alag). 10 × 8 ft ki balcony ka kharcha lagbhag ${total(net, 80)}. Naap aur photo WhatsApp karein.` },
    ],
    links: [['Pigeon guide', '/knowledge/pigeon'], ['How pigeons damage buildings', '/pests/pigeons'], ['Hotel bird netting', '/commercial-pest-control-jaipur/hotels'], ['Pest control in Mansarovar', '/pest-control/jaipur/mansarovar']],
  },

  'honey-bee-removal': {
    name: 'Honey bee and hive removal', book: 'honey-bee-removal',
    glance: [['Price', specialisedLabel(bee)], ['Depends on', 'Size, height and access'], ['Site visit', 'Free']],
    sections: [
      { h: 'What to do until we come', list: ['Keep everyone, and pets, well away from the hive and close nearby windows.', 'Do not throw stones, burn paper or spray it. A disturbed colony attacks together.', 'Switch off bright lights near the hive in the evening.', 'If bees attack, cover your face and go indoors. Do not jump into water.', 'Someone with many stings, swelling of the face or trouble breathing needs a hospital at once.'] },
    ],
    faqs: [
      { q: 'What is the cost of honey bee removal in Jaipur?', a: `Bee hive removal is ${specialisedLabel(bee)}, plus GST. A small hive on a low balcony is at the lower end; a large hive on a high wall that needs special access costs more.` },
      { q: 'Can I remove a bee hive myself?', a: 'Please do not. Big hives on buildings are usually rock bees, which defend the hive in large numbers. The work needs protective clothing, the right time of day and a clear area below.' },
      { q: 'Will the bees come back to the same place?', a: 'They can, because the smell of old wax attracts new swarms. After removal the wax marks should be cleaned, and open ducts or corners covered with mesh.' },
      { q: 'Do you kill the bees?', a: 'We look at the site first and tell you what is possible. Bees are useful insects, so where the hive can be moved away or left alone safely, we say so.' },
      { q: 'Madhumakkhi ka chhatta kaise hatwaye?', a: `Khud na chhedein. ${PHONE} par call ya WhatsApp karein aur chhatte ki photo bhejein. Rate ${rangeLabel(bee)} per chhatta hai (GST alag), size aur oonchai ke hisaab se.` },
    ],
    links: [['Full rate list', '/pricing#specialised'], ['Bird netting', '/services/bird-control'], ['Pest control in Jaipur', '/pest-control/jaipur']],
  },

  fumigation: {
    name: 'Fumigation', book: 'fumigation',
    glance: [['Price', 'After a site inspection'], ['For', 'Grain, godowns, containers, stock'], ['Document', 'Certificate for each job']],
    sections: [
      { h: 'Fumigation is not the same as spray or fogging', p: ['Fumigation fills a sealed space with gas that reaches insects inside sacks, grain and wood. A spray stays on the surface, and fogging only kills flying insects. People often say "fumigation" when they need general pest control, so tell us the problem and we suggest the right one.'] },
      { h: 'Steps of a fumigation job', list: ['Site survey: volume, stock, sealing and people nearby', 'Stock covered or room sealed, and warning signs put up', 'Fumigant applied for the exposure time on its label', 'Space opened and aired, and checked before anyone goes in', 'Certificate with date, place, product and exposure time'] },
    ],
    faqs: [
      { q: 'What does fumigation cost in Jaipur?', a: 'It depends on the volume, the stock and how well the space can be sealed, so the price is given after a site inspection. Inspection in Jaipur is free.' },
      { q: 'Can a home be fumigated?', a: 'Gas fumigation is for godowns, containers and stock, not for homes where people live. For homes we use gel, spray or drill-and-fill, which are safer and work better for household pests.' },
      { q: 'Who can do fumigation in India?', a: 'Fumigant gases are restricted, and only trained, authorised operators may use them. Never buy fumigant tablets for home use: the gas has killed people sleeping in the next room.' },
      { q: 'Do you give a fumigation certificate?', a: 'Yes, a certificate is given for each fumigation job. If your buyer or port needs a special format, tell us before the work so we can confirm it.' },
    ],
    links: [['Godown pest control', '/commercial-pest-control-jaipur/warehouses-godowns'], ['Factory pest control', '/commercial-pest-control-jaipur/factories-industrial'], ['Warehouse SOP and checklist', '/blog/warehouse-pest-control-sop-checklist']],
  },

  'wood-borer': {
    name: 'Wood borer treatment', book: null, areas: true,
    glance: [['Price', specialisedLabel(wood)], ['For', 'Doors, frames, beams, furniture'], ['Not for', 'Mud tubes: those are termites']],
    sections: [
      { h: 'How wood borer treatment is done', list: ['We tap and check the wood, and find fresh holes by the powder below them.', 'Dust and loose wood are removed, so the chemical can go in.', 'Chemical is injected into the holes and brushed on open surfaces, as the label directs.', 'Holes are filled with wax or putty. New powder later shows that a spot is still active.'] },
    ],
    faqs: [],
    links: [['Lakdi mein ghun ka ilaaj', '/blog/lakdi-mein-ghun-ka-ilaaj'], ['Termite treatment', '/termite-control'], ['Full rate list', '/pricing']],
  },

  'general-pest-control': {
    name: 'General pest control', book: 'general-pest-control',
    glance: [['1 BHK', inr(tiers('general')['1BHK'])], ['2 BHK', inr(tiers('general')['2BHK'])], ['3 BHK', inr(tiers('general')['3BHK'])], ['Yearly plan', `from ${amcFrom}`], ['Warranty', 'Free re-visit, up to 3 months']],
    sections: [
      { h: 'One visit or a yearly plan?', p: ['One visit suits a single problem. A yearly plan (AMC) suits homes with a garden, ground floors, shops and offices, where pests return with every season.'],
        table: { head: ['Plan', 'Price a year', 'Visits', 'Bed bugs'], rows: AMC.filter((a) => a.price).map((a) => [a.name, inr(a.price), String(a.visits), a.bedBugs ? 'Included' : 'Not included']) }, note: `With every plan you also get a free visit for any complaint during the year. ${GST_NOTE}` },
    ],
    faqs: [
      { q: 'What is included in general pest control?', a: 'Treatment for cockroaches, ants, spiders, silverfish and other crawling insects in the whole home. Termites, bed bugs and rats need their own treatment and have their own price.' },
      { q: 'How much does pest control for home cost?', a: `General pest control is ${bhk('general')}, plus GST. A yearly plan starts at ${amcFrom}.` },
      { q: 'How often should a home get pest control?', a: 'Most homes do well with a visit every 3 to 4 months, with one before the monsoon. Ground floors and homes near markets or gardens need it more often.' },
      { q: 'पेस्ट कंट्रोल क्या होता है?', a: 'घर, दुकान या ऑफिस से कॉकरोच, चींटी, दीमक, चूहे और खटमल जैसे कीटों को हटाने और दोबारा आने से रोकने की सेवा को पेस्ट कंट्रोल कहते हैं। इसमें जाँच, दवा या जेल का इलाज और बचाव की सलाह शामिल होती है।' },
    ],
    links: [['पेस्ट कंट्रोल क्या होता है', '/blog/pest-control-kya-hota-hai'], ['Full rate list', '/pricing'], ['AMC plans', '/business/amc-plans'], ['Ant control', '/pests/ants']],
  },
});

export const getServiceGuide = (key) => SERVICE_GUIDES[key] || null;

/* ---------- Rate list page (/pricing) ---------- */
export const PRICE_FAQS = tidy([
  { q: 'How much does pest control cost in Jaipur?', a: `General pest control in Jaipur is ${bhk('general')}. Cockroach control alone is ${bhk('cockroach')}. Termite treatment is ${sqft(RATES.termitePost)} in a finished building. All prices exclude GST.` },
  { q: 'What is the pest control price for a 1 BHK?', a: `For a 1BHK: ${RESIDENTIAL.map((r) => `${r.name.toLowerCase()} ${inr(r.tiers['1BHK'])}`).join(', ')}. GST is extra.` },
  { q: 'What is the pest control price for a 2 BHK?', a: `For a 2BHK: ${RESIDENTIAL.map((r) => `${r.name.toLowerCase()} ${inr(r.tiers['2BHK'])}`).join(', ')}. GST is extra.` },
  { q: 'What is the pest control price for a 3 BHK?', a: `For a 3BHK: ${RESIDENTIAL.map((r) => `${r.name.toLowerCase()} ${inr(r.tiers['3BHK'])}`).join(', ')}. GST is extra.` },
  { q: 'How is the pest control price calculated?', a: 'By the size of the home, the pest and how far it has spread. Termite work is priced per square foot, bird nets by the opening, bee hives per hive, and commercial sites by area or per visit.' },
  { q: 'Is there a visiting or inspection charge?', a: 'No. Inspection is free for every service, wherever we work. You get a fixed price in writing before any work starts.' },
  { q: 'Are the prices the same in every colony of Jaipur?', a: 'Yes. The same rate list applies in Mansarovar, Vaishali Nagar, Malviya Nagar, Jagatpura, Jhotwara, Vidhyadhar Nagar, Sanganer and every other part of the city.' },
  { q: 'Why do some companies quote less?', a: 'Ask what the price covers: number of visits, product name, warranty in writing and a GST bill. A single floor spray costs less than a treatment with gel, drain work and a follow-up visit.' },
  { q: 'Which is better, one service or an AMC?', a: `For one problem, take one service with its free re-visit of up to 3 months. If pests return every season, an AMC from ${amcFrom} a year gives 3 or 4 planned visits and free complaint visits.` },
  { q: 'पेस्ट कंट्रोल का चार्ज कितना है?', a: `जयपुर में घर का पेस्ट कंट्रोल: ${bhkHi('general')}। कॉकरोच: ${bhkHi('cockroach')}। खटमल: ${bhkHi('bedbug')}। दीमक ₹${RATES.termitePost.min}–${RATES.termitePost.max} प्रति वर्ग फुट। GST अलग।` },
]);

/** A small price table used on the Jaipur page. */
export const HOME_PRICE_ROWS = ['general', 'cockroach', 'bedbug', 'rodent', 'mosquito', 'ant', 'lizard'].map(homeRow);
