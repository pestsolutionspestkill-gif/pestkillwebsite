# PestKill Pest Solutions: Security Report

**Date:** 8 December 2026. **Branch:** `audit/production-mission`.
Status labels are the same as in [PESTKILL_COMPLETE_AUDIT.md](PESTKILL_COMPLETE_AUDIT.md).

This report covers the code and a locally running production build. It is **not** a penetration test of the live hosting, DNS, Neon database or Google accounts. No secrets, keys or customer data are included here.

## Summary

- **No P0 or P1 security issue is open in the code.** The three serious issues found in the first review (open redirect, OTP code exposure, parallel OTP guessing) were fixed in `92996c4` and have regression tests.
- **Authorization probe: 64 of 64 checks passed** on the final build.
- **Dependencies: 0 known vulnerabilities** (`npm audit` on backend production dependencies and on the full frontend).
- **Secrets:** no keys, passwords, private keys or database URLs are in tracked files or anywhere in git history. `backend/.env` is git-ignored.
- **Main remaining risks are operational:** `SITE_URL` must be set; rate limits are in memory and reset on restart; the owner password and Gmail App Password are managed only in Render.

## Fixed issues

| ID | Sev | Issue | Fix | Status |
|---|---|---|---|---|
| S-01 | P0 | Open redirect: `https://site//evil.com/` sent visitors to `evil.com` (phishing risk). | Leading slashes and backslashes are collapsed before any redirect. | Fixed and tested. The test fails on the old code. |
| S-02 | P0 | If email was not configured and `NODE_ENV` was not exactly `production`, sign-up and reset codes were returned in the response, allowing account takeover. | Codes are shown only when `NODE_ENV` is `development` or `test` and the server is not on Render. Otherwise sign-up and reset are refused until email is configured. | Fixed and tested |
| S-03 | P1 | Parallel guesses could get past the 5-attempt OTP limit. | Each attempt is counted with one atomic `UPDATE … WHERE attempts < 5 RETURNING`, and a code can be used only once. | Fixed. The behaviour test passes, but the embedded test database runs queries one at a time, so the race itself can only be reproduced on real Postgres. |
| S-05 | P2 | Product-page cache poisoning through the `Host` header when `SITE_URL` was not set. | The cache key includes the site address, and the server warns at startup if `SITE_URL` is missing. | Fixed and tested |
| S-06 | P2 | PestKill AI could render protocol-relative links (`//other-site`) as clickable. | The link pattern accepts site paths only. | Fixed and tested |
| S-07 | P2 | PestKill AI had no explicit rule against health-safety claims. | Prompt rule 10: no "completely safe / non-toxic / safe for babies, pregnancy or pets", no medical opinions, poisoning → 112 or hospital. | Implemented, not tested against the live model |

## Verified controls (probe results on the final build)

| Area | What was tried | Result |
|---|---|---|
| IDOR | A client reading or changing another client's bookings, invoices, orders, claims and warranties by ID | Blocked |
| Role escalation | A client or technician calling owner and manager endpoints; a client setting their own role | Blocked |
| JWT | Tampered signature, `alg=none`, expired token, token after a password change (`token_version`) | Rejected |
| Shop integrity | Client-sent price, negative or zero quantity, quantity above stock, unapproved PCO checkout | Prices are computed on the server; bad quantities are rejected; stock is decremented under a row lock |
| Injection | SQL-like search strings, non-integer IDs | All queries are parameterized; inputs are rejected or harmless |
| Input limits | Oversized body, malformed JSON, fake mobile numbers, disposable emails, abusive names | Rejected with 4xx |
| Uploads | Files whose declared type does not match their content | Checked by content (magic bytes) |
| CSV export | Formula injection in customer text (`=`, `+`, `-`, `@`) | Neutralised (E2E test) |
| Headers | CSP, `nosniff`, `frame-ancestors 'none'`, frame protection | Present (BE test). The CSP uses hashes for inline scripts; the map is allowed only through `frame-src https://www.google.com https://maps.google.com`. |
| Account enumeration | Password reset for unknown emails | Same response for known and unknown addresses |
| Personal data to AI | Phone numbers and emails in chat | Removed before anything is sent to Google (BE test) |

## Changes in this pass that touch security

- **New error screen (`ErrorBoundary`):** shows no stack traces or error details to visitors. Errors go to the browser console only. The automatic reload is limited to once per 30 seconds and does not run when storage is blocked, so it cannot loop.
- **Page asset links in HTML:** paths come from the build manifest and are HTML-escaped in `seo.js`. Only same-origin `/assets/` files are linked, so the CSP is unchanged.
- **Map:** the embed address changed but is still `https://www.google.com`, which the existing `frame-src` already allows. No CSP was loosened.
- No security control was removed or weakened, and no test assertion was relaxed.

## Open items

| ID | Sev | Item | Status |
|---|---|---|---|
| R-01 | P1 | `SITE_URL` must be set on Render, otherwise canonical links and the sitemap are built from the request's host. | Needs external configuration |
| R-02 | P2 | Rate limits are held in memory, so they reset whenever the server restarts or sleeps (free plan) and are not shared across instances. | Still unresolved. Acceptable for one instance; use a shared store if the site is scaled. |
| R-03 | P2 | The owner account comes from the `OWNER_*` variables. The owner password should be long and unique, and the owner email should have 2-step verification. | Needs owner action |
| R-04 | P2 | No unique constraint on `users.phone`, so two parallel sign-ups could share a number. | Still unresolved. Needs a check of the live data and a backup before any schema change. |
| R-05 | P3 | No security alerting or monitoring (failed logins, error spikes). | Still unresolved. Render logs are the only record. |
| R-06 | Not tested | Live hosting TLS, DNS, Neon access rules and Google account security. | Outside this code audit |
