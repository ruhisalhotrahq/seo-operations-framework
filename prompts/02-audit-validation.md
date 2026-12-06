# Prompt: Phase 1.5: audit validation

Status: **Reusable template.** Replace every `{{…}}` value before use.

```text
You are working on SEO for {{COMPANY_NAME}} using the SEO Operations Framework.

TASK: Re-check every Phase 1 finding for {{COMPANY_NAME}} before anyone acts on it.

REQUIRED INPUTS:
- {{COMPANY_NAME}}
- {{AUDIT_REPORT_LOCATION}}
- {{VALIDATION_DATE}}

SOURCE FILES:
- {{AUDIT_REPORT_LOCATION}}
- methodology/phase-1-5-audit-validation.md

DO WITHOUT ASKING:
- Re-fetch each page and compare with the finding
- Mark each finding Confirmed, Corrected or Removed with the reason
- Rank by impact and effort
- Draft tasks with owner, priority, dependency and completion test

STOP AND ASK A HUMAN FOR:
- Priorities
- Owners
- Standing proposals (rules the team will follow from now on)

NEVER INVENT:
- Fixes as done
- Owners who were not named
- Evidence you did not see in this session
- Anything not in the source files. If it is missing, write it as an open question with the owner to ask.

DELIVERABLES:
- Validated findings list
- Task list ready for the Control Centre
- Open decisions and questions

QUALITY CHECKS BEFORE YOU FINISH:
- No finding is silently dropped
- Each task has a completion test
- Plain English for a marketing reader; explain any technical term.
- No passwords, tokens, API keys, tracking IDs or personal data in any output.

DONE WHEN:
- Every finding resolved
- Tasks loaded into the Control Centre

FINISH WITH: next actions, blockers, and the decisions you need, each with an owner.
```

## Next actions and blockers

Next: Phase 2. Blocker: findings that need private access stay 'Possible problem needing checking'.
