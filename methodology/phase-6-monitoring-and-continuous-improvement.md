# Phase 6 · Monitoring and continuous improvement

Status: **Reusable template · Not yet validated (no live monitoring data was available in the pilot)**

## Why this phase exists

Publishing is not the end. You need to know whether Google indexed the page, whether people find and use it, and what to change next. This phase also feeds new keywords and page updates back into the workflow.

## What the operator does

1. Inspect each published URL in Search Console and record the status, source and date.
2. Each month, record Search Console, GA4 and conversion numbers as separate records.
3. Check Google's announced changes and record only those that could affect your pages.
4. Mine Search Console queries for new keywords; decide 'update an existing page' or 'propose a new page'.
5. Write the monthly review: what changed, why it matters, what to do next.

## Information required

- Search Console access (Full user for URL Inspection)
- GA4 access (Viewer)
- Published page list

## Tools used

- Search Console (URL Inspection, Page indexing, Performance, generative AI reports)
- GA4
- Control Centre: Google visibility, Performance & keywords, Routines
- prompts/08-monitoring-and-monthly-review.md
- integrations/

## What Claude can do

- Summarise exports
- Spot changes worth investigating
- Draft the monthly review and new keyword batches
- Suggest page updates

## What needs a human

- Run URL Inspection (or provide a dated export)
- Decide what to update
- Approve any page change (through the content workflow again)

## Approvals needed

- Any page update goes back through the content workflow approvals

## Outputs

- Indexation records with source and date
- Monthly performance records
- Monthly review
- New keyword batches and update decisions

## Common blockers

- No Search Console access: status is 'GSC access unavailable', never 'Indexed'
- Not enough data yet to judge a change

## Completion criteria

- Every published URL has a dated Search Console result
- Monthly review written and shared
- Each recommended change is a task or a keyword decision

## Prompt

Use `prompts/08-monitoring-and-monthly-review.md`.
