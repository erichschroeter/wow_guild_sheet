# Concurrent Sheet update safeguards

Label: `wayfinder:research`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Refresh behavior and failure handling](refresh-operations.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

What mechanisms supported by Google Sheets and Apps Script can coordinate writes from a Python Sheets API client, a bound Apps Script edit trigger, and independent human editors? Investigate whether atomic conditional updates, revisions, shared locks, or another supported design can prevent an outdated lookup from overwriting newer results, writing to a moved or renamed row, or recreating a removed row. Distinguish application-controlled writers from uncooperative direct spreadsheet edits and identify any guarantees that are impossible without changing the user workflow. Use primary sources and propose verifiable options, not an assumed shared lock.

## Resolution

Google documents atomic Sheets batches, but the reviewed Sheets write methods do not document compare-and-swap conditions. Apps Script locks coordinate participating script executions, not direct Python API writes or human edits. With unrestricted direct editing, rechecking an identifier before a write reduces but does not eliminate races. See [the primary-source research](research/sheet-concurrency.md); [Concurrent Sheet update design](sheet-concurrency-decision.md) must decide the workflow and guarantees.
