# Guild worksheet implementation plan

Label: `wayfinder:map`
Status: open

## Destination

An implementation-ready handoff for a GitHub-hosted project that maintains a Google Sheet for a curated roster of WoW Forever characters, with secure credentials, a deployment approach, and isolated regression testing.

## Notes

- Official Blizzard WoW Forever, Normal ruleset, North America. Blizzard describes rulesets rather than traditional realms; API behavior still needs verification.
- Public GitHub repository; sheet viewable by anyone with the link, with editing restricted to invited people.
- Desired fields: name, class, role, specialization, level, equipped and best-available item level, gear, primary professions, gear-only resistances, and Onyxia progress. Keep teammate-entered information separate from imported data.
- Target daily automatic refresh and a manual trigger, plus immediate character lookups when an editor adds a guildmate. Compare automatic code deployment and manual copy/paste rather than assuming either is necessary.
- Consult the grilling and domain-modeling skills for decision tickets.
- Local Markdown is the fallback tracker: each linked file is an issue; its status, assignee, labels, and blockers are in its header. Open, unassigned issues whose blockers are closed form the frontier. Record resolutions in the issue, then close it and add a linked gist below.

## Decisions so far

- [Blizzard character data availability](blizzard-data-source.md): Official guidance is available, but Forever endpoints and fields need authenticated verification.
- [Google Sheets deployment and credential options](deployment-and-credentials.md): Automated deployment and refresh are feasible with either Actions or Apps Script, subject to different security and operational constraints.
- [Automation and credential security](automation-security.md): Record the original hybrid security decision; its Python/OIDC choices were superseded by Apps Script-only refresh.
- [Immediate Google Sheets edit-trigger options](immediate-edit-trigger-options.md): Installable Apps Script triggers can react to edits, but editor access and secret isolation need a tested design; GitHub Actions alone is not edit-triggered.
- [Isolated regression testing options](regression-testing.md): Fixtures and mocked services can isolate regression tests; live permissions, deployed triggers, and API availability need separate non-production integration checks.
- [Tracked roster ownership and identity](tracked-roster.md): The editable Sheet tab tracks one character per row, links alts to mains, preserves data on rename, and allows any editor to permanently delete a row.
- [Validate Forever character API access](validate-forever-api.md): Authenticated Forever character routes worked for one character; status semantics and several field interpretations still need clarification.
- [Immediate sheet-edit refresh architecture](immediate-sheet-edit-refresh.md): Use a bound Apps Script trigger with explicitly accepted editor access to owner-authorized code and secrets.
- [Refresh behavior and failure handling](refresh-operations.md): Use visible per-section freshness and bounded retries, preserve eligible stale/manual data, and apply best-effort safeguards against outdated writes.
- [Concurrent Sheet update safeguards](sheet-concurrency-research.md): Sheets batches and Apps Script locks cannot by themselves prevent races with unrestricted human edits; the workflow and guarantees need a decision.
- [Concurrent Sheet update design](sheet-concurrency-decision.md): Keep direct Sheet editing and best-effort safeguards, accepting residual races with human edits.
- [Worksheet data and manual inputs](worksheet-data.md): Define roster and gear fields, manual role/spec/notes, gear-only resistances, and evidence-based Onyxia quest progress.
- [Equipped gear resistance mapping](gear-resistance-mapping.md): Public references do not establish complete resistance or enchantment semantics; the user later accepted approximate reported subtotals.
- [Onyxia quest progress mapping](onyxia-quest-mapping.md): Blizzard describes faction questlines and the amulet requirement, but Forever quest IDs and completed-quest completeness remain unverified.
- [Regression and acceptance criteria](test-acceptance.md): Require isolated Apps Script checks before merge and separate owner-controlled live checks before use and after relevant integration changes.
- [Apps Script-only refresh architecture](apps-script-only-refresh.md): Use bound Apps Script for all refreshes, with bounded continuation, script coordination, and unverified no-billing feasibility.
- [Roster character item level](roster-item-level.md): Add equipped and best-available character item-level columns using matching API values only; availability requires verification.

## Not yet specified

- The exact handoff details, data mappings, and operational procedures depend on the source's supported data and the deployment architecture.
- Additional data-quality, migration, and recovery decisions may surface when the source and worksheet design are understood.

## Out of scope

- Building or deploying the working solution; this map ends with an implementation-ready handoff.
- Raid availability and best-in-slot checking; deferred beyond this effort.
