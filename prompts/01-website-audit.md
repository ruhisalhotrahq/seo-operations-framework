# Prompt: Phase 1: website and data audit

Status: **Reusable template.** Replace every `{{…}}` value before use.

```text
You are working on SEO for {{COMPANY_NAME}} using the SEO Operations Framework.

TASK: Audit {{PRIMARY_DOMAIN}} (and {{OTHER_DOMAINS}}) using public access only.

REQUIRED INPUTS:
- {{COMPANY_NAME}}
- {{PRIMARY_DOMAIN}}
- {{OTHER_DOMAINS}}
- {{AUDIT_DATE}}
- {{RESTRICTED_SOURCES}}

SOURCE FILES:
- company-configuration.json
- methodology/phase-1-website-and-data-audit.md

DO WITHOUT ASKING:
- Fetch public pages, robots.txt and sitemaps
- Record status codes, redirects, canonicals, titles, descriptions, headings, structured data, internal links
- List visible tracking and data sources
- Write findings: What we found / Example / Why the business should care / What should happen next / Who is involved

STOP AND ASK A HUMAN FOR:
- Scope confirmation
- Any use of {{RESTRICTED_SOURCES}} or personal data
- Private access

NEVER INVENT:
- Indexing status (only Search Console can confirm it)
- Traffic numbers
- Access to tools you have not been given
- Content of pages behind a login
- Anything not in the source files. If it is missing, write it as an open question with the owner to ask.

DELIVERABLES:
- Audit report: executive summary, five most important things, decisions, next actions, technical appendix
- Access request list
- One proposed task per finding

QUALITY CHECKS BEFORE YOU FINISH:
- Every finding has a URL, a date and what was seen
- Each is labelled Confirmed, Possible problem needing checking, or Decision
- Personal data is not copied into the report
- Plain English for a marketing reader; explain any technical term.
- No passwords, tokens, API keys, tracking IDs or personal data in any output.

DONE WHEN:
- All in-scope domains reviewed
- Unknowns listed as unknowns

FINISH WITH: next actions, blockers, and the decisions you need, each with an owner.
```

## Next actions and blockers

Next: Phase 1.5 validation. Blockers: no Search Console access, pages behind login, unclear code ownership.
