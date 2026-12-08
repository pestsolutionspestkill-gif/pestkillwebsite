# PestKill Website: Final Status (Summary for the Owner)

**Date:** 8 December 2026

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
