# PestKill Pest Solutions: Complete Production Readiness Audit

**Date:** 8 December 2026
**Branch:** `audit/production-mission` (based on `main` at `92996c4`)
**Scope:** Full website: public pages, booking, accounts, shop and PCO accounts, staff console and roles, PestKill AI, security, SEO, performance, accessibility, backend and database, integrations, tests and deployment.

This audit does not claim the site is free of defects. It reports what was checked, what was changed, and what still needs a person, a setting or a decision.

## Status labels used in every report

| Label | Meaning |
|---|---|
| **Fixed and tested** | Changed, and an automated test or a repeatable measurement shows it working. |
| **Fixed, not independently verified** | Changed and checked by the person who made it, but there is no automated test, or the test cannot show the original failure. |
| **Implemented, not tested** | Built or changed, but not exercised end to end. |
| **Needs external configuration** | Works only after something is set up outside the code (hosting settings, email, domain, Google). |
| **Needs owner approval** | A business, legal or pricing decision that only the owner can make. |
| **Still unresolved** | Known, not fixed in this pass. |

## How the audit was done

1. **Discovery.** Read the code for all 45 routes in `App.jsx`, 19 API route files and the database schema. Built the production bundle and ran it locally with an in-memory database.
2. **Automated test suites.** Backend: 49 tests. Frontend unit: 15 tests. Browser end-to-end in Microsoft Edge: 38 tests, including axe accessibility checks.
3. **Security probe.** 64 hostile requests against the running server: IDOR, role escalation, JWT tampering, `alg=none`, price and quantity manipulation, stock abuse, SQL injection, oversized bodies, malformed JSON.
4. **SEO crawl.** All 335 sitemap URLs plus 7 extra pages: titles, descriptions, canonicals, `noindex`, H1 count, image `alt` text, JSON-LD.
5. **Performance measurement.** Throttled mobile profile in Edge (4× CPU slowdown, about 1.6 Mbps, 150 ms latency): FCP, LCP, CLS, page weight and sideways scrolling on 8 key pages, before and after the fixes.
6. **PestKill AI probe.** Multilingual questions, prompt injection, dosage requests, requests for other customers' data, discount requests, photo identification, and over-quota handling.
7. **Business information check.** Prices, address, map, phone, licences and marketing claims compared against the owner's reference data.

## Findings and fixes in this pass

Severity: **P0** = site down or data/security breach. **P1** = wrong business information or a broken key journey. **P2** = noticeable quality, performance or maintainability issue. **P3** = polish.

