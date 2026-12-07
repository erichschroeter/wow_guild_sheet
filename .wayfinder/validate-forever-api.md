# Validate Forever character API access

Label: `wayfinder:task`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Blizzard character data availability](blizzard-data-source.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Obtain authorized Blizzard developer access and validate the reported Forever API behavior with a representative North American Normal character. Verify the authentication flow, namespace and routes, identifiers and ruleset, available desired fields, status validation, and refresh latency where observable. Record only non-sensitive findings and remaining unknowns; do not put credentials, tokens, or identifiable character data in the public repository without permission.

## Resolution

The user registered a developer client and stored its credentials in an ignored local file with owner-only permissions. Do not share or commit those credentials. Authenticated requests and the reported Forever routes succeeded for one authorized NA Normal character. See [sanitized results](research/blizzard-api-access-retry.md#authenticated-observation) for field and status observations.

In one reversible equipment-change test, the changed equipment was visible on the first API check after logout; the user estimated the check was within one minute of logout. This is not a guaranteed refresh time.

The status response reported a valid character with a matching ID, but invalidation/deletion semantics remain unverified; [Confirm Forever character status semantics](confirm-forever-status-semantics.md) tracks that separate prerequisite. Stable identity across renames, the interpretation of specialization data, and the complete attunement mapping remain unverified.
