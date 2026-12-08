# Onyxia quest progress mapping

Label: `wayfinder:research`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Worksheet data and manual inputs](worksheet-data.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Which reliably sourced, faction-specific WoW Forever Onyxia attunement quest IDs and ordering can map completed quests to the furthest verified completed step? Identify branches, skipped or ambiguous steps, whether character faction is available, and what cannot be inferred about active quests, carrying the required item, or readiness. Distinguish official evidence, community information, and unverified assumptions; specify when the result must remain Unknown.

## Resolution

Blizzard's Forever guide identifies faction-specific questlines and requires the amulet to be carried, but does not publish quest IDs or establish API completeness. Classic-era candidate IDs are not independently verified for Forever; some Horde skull tests are parallel rather than a verified serial sequence. Active quest, amulet possession, and actual entry readiness cannot be inferred from completed quests alone. The user later chose a boolean based on the final quest, superseding the original Unknown-only decision: the implementation uses candidate IDs 6502 and 6602 and reports false when neither is present, subject to those uncertainties. See [the research findings](research/onyxia-quest-mapping.md).
