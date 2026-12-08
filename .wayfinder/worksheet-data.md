# Worksheet data and manual inputs

Label: `wayfinder:grilling`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Blizzard character data availability](blizzard-data-source.md), [Validate Forever character API access](validate-forever-api.md), [Tracked roster ownership and identity](tracked-roster.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Given the actual source capabilities, what should each requested worksheet field mean, which fields should be imported or entered by teammates, and how should unavailable or stale values be represented?

## Resolution

The roster contains an editable full character name, teammate-entered role and spec/build as separate fields, and an editable notes cell. Import class and level. Show primary profession names and current skill levels where available. Imported values and their status are automation-owned; manual fields must not be intentionally overwritten, subject to the residual concurrency risks documented in [Concurrent Sheet update design](sheet-concurrency-decision.md).

Show equipped items by slot on a separate gear tab linked to each character. The later user decision permits approximate Fire, Frost, Nature, Shadow, and Arcane subtotals from reported equipment stats, rather than requiring complete verified totals. `~0` is not a confirmed zero; stats, enchantments, and other effects may be missing. Show Unknown when no item stats are available or a matching value is malformed. [Equipped gear resistance mapping](gear-resistance-mapping.md) records the unresolved completeness and identifier details.

Use the completed-quests API to infer the furthest verified completed Onyxia attunement step where a reliable mapping exists; otherwise show Unknown. Completed quests alone do not prove the current active step or that the required amulet is being carried, so readiness remains Unknown unless the necessary conditions can be confirmed. [Onyxia quest progress mapping](onyxia-quest-mapping.md) tracks the mapping. The roster notes cell can hold additional information.

Represent unavailable or unentered values as Unknown, distinct from stale/error states. Raid availability and best-in-slot checking are excluded from this effort.
