# Phase 1.5 · Audit validation

Status: **Reusable template (stage added and used in the pilot)**

## Why this phase exists

Audits contain mistakes: a redirect that was temporary, a page that loads differently on mobile, a finding copied from a tool without checking. Acting on a wrong finding wastes engineering time and can break pages. This stage re-checks every finding before anyone acts on it.

## What the operator does

1. Re-check each Phase 1 finding against fresh evidence.
2. Mark each one Confirmed, Corrected, or Removed, with the reason.
3. Rank confirmed findings by business impact and effort.
4. Turn each confirmed finding into a task with an owner, priority, dependency and completion test.

## Information required

- Phase 1 audit report
- Public website access

## Tools used

- The same tools as Phase 1
- prompts/02-audit-validation.md
- The Control Centre (tasks)

## What Claude can do

- Re-fetch pages and compare with the audit
- Spot contradictions between findings
- Draft the task list with completion tests

## What needs a human

- Agree priorities
- Assign owners
- Confirm any finding that needs private access (server rules, analytics)

## Approvals needed

- Priority order (SEO lead with founder)
- Any finding that becomes a standing proposal (for example 'unknown URLs return 404')

## Outputs

- Validated findings list
- Prioritised, owned task list in the Control Centre
- Open decisions and questions

## Common blockers

- Findings that cannot be checked without private access stay 'Possible problem needing checking'

## Completion criteria

- Every finding is confirmed, corrected or removed
- Every confirmed finding has a task with owner and completion test
- Nothing is marked fixed without evidence

## Prompt

Use `prompts/02-audit-validation.md`.
