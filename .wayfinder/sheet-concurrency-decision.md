# Concurrent Sheet update design

Label: `wayfinder:grilling`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Concurrent Sheet update safeguards](sheet-concurrency-research.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Given the actual Sheets and Apps Script concurrency guarantees, how should the immediate lookup and daily refresh coordinate with each other and with direct editor changes so stale results cannot overwrite newer data, attach to the wrong character, or recreate deleted rows? If those guarantees require changing the editor workflow, choose and document that tradeoff.

## Resolution

Keep direct Sheet editing and best-effort safeguards. [Apps Script-only refresh architecture](apps-script-only-refresh.md) supersedes the two-writer choice and adds a short script-wide lock for cooperating executions. Each execution should resolve a stable local row identifier, recheck character identity and freshness before writing, write only imported-data/status cells, discard detected mismatches, and never intentionally recreate a removed row or append a row from an old snapshot.

These safeguards are best effort: an editor can still race after the check, and only cooperating script executions use the lock. A stale result can overwrite newer imported data or land on a different row, including when a row moves; there is no documented atomic Sheet compare-and-write with direct edits. Narrow writes alone do not guarantee the correct row is targeted. The user explicitly accepts this residual risk to preserve direct editing and avoid complexity.

Show freshness and errors where possible; the owner can rerun refresh or use Sheet version history for recovery. Neither guarantees detection or repair. Regression and non-production integration tests should cover detectable conflicts and preservation of manual fields, without claiming they prove race-free operation. See [Concurrent Sheet update safeguards](research/sheet-concurrency.md).
