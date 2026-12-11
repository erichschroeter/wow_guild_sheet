# WoW Forever item API availability

## Scope and conclusion

As of 2026-12-11, the published Blizzard documentation reviewed does not
establish why a particular Forever equipment item link returns 404, or
guarantee that every equipped item has a resolvable item document. It does
not document a Forever-specific item or namespace contract, discovery
endpoint, generation schedule, or cross-namespace fallback. This is a
documentation finding, not proof that such functionality does not exist.
No authenticated requests, credentials, or character data were used.

## Documented behavior

- **Namespaces and discovery.** Blizzard's [WoW namespace guide](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft/guides/namespaces.json)
  lists `static-{region}`, `dynamic-{region}`, and `profile-{region}`; its
  [Classic guide](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/guides/namespaces.json)
  lists separate Era, Progression, and Anniversary namespaces. Neither
  table lists Forever. Supply a namespace through `?namespace=` or
  `Battlenet-Namespace`. The [general guide](https://community.developer.battle.net/api/pages/content/documentation/guides/game-data-apis.json)
  describes related-resource `key.href` links as a discoverability mechanism,
  not as a namespace enumeration or current-version API.
- **Versioning and generation.** The same URL can identify different
  documents in different namespaces; naming and changes are publisher
  controlled, and even version-bearing namespaces are **not strict or
  semantic versions**. Static item data is expected to change per patch,
  but may change more or less often. The guides do not promise complete
  publication, an immutable snapshot, automatic generation of all items,
  or a publication deadline. [General guide](https://community.developer.battle.net/api/pages/content/documentation/guides/game-data-apis.json);
  [WoW namespaces](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft/guides/namespaces.json).
- **Lookup and search.** The [WoW item reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft/game-data-apis.json)
  specifies `GET /data/wow/item/{itemId}` and
  `GET /data/wow/search/item`, with a required namespace and example name,
  sorting, and page parameters. The [Classic reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/game-data-apis.json)
  also lists both, although its item-search example defaults to `static-us`.
  The [search guide](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft/guides/search.json)
  describes filtering, pagination, a 1,000-entry result limit, and page sizes
  of 1–1,000, but also says only realm and connected-realm searches are
  supported. This conflicts with the item-search references; neither
  establishes Forever search coverage or a recovery path for a missing item.
- **Errors and links.** Blizzard's [known-issues guide](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft/guides/known-issues.json)
  explicitly says a linked child document may be unpublished or protected
  by private scope, returning 404, 401, or another appropriate status.
  It does not map a particular 404 to either cause. A successful neighboring
  item lookup does not prove that the missing document exists, that the
  namespace is globally invalid, or that a retry will resolve it.
  Separately, Blizzard documents HTTP 429 for exceeding the per-second
  request limit. [Getting started](https://community.developer.battle.net/api/pages/content/documentation/guides/getting-started.json).

## Implications

The official, general-purpose lookup and search endpoints are documented
alternatives in their stated contexts, not verified Forever fallbacks.
Switching to an unversioned, Retail, Classic, or different-region namespace
is not documented as equivalent Forever data; nor is search guaranteed to
find an item absent from lookup. Treat a missing result as unknown rather
than inventing item data, and seek Blizzard clarification for a supported
Forever-specific remedy.

## Sanitized authenticated observation

On 2026-12-11, read-only tests used one explicitly authorized NA Normal
character's previously retrieved equipment response. All 17 item references
had IDs matching their linked URLs. The linked versioned Forever namespace
returned numeric `level` values for nine items and 404 for eight; the
unversioned `static-forever-us` namespace had the same coverage in this
sample. For those eight missing Forever records, `static-classic1x-us`
returned numeric levels for six and 404 for two. The remaining two also
returned 404 under `static-classic-us` and `static-us`.

Six items with numeric values in both Forever and Classic Era had matching
levels; this does not establish that the six Classic-only levels match
Forever. On one failing target and one working control, item search by name
returned the control's ID and numeric level, but not the target's ID, in both
the linked and unversioned Forever namespaces. These observations do not
establish why a record was missing, completeness of search, or an official
cross-namespace fallback. No character identifiers, item identifiers,
credentials, tokens, or raw responses were retained in this note.
