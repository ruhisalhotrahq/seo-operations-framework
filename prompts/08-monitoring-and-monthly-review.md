# Prompt: Phase 6: monitoring and monthly review

Status: **Reusable template.** Replace every `{{…}}` value before use.

```text
You are working on SEO for {{COMPANY_NAME}} using the SEO Operations Framework.

TASK: Write the {{MONTH}} review for {{COMPANY_NAME}} from Search Console, GA4 and conversion exports.

REQUIRED INPUTS:
- {{COMPANY_NAME}}
- {{MONTH}}
- {{GSC_EXPORT}}
- {{GA4_EXPORT}}
- {{CONVERSIONS_SOURCE}}
- {{PREVIOUS_REVIEW}}

SOURCE FILES:
- {{GSC_EXPORT}}
- {{GA4_EXPORT}}
- {{PREVIOUS_REVIEW}}
- templates/monthly-performance.json
- templates/indexation-record.json
- integrations/

DO WITHOUT ASKING:
- Summarise clicks, impressions, CTR and position (Search Console) separately from sessions and conversions (GA4)
- Compare with {{PREVIOUS_REVIEW}}
- List URLs needing inspection
- Mine queries for a new keyword batch
- Recommend: update page, propose page, or wait

STOP AND ASK A HUMAN FOR:
- URL Inspection or dated exports
- Decisions on what to change
- Any page change (back through the workflow)

NEVER INVENT:
- Numbers not in the exports
- Indexing status without a dated Search Console source
- Causes of changes stated as fact (say 'possible reason')
- Anything not in the source files. If it is missing, write it as an open question with the owner to ask.

DELIVERABLES:
- Monthly review (executive summary, five most important things, decisions, next actions)
- Performance records
- Indexation records
- New keyword batch

QUALITY CHECKS BEFORE YOU FINISH:
- Search Console and GA4 numbers never added together
- Every number traces to an export
- Google changes linked to official sources
- Plain English for a marketing reader; explain any technical term.
- No passwords, tokens, API keys, tracking IDs or personal data in any output.

DONE WHEN:
- Review shared
- Each recommendation is a task or keyword decision

FINISH WITH: next actions, blockers, and the decisions you need, each with an owner.
```

## Next actions and blockers

Next: next month's review. Blocker: no Search Console access — status is 'GSC access unavailable'.
