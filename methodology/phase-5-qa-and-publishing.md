# Phase 5 · QA and publishing

Status: **Reusable template · Locally tested (release gate)**

## Why this phase exists

This is where pages are written, checked and published. The risk is publishing something inaccurate, unoriginal, legally risky or technically broken. The 19-step content workflow (content-workflow.md) and its three approvals control this phase.

## What the operator does

1. Pick pages that are approved in the architecture and have no open decisions.
2. Write the brief, collect facts with sources, record the original contribution.
3. Generate a draft from recorded facts only; run human, expert and legal review.
4. Run technical QA and the release gate; get written publishing approval.
5. Publish (done by the website owner), verify the live page and record it.

## Information required

- Approved architecture
- Company configuration and brand system
- Facts from product, legal and founder, each with a source

## Tools used

- Control Centre: Content pages (gate, approvals, checklist)
- automation/ release gate
- prompts/06-content-brief.md and prompts/07-qa-and-publishing.md
- Staging site

## What Claude can do

- Draft briefs and outlines
- Draft copy from recorded facts only, marking gaps as [NEEDS: …]
- Check metadata, links, schema and alt text
- Produce QA reports

## What needs a human

- Provide facts, examples and the original contribution
- Edit and approve content
- Give written publishing approval
- Publish on the live site

## Approvals needed

- Opportunity approval
- Content approval (product, legal where required, founder where required, SEO)
- Written publishing approval

## Outputs

- Approved, published pages with evidence for every checklist step
- QA reports
- Page records updated in the Control Centre

## Common blockers

- Missing facts
- Unapproved claims
- No staging site
- No one to give publishing approval

## Completion criteria

- All 19 workflow steps done with evidence, who and when
- Live URL verified
- Page added to monitoring

## Prompt

Use `prompts/06-content-brief.md` and `prompts/07-qa-and-publishing.md`.
