# Audit summary (fictional, 8 Sep 2026; validated 15 Sep 2026)

## Executive summary

The site can be crawled, but three problems would undermine new pages: unknown addresses quietly send people to the home page, the jobs list has no canonical tag, and the companies directory is open to search before anyone has decided whether its data may be shown there. No Search Console access existed at the time of the audit, so indexing status was recorded as unknown.

## Five most important things

| # | Finding | Label | Task |
|---|---|---|---|
| 1 | Unknown URLs redirect to the home page | Confirmed (validated 15 Sep) | T-101 (Engineering, blocked on SP4) |
| 2 | `/jobs` has no self-canonical | Confirmed | T-102 (Engineering, in progress) |
| 3 | `/companies` is indexable before the privacy decision D10 | Decision | T-103 (awaiting Legal approval) |
| 4 | No Search Console or GA4 access | Confirmed | T-002 |
| 5 | Product pages do not exist; product names appear only on the home page | Confirmed | Phase 2–3 |

## Example finding, in the standard format

- **What we found:** typing any made-up address (for example `/pricing`) loads the home page instead of a "not found" page.
- **Example:** `https://kettlewick.example/blog` → home page, checked 8 Sep 2026.
- **Why the business should care:** new pages such as `/about` can look like duplicates of the home page to Google, and broken links are hidden from the team.
- **What should happen next:** return a real 404 for unknown addresses; keep redirects only for known old URLs (standing proposal SP4).
- **Who is involved:** Engineering (fix), founder (approve SP4).

## Validation (Phase 1.5)

12 findings re-checked: 9 confirmed, 2 corrected (one redirect was temporary, one title issue affected only one page), 1 removed (a staging page that had been taken down). Every confirmed finding became a task with an owner and a completion test.
