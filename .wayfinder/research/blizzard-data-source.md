# WoW Forever character data research

## Scope and limitations

This research concerns the official WoW: Forever Normal ruleset in North America. No authenticated API requests were made, and no representative character was available. An undocumented or untested endpoint must not be treated as confirmed unavailable.

## Product and identity

Blizzard describes Forever as using rulesets rather than traditional realms. Character full names have two parts and are unique within a region. Normal is a separate ruleset. Name changes, API character-ID stability, slug normalization, and the reported numeric ruleset ID are not verified. [Character names](https://news.blizzard.com/en-us/article/24304161), [rulesets](https://news.blizzard.com/en-us/article/24302070/choose-your-ruleset-in-world-of-warcraft-forever)

## Character fields

Blizzard's published [WoW profile reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft/profile-apis.json) documents character profiles, equipment, professions, specializations, and completed quests for realm-based routes, but does not document Forever routes. This does not establish whether equivalent Forever endpoints exist.

A [community developer report](https://us.forums.blizzard.com/en/blizzard/t/wow-forever-api-what-works-so-far-plus-a-ts-client/60334) describes undocumented Forever namespaces, realmless character slugs, profile, equipment, professions, specialization, and quest endpoints, and Normal ruleset ID `2`. It reports that `active_spec` is absent and characters appear only from level 10 after logout. These are unverified observations, not Blizzard guarantees.

Blizzard says each player must carry the Drakefire Amulet to enter Onyxia's Lair, and that it is obtained through a faction-specific questline. Even a confirmed completed-quest endpoint would not by itself prove the item is currently carried; equipment data is not inventory data. Attunement mappings and raid availability therefore need a manual or unknown representation until verified. [Raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview)

## Access, limits, and retention

Blizzard's developer guide requires registration of an API client and acceptance of its terms. Its OAuth guide documents client credentials for most API calls, while account-owned profile access uses an authorization-code flow with user consent and the `wow.profile` scope. OAuth tokens are sent using bearer authorization. [Getting started](https://community.developer.battle.net/api/pages/content/documentation/guides/getting-started.json), [OAuth](https://community.developer.battle.net/api/pages/content/documentation/guides/using-oauth.json)

The developer guide documents a limit of 36,000 requests per hour and 100 requests per second, with HTTP 429 responses above the per-second limit. Check current limits and the applicable Forever behavior before implementation. [Getting started](https://community.developer.battle.net/api/pages/content/documentation/guides/getting-started.json)

Blizzard's terms specify a maximum 30-day data TTL and describe a WoW validation option using character IDs. The documented realm-based character-status endpoint says to delete a character's data on status 404, invalid status, or ID mismatch. An ordinary Forever profile 404 is not necessarily the same as a documented status-endpoint result; Forever status-route behavior remains unverified. [API terms, section 2.18](https://www.blizzard.com/en-us/legal/a2989b50-5f16-43b1-abec-2ae17cc09dd6/blizzard-developer-api-terms-of-use), [profile reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft/profile-apis.json)

## Verification still needed

With authorized credentials and a representative character, verify the Forever namespace, paths, response schemas, region and ruleset identifiers, field completeness, character availability, status validation, and refresh latency. Keep credentials and identifying character details out of the public repository.
