# Indexation tracking (fictional)

Search Console access was granted on 28 Oct 2026. Only dated Search Console results are recorded.

| URL | Expected | Search Console result | Source | Date |
|---|---|---|---|---|
| https://kettlewick.example/ | index | Indexed | URL Inspection (manual check) | 10 Nov 2026 |
| https://kettlewick.example/product/job-reports | index | Indexed | URL Inspection (manual check) | 10 Nov 2026 |
| https://kettlewick.example/jobs | index | Not checked (canonical fix T-102 in progress) | — | — |
| https://kettlewick.example/companies | noindex (until D10) | Not checked; noindex proposed (T-103) | — | — |
| https://kettlewick.example/privacy, /terms | index | Not checked | — | — |

"Not checked" is an honest status. A `site:` search would not be accepted as evidence.
