# Isolated regression testing options

Label: `wayfinder:research`
Status: closed
Assignee: Copilot (research)
Blocked by: none
Parent: [Guild worksheet implementation plan](map.md)

## Question

How can isolated, repeatable regression tests exercise the proposed Blizzard-to-Sheets workflows without real credentials, production spreadsheet writes, or live API calls? Identify feasible approaches and limitations for the candidate deployment environments, including how integration tests could be separated.

## Preliminary research

- Isolated regression tests are feasible with either candidate architecture: test mapping and update planning with fixtures and injected fake HTTP, Sheets, clock, and sleep adapters. Assert that manual data is preserved, and explicitly prevent unexpected outbound requests.
- Apps Script core logic can be tested locally with fake Google service adapters, but Node is not an Apps Script emulator and runtime differences need consideration. A GitHub Actions client can use a standard test runner without secrets. [Apps Script runtime limitations](https://developers.google.com/apps-script/guides/v8-runtime#limitations), [Node test runner](https://nodejs.org/api/test.html)
- Fixture tests cannot establish actual API availability, permissions, or deployed-runtime behavior. Keep live integration checks separate, using dedicated test credentials and a disposable or staging spreadsheet. [Apps Script triggers](https://developers.google.com/apps-script/guides/triggers/installable), [Sheets values guide](https://developers.google.com/workspace/sheets/api/guides/values)

This is preliminary, not a resolution. The available research agent did not have the required research skill or a Git branch; source-specific fixtures remain provisional until the Blizzard API is verified.

## Resolution

Isolated regression tests can cover deterministic data transformation, mocked I/O, retry behavior, preservation of manual fields, and multi-cell Apps Script edit events without production credentials or sheet writes. Live permissions, authorization, edit-trigger delivery, and API availability require separate integration tests against a disposable Sheet. See [the primary-source research](research/regression-testing.md); exact acceptance criteria remain open.
