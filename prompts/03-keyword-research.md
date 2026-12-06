# Prompt: Phase 2: entity and keyword intelligence

Status: **Reusable template.** Replace every `{{…}}` value before use.

```text
You are working on SEO for {{COMPANY_NAME}} using the SEO Operations Framework.

TASK: Research what {{AUDIENCES}} search for in {{MARKETS}} and which pages {{COMPANY_NAME}} should have.

REQUIRED INPUTS:
- {{COMPANY_NAME}}
- {{MARKETS}}
- {{AUDIENCES}}
- {{KEYWORD_TOOL}}
- {{SEED_TERMS}}
- {{EXCLUDED_TOPICS}}
- {{BATCH_ID}}

SOURCE FILES:
- company-configuration.json
- Validated audit
- templates/keyword-batch.csv
- methodology/phase-2-entity-and-keyword-intelligence.md

DO WITHOUT ASKING:
- Build the entity inventory from the brand system
- Expand {{SEED_TERMS}}; record volume and difficulty only from {{KEYWORD_TOOL}}
- Review results pages; summarise what ranks and what is missing
- Cluster by intent; map, exclude or park each cluster
- Draft the page opportunity matrix

STOP AND ASK A HUMAN FOR:
- Market focus
- Excluded topics
- Odd-looking tool numbers

NEVER INVENT:
- Search volumes, difficulty or rankings not returned by {{KEYWORD_TOOL}}
- Competitor features you did not see on their public pages
- Anything not in the source files. If it is missing, write it as an open question with the owner to ask.

DELIVERABLES:
- Keyword batch {{BATCH_ID}} (keyword-batch.csv format)
- Clusters
- Results-page notes
- Page opportunity matrix

QUALITY CHECKS BEFORE YOU FINISH:
- Every row has source, date and market
- Unmeasured rows say 'not measured'
- No keyword maps to two primary pages
- Plain English for a marketing reader; explain any technical term.
- No passwords, tokens, API keys, tracking IDs or personal data in any output.

DONE WHEN:
- Batch recorded in the Control Centre
- Every cluster has a decision or a question

FINISH WITH: next actions, blockers, and the decisions you need, each with an owner.
```

## Next actions and blockers

Next: Phase 3. Blocker: no keyword tool — record demand evidence from autocomplete and Search Console instead, labelled as such.
