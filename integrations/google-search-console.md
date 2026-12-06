# Google Search Console

Status: **Manual import: Reusable template** (built into the Control Centre and locally tested with sample files). **API: Proposed integration** (not connected, not tested).

Search Console is the **only source of truth for indexing status**. A `site:` search is never accepted as evidence.

## Access you need

- A **Domain property** for each domain (verified by DNS), or a URL-prefix property.
- **Full user** permission to use URL Inspection and submit sitemaps. Restricted users can only read reports.
- Request it through the owner listed under *Data & access* in the Control Centre. Never share passwords.

## Manual routine (start here)

| What | Where in Search Console | Where it goes in the Control Centre |
|---|---|---|
| Is this URL indexed? | URL Inspection → paste the exact URL | Google visibility → URL → *Record a Search Console result* (status, source, date) |
| Indexing problems across the site | Indexing → Pages → open a reason → Export | Google visibility → *Import a Search Console export* (dated CSV) |
| Sitemaps | Indexing → Sitemaps | Note on the URL record |
| Clicks, impressions, CTR, position | Performance → Search results → Export | Performance & keywords → *Import Search Console CSV* |
| Generative AI features | Performance → generative AI report (where available in the property) | A separate record with surface "Google generative AI features (GSC report)" |
| New queries | Performance → Queries; Insights | New keyword batch (routine R1) |

Record the date of every check or export. Status values the Control Centre accepts: Indexed, Not indexed, Excluded intentionally, Blocked by robots, Noindex detected, Crawled not indexed, Discovered not indexed, Canonical/duplicate issue, HTTP/redirect issue, Not checked, GSC access unavailable.

## API (later, optional)

Google offers a Search Console API with Search Analytics (performance), Sitemaps and URL Inspection methods, with daily quotas. A future integration would:

1. Use OAuth or a service account added as a user on the property.
2. Keep credentials in a secret store, **never** in this repository, the workspace or a prompt.
3. Write results as dated records with source "GSC integration (future)".

Check Google's current API documentation and quotas before building it. Nothing in this repository calls the API today.
