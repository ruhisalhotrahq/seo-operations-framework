# Setting up the Control Centre for a company

Status: **Reusable template.** The steps follow how the pilot artifact was published. They were not repeated for a second company.

## 1. Prepare the company workspace (private)

```bash
mkdir -p ~/private/acme && cp templates/company-configuration.json ~/private/acme/
# fill in ~/private/acme/company-configuration.json
node artifact/tools/new-workspace.mjs ~/private/acme/company-configuration.json --out ~/private/acme/workspace.json
```

Optional: `--records <folder>` adds pages, questions, URLs, keyword batches and other records you already have (same shapes as `examples/synthetic-company/workspace-records/`).

The builder refuses unfilled placeholders, credential-like strings and analytics/tag IDs.

## 2. Publish the artifact

In a Claude session with artifact publishing available, ask Claude to publish these four files as one new private artifact:

- `artifact/source/index.html`, `artifact/source/app.js`, `artifact/source/logic.js`
- `workspace.json` from your private folder (served as `workspace.json`)

Then ask Claude to declare these capabilities for it: `db`, `user` with the `profile` scope, `sample`, and `downloads`. Check the artifact's capability list afterwards.

## 3. Load the data

Open the artifact. Shared storage starts empty, so it shows **Set up the shared workspace**. The owner clicks **Load the starting workspace**. This happens once; after that, everyone with access sees and edits the same records. The setup can safely be run again if it was interrupted.

## 4. Share it

Share the artifact with the team. People who should record approvals and updates need edit (contributor) access; everyone else can view. Sharing is done in Claude, not from this repository.

## 5. Keep it healthy

- Export a backup monthly (*Data & access → Export backup*). Store backups privately.
- Never type passwords, tokens or API keys into any field.
- When the framework's source changes, republish the three source files. Shared storage (the company records) is kept.
