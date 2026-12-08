# Apps Script-only refresh architecture

Label: `wayfinder:grilling`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Immediate sheet-edit refresh architecture](immediate-sheet-edit-refresh.md), [Refresh behavior and failure handling](refresh-operations.md), [Regression and acceptance criteria](test-acceptance.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Should the bound Apps Script also handle daily and owner-triggered refreshes, replacing the planned Python/GitHub Actions writer and Google OIDC setup? Decide how scheduling, manual refresh, Git-based deployment, testing, quotas, credential and editor trust, error reporting, retention, and concurrency would work. Identify what remains unverified, including whether the complete setup works without billing or a payment method, and update affected decisions and verification work if the architecture changes.

## Resolution

Use the bound Apps Script for immediate edit-triggered, daily, and manual refreshes instead of a separate Python/GitHub Actions writer. Google OIDC, Workload Identity Federation, and a service account are not required by this design. Continue to store the Blizzard secret in Script Properties, not Git. The owner installs triggers and deploys reviewed Git source with `clasp`; Sheet editors can still alter the bound script, access the secret, and exercise owner-authorized triggers. Reviewed source and owner-only manual operation are conventions, not enforceable security boundaries against editors.

The owner runs manual refreshes from the Apps Script editor. An owner-installed daily time trigger targets midnight to 1 AM Central; exact timing is not guaranteed. Configure the Central time zone and verify daylight-saving behavior rather than assuming it. Google documents [randomized time triggers](https://developers.google.com/apps-script/guides/triggers/installable#time-driven_triggers) and [time-zone configuration](https://developers.google.com/apps-script/reference/script/clock-trigger-builder#inTimezone(String)).

Plan for approximately 60 tracked characters. Process bounded batches and schedule continuation executions when needed; persist progress before each batch, prevent duplicate continuations, and make incomplete or stalled work visible. Stop and report repeated failures or quota exhaustion where possible; if an execution cannot record its own failure, use stale progress, Apps Script execution history, and trigger-failure notifications. The owner can retry safely without intentionally recreating removed rows. Validate the workload rather than assuming it fits: Google's [current consumer quotas](https://developers.google.com/apps-script/guides/services/quotas) include six minutes per execution and 90 minutes of trigger runtime per day and may change.

Use a short script-wide lock for cooperating executions' coordination and writes, not for network calls, alongside identity and freshness checks and narrow writes. Human edits do not take that lock: changes or row moves after a check can still cause stale or wrong-row writes. Keep per-section timestamps, eligible stale data, error reporting, retention precautions, and recovery behavior from [Refresh behavior and failure handling](refresh-operations.md). Blizzard status and retention semantics remain unresolved.

Require isolated Apps Script regression tests on pull requests without secrets or network access. The owner separately verifies edit and scheduled triggers, manual refresh, `clasp` deployment, an authorized Blizzard lookup, a 60-character workload, Central-time/DST behavior, error visibility, recovery, and complete no-billing feasibility using non-production resources. Unavailable checks remain unpassed. See [Verify bound script setup and permissions](verify-bound-script-setup.md) and [Regression and acceptance criteria](test-acceptance.md).
