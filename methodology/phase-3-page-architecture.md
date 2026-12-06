# Phase 3 · Page architecture

Status: **Reusable template (method used in the pilot)**

## Why this phase exists

Without a plan, companies publish several pages that compete for the same search, or pages nobody searches for. This phase decides which pages should exist, at which addresses, with which template, and which questions block them.

## What the operator does

1. Classify every page: search-led, business or brand, conditional, existing system page, or excluded.
2. Draw the site hierarchy and internal-linking rules, keeping separate audience journeys separate.
3. Write the URL map (one row per page and per known route) and the keyword-to-page map (one primary keyword per page).
4. Define page templates and the fields each needs, with the role that approves each field.
5. Write the page-generation rules and the decision register (open questions with owners).

## Information required

- Keyword clusters and opportunity matrix
- Validated audit
- Company configuration (audiences, products, approvers)

## Tools used

- Spreadsheet or CSV editor
- prompts/04-page-architecture.md
- automation/scripts/build-config.mjs (turns the maps into configuration)

## What Claude can do

- Draft the hierarchy, URL map, keyword map and templates
- Check that no two pages share a primary keyword
- Find routes that would break or redirect badly

## What needs a human

- Approve the architecture as a whole
- Answer business decisions (pricing, naming, markets, legal rules for competitor pages)

## Approvals needed

- Architecture sign-off (founder or equivalent): nothing is built before it
- Each business decision in the register

## Outputs

- Site hierarchy
- URL map
- Keyword-to-page map
- Page templates and data fields
- Page generation rules
- Decision register

## Common blockers

- Unanswered business decisions: affected pages stay 'conditional', never guessed

## Completion criteria

- Every page has status, URL, template and owner
- No two pages share a primary keyword
- Every conditional page names the decision it waits for
- Architecture sign-off recorded with name and date

## Prompt

Use `prompts/04-page-architecture.md`.
