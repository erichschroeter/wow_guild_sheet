# Equipped gear resistance mapping

Label: `wayfinder:research`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Worksheet data and manual inputs](worksheet-data.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Can the observed WoW Forever equipment response reliably support gear-only Fire, Frost, Nature, Shadow, and Arcane resistance totals, including relevant enchantments or other equipped-item effects? Investigate stat identifiers, item and enchantment completeness, whether absent stat fields mean zero or unknown, and how to avoid confusing damage bonuses with resistance. Use authoritative documentation where available and clearly identify unverified behavior; do not use or disclose credentials or character data.

## Resolution

The inspected public Blizzard references do not establish complete Forever resistance identifiers, missing-stat semantics, or whether enchantments and other equipped effects are included. A sanitized local sample observed `SHADOW_RESISTANCE` separately from damage bonuses, but does not validate all five totals. The user later chose approximate reported subtotals despite that uncertainty, superseding the original Unknown-only decision. The other four exact identifiers follow the same naming pattern but are unverified. Missing stats, enchantments, and other effects may make subtotals incomplete; a numeric `0` is not a confirmed zero. See [the research findings](research/gear-resistance-mapping.md).
