# Blizzard character data availability

Label: `wayfinder:research`
Status: open
Assignee: unassigned
Blocked by: none
Parent: [Guild worksheet implementation plan](map.md)

## Question

Which official Blizzard APIs cover WoW Forever Normal in North America, and can they provide the desired character fields for a curated roster? Identify access and authentication requirements, ruleset and character identifiers, rate limits, relevant availability limitations, and authoritative documentation. Distinguish unsupported or uncertain fields from those confirmed available.

## Preliminary research

- Blizzard describes WoW: Forever as a distinct product with rulesets rather than traditional realms; Normal is one ruleset. Character full names have two parts and are unique within a region. [Launch article](https://news.blizzard.com/en-gb/article/24315820/world-of-warcraft-forever-now-live), [rulesets](https://news.blizzard.com/en-us/article/24302070/choose-your-ruleset-in-world-of-warcraft-forever)
- A [community report](https://us.forums.blizzard.com/en/blizzard/t/wow-forever-api-what-works-so-far-plus-a-ts-client/60334) describes an undocumented, changeable Forever API and reports profile, equipment, professions, specialization, and completed-quest endpoints. These observations are not Blizzard guarantees; field completeness, active specialization, and deriving attunements remain unverified.
- The same report describes delayed character availability and missing lookups. A 404 should not automatically be treated as proof that a character was deleted.
- Blizzard requires a registered Battle.net developer client and confidential credentials. Verify the specific OAuth flow, permissions, quotas, and retention requirements for this use. [Developer API terms](https://www.blizzard.com/en-us/legal/a2989b50-5f16-43b1-abec-2ae17cc09dd6/blizzard-developer-api-terms-of-use), [community namespace discussion](https://us.forums.blizzard.com/en/blizzard/t/world-of-warcraft-forever-api-namespace/59774)

This is preliminary, not a resolution. The available research agent did not have the required research skill or a Git branch. No authenticated request or representative character was available to verify endpoints, schemas, identifiers, fields, or refresh latency; the developer portal rendered only its JavaScript shell during research.
