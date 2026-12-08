# PestKill Pest Solutions: SEO Report

**Date:** 8 December 2026. **Branch:** `audit/production-mission`.
Status labels are the same as in [PESTKILL_COMPLETE_AUDIT.md](PESTKILL_COMPLETE_AUDIT.md).

## Method

A crawler read every URL in `/sitemap.xml` (335) plus 7 pages outside the sitemap (342 pages in total) from a local production build. For each page it checked the status code, title, meta description, canonical link, `noindex`, the number of H1 headings, image `alt` text and JSON-LD validity.

Page speed was measured in Edge on a throttled mobile profile (4× CPU slowdown, about 1.6 Mbps, 150 ms latency). These are lab measurements on one machine. Google's field data (Search Console, CrUX) will differ.

## Results

| Check | Result | Status |
|---|---|---|
| Sitemap | 335 URLs, all returning 200 | Tested |
| Titles and descriptions | Unique on every page | Tested |
| Canonical links | Correct on every page | Tested. The domain comes from `SITE_URL`, which is **external configuration**. |
| Private pages (login, dashboard, admin, cart, print) | `noindex`, not in the sitemap | Tested |
| H1 | Exactly one per page | Tested |
| Image alt text | Present on all images | Tested |
| Structured data | Valid JSON-LD: LocalBusiness (2), WebSite, FAQPage (44), BreadcrumbList (334), Service (48), WebApplication, BlogPosting (16), Article (13), CollectionPage (12), Product (202) | Tested |
| Server-side content | 121 public pages pre-rendered; shop landing and product pages rendered on request with full content | Tested (BE "search engines") |
| Old URLs and 404s | Redirects and real 404 status | Tested |
| Long titles | 43 titles over 65 characters (knowledge, shop landing and product pages) | Still unresolved (P3) |
| City pages | Average 843 words; about 51% of the main text is shared between cities | Acceptable. More local detail per city (areas served, local pest seasons) would help. |

## Page speed (Core Web Vitals, lab)

CLS measures how much the page jumps while loading. Google's "good" limit is 0.1. LCP is when the main content appears; "good" is under 2.5 s.

| Page | CLS before | CLS after | LCP after |
|---|---|---|---|
| Home (first visit, with intro) | 0.178 | 0 | 4.2–5.2 s (2.4–3.1 s without the intro) |
| `/pest-control/jaipur` | 0.488 | 0.004 | 1.5 s |
| `/services/anti-termite-piping` | 0.414 | 0.001 | 1.9 s |
| `/pricing` | 0.227 | 0 | 1.5–2.4 s |
| `/shop` | 0.318 | 0 | 1.4–2.0 s at load |
| `/shop/envu-premise-sc-1-l` | 0.235 (first measured in this pass) | 0 | 1.8 s |
| `/book` | 0.27 | 0 | 1.5 s |
| `/contact` | not measured | 0.001 | 1.5 s |

**Changes behind these numbers:**
1. Each page's stylesheet is now in its HTML.
2. A size-matched fallback font is used while Inter loads.
3. The product photo has a reserved square box and loads with priority.
4. The home-page slider photos load lazily.
5. The founder badge uses a 4 KB image.
6. The intro animation runs on the home page only.

All are **fixed and tested** (E2E "page styles" and repeat measurements).

**Notes:**
- The `/shop` script measured an LCP of up to 13 s. That came from product photos that the measuring script loaded by scrolling, not from loading the page. Without scrolling, LCP is about 2 s.
- The fallback-font fix applies where Arial is installed (Windows, macOS, iOS). Android phones usually lack Arial, so a small text shift may remain there. This was not measured on a real Android device.
- Home page weight dropped from 1.76 MB to about 1.2 MB on first view.

## Needs the owner or external setup

| Item | Status |
|---|---|
| Set `SITE_URL` to the final domain (for example `https://www.pestkillsolutions.in`) before going live, then resubmit the sitemap. | Needs external configuration |
| Verify the domain in Google Search Console (`GOOGLE_SITE_VERIFICATION`) and submit `/sitemap.xml`. | Needs external configuration |
| Create or claim the Google Business Profile at the Vidhyadhar Nagar address. Keep the name, address and phone exactly as on the website. | Needs owner action |
| Review marketing claims in blog articles ("lifetime protection", "eco-friendly", "guaranteed results") before Google indexes them widely. | Needs owner approval |

## Recommendations (not done)

- Shorten the 43 long titles to 60–65 characters (P3).
- Serve photos as WebP with `srcset` sizes (P3). The JPGs are 1400 px wide, 50–300 KB each.
- Add more local detail to each city page, to reduce the 51% overlap between them.
