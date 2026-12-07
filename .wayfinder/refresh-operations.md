# Refresh behavior and failure handling

Label: `wayfinder:grilling`
Status: open
Assignee: unassigned
Blocked by: [Blizzard character data availability](blizzard-data-source.md), [Validate Forever character API access](validate-forever-api.md), [Automation and credential security](automation-security.md), [Immediate sheet-edit refresh architecture](immediate-sheet-edit-refresh.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

How should scheduled and manual refreshes behave when source data is missing, credentials expire, rate limits are reached, or a partial update fails, while preserving teammate-entered information and making errors visible?

Planning can proceed while [Confirm Forever character status semantics](confirm-forever-status-semantics.md) is unresolved, but must explicitly account for that uncertainty and must not assume a 30-day TTL alone satisfies all applicable requirements.

Account for concurrent bound-script lookups and daily Python refreshes.
