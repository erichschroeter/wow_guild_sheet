# Validate Forever character API access

Label: `wayfinder:task`
Status: in_progress
Assignee: Erich Schroeter
Blocked by: [Blizzard character data availability](blizzard-data-source.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Obtain authorized Blizzard developer access and validate the reported Forever API behavior with a representative North American Normal character. Verify the authentication flow, namespace and routes, identifiers and ruleset, available desired fields, status validation, and refresh latency where observable. Record only non-sensitive findings and remaining unknowns; do not put credentials, tokens, or identifiable character data in the public repository without permission.

## Current step

The user registered a developer client and stored its credentials in an ignored local file with owner-only permissions. Do not share or commit those credentials. An authenticated probe succeeded; see [sanitized results](research/blizzard-api-access-retry.md#authenticated-observation) for the observed field availability. Refresh latency, status semantics, stable identity across renames, and the complete attunement mapping remain unverified.

The [network retry research](research/blizzard-api-access-retry.md) reached Blizzard's official guides but found no Forever-specific routes in the references inspected. Unauthenticated probes were inconclusive; an authenticated test is still required.
