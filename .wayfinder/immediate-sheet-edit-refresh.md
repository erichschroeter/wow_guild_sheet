# Immediate sheet-edit refresh architecture

Label: `wayfinder:grilling`
Status: open
Assignee: unassigned
Blocked by: [Immediate Google Sheets edit-trigger options](immediate-edit-trigger-options.md), [Validate Forever character API access](validate-forever-api.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Given the requirement that a character's Armory data populate immediately after an invited sheet editor adds the character, which supported architecture should handle the edit and lookup while protecting credentials and preserving the agreed owner-only administration, public repository, sheet-sharing model, and free-only constraint? Decide whether to use bound or standalone Apps Script, a hybrid with GitHub Actions, or revise the immediacy requirement. Account for editor access to code/secrets, execution identity, and failure behavior.
