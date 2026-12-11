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

The later [Roster character item level](roster-item-level.md) decision adds two item-level columns and specifies their availability behavior.

Show equipped items by slot on a separate gear tab linked to each character. The later user decision permits approximate Fire, Frost, Nature, Shadow, and Arcane subtotals from reported equipment stats, rather than requiring complete verified totals. These are numeric; `0` is not a confirmed zero, as stats, enchantments, and other effects may be missing. Show Unknown when no item stats are available or a matching value is malformed. [Equipped gear resistance mapping](gear-resistance-mapping.md) records the unresolved completeness and identifier details.

The user later chose a boolean Onyxia attunement flag based on completion of either faction's final quest instead of progress steps or an inventory-based readiness check. The implementation uses Classic candidate IDs, which are unverified for Forever; a false result may reflect incomplete data or mismatched IDs. Failed or malformed responses remain Unknown or stale. Completion does not prove the amulet is currently carried. [Onyxia quest progress mapping](onyxia-quest-mapping.md) tracks the evidence.

Represent unavailable or unentered values as Unknown, distinct from stale/error states. Raid availability and best-in-slot checking are excluded from this effort.
