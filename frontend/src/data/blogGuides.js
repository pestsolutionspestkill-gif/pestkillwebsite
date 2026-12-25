// Guides that answer the questions people type before they call: medicine, method, price, format.
// Titles, excerpts and dates live in data/blogIndex.js; this file holds the text.
// Formatting (rendered by components/PostBody.jsx): "## " heading, "- " list, "1. " steps,
// "| a | b |" table with the first row as its head, **bold**, [text](/link).
// Prices come from data/pricing.js. Doses are never given: they are on each product's label.
import { RATES, residentialRate, commercialRate, commercialLabel, SPECIALISED, specialisedLabel, AMC, inr, rangeLabel } from './pricing.js';

const t = (k) => residentialRate(k).tiers;
const bhk = (k) => `1BHK ${inr(t(k)['1BHK'])}, 2BHK ${inr(t(k)['2BHK'])}, 3BHK ${inr(t(k)['3BHK'])}`;
const wood = SPECIALISED.find((s) => s.key === 'wood-borer');
const sqm = (r) => `₹${Math.round(r.min * 10.764)}–${Math.round(r.max * 10.764)}`;
const plans = AMC.filter((a) => a.price);

const POSTS = {
  'deemak-marne-ki-dawa': { readTime: '6 min read', body: `
दीमक मारने की सबसे अच्छी दवाई वह है जो मिट्टी में जाकर कॉलोनी का रास्ता रोके, सिर्फ़ ऊपर दिखती दीमक को न मारे। बाज़ार में स्प्रे, मिट्टी की दवा और लकड़ी की दवा अलग-अलग मिलती हैं, और हर एक का काम अलग है।

## दीमक की दवा कौन-कौन सी होती है?

| दवा (असर करने वाला तत्व) | कहाँ काम आती है | उदाहरण |
| Imidacloprid 30.5% SC | नींव और फर्श की मिट्टी | Envu Premise SC |
| Fipronil 2.92% EC | मिट्टी, ड्रिल करके भराई | Envu Agenda EC |
| Bifenthrin 2.5% EC | मिट्टी और लकड़ी, घुन पर भी | Arbuda Termi-Secure |
| Chlorpyrifos 20% EC | मिट्टी का इलाज | Arbuda Arban TC |
| Chlorpyrifos 2% RTU | लकड़ी पर सीधे ब्रश से | Arbuda Arban RTU |

पहली चार दवाएँ पानी में मिलाकर डाली जाती हैं और लाइसेंस वाले पेस्ट कंट्रोल ऑपरेटर को ही बेची जाती हैं। दाम और पैक [दीमक की दवा की सूची](/shop/pest/termite) में देखें।

## घर में दीमक की दवा का छिड़काव कैसे करें?

छोटी जगह, जैसे एक दराज़ या चौखट का कोना, रेडी-टू-यूज़ दवा से घर पर संभाली जा सकती है:

1. लेबल पूरा पढ़ें। मात्रा और सावधानी उसी में लिखी होती है।
2. बच्चों और पालतू जानवरों को दूर रखें, खिड़की खोलें, दस्ताने और मास्क पहनें।
3. मिट्टी की नली को ब्रश से हटाएँ और सूखी लकड़ी पर दवा लगाएँ।
4. छेद हों तो उनमें भी दवा डालें।
5. सूखने तक उस जगह को न छुएँ, और हाथ साबुन से धोएँ।

रसोई के बर्तन, खाने और पानी की टंकी के पास दवा कभी न डालें।

## सिर्फ़ स्प्रे से दीमक क्यों लौट आती है?

दीमक का घर ज़मीन के अंदर होता है। स्प्रे से वही मरती है जो सामने है, रानी और बाकी कॉलोनी बची रहती है और कुछ हफ़्तों में दूसरी जगह से निकल आती है। इसलिए बने हुए घर में फर्श और दीवार के जोड़ पर छेद करके मिट्टी में दवा भरी जाती है।

## दीमक मारने का घरेलू उपाय काम करता है?

धूप दिखाना, सीलन ठीक करना और गत्ते-लकड़ी को दीवार से दूर रखना ज़रूरी है और मदद करता है। नमक, नीम का तेल या मिट्टी का तेल कॉलोनी तक नहीं पहुँचते। मिट्टी के तेल से आग का ख़तरा भी है, उसे न इस्तेमाल करें।

## दीमक के इलाज का ख़र्च

- बना हुआ घर: ₹${RATES.termitePost.min}–${RATES.termitePost.max} प्रति वर्ग फुट
- नया मकान, नींव के समय: ₹${RATES.termitePre.min}–${RATES.termitePre.max} प्रति वर्ग फुट
- पाइप सिस्टम: ₹${RATES.porousPipe.min}–${RATES.porousPipe.max} प्रति वर्ग फुट

GST अलग है। PestKill के दीमक इलाज पर 3 साल की लिखित वारंटी है और जयपुर में निरीक्षण मुफ़्त है। पूरी जानकारी [दीमक के इलाज](/termite-control) वाले पेज पर है।` },

  'cockroach-marne-ka-tarika': { readTime: '5 min read', body: `
Cockroach marne ka sabse achha tarika hai: kitchen mein gel, naali mein spray, aur raat ko sink bilkul sookha. Sirf spray karne se saamne wale marte hain, almari ke andar wale nahi.

## Cockroach marne ke liye kya karen: 5 steps

1. Raat ko light band karke 15 minute baad torch se dekhein ki cockroach kahan se nikal rahe hain.
2. Gas stove, fridge aur sink ke neeche ki chiknai saaf karein.
3. Un jagahon par gel ke chhote dots lagayein: hinges, drawer ke kone, fridge ki motor ke paas, pipe ke chhed.
4. Naali par jaali lagayein aur bathroom, store ki daraaron mein spray karwayein.
5. Pipe ke aas-paas ke gap ko sealant se band karein.

## Cockroach marne ki dawa: gel, spray ya chalk?

| Dawa | Kahan | Dhyan rahe |
| Gel (Fipronil 0.05%, Imidacloprid 2.15%) | Kitchen, almari, fridge | Smell nahi aati; upar se spray ya pocha na karein |
| Spray | Naali, bathroom, store | Khaana aur bartan hata dein, baad mein hawa lagne dein |
| Powder | Sookhi daraar, switch box ke paas nahi | Bachchon ki pahunch se door |
| Chalk | Thodi der ka asar | Bachche ise likhne wali chalk samajh sakte hain, ghar mein na rakhein |

Gel aur spray ke daam [cockroach ki dawa](/shop/pest/cockroach) page par hain.

## Gharelu upay kitne kaam ke hain?

- **Safai aur sookha sink:** sach mein kaam karta hai, kyunki cockroach bina paani ke zyada din nahi rehta
- **Tej patta, laung, kapoor:** thodi der door rakh sakte hain, maarte nahi
- **Boric powder:** asar karta hai, lekin bachchon aur paaltu jaanwar ke liye khatarnak hai, isliye hum ghar mein salah nahi dete
- **Phenyl aur bleach milana:** kabhi na karein, isse zehreeli gas ban sakti hai

## Baar-baar kyun laut aate hain?

Ande ki theli par spray ka asar kam hota hai. Do se teen hafte mein naye bachche nikalte hain. Flat mein naali aur duct doosre gharon se jude hote hain, isliye padosi ka ghar bhi saath mein treat ho to result lamba chalta hai.

## Jaipur mein cockroach control ka rate

${bhk('cockroach')}, GST alag. Isme gel, spray aur follow-up visit shaamil hai, aur 3 mahine tak free re-visit. Restaurant ke liye ${commercialLabel(commercialRate('cockroach'))}. Booking ke liye [cockroach control page](/cockroach-control) dekhein.` },

  'khatmal-marne-ki-dawa': { readTime: '5 min read', body: `
Khatmal ki dawa tabhi kaam karti hai jab woh gadde ki silaai, bed ke jod aur deewar ki daraar tak pahunche, aur 15 din baad dobara lage. Ek baar ke spray se ande bach jaate hain.

## Khatmal marne ki dawa kaun si hai?

| Dawa | Roop |
| Beta-cyfluthrin 2.45% SC | Paani mein milakar spray |
| Imidacloprid 21% + Beta-cyfluthrin 10.5% SC | Do dawa ek saath, jahan ek dawa asar na kare |
| Cyfluthrin 5% EW | Paani mein milakar spray |
| Propoxur 20% EC | Daraar aur jod ke liye |

Yeh professional dawayein hain. Matra aur jagah label par likhi hoti hai, aur inhe trained aadmi se hi lagwayein. Bistar, takiye ke upar ya sote waqt kabhi spray na karein. Daam [khatmal ki dawa](/shop/pest/bedbug) page par hain.

## Dawa se pehle ghar par kya karein

1. Chadar, cover aur parde garam paani mein dhokar tez dhoop mein sukhayein.
2. Gadde ki silaai aur bed ke jod ko vacuum karein, aur theli turant ghar se bahar phenkein.
3. Bed ko deewar se 6 inch door karein.
4. Doosre kamre mein bistar na le jaayein, isse khatmal phailte hain.

## Khatmal ke katne se kya hota hai?

Laal, khujli wale daane, aksar line mein. CDC (US) ke mutabik khatmal bimari phailane ke liye nahi jaane jaate. Asli dikkat khujli, neend kharab hona aur khujane se infection hai. Saaf paani aur sabun se dhoyein, khujayein nahi. Soojan badhe, saans mein dikkat ho ya bukhar aaye to doctor ko dikhayein.

## Gharelu upay

- **Dhoop aur garam dhulai:** kapdon ke khatmal marte hain, yeh zaroor karein
- **Neem, pudina:** pakka asar nahi
- **Kerosene:** aag ka khatra, bilkul na karein
- **Gadda phenkna:** aksar zaroori nahi, kyunki khatmal bed aur deewar mein bhi hote hain

## Rate aur warranty

Jaipur mein bed bug treatment: ${bhk('bedbug')}, GST alag. Isme do visit hain, lagbhag 15 din ke gap se. Hostel, PG aur hotel ka rate dekhne ke baad milta hai. Aage padhein: [bed bug treatment](/bed-bug-treatment) aur [hostel, PG ki taiyari](/blog/bed-bug-treatment-hostel-pg-home).` },

  'chuha-bhagane-ka-upay': { readTime: '5 min read', body: `
Chuha bhagane ka pakka upay teen cheezon ka jod hai: raste band karna, khana hatana, aur deewar ke saath trap lagana. Sirf dawa rakhne se naye chuhe aate rehte hain.

## Chuha ko ghar se kaise bhagaye: step by step

1. Raat ko aata ya powder deewar ke saath halka sa chhidkein. Subah pair ke nishaan se rasta pata chalega.
2. Darwaze ke neeche patti, pipe ke chhed mein cement ya steel mesh, aur naali par jaali lagayein. Chuhiya 6 mm ke gap se bhi nikal jaati hai.
3. Anaaj, biscuit aur pet food band dabbe mein rakhein. Raat ko jootha na chhodein.
4. Trap deewar se sata kar lagayein, khule farsh par nahi. Chuha deewar ke saath chalta hai.
5. Do din trap ko bina set kiye chhod dein, phir set karein. Chuhe nayi cheez se darte hain.

## Chuha bhagane ki dawa (dava)

| Tareeka | Kahan sahi hai |
| Pinjra ya snap trap | Ghar, kitchen |
| Glue board | False ceiling, fridge ke peeche; roz check karein |
| Bromadiolone bait ya block | Godown, dukaan, bahar ki deewar; sirf band bait station mein |

Dawa se chuha aksar kahin chhup kar marta hai aur badbu aati hai. Isliye ghar ke andar hum trap ko pehle rakhte hain. Agar bachche ya paaltu jaanwar ne bait kha liya ho, turant doctor ya vet ke paas jaayein aur packet saath le jaayein.

## Phitkari, pudina, machine: kya asar hota hai?

Pudina ka tel ya naphthalene ki smell se chuha thodi der door reh sakta hai, phir aadat ho jaati hai. Ultrasonic machine par bharosa karke raste khule chhodna sahi nahi. Naphthalene khaane ke paas aur bachchon ke kamre mein na rakhein.

## Chuha ke katne se kya hota hai?

Zakhm ko behte paani aur sabun se achhi tarah dhoyein aur usi din doctor ko dikhayein. Zakhm pak sakta hai, aur rat-bite fever ho sakta hai. Tetanus ya koi aur injection chahiye ya nahi, yeh doctor batayenge. Bukhar, daane ya jod mein dard ho to doctor ko batayein ki chuhe ne kaata tha.

## Professional service ka rate

Ghar: ${bhk('rodent')}, GST alag. Dukaan aur godown: ${commercialLabel(commercialRate('rodent'))}. Hum raste dhoondhkar band karne ki salah, trap aur bait station teeno dete hain. Details [rodent control page](/rodent-control) par.` },

  'anti-termite-treatment-is-code-guide': { readTime: '7 min read', body: `
In India, anti-termite treatment follows IS 6313, a three-part standard. This guide explains the types of treatment, how much area one litre covers, and the rate per square metre, so that you can read a quotation properly.

## IS 6313 in three parts

| Part | What it covers |
| Part 1 | Building details that keep termites out |
| Part 2 | Chemical treatment before and during construction |
| Part 3 | Treatment of existing buildings |

Editions change, so check the current one on the BIS website before you write it in a tender. Our [technical standards page](/technical-standards) lists what we have checked. The figures below are from the 2001 editions of Part 2 and Part 3.

## Types of anti-termite treatment

- **Soil treatment for foundation:** the bottom and sides of foundation trenches are treated before filling
- **Soil treatment for floors:** the top of the plinth filling is treated just before the floor is laid
- **Porous pipe system:** pipes stay under the floor, so the soil can be treated again later without drilling
- **Drill and fill:** holes along walls and joints in a finished building are filled with chemical
- **Wood treatment:** frames and furniture are brushed or injected

## Coverage: how much area does one litre treat?

These are volumes of ready-mixed chemical, not of the concentrate in the bottle.

| Place | Volume in IS 6313 | One litre covers |
| Foundation bottom, top of plinth filling | 5 L per sq.m. | 0.2 sq.m. (about 2 sq.ft.) |
| Sides of foundation, backfill | 7.5 L per sq.m. of wall face | 0.13 sq.m. (about 1.4 sq.ft.) |
| Outside wall of an existing building | 2.25 L per running metre | 0.44 metre |
| Drilled hole at wall joint | Up to 1 L per hole, about 300 mm apart | 1 hole |

A floor of 100 sq.ft. is 9.3 sq.m., so it needs about 46 litres of mixed chemical. If a quotation for a 1,000 sq.ft. plinth plans only 50 litres, ask why. Our [dose calculator](/shop/dose-calculator) does this sum for you.

## Which chemicals are used?

| Active ingredient | Example |
| Imidacloprid 30.5% SC | Envu Premise SC |
| Fipronil 2.92% EC | Envu Agenda EC |
| Bifenthrin 2.5% EC | Heranba Termifinn-TC |
| Chlorpyrifos 20% EC | Heranba Heraban-TC |

The mixing rate is printed on each label, and the label is what counts. Compare packs in [termite control chemicals](/shop/pest/termite).

## Rate per square metre (sqm) and square foot

| Treatment | Per sq.ft. | Per sq.m. |
| Before construction | ${rangeLabel(RATES.termitePre)} | ${sqm(RATES.termitePre)} |
| Porous pipe system | ${rangeLabel(RATES.porousPipe)} | ${sqm(RATES.porousPipe)} |
| Finished building | ${rangeLabel(RATES.termitePost)} | ${sqm(RATES.termitePost)} |

GST is extra. These are PestKill rates for Jaipur and Rajasthan.

## What to ask for in writing

1. Product name, active ingredient and dilution
2. Area and litres planned for each stage
3. Dates of each stage: trenches, plinth, perimeter
4. Warranty period and what ends it, such as digging near the wall later
5. A treatment report after each stage

To plan a site, see [termite treatment](/termite-control) or the [pipe system](/services/anti-termite-piping).` },

  'hotel-restaurant-pest-control-checklist': { readTime: '6 min read', body: `
A good pest control checklist for a hotel or restaurant is short, is filled in by the staff on duty, and is kept with the service reports. Here is one you can copy.

## Kitchen: every night

- Floor, slab and range wiped dry, with no grease behind equipment
- Food covered and off the floor
- Bins emptied, washed and closed
- Drains cleared and mesh in place
- Back door shut, with no gap at the bottom

## Stores: every week

- Stock raised off the floor, with a gap from the wall
- Old stock used first
- Sacks checked for webbing, holes and live insects
- Empty cartons removed the same day

## Hotel rooms: every checkout

- Mattress seams, headboard and bed joints checked for bed bugs
- Luggage rack and sofa checked
- Linen carried in closed bags
- Any bite complaint noted with room number and date

## Building: every month

- Ledges, ducts and AC units checked for pigeon nests
- Water in planters, coolers and AC trays removed
- Holes around pipes and cables closed
- Bait station numbers matched with the map

## What is a pest control certificate, and do you need one?

A certificate says that a treatment was done: the date, place, pest, product and who did it. FSSAI rules in Schedule 4 ask a food business to keep pests out and keep records. Inspectors look at the full record, so the certificate alone is not enough. Keep these four together:

1. Contract or AMC copy with the visit schedule
2. Service report of every visit
3. List of products with safety data sheets
4. Pest sighting log filled in by staff

PestKill certificates carry a QR code that can be [checked online](/verify). See [sample documents](/business/sample-reports) for the format.

## What it costs in Jaipur

- Restaurant or cafe visit: ${commercialLabel(commercialRate('office'))}
- Cockroach control: ${commercialLabel(commercialRate('cockroach'))}
- Rodent management: ${commercialLabel(commercialRate('rodent'))}
- Yearly plans: from ${inr(plans[0].price)}

GST is extra, and the site survey is free. More for your kind of place: [restaurants and cafes](/commercial-pest-control-jaipur/restaurants-cafes), [hotels](/commercial-pest-control-jaipur/hotels), [FSSAI rules explained](/blog/fssai-pest-control-rules-restaurants-jaipur).` },

  'warehouse-pest-control-sop-checklist': { readTime: '6 min read', body: `
This is a standard operating procedure (SOP) for pest control in a warehouse. Change the names and frequencies to suit your building, and keep it with your service reports.

## 1. Purpose and responsibility

Keep stock free of rodents, birds and insects, with records. Name one person from the warehouse who holds the key to the record file, and one supervisor from the pest control company.

## 2. Goods coming in

1. Check the truck floor and pallets for droppings, webbing and live insects.
2. Keep doubtful stock apart, away from clean stock.
3. Reject or treat before stacking, and write it down.

## 3. Storage rules

- Pallets off the floor, with about 45 cm clear along every wall
- First in, first out
- Spills swept the same day
- No food or lunch boxes in the storage area
- Dock doors closed when not in use

## 4. Rodent stations

- Number each station and mark it on a map
- Place them outside along the wall, at each door, and inside along walls
- Lock and fix them, so they cannot be moved by a forklift
- Record activity at every visit: none, low or high

## 5. Insects and birds

- Light traps near doors, not above stock
- Residual treatment of floor edges and drains, as the label directs
- Fumigation only for infested stock, by an authorised operator, with the area sealed and signed
- Net over roof openings and trusses

## 6. Checklist for each visit

| Check | Result |
| All stations inspected | Yes / No |
| Stations with activity | Numbers |
| Droppings, gnawing or webbing | Place |
| Gaps or broken doors | Place, repair date |
| Product used, batch, quantity | Details |
| Report signed by both sides | Yes / No |

## 7. If you find a pest between visits

Take a photo, note the place and time in the sighting log, hold the stock around it, and call the supervisor. With an AMC the complaint visit is free.

## How often, and what does it cost?

Food and grain stores usually need monthly visits. Dry goods may need fewer. The survey decides. Warehouse pest control in Jaipur is ${commercialLabel(commercialRate('warehouse'))}, and rodent management ${commercialLabel(commercialRate('rodent'))}, plus GST.

Read more: [warehouse pest control in Jaipur](/commercial-pest-control-jaipur/warehouses-godowns), [fumigation](/services/fumigation), [rats and fumigation in godowns](/blog/warehouse-godown-pest-control-jaipur).` },

  'pest-control-amc-format-charges': { readTime: '5 min read', body: `
A pest control AMC (annual maintenance contract) is a yearly agreement for a fixed number of visits. Below are the charges in Jaipur and a format you can copy.

## AMC charges

| Plan | Price a year | Visits | Bed bugs |
${plans.map((a) => `| ${a.name} | ${inr(a.price)} | ${a.visits} | ${a.bedBugs ? 'Included' : 'Not included'} |`).join('\n')}

GST is extra. The same plans are for homes and businesses. Hotels, hospitals and factories get a price after a survey. Each plan includes a free visit for any complaint in the year (on Basic, except bed bugs).

## Pest control AMC format

1. **Parties:** name, address, phone and GSTIN of the customer and the company, and the company's pest control licence number
2. **Site:** address, area in sq.ft., and the rooms or zones covered
3. **Pests covered:** for example cockroaches, ants, rats. Write clearly what is not covered, such as termites or bed bugs
4. **Period:** start and end date
5. **Visits:** number, and the month of each
6. **Method and products:** gel, spray, bait stations, with products to be named on every report
7. **Price:** yearly amount, GST, and payment dates
8. **Complaints:** how to report one, and how soon a visit is made
9. **Customer's part:** cleaning, closing gaps, giving access
10. **Records:** service report after each visit, safety data sheets on request
11. **Ending the contract:** notice period and refund rule
12. **Signatures:** name, date and stamp

## Check before you sign

- Is the licence number written, and is it valid?
- Is "free visit" in writing?
- Does the price include GST?
- Will the same supervisor handle your site?

## AMC or single visits?

Three single visits to a 1BHK for general pest control cost ${inr(t('general')['1BHK'] * 3)}. A Basic AMC is ${inr(plans[0].price)} and adds complaint visits, so it makes sense when pests keep returning. For one problem that has just begun, a single service is enough.

See [AMC plans](/business/amc-plans), [ten questions to ask](/blog/choose-commercial-pest-control-amc-jaipur) or [get a quotation](/business/quote).` },

  'lakdi-mein-ghun-ka-ilaaj': { readTime: '4 min read', body: `
Lakdi ke neeche aate jaisa bareek powder aur chhote gol chhed dikhein to yeh ghun (wood borer) hai, deemak nahi. Iska ilaaj hai chhedon mein dawa bharna aur khuli lakdi par brush se dawa lagana.

## Ghun ya deemak: kaise pehchanein?

| Nishaani | Ghun | Deemak |
| Chhed | Chhote, gol | Aksar bahar se nahi dikhte |
| Powder | Aate jaisa, sookha | Nahi, geeli mitti milti hai |
| Mitti ki nali | Nahi | Haan |
| Kahan se aata hai | Lakdi ke andar ke andon se | Zameen se |

Mitti ki nali dikhe to [deemak ka ilaaj](/termite-control) karwayein.

## लकड़ी के घुन का इलाज कैसे होता है

1. सामान को दूसरी लकड़ी से अलग रखें और बुरादा साफ़ करें।
2. ताज़े छेद पहचानें: उनके नीचे नया बुरादा गिरता है।
3. छेदों में इंजेक्शन से दवा डालें और बिना पॉलिश वाली सतह पर ब्रश करें।
4. सूखने के बाद छेद मोम या पुट्टी से भरें।
5. दो-तीन महीने देखें। नया बुरादा दिखे तो वहाँ दोबारा दवा डालें।

## Ghar par khud kar sakte hain?

Ek chhoti kursi ya frame ke liye ready-to-use wood preservative milta hai. Khuli jagah mein, dastane pehen kar aur label padh kar lagayein. Darwaze, beam, bed aur modular furniture ke liye professional injection behtar hai, kyunki keeda andar gehra hota hai.

## Kharcha

Wood borer treatment ${specialisedLabel(wood)}, GST alag. 7 × 3 ft ka ek darwaza dono taraf se 42 sq.ft. hota hai, yaani lagbhag ${inr(wood.min * 42)} se ${inr(wood.max * 42)}. Plywood aur furniture unit ke liye dawa aur calculator [wood borer page](/wood-borer-treatment) par hai.

## Ghun se bachaav

- Naya furniture lete waqt andar ki kachchi lakdi par bhi polish dekhein
- Purani lakdi, tokri aur bamboo ko furniture ke paas na rakhein
- Seelan theek karein aur store mein hawa aane dein` },

  'pest-control-kya-hota-hai': { readTime: '5 min read', body: `
पेस्ट कंट्रोल का मतलब है घर, दुकान या दफ़्तर से नुकसान करने वाले कीड़ों और चूहों को हटाना और उन्हें दोबारा आने से रोकना। इसमें तीन काम होते हैं: जाँच, इलाज और बचाव।

## पेस्ट कंट्रोल में क्या-क्या होता है?

| कीट | इलाज | 1BHK का दाम |
| कॉकरोच | जेल और स्प्रे | ${inr(t('cockroach')['1BHK'])} |
| खटमल | दो बार स्प्रे, 15 दिन के अंतर से | ${inr(t('bedbug')['1BHK'])} |
| चूहा | रास्ते बंद करना, पिंजरा, बेट स्टेशन | ${inr(t('rodent')['1BHK'])} |
| मच्छर | लार्वा की दवा, स्प्रे, फॉगिंग | ${inr(t('mosquito')['1BHK'])} |
| चींटी | जेल | ${inr(t('ant')['1BHK'])} |
| दीमक | ड्रिल करके मिट्टी में दवा | ₹${RATES.termitePost.min}–${RATES.termitePost.max} प्रति वर्ग फुट |

GST अलग है। 2BHK और 3BHK के दाम [रेट लिस्ट](/pricing) में हैं।

## पेस्ट कंट्रोल सर्विसेज का चार्ज (charges) किस पर निर्भर है?

घर के साइज़, कीट और फैलाव पर। साल भर का प्लान ${inr(plans[0].price)} से शुरू होता है, GST अलग।

## पेस्ट कंट्रोल कैसे किया जाता है?

1. जाँच: कौन सा कीट है, कहाँ छिपा है, कहाँ से आता है।
2. लिखित दाम, काम शुरू होने से पहले।
3. इलाज: कीट के हिसाब से जेल, स्प्रे, ड्रिल या ट्रैप।
4. रिपोर्ट: कौन सी दवा लगी और कितनी देर कमरे से बाहर रहना है।
5. दोबारा विज़िट, अगर कीट लौट आए।

## पेस्ट कंट्रोल में कौन सा केमिकल होता है?

कॉकरोच जेल में Fipronil या Imidacloprid, स्प्रे में Alphacypermethrin या Beta-cyfluthrin, और दीमक के लिए Imidacloprid, Fipronil या Bifenthrin आम हैं। ये पंजीकृत दवाएँ हैं और लेबल के हिसाब से लगाई जाती हैं। पूरी सूची [पेस्ट कंट्रोल केमिकल](/blog/pest-control-chemicals-name-list) में है।

## Pest control ghar par kaise banaye: क्या यह सुरक्षित है?

घर पर दवा मिलाकर बनाना सुरक्षित नहीं है। फिनाइल, ब्लीच और एसिड मिलाने से ज़हरीली गैस बन सकती है। घर पर ये काम करें:

- रात को सिंक सूखा और खाना ढका रखें
- दरवाज़े के नीचे और पाइप के पास के गैप बंद करें
- कूलर और गमलों का पानी हर हफ़्ते बदलें
- चूहे के लिए पिंजरा, और कॉकरोच के लिए बाज़ार का तैयार जेल, लेबल पढ़कर

## पेस्ट कंट्रोल के बाद क्या ध्यान रखें?

- बताए गए समय तक कमरा बंद रखें, फिर खिड़की खोलें
- जेल की बूंदों को न पोंछें
- किनारों पर कुछ दिन पोंछा न लगाएँ
- बर्तन और खाने की जगह धो लें

## पेस्ट कंट्रोल नियर मी: सही कंपनी कैसे चुनें?

लाइसेंस नंबर, लिखित दाम, दवा का नाम और लिखित वारंटी माँगें। PestKill का ऑफिस विद्याधर नगर, जयपुर में है और हम 24 घंटे खुले हैं। फ़ोन या WhatsApp: 63753 38302।` },

  'pest-control-chemicals-name-list': { readTime: '6 min read', body: `
This is a list of pest control chemicals used in India, by pest, with the active ingredient and a product example. Prices, packs and safety sheets are on each product page in our [shop](/shop).

## Termites

| Active ingredient | Example products |
| Imidacloprid 30.5% SC | Envu Premise SC, Heranba Mantra TC, Arbuda Termiquit |
| Fipronil 2.92% EC | Envu Agenda EC, Heranba Reprove, Arbuda Termaout |
| Bifenthrin 2.5% EC | Heranba Termifinn-TC, Arbuda Termi-Secure |
| Chlorpyrifos 20% EC | Heranba Heraban-TC, Arbuda Arban TC |

## Cockroaches

| Active ingredient | Example products |
| Fipronil 0.05% gel | Envu Maxforce Forte, Heranba Roachgone, Arbuda Roachbait Gel |
| Imidacloprid 2.15% gel | Envu Maxforce Fusion, Heranba Mantra Gel |
| Alphacypermethrin 10% SC | Heranba Spectra, Arbuda Roachnil |
| Propoxur 20% EC | Envu Transport EX, Heranba Protex |

## Bed bugs

| Active ingredient | Example products |
| Imidacloprid 21% + Beta-cyfluthrin 10.5% SC | Envu Temprid SC, Heranba Stormguard, Arbuda Agressa |
| Clothianidin 50% WG | Envu Coveze, Heranba Bloom |

## Mosquitoes and flies

| Use | Active ingredient | Example products |
| Larvae in water | Temephos 50% EC | Heranba Temper EC, Arbuda Armiphos |
| Fogging | Deltamethrin 1.25% ULV | Envu Kingfog ULV, Heranba Delfog |
| Walls | Lambda-cyhalothrin 10% WP | Syngenta Icon 10 WP, Heranba Proton |
| House flies | Imidacloprid 0.5% bait | Envu Quick Bayt |

## Rats

| Active ingredient | Example products |
| Bromadiolone 0.005% | Envu Racumin Sure, Arbuda Run Rat |
| Brodifacoum 0.005% | Syngenta Klerat Waxblock |

## Premise termiticide: label and price

Premise SC is Imidacloprid 30.5% SC from Envu, for soil treatment before and after construction. It comes in 250 ml, 1 L and 5 L packs. The label gives the dilution, and it differs by use, so read it before mixing. See the current price, label and safety sheet on the [Premise SC page](/shop/envu-premise-sc-1-l).

## Which chemicals are used in hotels?

Kitchens use gel baits, because they have no smell and stay inside cracks. Rooms use low-odour SC and EW sprays on bed joints and skirting. Drains and garbage areas get a residual spray. Rat bait stays in locked stations, outside food areas. A hotel should hold the safety data sheet of every product used.

## Can I buy these for my home?

Professional concentrates are sold only to licensed pest control operators. For a home, ready-to-use gels and sprays from a shop are made for small jobs, or a technician can bring the right product. Licensed buyers near Jaipur can visit our shop in Vidhyadhar Nagar or [open a buyer account](/pco-account), and we deliver across India.

## Safety, always

- Buy sealed packs with batch number, expiry date and a bill
- Follow the label for dose, protective gear and waiting time
- Never pour concentrate into a water or cold drink bottle
- Keep the pack for the doctor in case of an accident` },

  'maxforce-gel-use-price': { readTime: '5 min read', body: `
Maxforce gel cockroach marne ka bait hai: cockroach ise khaata hai, ghonsle mein jaata hai aur wahan marta hai. Isme smell nahi hoti aur kitchen khaali nahi karni padti. Company Envu hai (pehle Bayer).

## Maxforce ke teen gel

| Naam | Dawa | Kis ke liye | Pack |
| Maxforce Forte | Fipronil 0.05% | Cockroach | 30 g |
| Maxforce Fusion | Imidacloprid 2.15% | Cockroach | 30 g |
| Maxforce Quantum | Imidacloprid 0.03% | Cheenti | 30 g |

Aaj ka daam product page par dekhein: [Forte](/shop/envu-maxforce-forte-30-g), [Fusion](/shop/envu-maxforce-fusion-30-g), [Quantum](/shop/envu-maxforce-quantum-30-g). Yeh professional products hain aur licence wale buyers ko milte hain.

## Maxforce gel kaise use kare

1. Pehle chiknai aur khaane ke tukde saaf karein, taaki cockroach gel hi khaaye.
2. Chhote dots lagayein, lambi line nahi. Dot ki ginti aur size pack ke label par likhi hoti hai.
3. Jagah: hinges, drawer ke kone, fridge aur microwave ke peeche, sink ke neeche, pipe ke chhed.
4. Us jagah par spray, phenyl ya pocha na karein. Smell se cockroach gel chhod dete hain.
5. Ek-do hafte baad dekhein. Dot khatam ho gaye hon aur cockroach baaki hon to naye dots lagayein.

## मैक्सफोर्स जेल के उपयोग (हिंदी में)

मैक्सफोर्स जेल का उपयोग रसोई, होटल, रेस्टोरेंट, ऑफिस पैंट्री और गाड़ियों में कॉकरोच मारने के लिए होता है। छोटी-छोटी बूंदें दरारों और कब्ज़ों में लगाएँ। खाने, बर्तन और बच्चों की पहुँच वाली जगह पर न लगाएँ। लगाने के बाद हाथ साबुन से धोएँ।

## Kitne din mein asar hota hai?

Kuch din mein mare hue cockroach dikhne lagte hain. Zyada cockroach hon to do se teen hafte lagte hain, kyunki andon se naye bachche nikalte rehte hain.

## Forte ya Fusion?

Dono mein dawa alag hai. Agar kitchen mein mahino se ek hi gel lag raha hai aur asar kam ho gaya hai, to doosri dawa wala gel lagana behtar hai. Ise rotation kehte hain.

## Maxforce gel MSDS

Safety data sheet (MSDS) aur label [downloads library](/shop/library) mein milte hain. Hotel aur food unit ko inhe apni audit file mein rakhna chahiye.

## Khud lagayein ya service lein?

Kam cockroach hon to gel kaafi ho sakta hai. Naali se aa rahe hon ya har kamre mein hon to gel ke saath drain treatment bhi chahiye. Jaipur mein poori service: ${bhk('cockroach')}, GST alag. [Cockroach control dekhein](/cockroach-control).` },
};

// "per sq.ft." at the end of a sentence would leave two full stops.
export const GUIDE_CONTENT = Object.fromEntries(Object.entries(POSTS).map(([k, p]) => [k, { ...p, body: p.body.replace(/\.\.(?!\.)/g, '.') }]));
