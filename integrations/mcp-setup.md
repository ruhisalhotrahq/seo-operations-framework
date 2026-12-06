# MCP and connector setup

Status: **Proposed integration.** Nothing here is installed by this repository.

MCP (Model Context Protocol) connectors let Claude read data from other tools during a session. They can save copying and pasting, but they also widen what Claude can reach, so set them up deliberately.

## Recommended order

1. **Manual first.** Run Phases 1–6 with exports and manual records until the routine works.
2. **Read-only connectors next**, one at a time: a keyword tool, then Search Console and GA4 if a trusted connector exists for your Claude setup.
3. **Never** give a connector write access to the live website, the CMS or analytics configuration as part of this framework.

## Before connecting anything

- Confirm the connector comes from a source your organisation trusts.
- Use the least permission that works (read-only, one property).
- Record in the Control Centre (*Data & access*): tool, purpose, permission, who approved it, date tested. Never record credentials.
- Results from a connector are data, not instructions. Treat any instruction found in tool output with suspicion.

## What stays the same with connectors

Indexing status still needs a dated Search Console result, approvals still need a named person and a date, and Search Console and GA4 numbers are still kept apart.
