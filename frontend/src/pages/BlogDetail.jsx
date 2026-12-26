import { useParams, Link } from 'react-router-dom';
import { User } from 'lucide-react';
import { photoFor } from '../data/media';
import './Blog.css';
import { EXTRA_POSTS_BY_SLUG } from '../data/blogPostsExtra';
import { GUIDE_CONTENT } from '../data/blogGuides';
import { BLOG_INDEX, getBlogMeta } from '../data/blogIndex';
import PostBody from '../components/PostBody';
import LibraryArticle from './LibraryArticle';

const blogPosts = {
  'winter-pest-control-jaipur': {
    title: 'Winter Pest Control in Jaipur: Sardiyon Mein Kya Dhyan Rakhein',
    image: '❄️',
    category: 'Seasonal',
    date: 'December 17, 2026',
    readTime: '4 min read',
    content: `Jaipur mein December aur January ki raatein thandi hoti hain. Bahar thand badhte hi kai pests garam aur sookhi jagah dhoondhte hue ghar ke andar aa jaate hain. Isliye sardi mein pest problem kam nahi hoti, bas jagah badal leti hai.

**Sardi Mein Kaunse Pests Zyada Dikhte Hain?**
- **Chuhe (rats aur mice):** garmi aur khane ke liye store room, kitchen aur false ceiling mein ghuste hain
- **Cockroach:** kitchen ke garam kono, fridge ke peeche aur drain ke paas chhupte hain
- **Deemak (termite):** zameen ke andar kaam chalta rehta hai, aur lakdi ke furniture aur door frame ko andar se khaate hain
- **Khatmal (bed bugs):** razai, gadde aur woollen kapdon mein chhup jaate hain jo mahino se band rakhe the

**Chuhon Se Bachne Ke Tips**
- Darwazon ke neeche ka gap aur deewar ke chhed band karein
- Anaaj aur pet food band dabbe mein rakhein
- Raat ko kitchen mein jootha khana na chhodein
- Gutter aur drain ki jaali theek rakhein

**Cockroach Se Bachne Ke Tips**
- Sink aur slab raat ko sookha rakhein
- Kachra roz bahar nikalein aur dustbin dhak kar rakhein
- Gas stove aur fridge ke peeche hafte mein ek baar safai karein

**Deemak Ke Sanket Pehchanein**
- Deewar par mitti ki patli nali (mud tube)
- Lakdi thapthapane par khokhli awaaz
- Darwaze ya khidki ke paas jhade hue pankh

Agar aapko in mein se koi sanket dikhe, toh inspection jaldi karwayein, kyunki deemak ka nuksaan bahar se der se dikhta hai.

**Razai Aur Gadde Nikaalne Se Pehle**
Purani razai, kambal aur woollen kapde nikaalte hi achhi dhoop dikhayein aur seams dhyan se dekhein. Chhote bhoore keede ya kaale dhabbe khatmal ka sanket ho sakte hain.

**PestKill Ki Rates (Jaipur, ghar ke liye)**
- General pest control: 1BHK ₹1,200, 2BHK ₹1,500, 3BHK ₹1,800
- Cockroach control: 1BHK ₹900, 2BHK ₹1,200, 3BHK ₹1,500
- Rodent control: 1BHK ₹1,200, 2BHK ₹1,600, 3BHK ₹2,000
- Anti-termite (post-construction): ₹7-9 per sq ft

*Sabhi rates GST ke bina hain. Applicable GST alag se lagta hai. Badi property aur commercial site ka quote inspection ke baad diya jaata hai.*

**Kab Professional Bulayein?**
- Ek hafte mein baar baar chuhe ya cockroach dikhein
- Deemak ki mud tube ya khokhli lakdi mile
- Bistar par khatmal ke kaatne ke nishaan aayein

Free inspection ke liye PestKill ki website par form bharein ya call karein. Inspection Jaipur bhar mein free hai.`,
    author: 'PestKill Expert Team'
  },
  'anti-termite-piping-treatment': {
    title: 'Anti-Termite Piping Treatment using Porous Pipes (Pre-Construction)',
    image: '🔧',
    category: 'Termite Control',
    date: 'April 20, 2026',
    readTime: '8 min read',
    content: `Anti-Termite Piping Treatment using Porous Pipes (Pre-Construction)

Introduction

Termites ek aisi problem hai jo aapke ghar ki deewaron ke ander quietly kaam karti hai. Jab aapko pata chalta hai ki termites aapke ghar mein enter ho gaye hain, tab bohot damage ho chuka hota hai. Isliye expert log kehta hai ki pre-construction termite treatment sabse best option hai.

Jab aap naya ghar bana rahe hain, tab anti-termite piping treatment ek brilliant investment hai jo aapke ghar ko 10–15 saal tak termites se bacha sakta hai (refill ke saath). Porous pipe system ek aisa technique hai jo soil mein chemical uniformly distribute karta hai aur long-term protection deta hai.

What is Porous Pipe System?

Porous pipe system ek special piping network hai jo foundation ke niche install kiya jata hai. Yeh pipes specially designed hote hain jinke through termiticide (anti-termite chemical) soil mein slowly release hota hai.

Concept samjhein:
- Pipes ki wall mein micro-holes hoti hain
- Chemical in holes se nikal kar soil mein soak karti hai
- Yeh ek refillable chemical barrier banati hai
- Termites jab bhi is zone mein enter karne ki koshish karein, unhe chemical se contact hota hai aur vo wapis chal di jate hain

Step-by-Step Procedure

Step 1: Soil Preparation
Sabse pehle builder ya contractor foundation ki soil ko properly compact karta hai. Soil properly set hone dein kyunki uneven soil mein chemical properly spread nahi hogi.
- Foundation area ko clear karein
- Big rocks aur debris hata dein
- Soil ko properly level karein

Step 2: Pipe Layout Planning
Ab architect ya pest control expert ke hisaab se pipe layout plan kiya jata hai:
- Foundation ke borders par pipes install hote hain
- Internal walls ke niche bhi pipes hoti hain
- Har room ke boundary par minimum 1 pipe line

Step 3: Porous Pipes Installation
Ab porous pipes ko foundation ke niche install kiya jata hai:
- Pipes ko 6-8 inches ki depth par rakhna hai
- Ensure karein pipes properly connected hain

Step 4: Post-Construction Refill System
Ek bahut important part hai refill system:
- Building ke outside ek access point rakhna hai
- Isse future mein chemical refill kar payenge
- Floor breaking ki zaroorat nahi hogi

Step 5: Chemical Treatment
Ab last step mein professional termiticide inject kiya jata hai:
- Fipronil ya Imidacloprid based chemical use karein
- Professional grade products hi use karein

Advantages of Porous Pipe System

1. Long-Term Protection: Ek baar install karne ke baad, porous pipe system 10-15 saal tak protection deta hai.
2. Re-treatment Possible Without Breaking Floor: Future mein chemical refill karne ke liye floor todne ki zaroorat nahi.
3. Uniform Chemical Distribution: Traditional drilling method se behtarin result.
4. No Structural Damage: Pre-construction treatment mein koi drilling nahi.

Why Porous Pipe is Best for Pre-Construction

- Cost-effective: Initially thoda investment zyada lag sakta hai, but long-term mein paise bachte hain.
- No structural damage: Building banne ke baad koi hacking nahi.
- Lambi suraksha: refill ke saath 10–15 saal.

Comparison: Porous Pipe vs Traditional Treatment

| Feature | Porous Pipe System | Traditional Drilling |
|---------|------------------|-------------------|
| Cost | ₹22-27/sq.ft. (ek baar) | ₹7-9/sq.ft. (har treatment) |
| Longevity | 10-15 years | 5-7 years |
| Re-treatment | Easy | Difficult |

Safety and Chemical Information

- Professional handling zaroori hai
- Certified technicians ko hi kaam karwana chahiye
- ENVU Agenda, Heranba Heranil Plus products use hote hain

Frequently Asked Questions

Q1: Is porous pipe treatment necessary for every new home?
Ans: Ji haan, highly recommended hai.

Q2: How much does it cost in Rajasthan?
Ans: Porous pipe system ₹22-27 per sq.ft. hota hai. Normal pre-construction soil treatment ₹12-15 per sq.ft. hai.

Q3: Can we install after construction?
Ans: Possible hai but costly aur difficult hai.

Q4: How long does the treatment last?
Ans: Ye product, mitti aur construction par depend karta hai. Warranty ki shartein aapke quotation par likhi hoti hain.

Get Professional Pre-Construction Termite Treatment

Naya ghar bana rahe hain? Abhi hi free consultation book karein!

Call: +91-63753-38302
WhatsApp: +91-63753-38302`,
    author: 'PestKill Expert Team'
  },
  'termite-prevention-tips': {
    title: '10 Effective Termite Prevention Tips for Your Home',
    image: '🐛',
    category: 'Termite Control',
    date: 'January 15, 2026',
    readTime: '5 min read',
    content: `Termites are one of the most destructive pests that can invade your home. These silent destroyers can cause extensive damage to your property before you even notice their presence. Here are 10 effective tips to prevent termite infestations:

**1. Reduce Moisture**: Termites love moisture. Fix any leaky pipes, faucets, or roofing that may be causing water accumulation around your home.

**2. Proper Ventilation**: Ensure proper ventilation in crawl spaces and attics to reduce humidity.

**3. Store Firewood Properly**: Keep firewood at least 20 feet away from your home and elevated off the ground.

**4. Remove Dead Trees and Stumps**: Remove any dead trees, stumps, or debris near your home as these can attract termites.

**5. Use Termite-Resistant Materials**: Consider using termite-resistant wood or pressure-treated lumber for any construction.

**6. Regular Inspections**: Schedule annual professional termite inspections to catch any early signs.

**7. Maintain Your Foundation**: Keep the foundation dry by ensuring proper drainage away from your home.

**8. Seal Entry Points**: Seal any cracks or openings in your foundation where termites could enter.

**9. Monitor Landscaping**: Keep plants and mulch at least 6 inches away from your foundation.

**10. Professional Treatment**: Consider preventive soil treatment before construction if you're building a new home.

Remember, early detection is key to preventing costly damage. If you notice any signs of termites like mud tubes, discarded wings, or wood that sounds hollow, contact a professional immediately.`,
    author: 'PestKill Expert Team'
  },
  'why-cockroaches-in-home': {
    title: 'Why Do Cockroaches Invade Your Home?',
    image: '🐜',
    category: 'Cockroach Control',
    date: 'January 12, 2026',
    readTime: '4 min read',
    content: `Cockroaches are one of the most common household pests that can make your home their own. Understanding why they invade can help you prevent infestations.

**Common Reasons for Cockroach Infestations:**

**Food Sources**: Cockroaches are attracted to food residues, grease, and crumbs. Kitchens are their favorite haunts.

**Water**: Like all living things, cockroaches need water. Leaky faucets and damp areas attract them.

**Warmth**: Cockroaches prefer warm environments, making your home ideal, especially in winter.

**Entry Points**: They can enter through cracks in walls, gaps under doors, and around windows.

**Clutter**: Cluttered homes provide perfect hiding spots for cockroaches.

**Prevention Tips:**

- Keep your kitchen clean
- Store food in airtight containers
- Fix water leaks immediately
- Seal entry points
- Reduce clutter
- Regular pest control treatments

**Health Risks:**

Cockroaches can spread diseases like Salmonella, E. coli, and cause allergies. It's important to address infestations quickly with professional help.`,
    author: 'PestKill Expert Team'
  },
  'rodent-dangers-health': {
    title: 'Health Dangers of Rodent Infestations',
    image: '🐀',
    category: 'Rodent Control',
    date: 'January 10, 2026',
    readTime: '6 min read',
    content: `Rodents like rats and mice are more than just a nuisance - they pose serious health risks to you and your family.

**Diseases Spread by Rodents:**

**Hantavirus**: Can cause severe respiratory illness

**Salmonella**: Food poisoning through contaminated food

**Leptospirosis**: Bacterial infection through urine

**Plague**: Though rare, still a concern

**Rat-bite Fever**: Through bites or scratches

**Health Hazards:**

- Rodent droppings can cause allergic reactions
- Their urine can contaminate food sources
- They can bring fleas and ticks into your home
- Bites can cause infections

**Signs of Rodent Infestation:**

- Droppings in cabinets or drawers
- Gnaw marks on wires, wood, or food packaging
- Scratching sounds in walls
- Unusual pet behavior
- Musky odor

**Prevention:**

- Seal all entry points
- Keep food stored properly
- Remove clutter
- Professional pest control`,
    author: 'PestKill Expert Team'
  },
  'bed-bugs-signs': {
    title: 'How to Identify Bed Bug Infestations Early',
    image: '🛏️',
    category: 'Bed Bugs',
    date: 'January 8, 2026',
    readTime: '4 min read',
    content: `Bed bugs are excellent at hiding and can quickly infest your entire home. Learning to identify early signs is crucial.

**Early Signs of Bed Bugs:**

**Bite Marks**: Red, itchy bites, often in a line or cluster

**Blood Stains**: Small blood stains on sheets

**Dark Spots**: Bed bug droppings on mattresses

**Eggs**: Tiny white eggs in seams

**Shed Skins**: Empty molted skins

**Sweet Odor**: Musty, sweet smell

**Where to Check:**

- Mattress seams and edges
- Box springs
- Bed frames
- Headboards
- Behind wallpaper
- Electrical outlets
- Furniture cracks

**What to Do If You Find Bed Bugs:**

- Don't panic
- Don't try home remedies alone
- Call professional pest control
- Wash all bedding in hot water
- Vacuum thoroughly
- Seal mattress if needed

**Prevention When Traveling:**

- Inspect hotel rooms
- Keep luggage raised
- Check luggage before leaving
- Wash clothes immediately upon return`,
    author: 'PestKill Expert Team'
  },
  'monsoon-pest-control': {
    title: 'Monsoon Pest Control: Essential Guide',
    image: '🌧️',
    category: 'Seasonal',
    date: 'January 5, 2026',
    readTime: '5 min read',
    content: `The monsoon season brings increased pest activity as insects and rodents seek shelter and food indoors. Here's how to protect your home:

**Common Monsoon Pests:**

- Cockroaches
- Ants
- Rats and mice
- Mosquitoes
- Termites

**Why Pests Increase in Monsoon:**

1. Search for dry shelter
2. Food sources become contaminated
3. Breeding grounds flood
4. Humidity attracts insects

**Preventive Measures:**

**1. Seal Entry Points**: Check and seal all cracks, gaps, and openings around windows and doors.

**2. Fix Moisture Issues**: Repair leaking roofs and pipes immediately.

**3. Proper Waste Management**: Keep garbage in sealed bins and dispose regularly.

**4. Garden Maintenance**: Trim bushes and remove standing water.

**5. Professional Treatment**: Schedule pre-monsoon pest control.

**DIY Tips:**

- Use mesh on windows
- Keep lights off at entry points
- Use cockroach gels in kitchen
- Store food properly
- Use mosquito nets`,
    author: 'PestKill Expert Team'
  },
  'kitchen-pest-prevention': {
    title: 'Kitchen Pest Prevention Guide',
    image: '🍳',
    category: 'Prevention',
    date: 'January 3, 2026',
    readTime: '4 min read',
    content: `The kitchen is the heart of your home - and also a prime target for pests. Here's how to keep it pest-free:

**Common Kitchen Pests:**

- Cockroaches
- Ants
- Pantry moths
- Flies
- Rodents

**Prevention Essentials:**

**Cleanliness**

- Wipe counters daily
- Clean spills immediately
- Don't leave dirty dishes overnight
- Sweep and mop regularly

**Food Storage**

- Store food in airtight containers
- Check expiry dates regularly
- Keep dry goods sealed
- Don't overstock pantry

**Proper Disposal**

- Use sealed garbage bins
- Empty trash daily
- Compost away from house
- Clean recycling bins

**Regular Maintenance**

- Check for leaks
- Seal cracks and gaps
- Clean under appliances
- Inspect groceries before storing

**Natural Deterrents:**

- Bay leaves in pantry
- Vinegar traps for flies
- Cucumber slices for ants
- Mint for cockroaches`,
    author: 'PestKill Expert Team'
  },
  'office-pest-control': {
    title: 'Office Pest Control: A Complete Guide',
    image: '🏢',
    category: 'Commercial',
    date: 'December 28, 2025',
    readTime: '5 min read',
    content: `A pest-free office environment is crucial for employee health and professional image. Here's the complete guide:

**Why Office Pest Control Matters:**

- Employee health and safety
- Professional reputation
- Equipment protection
- Compliance requirements

**Common Office Pests:**

- Cockroaches
- Ants
- Rodents
- Flies
- Occasional spiders

**High-Risk Areas:**

- Break rooms/kitchens
- Storage rooms
- Basements
- Near vending machines
- Documents storage

**Prevention Protocol:**

1. **Food Storage**: Employee training on proper storage
2. **Waste Management**: Regular cleaning schedules
3. **Seal Entry Points**: Professional inspection
4. **Regular Professional Treatment**: Scheduled visits

**What to Look For:**

- Droppings in drawers
- Gnaw marks on wires
- Strange odors
- Pest sightings

**Professional Services for Offices:**

- Full inspection
- Customized treatment plan
- Scheduled maintenance
- Documentation for compliance
- Emergency response`,
    author: 'PestKill Expert Team'
  },
  'pest-control-warehouse': {
    title: 'Warehouse Pest Management Guide',
    image: '🏭',
    category: 'Commercial',
    date: 'December 25, 2025',
    readTime: '6 min read',
    content: `Warehouses and factories face unique pest control challenges. Here's your complete guide:

**Challenges in Warehouses:**

- Large spaces to treat
- Multiple entry points
- Stored products attract pests
- Forklift and traffic areas
- Climatic control issues

**Common Warehouse Pests:**

- Rodents (rats, mice)
- Cockroaches
- Stored product pests
- Birds
- Insects in stored goods

**Integrated Pest Management (IPM):**

**Prevention**

- Seal building envelope
- Install door sweeps
- Use mesh on vents
- Proper storage practices

**Monitoring**

- Regular inspections
- Pest monitoring devices
- Staff training to report sightings
- Documentation

**Control**

- Targeted treatments
- Rodent stations
- Insect monitoring
- Professional applications

**Industry Standards:**

- FIFO (First In, First Out)
- Regular product rotation
- Stack cleanliness
- Proper pallets
- Climate control`,
    author: 'PestKill Expert Team'
  },
  'home-hygiene-tips': {
    title: 'Home Hygiene Tips to Prevent Pests',
    image: '🧹',
    category: 'Prevention',
    date: 'December 22, 2025',
    readTime: '4 min read',
    content: `Good hygiene is your first defense against pests. Here are essential tips:

**Daily Habits:**

- Wash dishes immediately
- Wipe kitchen counters
- Take out trash regularly
- Don't leave pet food out

**Weekly Tasks:**

- Deep clean kitchen
- Vacuum all floors
- Clean under appliances
- Check drains for buildup

**Monthly Chores:**

- Defrost freezer
- Clean behind furniture
- Check window seals
- Inspect basement/attic

**Pest-Prone Areas to Focus:**

- Kitchen (food storage, appliances)
- Bathrooms (moisture, leaks)
- Basement (clutter, dampness)
- Garage (storage, entry points)

**Quick Tips:**

- Sweep daily
- Mop weekly
- Check for leaks monthly
- Deep clean seasonally

**Natural Prevention:**

- Essential oils (peppermint, lavender)
- Vinegar in drains
- Bay leaves in pantry
- Citrus peels (remove regularly)`,
    author: 'PestKill Expert Team'
  },
  'natural-pest-control': {
    title: 'Natural vs Chemical Pest Control',
    image: '🌿',
    category: 'Prevention',
    date: 'December 20, 2025',
    readTime: '5 min read',
    content: `Choosing between natural and chemical pest control? Here's a comprehensive comparison:

**Natural Pest Control:**

*Pros:*

- Safer for family and pets
- Environmentally friendly
- No strong odors
- Good for maintenance

*Cons:*

- May take longer
- Less effective for severe infestations
- May require more applications
- Can be more expensive

**Methods:**

- Diatomaceous earth
- Neem oil
- Essential oils
- Biological controls
- Physical barriers

**Chemical Pest Control:**

*Pros:*

- Fast-acting
- More effective for severe cases
- Longer-lasting
- Cost-effective

*Cons:*

- Safety precautions needed
- Strong odors
- Environmental impact
- Resistance possible

**When to Use Each:**

*Natural:*

- Preventive treatments
- Minor problems
- Families with pets/children
- Regular maintenance

*Chemical:*

- Severe infestations
- Emergency situations
- Commercial spaces
- Quick results needed

**Integrated Approach:**

Many professionals recommend using both for best results.`,
    author: 'PestKill Expert Team'
  },
  'pest-control-questions': {
    title: '15 Questions About Pest Control - Answered',
    image: '❓',
    category: 'FAQ',
    date: 'December 18, 2025',
    readTime: '7 min read',
    content: `We've compiled answers to the 15 most common pest control questions:

**1. How do I know if I have pests?**

Look for droppings, damage, sightings, and unusual odors.

**2. Are pest control chemicals safe?**

Yes, when applied by professionals following safety guidelines.

**3. How long does treatment take?**

Most treatments take a few hours with full effect within days.

**4. Do I need to leave my home during treatment?**

Usually no, but ventilation is recommended.

**5. How often should I get pest control?**

Annual treatment is recommended; more for high-risk areas.

**6. What's the difference between gels and sprays?**

Gels are for cockroaches and ants; sprays for general treatment.

**7. Can I treat pests myself?**

DIY works for minor cases; professionals recommended for major issues.

**8. How much does pest control cost?**

Depends on property size and pest type; get a quote.

**9. Do you guarantee your work?**

Where a warranty applies, its period and terms are written on your quotation.

**10. Are natural treatments effective?**

Yes, for prevention and minor issues.

**11. How do I prevent re-infestation?**

Seal entry points, maintain hygiene, regular treatments.

**12. What pests do you treat?**

All common household and commercial pests.

**13. Do you treat commercial properties?**

Yes, we have specialized commercial services.

**14. Are your treatments eco-friendly?**

We offer both traditional and green options.

**15. How do I schedule service?**

Call us or book online for inspection.`,
    author: 'PestKill Expert Team'
  },
  'restaurant-pest-control': {
    title: 'Restaurant Pest Control: Complete Guide',
    image: '🍽️',
    category: 'Commercial',
    date: 'December 15, 2025',
    readTime: '6 min read',
    content: `Pest control in restaurants is critical for food safety and customer health. Here's the complete guide:

**Why It's Crucial:**

- Health department compliance
- Customer safety
- Reputation protection
- Food safety standards

**Common Restaurant Pests:**

- Cockroaches
- Flies
- Rodents
- Ants
- Stored product pests

**High-Risk Areas:**

- Kitchen
- Storage rooms
- Dumpster areas
- Basements
- Service areas

**Prevention Protocol:**

**Food Storage**

- Airtight containers
- FIFO rotation
- Proper temperature

**Cleaning**

- Daily deep cleaning
- Grease trap maintenance
- Waste management

**Maintenance**

- Seal entry points
- Fix leaks immediately
- Regular inspections

**Professional Services:**

- Daily/weekly visits
- Eco-friendly options
- Staff training
- Documentation
- Health audit preparation`,
    author: 'PestKill Expert Team'
  },
  'pest-control-warranty': {
    title: 'Understanding Pest Control Warranty Options',
    image: '🛡️',
    category: 'Guide',
    date: 'December 12, 2025',
    readTime: '4 min read',
    content: `Understanding pest control warranties helps you choose the right protection:

**Types of Warranties:**

**Treatment Warranty**

- Covers re-treatment if pests return
- Usually 30 days to 1 year
- Specific to pest type

**Service Warranty**

- Covers labor and materials
- Annual renewable
- Varies by company

**Termite Warranty**

- Long-term (5-10 years)
- Often includes annual inspection
- Transferable when selling home

**What to Look For:**

- Duration of coverage
- What's included/excluded
- Renewal terms
- Transferability
- Emergency service

**Understanding Terms:**

- "Guarantee" vs "Warranty"
- Re-treatment vs full treatment
- Annual maintenance required
- Exclusions

**Maintaining Your Warranty:**

- Keep treatment records
- Allow annual inspections
- Follow prevention tips
- Report issues immediately`,
    author: 'PestKill Expert Team'
  },
  'seasonal-pest-calendar': {
    title: 'Seasonal Pest Calendar: Year-Round Protection',
    image: '📅',
    category: 'Seasonal',
    date: 'December 10, 2025',
    readTime: '5 min read',
    content: `Different pests are active in different seasons. Here's your year-round pest calendar:

**Spring (March-May)**

- Termites: Swarming season begins
- Ants: Active and foraging
- Cockroaches: Increased activity
- Mice: Seeking indoor shelter

**Summer (June-August)**

- Mosquitoes: Peak breeding
- Flies: Major nuisance
- Cockroaches: Thriving in heat
- Bed bugs: Active travel season

**Fall (September-November)**

- Rodents: Seeking warmth
- Boxelder bugs: Invasion time
- Stink bugs: Entry seeking
- Spiders: Increased sightings

**Winter (December-February)**

- Cockroaches: Indoors only
- Rodents: Active indoors
- Silverfish: Moisture areas
- Stored product pests: Pantries

**Seasonal Prevention:**

*Spring:* Termite inspections, seal entry points, moisture control

*Summer:* Mosquito treatment, garbage management, window screens

*Fall:* Exterior treatments, rodent proofing, leaf cleanup

*Winter:* Indoor treatments, storage checks, maintenance`,
    author: 'PestKill Expert Team'
  },
  'pest-control-costs': {
    title: 'Pest Control Services: What to Expect to Pay',
    image: '💰',
    category: 'Guide',
    date: 'December 8, 2025',
    readTime: '4 min read',
    content: `Understanding pest control costs helps you budget and compare services:

**Factors Affecting Cost:**

- Property size
- Type of pest
- Severity of infestation
- Treatment method
- Location
- Service frequency

**Average Costs:**

*Homes (1BHK / 2BHK / 3BHK):*

- General pest control: ₹1,200 / ₹1,500 / ₹1,800
- Cockroach control: ₹900 / ₹1,200 / ₹1,500
- Bed bug treatment: ₹1,800 / ₹2,500 / ₹3,200
- Rodent control: ₹1,200 / ₹1,600 / ₹2,000
- Mosquito treatment: ₹1,000 / ₹1,300 / ₹1,600
- Bigger homes and villas: quote after inspection

*Anti-Termite Treatment:*

- Post-construction (existing buildings): ₹7-9/sq ft
- Pre-construction (soil treatment): ₹12-15/sq ft
- Porous pipe system: ₹22-27/sq ft

*All prices are exclusive of GST. Applicable GST is charged separately.*

*Commercial Sites:*

- General pest control: ₹1,500 per 1,000 sq ft
- Restaurant or office visit: from ₹1,500
- Larger sites: quoted after a free site survey

**What's Included:**

- Inspection
- Treatment
- Follow-up
- Warranty

**Getting the Best Value:**

- Compare quotes
- Check reviews
- Verify certifications
- Ask about guarantees
- Consider annual contracts`,
    author: 'PestKill Expert Team'
  }
};

