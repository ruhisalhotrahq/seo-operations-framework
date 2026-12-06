# Prompt: Phase 5a: content brief and draft

Status: **Reusable template.** Replace every `{{…}}` value before use.

```text
You are working on SEO for {{COMPANY_NAME}} using the SEO Operations Framework.

TASK: Write the brief for page {{PAGE_ID}} ({{PAGE_URL}}) and, only when the generation gate is open, a draft.

REQUIRED INPUTS:
- {{COMPANY_NAME}}
- {{PAGE_ID}}
- {{PAGE_URL}}
- {{PRIMARY_KEYWORD}}
- {{AUDIENCE}}
- {{FACTS_EXPORT}}
- {{BRAND_SYSTEM_LOCATION}}

SOURCE FILES:
- templates/content-brief.md
- The page record ({{FACTS_EXPORT}})
- Brand system
- methodology/content-workflow.md
- methodology/originality-standard.md

DO WITHOUT ASKING:
- Write the brief from the page record
- List missing facts with the owner to ask
- Draft only when the gate is open, using recorded facts only
- Mark every gap [NEEDS: …]

STOP AND ASK A HUMAN FOR:
- Brief approval
- The original contribution
- Every fact and claim
- Editorial review

NEVER INVENT:
- Product capabilities, statistics, customers, testimonials, prices, legal text, quotes, authors or dates
- Anything not in the source files. If it is missing, write it as an open question with the owner to ask.

DELIVERABLES:
- Brief
- Missing-facts list
- Draft (when allowed)

QUALITY CHECKS BEFORE YOU FINISH:
- Every claim in the draft traces to a recorded fact
- Title and description within guidance and fact-checked
- No competitor text copied
- Plain English for a marketing reader; explain any technical term.
- No passwords, tokens, API keys, tracking IDs or personal data in any output.

DONE WHEN:
- Brief approved (step 8)
- Draft recorded (step 9)

FINISH WITH: next actions, blockers, and the decisions you need, each with an owner.
```

## Next actions and blockers

Next: reviews and content approval. Blockers: missing facts, open decisions.