| ID | Sev | Area | Finding | What was done | Status |
|---|---|---|---|---|---|
| A-01 | P1 | Business info | Post-construction anti-termite was shown as ₹7–9/sq.ft. The owner's rate is ₹6–10. Three blog articles also had hard-coded anti-termite prices that would drift from the rate list. | The owner approved ₹6–10. It is set once in `frontend/src/data/pricing.js`. The blog articles now read the rate list, so `/pricing`, city pages, booking, blog, structured data and PestKill AI all show one value. Pre-construction ₹12–15 and porous piping ₹22–27 were already correct and are unchanged. | Fixed and tested |
| A-02 | P1 | Legal / claims | The first-visit intro said "Pest-free. **Guaranteed.**", an unconditional guarantee. Actual warranties are conditional and written on the invoice. | The owner approved "Pest-free. Done properly." | Fixed and tested |
| A-03 | P1 | UX / SEO | The 3-second intro played on the first page of every visit, including city, service and shop pages that visitors reach from Google, which delayed their content by 3 seconds. | The owner approved showing it on the home page only. It still plays once per visit and has Skip, Escape and reduced-motion support. | Fixed and tested |
| A-04 | P1 | Business info | The Contact and About maps used fixed coordinates about 13 km east of the office. | Both now use a place search for "Balaji Tower 1st, Vidhyadhar Nagar, Jaipur". In a live browser check the pin lands on "Balaji tower 1st", Sector 5. The owner should still confirm it is the right building. | Fixed and tested (owner to confirm the pin) |
| A-05 | P1 | Reliability | No error boundary. If a page's code failed to download, for example in a tab left open across a new deploy, the whole site went blank. | Added `ErrorBoundary`. A failed page download reloads once to get the new version, with a 30-second guard against reload loops. If it still fails, the visitor sees a page with Reload, Home and Call buttons. Page errors elsewhere no longer blank the site, and moving to another page clears the error. | Fixed and tested |
| A-06 | P1 | Performance | Pre-rendered pages did not link their own stylesheet. It arrived later with the page code, so pages first showed unstyled and then jumped. Measured CLS: Jaipur 0.488, piping 0.414, shop 0.318, booking 0.27, pricing 0.227. Google treats anything above 0.1 as poor. | The build now writes each page's stylesheet and a preload of its code into that page's HTML, for pre-rendered pages and for the shop pages the server renders on request. The build stops if a page is missing from the mapping. CLS is now 0 to 0.004 on all 8 measured pages. | Fixed and tested |
| A-07 | P2 | Performance | Text jumped when the Inter web font replaced the fallback font. | Added an "Inter Fallback" font: Arial resized to Inter's measurements. **Limit:** this applies only where Arial is installed (Windows, macOS, iOS). Most Android phones do not have Arial, so the change does nothing there. | Fixed and tested on Windows / Edge only |
| A-08 | P2 | Performance | The product page jumped by 0.235 when the product photo arrived. The photo had no reserved space and was lazy-loaded even though it is the page's main image. | The photo now has a reserved square box and loads immediately with high priority, on the product page only. Product page CLS 0.235 → 0, LCP about 1.8 s. | Fixed and tested |
| A-09 | P2 | Performance | The home page downloaded 1.76 MB on first view. Three pest-slider photos (about 750 KB) loaded eagerly although they are below the fold on phones, and a 64 px founder badge used a 106 KB PNG. | Slider photos now load lazily, and the badge uses a 4 KB 128 px WebP crop of the same photo. Home page weight is now about 1.2 MB. | Fixed and tested |
| A-10 | P2 | Performance | The home hero image had no dimensions or priority hint. | Added `width`, `height` and `fetchpriority="high"`. | Fixed and tested |
| A-11 | P2 | PestKill AI | The prompt's estimate example used real-looking rupee figures, which the model could repeat as prices. There was also no explicit rule against health-safety claims. | The example now uses placeholders. Rule 10 added: no "completely safe / non-toxic / safe for babies, pregnancy or pets" claims and no medical opinions; precautions depend on the product label; call 112 or go to hospital for suspected poisoning. | Implemented. Prompt content is tested; the live model's behaviour under the new rule was not re-tested, to save free-tier quota. |
| A-12 | P3 | Code quality | `Blog.jsx` carried about 750 lines of article text the list page never displays. `shared/businessConfig.js` was an unused, outdated copy of the business details. | Both removed. The pre-rendered `/blog` page is byte-for-byte identical to the version before the change. | Fixed and tested |

### Fixed in the previous pass (commit `92996c4`, already on `main`)

| ID | Sev | Finding | Status |
|---|---|---|---|
| S-01 | P0 | Open redirect: `//evil.com/` was redirected off-site. | Fixed and tested (regression test fails on the old code) |
| S-02 | P0 | When email was not configured and `NODE_ENV` was not `production`, the OTP code was returned in the response, which allowed an account takeover. | Fixed and tested |
| S-03 | P1 | Parallel OTP guesses could exceed the 5-attempt limit. | Fixed. Tested for behaviour; the embedded test database runs queries one at a time, so the race itself can only occur on real Postgres. |
| S-04 | P2 | Invoice-number year was taken from UTC instead of India time. | Fixed and tested |
| S-05 | P2 | The product-page cache could be poisoned through the `Host` header when `SITE_URL` was not set. | Fixed and tested. A warning now appears at startup if `SITE_URL` is missing. |
| S-06 | P2 | PestKill AI answers could contain clickable protocol-relative links (`//other-site`). | Fixed and tested |

## Items that need the owner

