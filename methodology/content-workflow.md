# Content workflow: 19 steps, three approvals

Status: **Reusable template.** The approval gates were tested in the Proof-of-Skill pilot's Control Centre (locally, with test data). No page in the pilot went through all 19 steps to publication, so the full workflow has **not been validated on a live page**.

Every new or reworked page follows these steps in order. The Control Centre shows them as the page's release checklist, and each step needs evidence, a name and a date before it counts as done.

| # | Step | Who | Evidence | Control Centre stage |
|---|---|---|---|---|
| 1 | Opportunity identified with evidence (keyword row, Search Console query, customer question) | SEO lead | Keyword batch row or query export | Opportunity identified |
| 2 | Search intent, audience and results page reviewed | SEO lead | Results-page notes | Opportunity identified |
| 3 | Overlap with existing pages checked (no two pages chasing the same search) | SEO lead | Keyword-to-page map | Opportunity identified |
| **4** | **Approval 1: opportunity approval** (should this page exist?) | Opportunity approver | Name, date, note | Opportunity approval |
| 5 | Content brief written (purpose, audience, keyword, outline, call to action) | SEO lead | Brief | Information collection |
| 6 | Required facts and evidence collected, each with a source and an owner | Fact owners | Page information list | Information collection |
| 7 | Original contribution recorded (what only this company can say or show) | Subject expert | Originality record | Information collection |
| 8 | Brief approved and approval to generate granted (the generation gate is open) | Brief approver | Name, date | Brief approval → Ready to generate |
| 9 | Draft created from recorded facts only; gaps marked `[NEEDS: …]` | SEO lead with Claude | Draft | Draft |
| 10 | Human editorial review passed | Editor | Review note | Content review |
| 11 | Subject-expert and legal review passed where required | Product, Legal | Review notes | Content review |
| **12** | **Approval 2: content approval** (are the claims and information accurate?) | Product, Legal or "not required", Founder or "not required", SEO | Name and date for each | Content review → Technical QA |
| 13 | Metadata, URL, internal links and schema checked | SEO lead or Engineering | Release gate output | Technical QA |
| 14 | Images, alt text and accessibility checked | Editor | Checklist note | Technical QA |
| 15 | Staging, mobile and technical release gate passed | Engineering | Staging link, gate result | Technical QA |
| **16** | **Approval 3: written publishing approval** | Publishing approver | Written approval (email or message) with date | Publishing approval |
| 17 | Page published | Website owner | Live URL | Published |
| 18 | Live page verified, sitemap checked and URL inspected in Search Console | SEO lead | Dated Search Console result | Indexation check |
| 19 | Analytics verified and first performance review scheduled | SEO lead | GA4 check, review date | Performance monitoring |

## The three approvals

1. **Opportunity approval (step 4):** should this page exist at all? Approved by the role named in `team.approvers.opportunity`. The content brief is approved separately at step 8, inside the same approval stage in the Control Centre.
2. **Content approval (step 12):** is everything on the page accurate and allowed? Four sign-offs: product facts, legal (or "not required" with a reason), founder views or pricing (or "not required"), and SEO review.
3. **Publishing approval (step 16):** written permission to put this exact version live.

An approval is only recorded when it has a **name and a date**. "Looks fine" in a chat is a response, not an approval, until someone records it.

## Gates the Control Centre enforces

- **Generation gate (before step 9):** purpose and audience set; keyword and intent reviewed; opportunity and brief approved; every required fact available (none missing or conflicting); an original contribution named; every dependent decision approved. Existing live pages are never generated here.
- **Stage moves:** a page cannot skip ahead. Draft needs an actual draft; Technical QA needs all content approvals; Publishing approval needs passed technical QA; Published needs written approval, the live https URL and a verification date; Performance monitoring needs a dated Search Console result.
- **Checklist:** step 17 cannot be marked done before step 16.

## Mapping to the pilot

The pilot used a 28-step checklist. This workflow merges related checks (for example sitemap check, URL inspection and status recording into step 18) without removing any of them. Workspaces built with `artifact/tools/new-workspace.mjs` use these 19 steps. An older workspace keeps its own checklist.
