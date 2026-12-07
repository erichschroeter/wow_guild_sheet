# Immediate Google Sheets edit-trigger options

Label: `wayfinder:research`
Status: closed
Assignee: Copilot (research)
Blocked by: none
Parent: [Guild worksheet implementation plan](map.md)

## Question

Using primary Google documentation, determine which supported architectures can react immediately when an invited editor adds a character to a Google Sheet and populate data while protecting credentials and maintaining owner control. Compare bound Apps Script edit triggers, a private/standalone Apps Script project installing a spreadsheet trigger, and a GitHub Actions or hybrid approach. Verify execution identity, authorization, whether spreadsheet editors can edit or access the script and its secrets, trigger limitations, and quotas. Do not assume the undocumented Forever API works.

## Resolution

Apps Script installable edit triggers are the direct documented mechanism for responding to a user's cell edit. Bound scripts are editable by spreadsheet editors, making owner-authorized bound code unsafe as a boundary for owner-level secrets. Standalone trigger visibility and the viability of a private access boundary are unclear and require testing. GitHub Actions alone does not provide an immediate Sheets cell-edit event; Drive push notifications require a webhook, state fetch, and channel renewal and have no documented immediate-delivery guarantee. See [the primary-source research](research/immediate-edit-trigger-options.md). WoW Forever API validation and the free-only constraint remain unresolved.