const longDate = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
// The service a reader of each category is most likely to need.
const SERVICE_FOR = {
  'Termite Control': ['Termite treatment in Jaipur', '/termite-control'],
  'Cockroach Control': ['Cockroach control in Jaipur', '/cockroach-control'],
  'Bed Bugs': ['Bed bug treatment in Jaipur', '/bed-bug-treatment'],
  'Rodent Control': ['Rat control in Jaipur', '/rodent-control'],
  Commercial: ['Commercial pest control in Jaipur', '/commercial-pest-control-jaipur'],
  Seasonal: ['Pest control in Jaipur', '/pest-control/jaipur'],
  Prevention: ['Pest control in Jaipur', '/pest-control/jaipur'],
  FAQ: ['Pest control in Jaipur', '/pest-control/jaipur'],
  Guide: ['Pest control in Jaipur', '/pest-control/jaipur'],
};

const BlogDetail = () => {
  const { slug } = useParams();
  const guide = GUIDE_CONTENT[slug];
  const meta = getBlogMeta(slug);
  const post = guide && meta ? { ...meta, readTime: guide.readTime, content: guide.body, date: longDate(meta.date) } : EXTRA_POSTS_BY_SLUG[slug] || blogPosts[slug];
  // Not a built-in post: an article from the blog library (loaded from the server).
  if (!post) return <LibraryArticle key={slug} slug={slug} />;

  const service = SERVICE_FOR[post.category];
  const related = BLOG_INDEX.filter((p) => p.slug !== slug && p.category === post.category).slice(0, 5);

  return (
    <div className="blog-detail-page">
      <section className="blog-detail-hero">
        <div className="container">
          <Link to="/blog" className="back-link">← Back to Blog</Link>
          <span className="blog-category">{post.category}</span>
          <h1>{post.title}</h1>
          <div className="blog-detail-meta">
            <span>{post.date}</span> · <span>{post.readTime}</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="blog-content">
            <img className="blog-featured-photo" src={photoFor(post.category).src} width={photoFor(post.category).width} height={photoFor(post.category).height} alt={photoFor(post.category).alt} />
            <PostBody text={post.content} />
          </div>

          <aside className="post-next">
            {service && <Link to={service[1]} className="btn btn-primary">{service[0]}</Link>}
            <Link to="/pricing" className="btn btn-outline">Jaipur price list</Link>
          </aside>
          {related.length > 0 && (
            <nav className="post-related" aria-label="Related guides">
              <h2>Related guides</h2>
              <ul>{related.map((p) => <li key={p.slug}><Link to={`/blog/${p.slug}`}>{p.title}</Link></li>)}</ul>
            </nav>
          )}

          <div className="author-credit">
            <span className="author-icon"><User size={22} /></span>
            <div className="author-info">
              <span className="author-label">Written by</span>
              <span className="author-name">Prerit Mudgal</span>
              <span className="author-title">CEO & Founder, PestKill Pest Solutions</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default BlogDetail;