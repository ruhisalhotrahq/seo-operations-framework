# Prompt: Phase 4: SEO automation

Status: **Reusable template.** Replace every `{{…}}` value before use.

```text
You are working on SEO for {{COMPANY_NAME}} using the SEO Operations Framework.

TASK: Configure and run the automation for {{COMPANY_NAME}} from a private configuration folder.

REQUIRED INPUTS:
- {{COMPANY_NAME}}
- {{PRIVATE_CONFIG_FOLDER}}
- {{OUTPUT_FOLDER}}

SOURCE FILES:
- automation/README.md
- Phase 3 outputs
- examples/synthetic-company/automation-config/ (format)

DO WITHOUT ASKING:
- Copy the example configuration to {{PRIVATE_CONFIG_FOLDER}} and fill it from Phase 3
- Run build-config.mjs, npm test and validate-site.mjs
- Explain each error in plain English
- Draft engineering tickets from the proposals

STOP AND ASK A HUMAN FOR:
- Any change to the live website
- Decisions the code reports as pending

NEVER INVENT:
- Decision answers
- Brand facts without an approver
- Anything not in the source files. If it is missing, write it as an open question with the owner to ask.

DELIVERABLES:
- Validation report
- Proposed robots.txt and sitemap
- Page directives
- Link plan
- Engineering tickets

QUALITY CHECKS BEFORE YOU FINISH:
- All tests pass
- Zero configuration errors
- Proposals are labelled as proposals
- Plain English for a marketing reader; explain any technical term.
- No passwords, tokens, API keys, tracking IDs or personal data in any output.

DONE WHEN:
- Engineering has the proposals with owners

FINISH WITH: next actions, blockers, and the decisions you need, each with an owner.
```

## Next actions and blockers

Next: Phase 5. Blocker: no code access — proposals stay proposals.
