# pestkillwebsite

Website and operations console for **PestKill Pest Solutions**, Jaipur.

- `frontend/` — React + Vite website, customer dashboard, staff console, printable invoices and certificates
- `backend/` — Express API on PostgreSQL, role-based access control and audit logging. In production it also serves the built website.

## Run locally

```bash
# 1. Backend
cd backend
cp .env.example .env          # set JWT_SECRET to a long random value; leave DATABASE_URL empty
npm install
npm run create-owner          # creates your Owner login (asks for name, email, mobile, password)
npm start                     # API on http://localhost:5000

# 2. Frontend (second terminal)
cd frontend
npm install
npm run dev                   # website on http://localhost:3000
```

Without `DATABASE_URL` the backend uses an embedded PostgreSQL stored in `~/.pestkill/pglite`
(your home folder — outside the project, so OneDrive/Dropbox cannot lock or upload it; override
with `PGLITE_DIR`). Only one process can open it at a time. Set `DATABASE_URL` to use a real
PostgreSQL server instead — the SQL is identical.

## Deploy on Render (free) with Neon PostgreSQL (free)

1. **Database** — create a free project at [neon.tech](https://neon.tech) and copy the
   **connection string** (`postgresql://…?sslmode=require`).
2. **Website** — on [render.com](https://render.com): **New → Blueprint**, choose this repo.
   `render.yaml` sets everything up; fill in the values it asks for:
   - `DATABASE_URL` — the Neon connection string
   - `OWNER_NAME`, `OWNER_EMAIL`, `OWNER_PHONE`, `OWNER_PASSWORD` — your Owner login
3. After the deploy, sign in at `/login` with `OWNER_EMAIL` and `OWNER_PASSWORD`. While these two
   are set, that account is always an active Owner and that password always works — to change the
   password, edit `OWNER_PASSWORD` in Render and save (Render restarts the site). The Render logs
   show `Owner login created/ready/updated` on every start, or why it was not set.

Manual setup instead of a Blueprint (New → Web Service, Root Directory left empty):

| Setting | Value |
|---|---|
| Build Command | `npm install` (or `npm run build`) |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Environment | `DATABASE_URL`, `TRUST_PROXY=1`, `OWNER_*`; optional `JWT_SECRET` (32+ random characters) |

The root `package.json` builds the frontend and installs the backend; `npm start` runs the server,
which also serves the website. Without `JWT_SECRET`, a random signing key is generated once and kept
in the database. On Render the server refuses to start without `DATABASE_URL`, because Render's disk
is wiped on every deploy (set `ALLOW_TEMPORARY_DB=1` only for a throwaway demo).
Do not set `NODE_ENV=production` at build time (the frontend build needs its dev tools).
Render's free web service sleeps after 15 minutes without visitors; the first visit after that
takes about a minute. Data is safe in Neon either way.

**Moving old data:** `npm run migrate-sqlite` (in `backend/`, with `DATABASE_URL` set) copies an old
`pestkill.db` SQLite file into PostgreSQL. It needs `npm install better-sqlite3 --no-save` first.

## Roles

| Role | Access |
|------|--------|
| Owner | Everything: analytics, bookings, schedule, invoices, customers, team, permissions, audit log, revenue |
| Manager | Only what the owner grants in **Admin → Permissions**. Managers can never create staff, change roles, see revenue or edit permissions. |
| Technician | Own assigned jobs: visit details, directions, visit report, mark completed |
| Client | Own bookings, invoices, treatment certificates, complaints, orders and profile |

Permissions are checked on the server for every request, and changes apply immediately.
Only the owner can edit or delete an invoice (Admin → Invoices, pencil and bin icons). Totals are recalculated
from the line items, the invoice number never changes, a deleted invoice's number is never issued again, and
every edit and deletion is written to the audit log.

**Shop orders (owner).** In Admin → Shop orders, open an order: *Edit order* changes the quantity or rate of each
line (or removes a line), the delivery address, mobile, payment method and notes; the total is recalculated and
tracked stock moves by the difference. *Delete* removes the order for good and returns its stock. Managers keep
status and payment updates only. Every edit and deletion is in the audit log.

**Field work and attendance.** Technicians (and managers) see an attendance card at the top of *My jobs*:
- *Check in* / *Check out* once a day, with the phone's location if they allow it. Starting a job without checking
  in checks them in automatically. Checking out while a job is still in progress asks first.
- *Start job at site* saves the start time and location; *Mark completed* saves the finish time and location, so the
  time spent at the customer's place is known.
- *Chemicals used* is a list of product, quantity and unit (ml, L, g, kg, nos, tube, sachet, station), with names
  suggested from the shop catalogue. The list also appears on the treatment certificate.
- **Admin → Attendance & work** (owner, and managers with reports or assigning rights): for today, 7 days, 30 days
  or any range up to 3 months, per person: days present, hours worked, services done, time at customers' places,
  days without check-out and total chemicals used, and each day's check-in/out (with map links) and jobs. The owner
  can correct a day's times with a note. *Export CSV* downloads it all.

**Warranty on invoices.** In the invoice form, choose a warranty period (30 days to 10 years, or *Custom…* such as
"18 months"), the start date and the terms (standard terms are filled in and can be changed). The start date
defaults to the treatment date of the booking. The invoice list shows the period and the days left, the printed
invoice has a warranty box (period, valid from, valid till, terms), and the customer sees it in *My account →
Invoices*. When the booking has no warranty yet, it takes the invoice warranty, so the Warranty Wallet, one-tap
claims and the QR certificate show it too. Choose *No warranty* to remove it.
Customers see bookings and invoices linked to their account (bookings made while signed in,
or invoices created from those bookings).

## Sign-up checks

- **Email OTP:** a 6-digit code is emailed before the account is created (valid 10 minutes, 5 tries,
  resend after 60 s, max 5 codes/hour per email, rate-limited per IP; stored only as a hash). Free with
  Gmail: set `GMAIL_USER` and `GMAIL_APP_PASSWORD` (Google Account → Security → 2-Step Verification →
  App passwords). Without these, the code is shown on screen only when `NODE_ENV=development` (set in
  `backend/.env` for local work) or `test`; anywhere else sign-ups and password resets are refused until
  email is set up, so a code can never leak on a live server.
- **Real emails only:** temporary inboxes (mailinator, yopmail, 10minutemail…) and common typos
  (gmial.com) are rejected; on the live site the domain must accept mail (DNS MX check).
- **Real mobiles only:** exactly 10 digits starting 6–9 (optional +91), no fakes like 9999999999 /
  9876543210 / 9898989898, and one account per number.
- **Abuse filter:** names, firm names, booking/career forms and complaints reject abusive words in
  English, Hinglish and Devanagari (including tricks like ch00tiya, f.u.c.k), fake names (test, asdf),
  names with numbers, and staff-looking names (Admin, PestKill). Real names such as Gandhi, Shital or
  Chodankar are not affected. Word lists: `backend/src/utils/antiAbuse.js`.
- SMS OTP for mobile numbers can be added later (Fast2SMS / MSG91); the `phone_verified` column is ready.

Run the backend tests with `npm test` in `backend/`.

## PCO shop

`/shop` sells professional products (Envu, Syngenta, Heranba, Arbuda) to **licensed pest control
operators only**:

1. A buyer creates an account and applies at `/pco-account` with firm name, licence number and address.
2. The owner (or a manager with **PCO buyer accounts** permission) approves it in **Admin → PCO buyers**.
3. Approved buyers check out from the cart; orders appear in **Admin → Shop orders**. Payment is
   cash on delivery, UPI or bank transfer, confirmed by phone. Cancelling an order returns stock.
4. **Payment status** starts as *Unpaid*. Staff with order rights record a payment in the order drawer with a
   reference (UPI/bank UTR, or cash receipt). Nothing marks an order paid automatically. There is no payment
   gateway.
5. **Expired product replacement**, the only replacement offered: on a shipped or delivered order, the buyer
   reports the product, batch number, expiry date (must already have passed) and 1–3 label photos from
   *My account → Shop orders*. Staff approve, reject (with a reason) or mark replaced under
   **Admin → Shop orders → Expired-product replacement requests**. Photos are private.

Prices: customers see an MRP only when it is verified in one of three ways:
- **Checked against the printed pack**: staff tick the box in the product drawer.
- **Imported from a manufacturer MRP list**: Admin → Products → *Import MRP list*.
  - Paste "Brand, Product, Pack, MRP" lines (straight from Excel).
  - Preview, tick the confirmation, then apply.
  - Exact packs are updated, "Standard pack" placeholders get their real size, and new pack sizes are added.
  - Rows that don't match, or that would conflict with a running offer, are reported and not applied.
- **Matched to a public page** showing the same product and pack with a labelled MRP.
  - The URL and date are recorded in `backend/src/data/mrpSources.js`.
  - 40 packs were checked this way on 2026-11-26.

- **Matched reference price** (Admin → *Reference prices*, status *Matched*): when our own MRP is not verified,
  the matched reference MRP is shown. A matched reference selling price below the MRP (or with no MRP) is shown
  as the *Shop price* and charged at checkout. Changes in the register show in the shop at once; set a row back
  to *Needs review* to take its price off the shop.

Everything else shows "Price on request" with a WhatsApp quote button and cannot be ordered online at that
price. Changing an MRP clears its verification. Placeholder pack names are shown to customers as "Pack size on
request". An optional **PCO price** (≤ MRP) is shown only to approved buyers.

**PCO eligibility** (server-side, for both approval and ordering): approved status **and** a recorded licence
validity date that has not passed. Records without a validity date do not qualify. The buyer has to re-submit.

**Managing prices, offers and photos (Admin → Products):**
- Click a product to edit everything, set an **offer** (price below MRP, offer name, end date — shown to
  everyone with "% off" until the end of that day in IST), or drag a new photo onto it.
- **Edit prices & offers** opens a spreadsheet-style editor for the products currently filtered: change
  MRP, offer, PCO price and stock inline, fill "10% off" for a whole brand/category in one click, change
  photos per row, then **Save** — all rows are saved together, or none if any row is invalid.
- Customers always pay the lowest of MRP, a running offer and (for approved buyers) the PCO price.

The catalogue (`backend/src/data/productSeed.js`, 144 packs) and the official brand pack photos
(`backend/src/data/product-images/`) are loaded on start-up whenever `CATALOG_VERSION` increases. New
products are added; products you have edited in the console are never overwritten. MRPs taken from public
listings are marked **"Check"** until you tick "I have checked this MRP against the printed pack";
products without an MRP show "Price on request". Stock left empty means "not tracked".

### Shop tools and PCO verification

- **Shop by pest**: products are tagged by pest. Tags are detected from the product text, or you can set them
  in Admin → Products.
- **Product page**: the page shows the following.
  - An automatic Hinglish product guide (`frontend/src/lib/productGuide.js`).
  - How to use, storage and FAQs, which you edit in admin.
  - Products with the same active ingredient.
  - Photo zoom and a WhatsApp bulk-order button.
- **Dose calculator** (`/shop/dose-calculator`): it works only for products whose label rate has been entered in
  admin. It never guesses a dose.
- **Downloads** (`/shop/library`): staff upload TDS, MSDS and label PDFs in Admin → Products.
- **PCO verification**: to apply, a buyer must upload a copy of their licence and give its validity date.
  - The GSTIN is checked, including its check digit and state code.
  - An expired licence pauses ordering until the licence is renewed.
  - Staff view the uploaded documents in Admin → PCO buyers.
- **Catalogue version 5** adds Kalyani and other missing products. Packs without a known size show as
  "Standard pack". Reference MRPs are marked "Check" until you verify them against the pack.

### Technical documents (SDS / MSDS, labels, TDS, certificates)

- **Admin → Products → product → Technical documents**: upload PDF, JPG or PNG files (5 MB each).
  - Each document has a type, title, manufacturer, version, issue and revision dates, a description and a
    visibility setting: everyone, verified PCOs and staff, or staff only.
  - You can replace a file with a newer revision or delete it. Deleting needs the `products.delete` permission.
- **Admin → Technical documents** lists every document so you can search, edit, replace or delete it.
- **Customers** see the type, version, last update and size, with **View** and **Download** buttons, on the
  product page and in `/shop/library`.
  - If nothing has been uploaded, the page says so and offers a WhatsApp request.
  - Hidden documents return "not found".
- API: `/api/documents`. Old `/api/products/:id/documents/:kind` links redirect to the newest public file.

### Dosage calculator: verified label data only

- Page: `/shop/dose-calculator`. Activities:
  - termite pre-construction (plinth, perimeter, strip-trench or pit foundations);
  - termite post-construction;
  - cockroach, bed bug, general and mosquito residual spray;
  - larvicide;
  - rodent bait.
- Metric and imperial units are supported. Derived measurements show as you type. Results include a breakdown,
  water, pack count, cost (when the pack has a price) and a printable report.
- **Any product** (the default when no verified record exists):
  - Pick brand → product → pack from the live catalogue, filtered to the pest.
  - Every dose figure is shown in an editable field, with its source underneath.
  - Termite starting figures come from IS 6313 (Parts 2 and 3) : 2001, in `frontend/src/lib/doseReference.js`:
    - 5 L/m² horizontal;
    - 7.5 L/m² vertical;
    - 2.25 L per running metre on the perimeter;
    - drill holes about 300 mm apart, up to 1 L per hole.
  - Chlorpyrifos EC dilution is worked out from the standard's 1.0% a.i. (20% EC → 50 ml/L).
  - Chemicals the standard does not list (imidacloprid, bifenthrin, fipronil…) and all non-termite activities
    are left empty, marked "Enter from the product label". Nothing is calculated until a figure is entered.
- **Verified label data** (tab): records your team enters from the label and verifies, as below.
- Staff enter verified rates from the product label under Admin → Products → product → *Label dosage*.
  - A record is used only after an **owner or manager verifies it**. They must attach the uploaded label, TDS or
    SDS, or write a source reference, and confirm that every number matches.
  - Changing any number makes the record unverified again.
  - Without verified data, the calculator works out the measurements only and shows "Technical verification
    required".
- The calculator logic is in `frontend/src/lib/doseEngine.js`, tested by `npm run test:unit` in `frontend/`.

### Knowledge Centre, home slider and explore drawers

- `/knowledge` has 13 species guides in English and Hindi. `?lang=hi` switches all the content, not just the
  labels.
  - Each guide covers identification, scientific name, life cycle, behaviour, habitat, signs, risks,
    prevention, physical control, professional treatment and related products and services.
  - The guide content is in `frontend/src/data/knowledge.js`.
- **Home slider**: 12 pest categories. It has autoplay with pause, previous/next buttons, swipe, arrow keys and
  dots. It respects reduced motion, and shows a fallback when a photo is missing.
- **Explore drawers**: tabs on the left edge on desktop, or the *Explore* button in the bottom bar on phones.
  - Brands come from the live catalogue.
  - Pests show product counts.
  - The professional roles are PCO, architect, builder and contractor. Each opens its resources and a project
    enquiry form with the subject filled in.
  - The drawer closes with Escape or a click outside, and keeps keyboard focus inside while open.
- **Bottom bar on phones**: Home, Shop, Explore, Guides and Call. The product buy bar sits just above it.
- **Admin → Brands & categories**: rename a brand or category on every product at once.

### Licences, technical standards and reference prices

- **Licences** (Admin → *Licences*, owner only):
  - Pest Control Licence `PCO/Jaipur/DD/2025-26/68`, for services.
  - Pesticide Sale Licence `SL/Jaipur/DD/2025-26/63`, for product sales.
  - Where they appear:
    - the *Licensed Operations & Professional Credentials* section on Home, About, city pages, Contact and
      `/technical-standards`;
    - the footer;
    - the pest control licence on service pages and service enquiry and booking forms;
    - the sale licence on the shop, product pages, cart/checkout and invoices.
  - The numbers are also in `frontend/src/data/businessConfig.js`, so they are in the pre-rendered HTML.
  - Issuing authority and validity are **shown only after you upload the licence copy and mark it verified**.
    Changing the number, authority or dates, or replacing the copy, makes it unverified again.
  - **Licence copies are private.** The public site shows the numbers only, never a link to the copy. In
    Admin → Licences, *View* opens the copy through a link that is valid for 5 minutes and bound to your
    account. Every link and view is written to the audit log. Responses are `no-store` and `noindex`.
    Watermarking is not applied. Screenshots cannot be prevented in a browser.
  - *Hide from website* removes a licence everywhere.
- **Technical standards** (Admin → *Technical standards*; public page `/technical-standards`):
  - IS 6313 Parts 1–3 are recorded from archived copies of the standards, with the source link.
  - The 2022 editions mentioned in the brief could not be confirmed. They are stored as *Not confirmed* and kept
    hidden.
  - The page says plainly that listing a standard is not a claim of BIS certification.
  - A label dose record can link to a standard for reference. Its rates still come from the label.
- **Reference prices** (Admin → *Reference prices*): 88 market prices from bharatpest.in, checked 2026-11-24.
  - Each entry stores the source URL, price/MRP, pack, date checked and match status.
  - Only exact brand + name + pack matches were linked automatically (26). The rest are *Needs review*.
  - The table compares with our MRP and selling price and exports CSV. It never edits the product records, but
    a *Matched* row's MRP and price are what customers see and pay in the shop (see *PCO shop* above).
- **Product photos**: each photo stores credit, source URL and permission note. Edit these in the product drawer,
  under the photo. Seeded catalogue photos are credited as the brand's official product image. *No photo* in
  Admin → Products lists products still missing a photo.
- **Shop formulation filter**: SC, EC, Gel and so on, alongside the pest, brand and category filters.

### Logo and motion

- Logo files are in `frontend/public/images/brand/`: the emblem, the full logo, the favicon and the touch icon.
- Site-wide motion lives in `frontend/src/components/Motion.jsx`: scroll reveal, a progress bar, magnetic buttons
  and card tilt. It is turned off for visitors who prefer reduced motion.

## Customer trust features

- **Warranty Wallet**: in *My account*, each completed booking shows how many warranty days are left, based on
  the warranty you enter when you complete the job (for example "90 days" or "1 year"). While the warranty is
  active, the customer can ask for a free re-treatment with one tap. Requests appear in
  **Admin → Warranty claims**, where you can schedule a visit, mark it resolved, or decline it with a note.
  Only one claim per booking can be open at a time.
- **Service proof photos**: technicians add before and after photos from **My jobs**. Managers add them from the
  booking drawer. The limit is 8 photos per job. Customers see the photos, the visit report and the products used
  under *Service proof*.
- **QR-verified certificates**: each treatment certificate has a QR code that opens `/verify/<booking ref>`.
  The page shows whether the certificate is genuine and gives the service, date and warranty. The customer's
  name is partly hidden and the phone number and address are never shown.
- **Pest Identifier** (`/pest-identifier`): five quick questions give the likely pest, how serious it is, and
  the starting price. Customers can then book or send a photo on WhatsApp.
- **Safe Home plan**: when booking, customers can tick kids, pets, elders, pregnancy, asthma or an aquarium. Their
  booking then shows a prep checklist and a suggested re-entry time. This is general guidance. The technician's
  advice and the product label always come first.
- **Track my request** (`/track`): customers enter the booking reference and the mobile number they booked with
  to see progress (received, called, scheduled, in progress, completed) and warranty days left. Nothing else is shown.
- **PestKill AI**: a chat button on every public page (not in the staff console). It answers in English, Hindi or
  Hinglish from PestKill's own data: official service prices, shop prices, Knowledge Centre guides, policies,
  verified label doses and standards. It cites sources, never invents doses, prices or warranties, and can identify
  a pest from a photo. It runs on Google's free Gemini API: set `GEMINI_API_KEY` (free key from
  [Google AI Studio](https://aistudio.google.com/apikey)). The main model is Gemma 4 (`gemma-4-26b-a4b-it`); when it
  is busy or its free quota runs out, `gemini-flash-lite-latest` answers instead. Names, addresses, phone numbers
  and emails are not sent to Google, and photos are not stored. Limits: 40 questions a day per visitor, 100 per
  customer, 300 per staff member (changeable). Answers appear word by word as they are written; visitors can stop an
  answer, copy it, rate it, or hand over to the team on WhatsApp with their question filled in. Suggested questions
  follow the page (shop, termite, bed bugs, cockroaches, rodents).
  **Admin → PestKill AI** (owner):
  - *Overview*: *Test connection*, answers per day, errors, average answer time and feedback.
  - *Settings*: switch the AI off or on at once (no redeploy), daily limits for visitors, customers and staff, and how
    long chats are kept (default 180 days; older chats are deleted automatically every day).
  - *Knowledge notes*: short facts the AI answers from, such as a current offer, Sunday timings or holidays. Pause a
    note to stop using it. Notes never override the safety rules (doses only from verified labels, prices only from
    the price list).
  - *Conversations*: every chat, a *Not helpful* filter, search, the full transcript, CSV export and delete.

Run `npm test` in `backend/` to run the API tests, which cover these features.

## Business details, prices and content rules (release 2026-11)

- **Identity** (`frontend/src/data/businessConfig.js`):
  - PestKill Pest Solutions; founder & CEO Prerit Mudgal; https://pestkillsolutions.in;
  - GSTIN 08GAEPM4144P1Z5; Udyam UDYAM-RJ-17-0584915; PMAR member (number shown only when entered in `pmarNumber`).
  - With the GSTIN set, invoices are titled *Tax Invoice*.
- **Service prices** (rate list 2026–27), all exclusive of GST and set only in `frontend/src/data/pricing.js`.
  Every page, the booking estimate, structured data and PestKill AI read them from there. The public page
  **`/pricing`** shows the whole list:
  - homes, per service (1BHK / 2BHK / 3BHK): general pest control ₹1,200 / 1,500 / 1,800; cockroach ₹900 / 1,200 / 1,500;
    ant ₹800 / 1,000 / 1,300; bed bug ₹1,800 / 2,500 / 3,200; mosquito ₹1,000 / 1,300 / 1,600; lizard ₹900 / 1,200 / 1,500;
    silverfish ₹1,000 / 1,300 / 1,600; rodent ₹1,200 / 1,600 / 2,000;
  - anti-termite per sq.ft. (unchanged): post-construction ₹7–9, pre-construction ₹12–15, porous pipe ₹22–27;
  - commercial: general ₹1,500 and cockroach ₹1,200 per 1,000 sq.ft.; warehouse ₹1,800 per 1,000 sq.ft.; rodent ₹2,000+ per
    visit; mosquito fogging ₹2,500+ per acre; fly control ₹2,000+ per visit; restaurant / office ₹1,500+ per visit;
  - specialised: bird net ₹18–30/sq.ft.; bird spikes ₹120–180/running ft.; bee hive ₹1,500–5,000/hive; wood borer ₹15–25/sq.ft.;
    snake rescue, fumigation and wildlife removal after inspection;
  - AMC from ₹3,500 (Basic), ₹5,500 (Standard), ₹8,500 (Premium) per month; industrial, hotel and hospital AMC by quotation;
  - larger homes and complex sites are quoted after inspection.
  - The GST note is shown next to prices and in structured data (`valueAddedTaxIncluded: false`).
- **Pan-India service from Jaipur**: copy says teams are dispatched from Jaipur.
  - Online booking collects state, city and PIN code and shows how the visit will be planned (`frontend/src/lib/serviceArea.js`).
  - A booking is a *request* until the team confirms availability on a call.
- **Claims**: unverified figures were removed:
  - ratings, satisfaction guarantees, warranty periods, same-day promises, "local teams", government-project counts and absolute safety claims;
  - the unverifiable testimonials were also removed from the home page.
  - Warranty periods, years of experience and client names were set by the Owner in Dec 2026 (`frontend/src/data/warranty.js`, `businessConfig.js`). Add any other claim only with evidence.
- **Social media**: no social links or icons for this release. `socialProfiles` stays empty, so nothing is added to structured data.
- **Footer**: policy links, "© <current year> PestKill Pest Solutions. All Rights Reserved." and
  "Designed & Created By Prerit Mudgal". Only the name is a link, to https://wa.me/916375338302 in a new tab.
- **Policy pages**: `/privacy-policy`, `/terms`, `/shipping-delivery`, `/replacement-policy` (expired-on-supply
  only), `/disclaimer`. The text is in `frontend/src/data/policies.js`.
- **Lead forms when the server is down**: the form shows a *Send my details on WhatsApp* button the visitor taps.
  Nothing opens automatically, because phones block that. It never shows a false "received" message.

## Production deployment checklist

1. Review the branch `release/production-readiness` and merge it to `main` only after approval.
2. On Render, set `SITE_URL=https://pestkillsolutions.in` so canonical links and the sitemap use the real domain.
3. Keep `JWT_SECRET` (32+ characters), `DATABASE_URL`, `OWNER_*` and mail settings as they are. For PestKill AI add
   `GEMINI_API_KEY`, then press *Test connection* in Admin → PestKill AI.
4. After deploy, the database adds the new columns and tables automatically. Nothing is dropped or reset.
5. In Admin → Products → *Import MRP list*: paste each manufacturer's current MRP list. Until then, products without a verified MRP show "Price on request".
6. In Admin → Licences: upload both licence copies, enter the authority and validity exactly as printed, and mark them verified.
7. Check the PCO buyers list. Any approved buyer without a licence validity date must re-submit before ordering.
8. Open the home page, a service page, the shop, a product, the cart and `/book` on a phone and on a desktop.
9. Render's free plan sleeps after 15 minutes without visitors; the first visit after that takes about a minute.
   For a business site, use a paid instance (Starter) so customers never wait.

## Quality checks

| Command | What it runs |
|---|---|
| `npm run lint` in `frontend/` and in `backend/` | ESLint (React and hooks rules on the frontend). |
| `npm test` in `backend/` | API tests: authentication, roles, bookings, shop, PCO verification, password reset, SEO pages and security headers. |
| `npm run build && npm run test:e2e` in `frontend/` | Browser tests in Microsoft Edge on the production build. |

The browser tests:
- check that every public page loads without console errors or Content-Security-Policy violations;
- run accessibility checks (axe, WCAG 2 AA);
- run the main journeys end to end: booking (with location check), sign-up with email code, password reset, shop and cart, the staff console, access control, 404 pages and the mobile menu;
- check the footer credit and the absence of social links, the WhatsApp fallback when the server is down, the official prices and GST note, and that removed claims stay removed.

To use another Chromium-based browser, set `E2E_BROWSER_PATH`.

## Security notes

- **Passwords**: passwords are hashed with bcrypt.
  - Forgot password uses a 6-digit email code that expires after 10 minutes and allows 5 attempts.
  - Changing or resetting a password signs out every other device.
  - Login takes the same time whether or not the email exists, so it cannot be used to find accounts.
- **Headers**: web pages get a strict Content-Security-Policy. Inline scripts run only if their hash matches.
  - Every response also gets `nosniff`, `X-Frame-Options: DENY`, a referrer policy and HSTS (on Render).
- **Uploads**: photos, PDFs and licence copies are checked by type, size and real file content (magic bytes).
  - SVG is not accepted.
- **Login tokens**: the token is kept in the browser's local storage. The CSP lowers the XSS risk this brings.
  - Requests use a Bearer header rather than cookies, so cross-site request forgery does not apply.
- **Backups**: Neon keeps point-in-time history, and the length depends on your plan. For long-term copies, run
  a regular `pg_dump` of `DATABASE_URL` to storage you control.

## Search engines (SEO)

- **Pre-rendered pages**: `npm run build` in `frontend/` builds the app, then renders every public page (about
  100) to plain HTML (`scripts/prerender.mjs`). Google, Bing, WhatsApp and Facebook see the full content, title
  and description without running JavaScript. React then takes over the same HTML in the browser.
- **One source for page metadata**: `frontend/src/seo/meta.js` sets each page's title, description, canonical
  link and structured data (LocalBusiness, Service with prices, FAQ, BreadcrumbList, BlogPosting, Product). The
  browser, the pre-renderer and the sitemap all read from it.
- **Rajasthan city pages**: `frontend/src/data/rajasthan.js` holds the city pages at `/pest-control/<city>`.
  Each page shows local pests, the peak season, prices, areas covered, nearby cities, FAQs and a Hindi section.
  To add a city, add an entry to that file. To remove one, delete its entry. The old URLs (`/jaipur`, `/kota`, …)
  permanently redirect to the new pages.
- **Server** (`backend/src/seo.js`):
  - `/sitemap.xml` lists the pages and the shop products. `/robots.txt` points to the sitemap.
  - Unknown pages return a real 404.
  - URLs with a trailing slash and moved URLs redirect with a 301.
  - Product pages get their title and description from the database.
- **Settings on Render**:
  - Set `SITE_URL` to your final address, for example `https://www.your-domain.in`. Requests to any other host,
    such as `*.onrender.com`, then redirect to it, and the sitemap and canonical links use it.
  - Optionally, set `GOOGLE_SITE_VERIFICATION` to verify the site in Google Search Console.
- **Shop pages rendered on the server**: each product page (`/shop/<slug>`) and each price-list page is built on
  the server for every request, with live data from the database, and kept in a cache for 10 minutes. The
  price-list pages are `/shop/pest/<termite|cockroach|mosquito|rodent|fly|ant|bedbug>` and `/shop/brand/<envu|…>`.
  Search engines get the full content (Hinglish guide, specs, FAQs) and Product structured data. The page data is
  sent in `#pk-data`, so the browser's first render matches the HTML. Trade (PCO) prices are never included.
- Each Rajasthan city page also has a "Pest control chemicals supply in &lt;city&gt;" section linking to the
  price-list pages.
- Add your Google Business Profile, Facebook and Instagram links to `socialProfiles` in
  `frontend/src/data/businessConfig.js`.

## Where website forms go

Book Online, inspection, quote, contact and careers forms are saved to the database and appear in
**Admin → Bookings / Applications**. If the API cannot be reached, the form falls back to WhatsApp
so no enquiry is lost.
