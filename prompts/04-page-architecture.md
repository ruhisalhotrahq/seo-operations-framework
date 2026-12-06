# Prompt: Phase 3: page architecture

Status: **Reusable template.** Replace every `{{…}}` value before use.

```text
You are working on SEO for {{COMPANY_NAME}} using the SEO Operations Framework.

TASK: Decide which pages {{COMPANY_NAME}} should have, at which URLs, with which templates.

REQUIRED INPUTS:
- {{COMPANY_NAME}}
- {{PRIMARY_DOMAIN}}
- {{AUDIENCES}}
- {{CLUSTER_FILE}}
- {{SIGN_OFF_ROLE}}

SOURCE FILES:
- {{CLUSTER_FILE}}
- Validated audit
- examples/synthetic-company/automation-config/url-map.csv and keyword-map.csv (format)
- methodology/phase-3-page-architecture.md

DO WITHOUT ASKING:
- Classify every page
- Draft hierarchy and link rules that keep audience journeys separate
- Write url-map.csv and keyword-map.csv
- Define templates and fields with approver roles
- Write the decision register

STOP AND ASK A HUMAN FOR:
- Architecture sign-off by {{SIGN_OFF_ROLE}}
- Every business decision

NEVER INVENT:
- Answers to open decisions
- Prices, legal rules or product facts
- Anything not in the source files. If it is missing, write it as an open question with the owner to ask.

DELIVERABLES:
- Site hierarchy
- url-map.csv
- keyword-map.csv
- Templates and fields
- Generation rules
- Decision register

QUALITY CHECKS BEFORE YOU FINISH:
- No two pages share a primary keyword
- Every conditional page names its decision
- Every page has an owner
- Plain English for a marketing reader; explain any technical term.
- No passwords, tokens, API keys, tracking IDs or personal data in any output.

DONE WHEN:
- Architecture sign-off recorded with name and date

FINISH WITH: next actions, blockers, and the decisions you need, each with an owner.
```

## Next actions and blockers

Next: Phase 4. Blocker: unanswered decisions keep pages conditional.
