# Phase 1 · Website and data audit

Status: **Reusable template (method used in the pilot)**

## Why this phase exists

You cannot plan SEO for a website you have not looked at properly. This phase records what is actually on the site today: what Google can reach, what it is told to index, what each page says, and which data sources exist. Every later phase builds on it.

## What the operator does

1. Confirm the websites and domains in scope.
2. Crawl or walk the public pages; record status codes, redirects, robots.txt, sitemaps, canonical tags, titles, descriptions, headings and structured data.
3. List every data source the site shows (job feeds, profiles, listings) and flag anything personal or restricted.
4. List analytics and tracking tools visible on the site, without assuming you have access to them.
5. Write the audit report: each finding labelled Confirmed, Possible problem needing checking, or Decision.

## Information required

- List of domains and subdomains
- Public website access
- Any existing brand system (to understand products and audiences; not recreated here)
- Who owns engineering, content, legal and analytics

## Tools used

- A crawler or the browser
- Search Console and GA4 if access already exists (it often does not at this stage)
- prompts/01-website-audit.md

## What Claude can do

- Fetch and read public pages, robots.txt and sitemaps
- Compare titles, headings and canonicals across pages
- Draft the findings in plain English with examples
- Flag privacy risks such as personal data on indexable pages

## What needs a human

- Confirm scope
- Decide whether a flagged data source may be used at all
- Provide private access (Search Console, GA4, source code) when needed

## Approvals needed

- Scope of the audit (founder or SEO lead)
- Any use of restricted or personal data sources (legal or privacy owner)

## Outputs

- Audit report with labelled findings
- List of access requests
- Initial task list (one task per finding)

## Common blockers

- No Search Console access, so indexing status is unknown (record it as unknown, never guess)
- Pages that need a login
- Unclear ownership of the website code

## Completion criteria

- Every in-scope domain has been reviewed
- Each finding has evidence (URL, date, what was seen)
- Unknowns are listed as unknowns
- Access requests are written down

## Prompt

Use `prompts/01-website-audit.md`.
