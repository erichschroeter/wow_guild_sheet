# Refresh behavior and failure handling

Label: `wayfinder:grilling`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Blizzard character data availability](blizzard-data-source.md), [Validate Forever character API access](validate-forever-api.md), [Automation and credential security](automation-security.md), [Immediate sheet-edit refresh architecture](immediate-sheet-edit-refresh.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

How should scheduled and manual refreshes behave when source data is missing, credentials expire, rate limits are reached, or a partial update fails, while preserving teammate-entered information and making errors visible?

Planning can proceed while [Confirm Forever character status semantics](confirm-forever-status-semantics.md) is unresolved, but must explicitly account for that uncertainty and must not assume a 30-day TTL alone satisfies all applicable requirements.

Account for concurrent bound-script lookups and daily Python refreshes.

## Resolution

Run the daily Python job around midnight Central local time, observing daylight saving time and allowing for GitHub scheduling delays; the owner may trigger it manually. An editor's character-name change starts an immediate lookup. Show the last successful refresh time and per-section freshness so missed or incomplete runs are visible.

Update successful character sections independently. On a missing or failed lookup, retain previously successful imported values while permitted, show their last-success timestamp and stale/error status, and do not treat a profile 404 as proof of deletion. Expire imported data when required by applicable retention rules, preserving teammate-entered data; a 30-day maximum TTL alone is not assumed to establish compliance. Continue other characters after an individual failure; stop and report an affected run on invalid credentials. Use bounded retries with backoff for transient errors and rate limits.

Show per-row or per-section failure status and make job failures visible in GitHub Actions. Use Apps Script failure reporting and execution history for trigger failures that cannot update a row. Never overwrite manual fields. Discard results if a character row was removed or its identity changed, and prevent older results from replacing newer ones. The feasibility and mechanism for coordinating both automation paths and direct human edits remain open in [Concurrent Sheet update safeguards](sheet-concurrency-research.md) and [Concurrent Sheet update design](sheet-concurrency-decision.md); the policy is not proof those guarantees are implementable with ordinary Sheet edits.
