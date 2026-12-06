# Getting started

This framework runs SEO for one company at a time, in six phases, from a shared Claude artifact called the **SEO Control Centre**. It was built and tested on **one pilot company** and has **not yet been validated across multiple companies**.

## The phases

| Phase | Name | What you get | Status |
|---|---|---|---|
| 1 | [Website and data audit](phase-1-website-and-data-audit.md) | Labelled findings and access requests | Reusable template |
| 1.5 | [Audit validation](phase-1-5-audit-validation.md) | Checked findings and an owned task list | Reusable template |
| 2 | [Entity and keyword intelligence](phase-2-entity-and-keyword-intelligence.md) | Keyword batch, clusters, page opportunities | Reusable template |
| 3 | [Page architecture](phase-3-page-architecture.md) | URL map, keyword map, templates, decisions | Reusable template |
| 4 | [SEO automation](phase-4-seo-automation.md) | Tested rules and proposed technical changes | Locally tested |
| 5 | [QA and publishing](phase-5-qa-and-publishing.md) | Approved, published pages | Reusable template |
| 6 | [Monitoring and continuous improvement](phase-6-monitoring-and-continuous-improvement.md) | Indexation records, monthly reviews, updates | Not yet validated |

All new pages follow the [19-step content workflow](content-workflow.md) with three approvals and the [originality standard](originality-standard.md).

## First day with a new company

1. **Copy, do not commit.** Copy `templates/company-configuration.json` to a private folder outside this repository and fill it in. Link to the company's existing brand system rather than rewriting it.
2. **Build the workspace.** `node artifact/tools/new-workspace.mjs /private/company-configuration.json --out /private/workspace.json`. The tool refuses unfilled placeholders and anything that looks like a credential or tracking ID.
3. **Publish the Control Centre** for this company by following `artifact/setup-guide.md`. Load the workspace with the Setup button.
4. **Request access** using the list under *Data & access*. Search Console access matters most.
5. **Start Phase 1** with `prompts/01-website-audit.md`.

## Rules that apply in every phase

- Public website access only, until private access is granted and recorded.
- Never invent facts, numbers or indexing status. Unknown stays unknown.
- Never store passwords, tokens, API keys or tracking IDs in the workspace or this repository.
- No change reaches the live website without the owner's approval.
- Company records stay in the company's private workspace, never in this repository.

## Status labels used in this repository

| Label | Meaning |
|---|---|
| Tested in the Proof-of-Skill pilot | Used on the pilot company's real project |
| Locally tested | Automated tests pass on this machine against the fictional example |
| Reusable template | A blank or example structure; not executed as code |
| Proposed integration | Documented only; not connected or tested |
| Not yet validated | No evidence yet that it works in practice |
