# Synthetic example: Kettlewick (fictional)

**Everything in this folder is invented.** Kettlewick, its products, people, numbers, competitors (RivalOne, RivalTwo) and URLs do not exist. Domains use the reserved `.example` ending so they can never resolve. Status: **Reusable template (example).**

Kettlewick sells scheduling and job-report software to independent appliance-repair shops. It has two audiences, shop owners and technicians, and must keep their journeys separate.

## Read in this order

| File | Shows |
|---|---|
| `01-audit-summary.md` | Phase 1 and 1.5: findings, validation, tasks |
| `02-keyword-research.md` | Phase 2: keyword batch and clusters |
| `03-page-opportunity.md` | Phase 3: one page opportunity and its decision |
| `04-content-brief-job-reports.md` | Phase 5: a filled-in brief |
| `05-approval-and-publishing-pipeline.md` | The 19 steps and three approvals for one published page, plus pages still in progress |
| `06-indexation-tracking.md` | Phase 6: dated Search Console results |
| `07-monthly-review-2026-11.md` | Phase 6: the monthly review and what it fed back |

## Machine-readable files

| Path | Used by |
|---|---|
| `company-configuration.json` | `artifact/tools/new-workspace.mjs` |
| `workspace-records/` | Records added to the starting workspace (`--records`) |
| `workspace.json` | Loads into the Control Centre; used by the artifact tests |
| `automation-config/` | The automation modules and their 39 tests |

Rebuild:

```bash
node artifact/tools/new-workspace.mjs examples/synthetic-company/company-configuration.json \
  --records examples/synthetic-company/workspace-records --out examples/synthetic-company/workspace.json --date 2026-12-01
node automation/scripts/build-config.mjs examples/synthetic-company/automation-config
```
