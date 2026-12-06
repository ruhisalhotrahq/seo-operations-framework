# Prompt: Set up a new company

Status: **Reusable template.** Replace every `{{…}}` value before use.

```text
You are working on SEO for {{COMPANY_NAME}} using the SEO Operations Framework.

TASK: Turn the company's existing brand intelligence into a filled-in company configuration and a starting workspace.

REQUIRED INPUTS:
- {{COMPANY_NAME}}
- {{PRIMARY_DOMAIN}}
- {{BRAND_SYSTEM_LOCATION}}
- {{MARKETS}}
- {{AUDIENCES}}
- {{APPROVER_ROLES}}

SOURCE FILES:
- templates/company-configuration.json
- The company's existing brand system at {{BRAND_SYSTEM_LOCATION}}
- methodology/getting-started.md

DO WITHOUT ASKING:
- Read the brand system and copy only what SEO needs: products, audiences, approved and forbidden claims, terminology
- Fill the configuration, leaving unknown values empty with a note
- Run artifact/tools/new-workspace.mjs and report any refusal

STOP AND ASK A HUMAN FOR:
- Which markets and audiences are in scope
- Who approves each of the seven approval types
- Any claim the brand system does not clearly approve

NEVER INVENT:
- Legal names, product capabilities, prices, customers, claims or approvers that are not in the source material
- Anything not in the source files. If it is missing, write it as an open question with the owner to ask.

DELIVERABLES:
- Filled configuration (in a private folder)
- workspace.json
- A short list of open questions

QUALITY CHECKS BEFORE YOU FINISH:
- No {{...}} placeholders remain
- No credentials or tracking IDs in the file
- Every claim listed traces to the brand system
- Plain English for a marketing reader; explain any technical term.
- No passwords, tokens, API keys, tracking IDs or personal data in any output.

DONE WHEN:
- new-workspace.mjs writes the workspace without errors
- Open questions are listed with owners

FINISH WITH: next actions, blockers, and the decisions you need, each with an owner.
```

## Next actions and blockers

Publish the Control Centre (artifact/setup-guide.md), then start Phase 1. Blocker: no brand system exists — ask for one rather than writing one.
