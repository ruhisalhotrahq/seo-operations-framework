# Phase 2 · Entity and keyword intelligence

Status: **Reusable template (method used in the pilot)**

## Why this phase exists

Pages should answer what real people search for, in words they use, and the site should describe the company, its products and audiences consistently (the 'entities' Google needs to understand). This phase measures demand and maps who ranks today.

## What the operator does

1. List the entities: company, products, audiences, markets, competitors, and the names used for each.
2. Run a keyword batch for the agreed markets with a stated source and date for every row.
3. Review the results pages for priority keywords: who ranks, what format, what is missing.
4. Cluster keywords by search intent; mark which clusters are in scope, excluded or parked.
5. Build a page opportunity matrix: which clusters justify a page and why.

## Information required

- Validated audit
- Markets and audiences (from the company configuration)
- Existing brand system for product names and claims
- A keyword tool (any) or a clear note that numbers are unavailable

## Tools used

- Keyword tool (see integrations/keyword-tools.md)
- Search autocomplete and results pages
- prompts/03-keyword-research.md
- Control Centre: Performance & keywords > keyword batches

## What Claude can do

- Expand seed terms, group them by intent, draft clusters
- Summarise what the top results do and do not cover
- Flag keywords that would mix audiences or attract the wrong visitors

## What needs a human

- Confirm markets and which audiences matter
- Exclude topics the company should not chase
- Check numbers that look wrong in the tool

## Approvals needed

- Excluded and parked topics (SEO lead with founder)
- Market focus (founder)

## Outputs

- Entity inventory
- Keyword batch with source, date and market on every row
- Keyword clusters
- Results-page and competitor notes
- Page opportunity matrix

## Common blockers

- No keyword tool access: record 'not measured', never invent volumes
- Market focus undecided

## Completion criteria

- Every keyword row has source, date and market
- Every cluster is mapped, excluded or parked with a reason
- No volume or difficulty number is invented

## Prompt

Use `prompts/03-keyword-research.md`.
