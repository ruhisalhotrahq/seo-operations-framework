# SEO Control Centre (artifact)

The Control Centre is the framework's **main interface**: one shared Claude artifact where the team sees what to do next, what is blocked, who is waiting for whom, every page's progress through the workflow, Google visibility, and monthly performance. It replaces spreadsheets; it is not exported to one.

## Status

| Part | Status |
|---|---|
| Interface and logic (`source/`) | **Tested in the Proof-of-Skill pilot** (published as a private artifact with the pilot's snapshot file; shared storage was checked with a test record, and loading the pilot data is still the owner's step), then made company-neutral. The neutral version is **locally tested** (17 logic and workspace tests, 32 browser checks against the fictional example). It has **not been republished** as an artifact. |
| Workspace builder (`tools/`) | **Locally tested** |
| Data model (`data-model/`) | **Reusable template** |

## The five layers

| Layer | Where | Company-specific? |
|---|---|---|
| 1. Interface code | `source/index.html`, `source/app.js` | No |
| 2. Business logic (gates, validation) | `source/logic.js` (pure functions, tested in Node) | No |
| 3. Storage and data model | Artifact shared storage; shapes in `data-model/data-model.md` | No |
| 4. Company records | `workspace.json` + live shared storage, **kept private** | Yes |
| 5. External integrations | `../integrations/` (manual imports today; APIs proposed) | Configured per company |

Company values (domains, audiences, roles, the release checklist, top tasks) come from `meta/info`, which `tools/new-workspace.mjs` builds from `company-configuration.json`. Nothing company-specific is hard-coded.

## Platform dependencies

The source runs inside Claude's artifact runtime and calls `claude.use(…)` for:

| Capability | Used for |
|---|---|
| `db` | Shared documents and collections (live updates, roughly 256 KiB per document) |
| `user` (scope `profile`) | Who made each change; whether the viewer can edit |
| `sample` | Draft generation with Claude (only when the generation gate is open) |
| `downloads` | Backup export |

Outside Claude it does not run by itself. The tests use `tests/mock.js`, an in-memory stand-in. Moving it to another platform would mean replacing those four calls. That portability work has not been done.

If shared storage is unavailable (for example, signed out), the page shows a read-only copy of `workspace.json`.

## Folders

```
source/      index.html, app.js, logic.js (publish these three plus workspace.json)
tools/       new-workspace.mjs, defaults.mjs (19-step checklist, starter tasks, routines, access list)
tests/       logic.test.mjs, workspace.test.mjs (Node), browser_test.py (Playwright), mock.js
data-model/  data-model.md
```

## Tests

```bash
node --test artifact/tests/*.test.mjs
pip install playwright && playwright install chromium   # once
python3 artifact/tests/browser_test.py
```

Set up a company: see `setup-guide.md`.
