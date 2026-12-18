# PestKill Website: Final Status (Summary for the Owner)

**Date:** 8 December 2026, updated 18 December 2026

## Update, 18 December 2026

You asked to fix everything except the Render settings. This was done:

| What | Now |
|---|---|
| Marketing claims (decisions 1 to 4 below) | "Lifetime" and "permanent" are gone; piping now says "designed for 10–15 years with periodic refills" everywhere. "Guaranteed results" now reads "Service warranty, as written on your invoice". The "eco-friendly" FAQ now says what is true: CIB&RC-registered products at the label dose, with targeted gel and bait where it works. The founder message no longer promises a warranty on *every* job. |
| Job photos | Each photo now loads on its own when shown, instead of up to about 15 MB in one answer. Only the customer, the assigned staff and authorised staff can open a photo. |
| One account per mobile number | The staff console now refuses a mobile number that is already in use. On start-up the database adds a "one account per mobile" rule, **but only if no two accounts already share a number**; otherwise the server starts as before and the log names the numbers to fix. Nothing is deleted or changed in your data. |
| Photos on the site | WebP copies at phone and full size: about half the bytes. The founder photo in the strip on most pages fell from 105 KB to 16 KB. |
| Page titles | All 121 pre-rendered pages now have titles Google shows in full (65 characters or fewer). Shop and product titles are shortened the same way. |
| Phone number | The four service pages now read the number from the business details, like the rest of the site. |
| Android phones | A Roboto-based stand-in font is added, so text moves less while the web font loads. Its sizes are calculated, not yet measured on a real Android phone. |
| Careers form | Now has an automated test. |
| 3D model on the piping page | New: an interactive 3D walkthrough of the whole porous pipe method in 8 steps (soil preparation, layout, laying the pipes, outside refill points, charging the termiticide, floor and walls, termites stopped, refill years later). It plays by itself, every step can be tapped, and the model can be turned by dragging. It loads only on that page, when the visitor scrolls near it; on a device without 3D support the steps still show as text. |

You confirmed that the registration details (licence, GST and UDYAM numbers) shown on the site are up to date (decision 7).

Still open, and only you can close them: the PMAR membership number (decision 5), the map pin (6), the hosting plan (8) and the four Render settings.

## Fixes after the tester review, 18 December 2026

- A new claim I had added ("only CIB&RC-registered products") is replaced with what the site already says: products from ENVU and Heranba, at the label dose, by trained technicians. Warranty wording is now the same everywhere: "warranty terms in writing / on your invoice".
- 3D model: it no longer draws when it is off screen, and the walkthrough waits while it is off screen. A tap or a scroll on the model no longer stops it; only a real sideways drag does. Labels stay inside the frame. If the phone takes the 3D view away, a message appears instead of a black box. On a slow phone the picture lowers its quality once, instead of stuttering. Step 3 says that the model shows the pipes above the soil so you can see them.
- The old 6-step list on the piping page is removed; the 3D walkthrough covers the same method. Its two extra points (we fit your builder's schedule; layout record and treatment report at handover) are in the 3D section's introduction.
- Service-proof photos are no longer kept in the browser cache.
- One account per mobile now compares the last 10 digits, so "+91 98290 12345" and "9829012345" count as the same number.
- Photos: 320 px copies were added and each photo's display width was measured on 12 pages at four screen types against the real server. Small cards now download small files. The only remaining extra download is on the home slider, where the slides have different widths.
- New automated check: every page in the sitemap loads, has one main heading, a title of 65 characters or fewer, a description and its own canonical address.

Still not done: testing on a real iPhone and a cheap Android phone; a technician's check of the 3D model; browsers older than Safari 14 still cannot show the WebP photos.

## In one line

The website is ready to go live **once you approve it and complete four settings on Render.** No serious security problem is open, and every automated test passes. A few marketing sentences need your decision.

Nothing has been published yet. The new version waits on a separate branch until you say "go".

## What was checked

Every page, the booking form, sign-up and login, the shop and PCO accounts, the staff console and team roles, PestKill AI, security, Google search readiness, speed on a slow mobile connection, and accessibility. About 100 automated tests ran, plus 64 attack-style security checks and a check of all 335 pages Google will see.

## What was fixed

| What | Before | Now |
|---|---|---|
| Post-construction termite rate | ₹7–9/sq.ft. in some places | **₹6–10/sq.ft. everywhere**, as you approved: rate list, city pages, blog, booking, PestKill AI |
| Intro animation tagline | "Pest-free. Guaranteed." (an unconditional promise) | "Pest-free. Done properly.", as you approved |
| Intro animation | Played on the first page of every visit, so people coming from Google waited 3 seconds | Home page only, as you approved |
| Office map | The pin was about 13 km away from the office | The pin is on Balaji Tower 1st, Vidhyadhar Nagar |
| Pages jumping while loading | Text and buttons moved as the page loaded (bad for customers and for Google) | Pages load steadily. Google's "jump score" fell from up to 0.49 to about 0. |
| Home page size | 1.76 MB on the first visit | About 1.2 MB, so faster on mobile data |
| After a website update | A customer with an old tab open could see a blank white page | The page refreshes itself once; if that fails, a friendly page with a Call button appears |
| PestKill AI | Could, in theory, repeat example prices or call a chemical "completely safe" | Uses only your rate list; never promises safety for babies, pregnancy or pets; sends poisoning cases to 112 |
| Security (earlier fix) | Three weaknesses in login codes and links | Fixed, with tests |

## What only you can decide

1. **"Lifetime protection"** appears in one blog article, while other pages say "10–15 years". Which is correct? We recommend removing "lifetime".
2. **"Guaranteed results"** on the Cockroach Control page. Keep it, or change it to match your written warranty terms?
3. **"10–15 years of protection"** for anti-termite piping. Do you have manufacturer or IS 6313 backing for this figure?
4. **"Eco-friendly / green options"** in the blog FAQ. Can you support this claim?
5. **PMAR membership** is shown without a membership number. Add the number or remove the mention?
6. **Map pin:** open the Contact page and confirm the pin is your building.
7. **Licence, GST and UDYAM numbers** are shown as you supplied them. Please check them once more against the certificates.
8. **Hosting plan:** on the free Render plan, the website "sleeps" after 15 minutes with no visitors, and the next visitor waits 30–60 seconds. A paid plan fixes this. Nothing has been bought.

## Settings needed before going live (on Render)

1. **SITE_URL**: your final website address, for example `https://www.pestkillsolutions.in`.
2. **Gmail sender** (`GMAIL_USER`, `GMAIL_APP_PASSWORD`): without these, customers cannot sign up or reset passwords.
3. **Owner login** (`OWNER_EMAIL`, `OWNER_PASSWORD`): use a strong, unique password.
4. **PestKill AI key** (`GEMINI_API_KEY`): without it, the chat shows as offline.

The step-by-step list is in [PESTKILL_DEPLOYMENT_CHECKLIST.md](PESTKILL_DEPLOYMENT_CHECKLIST.md).

## What is still not perfect

- Some page titles are longer than Google shows in full (43 pages). This is cosmetic.
- On many Android phones, Hindi and English text may still shift very slightly while fonts load.
- Staff job photos load slowly on mobile when a job has many photos. Planned as a later improvement.
- These were **not** tested, because they need the live accounts or devices: real email delivery, the live database under heavy use, the live AI with the newest rules, and real iPhones and Android phones. Please do the 15-minute live check in the deployment checklist after going live.

## Our recommendation

Approve the release, decide items 1 to 5 above (they can also be changed after launch), complete the four Render settings, then go live and run the 15-minute live check.
