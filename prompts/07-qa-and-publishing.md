# Prompt: Phase 5b: QA and publishing

Status: **Reusable template.** Replace every `{{…}}` value before use.

```text
You are working on SEO for {{COMPANY_NAME}} using the SEO Operations Framework.

TASK: Check page {{PAGE_ID}} before publishing and prepare the publishing approval request.

REQUIRED INPUTS:
- {{COMPANY_NAME}}
- {{PAGE_ID}}
- {{STAGING_URL}}
- {{PUBLISHING_APPROVER}}

SOURCE FILES:
- Page record and draft
- automation release gate output
- methodology/content-workflow.md (steps 10–19)

DO WITHOUT ASKING:
- Check metadata, canonical, robots, links, schema, alt text, mobile rendering at {{STAGING_URL}}
- Run the release gate and explain failures
- Write the QA report and the approval request for {{PUBLISHING_APPROVER}}

STOP AND ASK A HUMAN FOR:
- Content approvals
- Written publishing approval
- Publishing the page
- Verifying the live page

NEVER INVENT:
- Approvals, staging results or live status you did not see
- Anything not in the source files. If it is missing, write it as an open question with the owner to ask.

DELIVERABLES:
- QA report
- Publishing approval request
- Updated checklist

QUALITY CHECKS BEFORE YOU FINISH:
- Every checklist step has evidence, who and when
- No step skipped
- Plain English for a marketing reader; explain any technical term.
- No passwords, tokens, API keys, tracking IDs or personal data in any output.

DONE WHEN:
- Page published and live URL verified (steps 17–18)

FINISH WITH: next actions, blockers, and the decisions you need, each with an owner.
```

## Next actions and blockers

Next: indexation check and monitoring. Blockers: no staging site, no publishing approver.
