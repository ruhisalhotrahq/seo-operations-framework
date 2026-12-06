# Data model

Status: **Reusable template.** The shapes match what `source/app.js` reads and writes and what `tools/new-workspace.mjs` produces.

Storage: one shared document `meta/info` plus these collections (one document per record, keyed by `id`).

| Collection | One record is | Template |
|---|---|---|
| `meta/info` (document) | Company settings: `domains`, `audiences`, `roles`, `checklist` (19 steps), `top` (task ids), `brand`, `refreshed` (last data dates), `me` (default role) | built by `new-workspace.mjs` |
| `tasks` | An action with owner, priority, status, blocker, completion test and completion evidence | `tools/defaults.mjs` |
| `pages` | A content page and its whole workflow: stage, approvals, required facts (`info`), originality, checklist, draft, QA, publication | `templates/page-record.json` |
| `questions` | A decision or question with who must answer, response and approval | `templates/approval-record.json` |
| `urls` | A URL in Google visibility with dated Search Console `inspections` | `templates/indexation-record.json` |
| `batches` | A keyword batch: source, date, markets, locked flag and `rows` | `templates/keyword-batch.csv` (rows) |
| `kwdecisions` | A decision on one keyword row (`<batch>~<keyword id>`) | — |
| `updates` | A Google change and its possible impact, with an official source | — |
| `access` | A tool to access, who grants it, permission level, status. Never credentials | `tools/defaults.mjs` |
| `routines` | A recurring job (monthly or quarterly) and when it was last done | `tools/defaults.mjs` |
| `perf` | One monthly performance record for one source (Search Console, GA4 or conversions) | `templates/monthly-performance.json` |
| `history` | Who changed what, from what, to what, when | written automatically |

## Allowed values

- **Page stages (12):** Opportunity identified → Opportunity approval → Information collection → Brief approval → Ready to generate → Draft → Content review → Technical QA → Publishing approval → Published → Indexation check → Performance monitoring.
- **Approval statuses:** Not requested, Requested, Approved, Rejected, Not required. Approved and Rejected need a name and a date.
- **Approval keys:** opportunity, brief (Approval 1); product, legal, founder, seo (Approval 2); publishing (Approval 3).
- **Fact states:** Missing, Available (unapproved), Approved, Conflicting. Missing or Conflicting blocks generation.
- **Task statuses:** Not started, In progress, Awaiting information, Awaiting approval, Blocked, Proposed, Tested locally, Approved, Completed (needs evidence), Unknown – requires verification.
- **Question statuses:** Open – unanswered, Answered – awaiting approval, Approved, Rejected, Superseded.
- **Index statuses (11)** and **sources (3):** see `templates/indexation-record.json`. A `site:` search is refused as a source.

## Size limits

Each document can hold roughly 256 KiB. A keyword batch is one document; split very large batches into several.