| ID | Item | Why it matters | Status |
|---|---|---|---|
| O-01 | The blog says "Lifetime protection" and "lifetime ke liye" (`BlogDetail.jsx` lines ~42 and ~95), while the piping page says 10–15 years. | The two claims contradict each other, and "lifetime" is an unconditional claim. | Needs owner approval |
| O-02 | The Cockroach Control page lists "Guaranteed results". | Unconditional guarantee, like the old intro tagline. | Needs owner approval |
| O-03 | "10–15 years of protection" for piping appears on the home page, the piping page, the blog and in FAQs. | Needs technical backing, such as the manufacturer's literature or the IS 6313 basis, or wording like "designed for long-term protection with periodic refills". | Needs owner approval |
| O-04 | Blog FAQ: "eco-friendly / green options". | Environmental claims should be supported by evidence. | Needs owner approval |
| O-05 | PMAR membership is shown as current, but no membership number is configured. | The page shows membership without a number. | Needs owner approval |
| O-06 | Licence numbers, GSTIN and UDYAM number. | They match what is in the code, but were not checked against government records in this audit. | Needs owner approval |
| O-07 | `businessConfig.website` = `pestkillsolutions.in`, while `render.yaml` uses an example domain. The field is not used anywhere yet. | The final domain must be decided and set as `SITE_URL`. | Needs owner approval and external configuration |
| O-08 | On a first visit, home page LCP is 4–5 s on a slow mobile connection, compared with 2.4–3.1 s without the intro. | This is the cost of the intro the owner chose to keep on the home page. | Needs owner approval (accepted trade-off) |

## Still unresolved (not fixed in this pass)

| ID | Sev | Item | Reason |
|---|---|---|---|
| U-01 | P1 (operations) | The Render free plan sleeps after 15 minutes idle, so the first visitor waits 30–60 s. In-memory rate limits also reset on restart. | Fixing it means a paid plan, and this mission does not spend money. Owner decision. |
| U-02 | P2 | `users.phone` has no unique constraint. | Adding it to a live database that already contains duplicates would stop the server starting. The live data must be checked first, with a backup. No destructive database change was made. |
| U-03 | P2 | Job photos travel as base64 inside JSON, up to about 15 MB per job response. | A performance improvement that touches several staff screens. Planned as a separate change. |
| U-04 | P3 | 43 page titles are over 65 characters (knowledge, shop landing and product pages). | Google may shorten them in results. Cosmetic. |
| U-05 | P3 | Four service pages hard-code `tel:+916375338302` instead of reading the business config. | Same number as the config, so nothing is wrong today. It is a maintenance risk. |
| U-06 | P3 | `public/images/pestkill-logo.png` (514 KB) is not used by the site. JPG photos are 1400 px wide with no WebP or `srcset`. | Not deleted, because the file may be used outside the site. Image conversion needs an image tool and a visual check. |
| U-07 | P3 | The Noto Sans Devanagari web font can still cause a small shift on Hindi text. | Not measured separately. |
| U-08 | Not tested | Real email delivery, real Neon Postgres under load, real Gemini with the new prompt, real Android and iOS devices, Google Search Console. | These need production credentials, devices or accounts. |

## Second pass, 18 December 2026 (everything except Render)

