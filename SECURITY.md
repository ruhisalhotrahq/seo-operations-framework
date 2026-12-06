# Security and privacy

## Never commit

- Real company data: audits, findings, keyword exports, page records, decisions, workspaces, backups
- Customer, candidate or any other personal information
- Analytics exports or screenshots from Search Console, GA4 or other tools
- Internal URLs, staging addresses, private repository details
- API keys, tokens, passwords, OAuth files, service-account files, `.env` files
- Analytics measurement IDs and tag manager container IDs

Keep each company's configuration and workspace in a private folder outside this repository. `.gitignore` blocks the common file names, but it is not a substitute for checking.

## Built-in checks

- `artifact/tools/new-workspace.mjs` refuses configurations and records that look like API keys, tokens, private keys, credential fields, GA4 or tag manager IDs.
- `automation/reusable-modules/privacy.mjs` blocks personal emails, phone numbers, personal profile links and forbidden data sources on generated pages.
- The Control Centre asks users never to type credentials into any field.

## Before every commit

```bash
git diff --cached | grep -nEi "api[_-]?key|secret|token|password|BEGIN .*PRIVATE KEY|G-[A-Z0-9]{6,}|GTM-[A-Z0-9]{4,}"
```

The fictional example uses the reserved `.example` domain and invented names. Keep it that way.

## Reporting a problem

If you find real data or a secret in this repository, do not open a public issue. Contact the maintainer, Ruhi Salhotra, privately through her GitHub profile (ruhisalhotrahq), and rotate the secret immediately.
