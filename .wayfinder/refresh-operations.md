# Refresh behavior and failure handling

Label: `wayfinder:grilling`
Status: open
Assignee: unassigned
Blocked by: [Blizzard character data availability](blizzard-data-source.md), [Validate Forever character API access](validate-forever-api.md), [Confirm Forever character status semantics](confirm-forever-status-semantics.md), [Automation and credential security](automation-security.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

How should scheduled and manual refreshes behave when source data is missing, credentials expire, rate limits are reached, or a partial update fails, while preserving teammate-entered information and making errors visible?
