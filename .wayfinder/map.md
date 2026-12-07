# Guild worksheet implementation plan

Label: `wayfinder:map`
Status: open

## Destination

An implementation-ready handoff for a GitHub-hosted project that maintains a Google Sheet for a curated roster of WoW Forever characters, with secure credentials, a deployment approach, and isolated regression testing.

## Notes

- Official Blizzard WoW Forever, Normal ruleset, North America. Blizzard describes rulesets rather than traditional realms; API behavior still needs verification.
- Public GitHub repository; sheet viewable by anyone with the link, with editing restricted to invited people.
- Desired fields: name, class, specialization, level, gear, professions, raid availability, and attunements. Keep teammate-entered information separate from imported data.
- Target daily automatic refresh and a manual trigger. Compare automatic code deployment and manual copy/paste rather than assuming either is necessary.
- Consult the grilling and domain-modeling skills for decision tickets.
- Local Markdown is the fallback tracker: each linked file is an issue; its status, assignee, labels, and blockers are in its header. Open, unassigned issues whose blockers are closed form the frontier. Record resolutions in the issue, then close it and add a linked gist below.

## Decisions so far

## Not yet specified

- The exact handoff details, data mappings, and operational procedures depend on the source's supported data and the deployment architecture.
- Additional data-quality, migration, and recovery decisions may surface when the source and worksheet design are understood.

## Out of scope

- Building or deploying the working solution; this map ends with an implementation-ready handoff.
