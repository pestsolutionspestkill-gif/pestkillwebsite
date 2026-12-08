# PestKill Pest Solutions: Feature Inventory

**Date:** 8 December 2026. **Branch:** `audit/production-mission`.
Status labels are the same as in [PESTKILL_COMPLETE_AUDIT.md](PESTKILL_COMPLETE_AUDIT.md).

"Tested" means an automated test covers the feature. The **Evidence** column names the test: **BE** = backend `api.test.js` / `ai.test.js`; **E2E** = browser test in `frontend/e2e/site.e2e.mjs`; **Unit** = `frontend/test`.

All tests ran against a local server with an in-memory database, a stand-in for Gemini and no real email. Features that depend on Gmail, Neon or the real Gemini service are therefore marked as needing external configuration as well.

## 1. Public website

| Feature | Evidence | Status |
|---|---|---|
| Home page: hero, pest slider, services, founder note, FAQs | E2E public pages, journey 5 (mobile swipe) | Fixed and tested |
| Intro animation: home page only, once per visit, Skip button, reduced motion | E2E "intro" | Fixed and tested |
| Rate list `/pricing`: residential, commercial, specialised, AMC; GST note | E2E "prices and claims" | Fixed and tested |
| Anti-termite rates: pre-construction ₹12–15, post-construction ₹6–10, porous piping ₹22–27 per sq.ft. + GST | E2E "prices and claims", BE "AI chat: verified sources with site prices" | Fixed and tested |
| Service pages (`/services`, `/services/:slug`, termite, cockroach, bed bug, rodent, anti-termite piping) | E2E public pages, journey 1 | Tested |
| City pages `/pest-control/:city` (pre-rendered) | E2E public pages, SEO crawl | Tested |
| Pest library and pest detail, Knowledge centre (English and Hindi) | E2E journey 3, axe | Tested |
| Business and sector pages, IPM, technical standards, locations, careers | SEO crawl (status, H1, metadata) | Tested for loading and metadata only; page logic not tested |
| Blog list and 16 articles | SEO crawl; pre-rendered body unchanged | Tested for loading and metadata. Some claims need the owner's review (see audit O-01 to O-04). |
| Contact and About with the office map | E2E "map shows the office address", live browser check | Fixed and tested (owner to confirm the pin) |
| Policy pages (privacy, terms, shipping, replacement, disclaimer) | E2E public pages | Tested for loading. Legal text not reviewed by a lawyer: needs owner approval. |
| Licence numbers shown site-wide, also without JavaScript | E2E journey 6, BE "licences" | Tested. Numbers not checked against government records: needs owner approval. |
| Footer: current year, developer credit, no social links | E2E "footer" | Tested |
| Error screen when a page fails, with one automatic reload after a new deploy | E2E "error screen" | Fixed and tested |
| 404 page and old-URL redirects | E2E "unknown pages", BE "search engines" | Tested |
| Mobile menu, explore drawer, no sideways scroll from 360 to 1440 px | E2E mobile, explore drawer, responsive | Tested |

## 2. Customer journeys

| Feature | Evidence | Status |
|---|---|---|
| Online booking `/book` saved to the database | E2E booking, BE bookings | Tested |
| Lead forms with WhatsApp fallback when the server is down | E2E "lead forms" | Tested |
| Track a request (reference + mobile) | E2E track, BE track | Tested |
| Sign up with email OTP, sign in, wrong password, reset password | E2E accounts, BE OTP and password tests | Tested with on-screen test codes. Real email delivery needs external configuration (Gmail). |
| Customer dashboard: own bookings, invoices, warranties, claims | BE bookings / warranty wallet, E2E invoice warranty | Tested |
| Warranty verification by QR `/verify/:ref` | BE warranty wallet | Tested |
| Pest identifier (photo) | BE "AI chat: photos go as inline data" | Upload path tested. Identification quality depends on the live Gemini service and was probed manually; results are labelled provisional. |

## 3. Shop and PCO

| Feature | Evidence | Status |
|---|---|---|
| Catalogue with pest, brand and formulation filters; landing pages | E2E shop, journey 2, BE shop | Tested |
| Product page: details, documents (SDS), dose rate, share, recently viewed | E2E journey 2, "recently viewed", BE technical documents | Tested |
| Prices from verified MRP and reference prices; unverified MRP shows "price on request" | BE "shop prices come from matched reference prices", E2E MRP import | Tested |
| Cart and checkout for PCOs: quantities, remove, manual payment reference | E2E journey 7, BE orders | Tested. **No payment gateway, by design.** |
| PCO account approval with a valid, unexpired licence | BE "PCO eligibility" | Tested |
| Dose calculator (IS 6313 starting figures, label entry) | E2E dose calculator, BE dosage records | Tested |
| Expired-product replacement with photos | BE orders | Tested |

## 4. Staff console and roles

| Feature | Evidence | Status |
|---|---|---|
| Roles: owner, manager (permission list), technician, client | BE roles, E2E access control, team | Tested; security probe 64/64 |
| Owner manages products, photos, licences, standards, reference prices | E2E journey 8 | Tested |
| MRP price-list import with preview and confirmation | E2E and BE MRP import | Tested |
| Invoices: unique numbers, edit and delete (owner only), warranty, print | BE invoices, E2E invoice warranty | Tested |
| Shop orders: owner edits and deletes, stock returned | BE orders, E2E shop orders | Tested |
| CSV export of bookings and invoices, with formula injection neutralised | E2E export | Tested |
| Field work: technician attendance with location, job start and finish, chemicals, work report | BE field work, E2E field work | Tested. Phone GPS accuracy not tested on real devices. |
| Warranty claims, complaints with abuse filter | BE claims and complaints, E2E staff console | Tested |
| Technical documents: upload, visibility, replace, delete | BE technical documents, E2E journey 4 | Tested |
| Careers applications | Not covered by a dedicated test | Implemented, not tested |

## 5. PestKill AI

| Feature | Evidence | Status |
|---|---|---|
| Chat on every public page; answers with links; chat kept across pages | E2E "PestKill AI", BE AI tests (9) | Tested against a stand-in model |
| Prices quoted from the rate list and shop prices only | BE "site prices", "product prices" | Tested |
| Refuses dosage advice, prompt injection, other customers' data and discounts | Manual probe against live Gemini (earlier in this audit) | Fixed, not independently verified (manual probe, not automated) |
| Health-safety rule (no "completely safe" claims, poisoning → 112) | Prompt text | Implemented, not tested against the live model |
| Backup model on busy or over quota; on/off switch; daily limits; conversation review | BE AI admin and handover tests, E2E AI console | Tested |
| Personal details never sent to Google | BE "personal details never leave the server" | Tested |
| Live answers | — | Needs external configuration (`GEMINI_API_KEY`). The free tier has daily limits. |

## 6. Platform

| Feature | Evidence | Status |
|---|---|---|
| Pre-rendered public pages (121) with their own CSS in the HTML | E2E "page styles", build check | Fixed and tested |
| Sitemap (335 URLs), robots, canonical links, JSON-LD | BE "search engines", SEO crawl | Tested. Correct domain needs `SITE_URL`: external configuration. |
| Security headers and hash-based CSP | BE "security headers", E2E (no CSP violations) | Tested |
| Rate limits on OTP and login | BE rate-limit test (`KEEP_LIMITS=1`) | Tested. Limits are in memory and reset on restart. |
| Payment gateway | — | Not included, by design (mission rule) |
