# Regression and acceptance criteria

Label: `wayfinder:grilling`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Isolated regression testing options](regression-testing.md), [Worksheet data and manual inputs](worksheet-data.md), [Onyxia quest progress mapping](onyxia-quest-mapping.md), [Equipped gear resistance mapping](gear-resistance-mapping.md), [Automation and credential security](automation-security.md), [Immediate sheet-edit refresh architecture](immediate-sheet-edit-refresh.md), [Concurrent Sheet update design](sheet-concurrency-decision.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Which behaviors and edge cases must isolated regression tests cover, and what separate integration and acceptance checks establish that the chosen implementation is ready to use?

## Resolution

Require the isolated Apps Script regression suite to pass before merging a pull request. Use synthetic fixtures and mocked HTTP, Sheets, clock, and sleep services; block unexpected network access and do not require production credentials or write to a production Sheet. Privileged refreshes and deployment do not run on untrusted pull-request code. [Apps Script-only refresh architecture](apps-script-only-refresh.md) supersedes the Python suite and OIDC checks.

Cover approximate reported resistance subtotals and Unknown for missing or malformed data; Onyxia final-quest boolean, unavailable quest data, and legacy roster migration; preservation of manual fields; adding, renaming, and deleting characters; multi-cell edits; successful and failed sections; eligible stale data and timestamps; 404s; required expiry; bounded retries and rate limits; and stopping the affected run on invalid credentials. Exercise batch progress, continuation, interruption, recovery, and coordination; test Central-time scheduling across daylight saving changes. Test that detected identity or freshness conflicts are discarded and removed rows are not intentionally recreated. These tests do not prove that races cannot occur.

Before first use and after relevant integration changes, the owner runs separate live checks with a disposable Sheet: an invited editor's edit invokes the owner-installed trigger, scheduled and manual refresh work, reviewed source can be deployed with `clasp`, and an authorized Blizzard character lookup succeeds. Validate a 60-character workload and Central-time/DST scheduling; keep any unavailable check unpassed. Use synthetic Sheet content and dummy secrets for deployment and permission checks; use protected real credentials and an explicitly authorized test character only where the live check requires them. Do not log secrets or raw character responses. Remove disposable resources and local credentials afterward, and separately revoke temporary grants if appropriate. Do not require a fixed trigger-delivery time.

Ready-to-use acceptance requires those live checks to pass, verification that the complete setup and expected usage are free without enabling billing, and a demonstration of refresh, visible errors, and recovery. Simulate failure cases in isolated tests rather than causing real outages. Keep unresolved Blizzard retention and status semantics explicit; a TTL alone does not establish compliance. Resistance subtotals can be incomplete, and the Onyxia boolean relies on unverified quest IDs and list completeness. The remaining setup and semantics investigations are tracked in [Verify bound script setup and permissions](verify-bound-script-setup.md) and [Confirm Forever character status semantics](confirm-forever-status-semantics.md).
