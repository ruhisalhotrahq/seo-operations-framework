# Originality standard: what AI helps with, what people keep

Status: **Reusable template.** Section A summarises official Google guidance. Section B holds this framework's own operating rules, which are **not** Google requirements.

## A. What Google's official guidance says

These points were read on Google's own pages on 5–6 December 2026. Re-check them before relying on them; Google updates its documentation often.

| Point | Source |
|---|---|
| Generative AI can help with research and structuring content. Producing many pages without added value can break the **scaled content abuse** spam policy, whether or not AI was used. | [Guidance on using generative AI content](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content) (page updated 1 Dec 2026) |
| Fact-check everything AI produces, including titles, meta descriptions, structured data and image alt text, not only the body text. | Same page |
| Standard SEO practice applies to Google's AI features. No `llms.txt` file or special markup is needed. Pages produced at scale to manipulate AI answers break the scaled content abuse policy. | [AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) (updated 2 Dec 2026) |

Not re-checked in this repository's build session (check them directly before quoting them): Google's [helpful, reliable, people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) page and the [spam policies](https://developers.google.com/search/docs/essentials/spam-policies) page.

Google does not require a fixed amount of human writing, and these pages do not ask for a specific "AI-generated" label. Do not claim otherwise.

## B. This framework's operating rules (our recommendations, not Google's)

### Claude (or any AI) may

- research results pages, competitors and questions people ask;
- draft briefs, outlines and first drafts **only from facts recorded in the page record**;
- mark every gap as `[NEEDS: …]` instead of filling it;
- check drafts against the brief, the brand system and the metadata rules;
- summarise Search Console and GA4 exports;
- suggest internal links, titles and descriptions for a person to approve.

### People must keep

- **The original contribution:** company knowledge, first-hand experience, real examples, data the company owns, or an evidence-backed view. Every page records which type it uses (step 7). A page without one does not pass the generation gate.
- **Every fact and claim:** product capabilities, numbers, customers, prices, legal statements. Each needs a source and an approver.
- **Editorial judgement:** structure, tone and what to leave out.
- **The three approvals** (see `content-workflow.md`).
- **The decision to publish** and the act of publishing.

### Never

- invent statistics, customers, testimonials, reviews, ratings, prices or legal text;
- copy or closely paraphrase competitor pages;
- publish near-duplicate pages that only swap a place name or keyword;
- use personal data (profiles, CVs, job histories) or restricted data sources on marketing pages;
- say a page is indexed unless Search Console shows it, with a date.

### Originality record (kept on every page)

Author · what AI did · company inputs · first-hand evidence · contribution type · the insight in one sentence · sources · facts checked by · claims still needing approval · examples used · duplication risk · claim risk · reviewer · review date.
