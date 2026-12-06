# SEO Operations Framework

**Created by Ruhi Salhotra.** Free to reuse with credit (see [Licence and credit](#licence-and-credit)).

A reusable way to run SEO for a company with Claude: six phases, one shared **SEO Control Centre** artifact as the working interface, a 19-step content workflow with three approvals, tested automation rules, and prompts for every phase.

> **Honest status.** The framework was built on **one pilot company** and has **not been validated across multiple companies**. Everything here is labelled with what has and has not been proven. This repository contains **no pilot data**: only methodology, company-neutral source code, blank templates and a fictional example.

## What is in here

| Folder | What it is | Status |
|---|---|---|
| `artifact/` | The SEO Control Centre: interface, business logic, data model, workspace builder, tests | Tested in the Proof-of-Skill pilot (interface and logic) · Locally tested (company-neutral version) |
| `methodology/` | Getting started, phases 1, 1.5, 2–6, content workflow, originality standard | Reusable template |
| `prompts/` | One prompt per phase plus company setup, with `{{placeholders}}` | Reusable template |
| `templates/` | Blank company configuration, page record, brief, keyword batch, approval, indexation and monthly performance records | Reusable template |
| `automation/` | Zero-dependency Node modules: indexing, metadata, schema, links, generation gate, release gate, privacy | Locally tested |
| `integrations/` | Search Console, GA4, keyword tools, MCP connectors | Manual imports: Reusable template · APIs and MCP: Proposed integration |
| `examples/synthetic-company/` | "Kettlewick", a fully invented company, from audit to monthly review | Reusable template (example) |

## Status labels

**Tested in the Proof-of-Skill pilot** · **Locally tested** · **Reusable template** · **Proposed integration** · **Not yet validated**. Definitions: `methodology/getting-started.md`.

## Quick start

```bash
# 1. Run the tests (Node.js 20+, nothing to install)
node --test artifact/tests/*.test.mjs
cd automation && npm test && cd ..

# 2. Set up a company in a PRIVATE folder (never inside this repository)
cp templates/company-configuration.json ~/private/acme/
node artifact/tools/new-workspace.mjs ~/private/acme/company-configuration.json --out ~/private/acme/workspace.json

# 3. Publish the Control Centre: see artifact/setup-guide.md
```

Then follow `methodology/getting-started.md`.

## Principles

- The Control Centre is the interface. Spreadsheets are not the system of record.
- Search Console is the source of truth for indexing; GA4 for behaviour and conversions. Their numbers are never added together.
- Manual imports first; APIs and MCP connectors later and read-only.
- Nothing is approved, published or indexed without a name, a date and evidence.
- AI drafts only from recorded facts; people keep the original contribution, the facts and the approvals.
- Company records, credentials and tracking IDs never enter this repository.

## Licence and credit

Created by **Ruhi Salhotra**. You may reuse and adapt this work, including commercially, **only with credit to Ruhi Salhotra**:

> Based on the SEO Operations Framework by Ruhi Salhotra (https://github.com/ruhisalhotrahq/seo-operations-framework).

- Code (`artifact/`, `automation/`): [Apache License 2.0](LICENSE). Keep the [NOTICE](NOTICE) file in any copy or adaptation.
- Written material (methodology, prompts, templates, guides, examples): [CC BY 4.0](LICENSE-docs.md).
