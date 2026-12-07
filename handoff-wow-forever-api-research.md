# Handoff: WoW Forever API validation

## Focus for the next agent

Research the open Wayfinder task **Validate Forever character API access** for a fresh agent with the research skill. The user requested this handoff so the ticket can be investigated by an agent that can do primary-source research.

## Current state

- Repository: `/mnt/data/src/wow_guild_sheet`
- Canonical local Wayfinder map: `.wayfinder/map.md`
- Active task: `.wayfinder/validate-forever-api.md` (in progress, assigned to Erich Schroeter)
- Earlier source research and evidence: `.wayfinder/blizzard-data-source.md` and `.wayfinder/research/blizzard-data-source.md`
- The prior research says Blizzard's public profile data still requires a registered developer client for most API requests. The Forever-specific endpoints and fields are undocumented; community reports are not guarantees.
- User has not registered a Blizzard developer client yet. They believe the Armory data is public but API requests require Blizzard developer credentials. They should not share a Battle.net password, client secret, or OAuth token.
- User offered a representative North American Normal character for testing. Its name is intentionally omitted here; ask the user again if live testing requires it.
- Relevant additional decisions and constraints are captured in `.wayfinder/automation-security.md`, `.wayfinder/immediate-sheet-edit-refresh.md`, and `.wayfinder/research/immediate-edit-trigger-options.md`.

## Next steps

1. Use primary Blizzard documentation to verify the developer-client/OAuth flow and whether any official documentation now covers WoW Forever endpoints.
2. Clearly separate official guarantees from undocumented community observations. Do not infer Forever endpoint or field absence from missing documentation.
3. If the task requires an authenticated test, do not request credentials in chat. Give the user a safe local test procedure, or ask them to run it and return only sanitized status codes and field names.
4. Record non-sensitive findings in the ticket's research asset. Do not store character names, tokens, client credentials, or raw identifying profile data in this public repository.
5. Do not close **Validate Forever character API access** until the required API behavior is genuinely verified. The dependent roster-data, refresh, and immediate-edit architecture tickets remain blocked on this task.

## Suggested skills

- `research` — mandatory for primary-source investigation and a cited Markdown research asset.
- `wayfinder` — continue the local ticket workflow and preserve blocker/resolution state, if available in the next session.
