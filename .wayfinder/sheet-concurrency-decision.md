# Concurrent Sheet update design

Label: `wayfinder:grilling`
Status: open
Assignee: unassigned
Blocked by: [Concurrent Sheet update safeguards](sheet-concurrency-research.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Given the actual Sheets and Apps Script concurrency guarantees, how should the immediate lookup and daily refresh coordinate with each other and with direct editor changes so stale results cannot overwrite newer data, attach to the wrong character, or recreate deleted rows? If those guarantees require changing the editor workflow, choose and document that tradeoff.
