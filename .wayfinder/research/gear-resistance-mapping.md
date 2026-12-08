# Gear resistance mapping research

## Finding

The public Blizzard API documentation does not establish a reliable gear-only resistance total for WoW Forever. Blizzard documents a Classic character equipment endpoint as returning a summary of equipped items, a separate character statistics summary, and an item-by-ID game-data endpoint. The endpoint descriptions do not define resistance stat identifiers, per-item stat response fields, enchantment representation or inclusion, nor missing-stat behavior. The game-data guide says API resources are returned in their stored JSON shape and notes that related resources may require additional requests; that is not a guarantee of the Forever response schema or completeness. [Classic profile API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/profile-apis.json) · [Classic game-data API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/game-data-apis.json) · [Game-data API guide](https://community.developer.battle.net/api/pages/content/documentation/guides/game-data-apis.json)

The sanitized local Forever sample records equipped-item `stats` values, one `SHADOW_RESISTANCE` type, separate damage-bonus types, and some items with no `stats` field. This is a point-in-time local observation, not an API contract: it does not prove that the field is exhaustive, that the other resistance types use predictable identifiers, or that a missing field means zero. [Local observation: sanitized Blizzard API retry](blizzard-api-access-retry.md#authenticated-observation)

## Resistance identifiers and false matches

| Resistance | What the inspected sources establish |
|---|---|
| Fire | No Forever stat identifier or completeness guarantee established. |
| Frost | No Forever stat identifier or completeness guarantee established. |
| Nature | No Forever stat identifier or completeness guarantee established. |
| Shadow | `SHADOW_RESISTANCE` appeared in the sanitized local sample only; not established as a documented or exhaustive contract. |
| Arcane | No Forever stat identifier or completeness guarantee established. |

The public Classic equipment and item reference descriptions do not enumerate these stat identifiers or describe their values. The one observed Shadow identifier and separate damage-bonus entries are from the local sample, not the public reference. [Classic profile API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/profile-apis.json) · [Classic game-data API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/game-data-apis.json) · [Local observation](blizzard-api-access-retry.md#authenticated-observation)

For any eventual mapper, match a validated stat **type** against a per-school allowlist; do not infer resistance from a display name or substring such as `FIRE`, `FROST`, or `SHADOW`. Damage bonuses and resistance are distinct meanings: the local sample itself shows a Shadow-resistance type separately from bonus-damage types. Reject damage, spell-damage, and school-damage entries from resistance sums, even when their labels contain the same school name. The exact allowlist for Forever remains unverified. [Local observation](blizzard-api-access-retry.md#authenticated-observation)

## Enchantments and equipped effects

Blizzard's Classic equipment reference promises a summary of equipped items; its description does not specify whether it returns applied enchantments or their stat contributions. The Classic item-by-ID reference says only that it returns an item by ID, without defining an enchantment schema or a complete stat schema in that reference. Accordingly, the public documentation inspected does not establish whether Forever item stats include enchantments, whether enchantments are separately exposed, or how gems, set bonuses, and other item-linked effects are represented. Do not add a separately obtained enchantment value to an item stat total until inclusion and duplication behavior are verified. [Classic profile API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/profile-apis.json) · [Classic game-data API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/game-data-apis.json)

To call a number “gear-only,” define its scope as resistance attributable to currently equipped items and explicitly included item attachments/effects; exclude non-gear character, aura, or temporary sources. Verify treatment of enchantments, gems, set bonuses, and conditional effects independently. A controlled comparison changing one item or attachment at a time can help test observed behavior, but cannot turn an undocumented API into a completeness guarantee. [Classic profile API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/profile-apis.json) · [Game-data API guide](https://community.developer.battle.net/api/pages/content/documentation/guides/game-data-apis.json)

## Missing values and incomplete results

The public endpoint descriptions do not define whether an omitted `stats` field, an empty stats list, a missing school entry, or a failed item lookup means zero. The local sample confirms only that some equipped entries omitted `stats`; it does not resolve why. Treat each such case as **unknown**, not zero, unless a documented schema or controlled validation establishes its meaning. [Classic profile API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/profile-apis.json) · [Classic game-data API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/game-data-apis.json) · [Local observation](blizzard-api-access-retry.md#authenticated-observation)

Recommended representation, per school:

```json
{
  "fire": {
    "value": null,
    "status": "unknown",
    "missing": ["Forever resistance identifier and item-stat completeness are unverified"]
  }
}
```

Use `status: "partial"` with a clearly labelled known subtotal and reasons when some validated contributions are available but coverage is incomplete. Use `status: "complete"` and a numeric value—including zero—only after all equipped slots and applicable item effects have been accounted for under verified semantics. Keep uncertainty separate for each school; a known Shadow observation does not validate Fire, Frost, Nature, or Arcane. These statuses are a proposed application representation, not Blizzard response fields.

## Forever-specific limits and gaps

The sanitized API-retry note records that the inspected public WoW and WoW Classic profile/game-data references did not mention Forever. It explicitly limits that finding to those references: this is not proof that no Forever API exists. It also reports the local sample described above, while warning that its field-presence observations do not establish completeness or ongoing support. No Forever-specific public schema, stat enum, enchantment contract, or absent-field semantics are established by the sources inspected here. [Local observation and bounded documentation check](blizzard-api-access-retry.md#official-documentation-versus-community-observations) · [Classic profile API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/profile-apis.json) · [Classic game-data API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/game-data-apis.json)

**Open gaps:** exact identifiers for all five resistances; whether `stats` is per-item and complete; meaning of missing versus empty stats; whether values include enchantments/gems/set effects; coverage of conditional item effects; and freshness/completeness guarantees for Forever equipment data. Until these are independently resolved, present totals as unknown or partial rather than definitive.
