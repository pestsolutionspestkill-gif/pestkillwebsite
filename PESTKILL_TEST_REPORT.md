# PestKill Pest Solutions: Test Report

**Date:** 8 December 2026. **Branch:** `audit/production-mission`.
**Machine:** Windows 11, Node.js 24.14, Microsoft Edge (through playwright-core).
**Database:** embedded PGlite in memory (`PGLITE_DIR=memory://`), not Neon.
**External services:** none. Email codes come from test mode, and Gemini is replaced by a local stand-in (except where a live check is noted).

Status labels are the same as in [PESTKILL_COMPLETE_AUDIT.md](PESTKILL_COMPLETE_AUDIT.md). No test was deleted, skipped or weakened to get a pass. The only skipped test is the rate-limit test, which is skipped by design in the normal run and was run on its own (see below).

## Update, 18 December 2026 (second pass)

Same machine and setup, after the second-pass fixes: frontend lint clean; frontend unit **17 passed** (new: WebP photo copies and srcset widths); build OK, 121 pages pre-rendered, 0 titles over 65 characters; backend **50 passed, 0 failed, 1 skipped** (new: one account per mobile, careers; the service-proof test now checks photo links, private access and no-login refusal); browser end-to-end **39 passed, 0 failed** (new: service-proof photos load privately for the customer and staff). The security probe and SEO crawl scripts were not re-run.

After the 3D piping model was added: browser end-to-end **40 passed, 0 failed** (new: the model loads only near the screen, follows the steps on desktop and phone, has no console errors or sideways scrolling, and three.js is not downloaded on other pages); unit 17 and backend 50 unchanged. The model was checked by screenshots in Microsoft Edge on Windows only, not on real phones. three.js adds a 143 KB (gzip) file that only the piping page downloads.

## Update after the tester review, 18 December 2026

Backend **50 passed, 0 failed, 1 skipped** (the search-engine test now crawls every sitemap URL: status, one H1, title of 65 characters or fewer, description, canonical; proof photos must be sent with `no-store`). Unit **17 passed**. Browser **40 passed, 0 failed** (the 3D test now also checks that a tap keeps the walkthrough playing, a drag pauses it, and no WebGL drawing happens while the model is off screen). Photo sizing was measured on 12 pages at 4 screen types against the real server (286 photo views); see the final status for the result. Lint clean.

## Final results (this branch, 8 December build)

| Suite | Command | Result |
|---|---|---|
| Frontend lint | `cd frontend && npm run lint` | Clean |
| Frontend unit | `cd frontend && npm run test:unit` | **15 passed, 0 failed** |
| Frontend build + pre-render | `cd frontend && npm run build` | OK. 121 pages pre-rendered; page-asset check passed. |
| Backend | `cd backend && npm test` | **48 passed, 0 failed, 1 skipped** (rate-limit test, by design) |
| Backend rate limits | `cd backend && KEEP_LIMITS=1 node --test --test-name-pattern="rate-limited" test/api.test.js` | **1 passed** |
| Browser end-to-end | `cd frontend && npm run test:e2e` (needs a build) | **38 passed, 0 failed** |
| Security probe (64 hostile requests) | Scratch script against the running build | **64/64 passed** |
| SEO crawl (342 pages) | Scratch script against the running build | Passed except 43 long titles (P3, known) |
| Dependency audit | `npm audit` (backend production dependencies; all frontend) | 0 vulnerabilities |
| Secrets scan | Pattern scan of tracked files and of git history | Nothing found |

**Note on `KEEP_LIMITS=1`:** with this flag set for the whole backend suite, many tests fail on purpose, because every test then runs under the real login and OTP limits. The flag is meant for the single rate-limit test, run as shown in the table.

## New tests added in this pass

| Test | What it proves | Would it catch the old bug? |
|---|---|---|
| E2E "intro: plays once per visit and only on the home page, with the approved tagline" | No intro on inner pages; intro on the first home visit; the new tagline; Skip works; not shown again in the same visit | Yes. Checked against the saved pre-change build: it showed the intro on every public page and used "Pest-free. Guaranteed." |
| E2E "page styles arrive with the HTML" | City, pricing, shop, shop landing and product pages link their own stylesheet and preload their code; each CSS file returns 200 `text/css` | Yes. Checked against the saved pre-change build: `/pest-control/jaipur` linked only the main stylesheet. |
| E2E "error screen: when page code cannot be downloaded…" | A missing page file causes exactly one automatic reload, then the help screen (Reload, Home, Call); no reload loop; other pages still work | Expected yes: the old code had no error boundary. Not re-run against the old code. |
| E2E "contact and about: the map shows the office address" | Both maps use the office place search | Yes: the old pages used the fixed-coordinate embed (seen in the diff of the pre-rendered HTML). |

## Tests changed in this pass

| Test | Change | Why |
|---|---|---|
| E2E "prices and claims" | Expects ₹6–10 / ₹6–₹10 for post-construction anti-termite | The owner-approved rate (was ₹7–9). Same strictness, new value. |
| Backend `ai.test.js` "verified sources with site prices" | Expects `₹6–₹10 per sq.ft.` | Same reason |

## Measurements (lab, throttled mobile)

Same method before and after: Edge, 390×844, 4× CPU slowdown, about 1.6 Mbps, 150 ms latency. CLS was measured while scrolling through the page.

| Page | CLS before → after | LCP after |
|---|---|---|
| Home (first visit, with intro) | 0.178 → 0 | 4.2–5.2 s (2.4–3.1 s without the intro) |
| Jaipur city page | 0.488 → 0.004 | 1.5 s |
| Anti-termite piping | 0.414 → 0.001 | 1.9 s |
| Pricing | 0.227 → 0 | 1.5–2.4 s |
| Shop | 0.318 → 0 | 1.4–2.0 s |
| Product page | 0.235 → 0 | 1.8 s |
| Book | 0.27 → 0 | 1.5 s |
| Contact | → 0.001 | 1.5 s |

Home page transfer on first view: 1.76 MB → about 1.2 MB. No page scrolled sideways and no page logged console errors.

## Manual checks

| Check | Result | Status |
|---|---|---|
| Contact page map, live Google embed | Pin on "Balaji tower 1st", Vidhyadhar Nagar (screenshot) | Tested. Owner to confirm it is the right building. |
| Product page photo box, desktop and mobile | Photo fits a square box; no overlap or cropping | Tested |
| `/blog` pre-rendered page vs. before the clean-up | Identical page content | Tested |
| Contact and About pages vs. before | Only the map address changed | Tested |
| PestKill AI against live Gemini (earlier in this audit, before the prompt change) | Correct languages; refused dosages, prompt injection, other customers' data and discounts; photo IDs labelled provisional; free-tier 429 handled | Fixed, not independently verified (manual) |

## Not tested (and why)

| Area | Reason | Status |
|---|---|---|
| Real email delivery (Gmail) | Needs production credentials | Needs external configuration (deployment checklist D6–D7) |
| Neon Postgres under parallel load, including the OTP race | Tests use PGlite, which runs queries one at a time | Implemented, not tested on Neon |
| PestKill AI rule 10 (health-safety) on the live model | Saves free-tier quota; the stand-in model cannot test model behaviour | Implemented, not tested |
| Real Android and iOS devices; Safari; Firefox | Only Edge (Chromium) is automated | Not tested |
| Android font shift | Android usually lacks Arial, so the fallback-font fix does not apply there | Not tested |
| Careers form | No test exists | Implemented, not tested |
| Live hosting (TLS, DNS, cold start) | Not deployed (needs approval) | Deployment checklist section D |