| ID | What was done | Status |
|---|---|---|
| O-01 | "Lifetime" and "permanent" removed from the blog and the piping page. Piping reads "designed for 10–15 years with periodic refills" everywhere. | Fixed (wording). Owner may still add manufacturer or IS 6313 backing for the 10–15 years (O-03). |
| O-02 | "Guaranteed results" → "Service warranty, as written on your invoice". "Permanent solutions" on the cockroach page and "permanent proofing" on Services also softened. | Fixed (wording) |
| O-04 | The "eco-friendly / green options" FAQ is now "Which chemicals do you use?": CIB&RC-registered products at the label dose, targeted gel and bait where it works. | Fixed (wording) |
| — | The founder message promised "a written warranty on every job". Now: a written visit report on every job, warranty terms in writing wherever a warranty applies. | Fixed (wording) |
| U-02 | Staff console create and edit refuse a mobile already in use. At start-up the server adds a partial unique index on `users.phone` **only if no duplicates exist**; otherwise it logs the last four digits of each shared number and starts as before. A sign-up that loses the race gets a 409 with the normal message. `OWNER_PHONE` already on another account no longer blocks the owner login. No data is changed or deleted. | Fixed and tested (staff console, parallel sign-ups). Live Neon data not inspected. |
| U-03 | Job and proof answers list photo links (`/api/leads/:ref/photos/:id`); each photo is fetched with the login token and shown from a temporary blob link (`PrivateImage`). Access: the customer who booked, the assigned manager or technician, or staff with services.assign or services.manage. Cached privately for a day. | Fixed and tested (API test and browser test, including strangers and no login) |
| U-04 | One `fitTitle` rule (brand suffix first, then trailing parts, then whole words) and shorter variants for knowledge, shop landing and product titles. | Fixed and tested: 0 of 121 pre-rendered titles over 65 characters. Shop landing and product titles use the same limit but were not crawled. |
| U-05 | The four service pages read the phone number from `businessConfig`. | Fixed |
| U-06 | All 21 site photos have WebP copies (640 px and full size; 3.4 MB → 1.85 MB at full size), used through `srcset`/`sizes`; the JPG stays as `src` and for link previews. Founder cut-outs as WebP with transparency (182 → 42 KB, 105 → 16 KB). A unit test checks every WebP exists and its real width matches the srcset. `pestkill-logo.png` is still kept: no visitor downloads it, and it may be linked from outside the site. | Fixed and tested. Browsers older than Safari 14 (2020) cannot show WebP. |
| A-07 | Added a Roboto-based fallback font for Android with calculated Inter metrics. | Implemented, not measured on a real Android device |
| — | Careers applications now have an API test (checks, honeypot, staff-only list and status). | Tested |

Still open: U-01 (Render plan), U-07 (Hindi web font shift, not measured), U-08 (live services and devices), O-03 (technical backing for 10–15 years), O-05 to O-08, and R-02/R-05 in the security report (in-memory rate limits, no alerting). The in-memory login limit resetting on restart is low risk: a site under attack is busy, so it does not sleep and restart.

## Files changed in this pass

- **Business data:** `frontend/src/data/pricing.js`, `frontend/src/data/businessConfig.js`, `shared/businessConfig.js` (deleted).
- **Pages:** `Blog.jsx`, `BlogDetail.jsx`, `Contact.jsx`, `About.jsx`, `Home.jsx`, `ProductDetail.jsx`.
- **Components:** `ErrorBoundary.jsx` (new), `PackShot.jsx`, `PestSlider.jsx`, `Founder.jsx`.
- **App shell:** `App.jsx`, `main.jsx`, `entry-server.jsx`, `index.html`, `styles/index.css`, `pages/Shop.css`.
- **Build and server:** `vite.config.js`, `scripts/prerender.mjs`, `backend/src/seo.js`.
- **PestKill AI:** `backend/src/ai/prompt.js`.
- **Tests and docs:** `frontend/e2e/site.e2e.mjs` (4 new tests, rate assertions updated), `backend/test/ai.test.js`, `README.md`.
- **New asset:** `frontend/public/images/founder/prerit-mudgal-portrait-128.webp`.

The other reports cover the details: features ([PESTKILL_FEATURE_INVENTORY.md](PESTKILL_FEATURE_INVENTORY.md)), security ([PESTKILL_SECURITY_REPORT.md](PESTKILL_SECURITY_REPORT.md)), SEO ([PESTKILL_SEO_REPORT.md](PESTKILL_SEO_REPORT.md)), tests ([PESTKILL_TEST_REPORT.md](PESTKILL_TEST_REPORT.md)), deployment ([PESTKILL_DEPLOYMENT_CHECKLIST.md](PESTKILL_DEPLOYMENT_CHECKLIST.md)) and a plain-language summary ([PESTKILL_FINAL_STATUS.md](PESTKILL_FINAL_STATUS.md)).
