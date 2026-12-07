# Confirm Forever character status semantics

Label: `wayfinder:task`
Status: in_progress
Assignee: Erich Schroeter
Blocked by: [Validate Forever character API access](validate-forever-api.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Obtain authoritative Blizzard guidance on whether the observed Forever character status endpoint supports character-ID validation and deletion/invalidation semantics equivalent to the documented realm-based status endpoint, and determine the applicable retention requirements if it does not. Do not delete, rename, or otherwise alter a real character to force an invalidation test. Record non-sensitive guidance and remaining uncertainty.

## Current step

The [Blizzard API Discussion forum](https://us.forums.blizzard.com/en/blizzard/c/api-discussion/18) is linked from the official developer portal. Ask Blizzard there for authoritative clarification; do not assume a reply from another forum participant is official. Never post credentials, tokens, character names, character IDs, or raw responses.

The user chose to proceed with planning without waiting for a definitive answer. This task remains unresolved; do not assume the Forever endpoint has the documented realm-based semantics or that a 30-day TTL alone satisfies all requirements.
