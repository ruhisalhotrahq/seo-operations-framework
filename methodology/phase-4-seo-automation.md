# Phase 4 · SEO automation

Status: **Locally tested (automation modules) · Reusable template (configuration)**

## Why this phase exists

Rules applied by hand drift from page to page. Small, tested code applies the same rules to every page: canonical URLs, robots rules, sitemaps, metadata limits, structured data, internal links, privacy checks and a release gate.

## What the operator does

1. Copy the example configuration into a private folder and fill it in from the Phase 3 outputs.
2. Run build-config.mjs to generate pages.json.
3. Run the tests and validate-site.mjs; fix configuration errors.
4. Hand the proposed robots.txt, sitemap and page directives to engineering as proposals, not changes.

## Information required

- Phase 3 outputs
- Decision register
- Privacy rules

## Tools used

- Node.js 20+
- automation/ (modules, scripts, tests)
- prompts/05-seo-automation.md

## What Claude can do

- Fill the configuration from the Phase 3 files
- Run tests and explain failures in plain English
- Draft engineering tickets from the validation report

## What needs a human

- Engineering review before any change reaches the website
- Decide anything the code reports as 'decision-pending'

## Approvals needed

- Engineering owner approves any change to the live site

## Outputs

- Private configuration folder
- Validation report, proposed robots.txt and sitemap, page directives, link plan

## Common blockers

- No access to the site's code: outputs remain proposals
- Open decisions: affected pages are refused by the generator

## Completion criteria

- All automation tests pass
- Site validation shows no configuration errors
- Proposals handed to engineering with owners

## Prompt

Use `prompts/05-seo-automation.md`.
