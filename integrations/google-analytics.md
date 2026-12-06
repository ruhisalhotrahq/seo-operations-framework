# Google Analytics 4

Status: **Manual records: Reusable template** (locally tested). **API: Proposed integration.**

GA4 measures **what visitors do after they arrive**: sessions, engaged sessions and key events (conversions). It does not show rankings or indexing, and its numbers are never added to Search Console numbers.

## Access

- **Viewer** to read reports; **Analyst** only if you need to build explorations.
- A tracking tag visible on the website does **not** mean you have access. Record access only after testing it.
- Never put the measurement ID, passwords or tokens in the configuration, the workspace or this repository.

## Monthly manual records

1. Reports → Acquisition → Traffic acquisition. Filter session default channel group = Organic Search.
2. Note sessions, engaged sessions and key events for the month, per audience if you can segment it (for example by landing page group).
3. In the Control Centre: Performance & keywords → *Add a monthly record* → surface "Organic sessions (GA4)". Conversions from a CRM or product analytics tool go in a separate record.
4. Traffic from third-party AI assistants can be tracked as referrals (surface "Third-party AI referrals (GA4)"). Check Google's current documentation on identifying traffic from its own generative AI features before reporting it.

## API (later, optional)

The GA4 Data API can return the same numbers. Credentials belong in a secret store only. Not built or tested.
