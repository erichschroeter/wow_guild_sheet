# Isolated regression testing research

## Fixture-based tests

Both a Python GitHub Actions client and Apps Script logic can separate deterministic mapping/update planning from I/O. Use fixtures and injected or mocked HTTP, Sheets, clock, and sleep dependencies; assert intended writes and preservation of teammate-entered fields. Python's standard `unittest.mock` and pytest's `monkeypatch` support replacing dependencies during tests. A network guard should fail closed so tests cannot accidentally call live services. [Python `unittest.mock`](https://docs.python.org/3/library/unittest.mock.html); [pytest `monkeypatch`](https://docs.pytest.org/en/stable/how-to/monkeypatch.html)

For Apps Script edit handlers, exercise both single-cell and multi-cell ranges: the event object's `value` and `oldValue` fields are only available for single-cell edits. Writes performed by Apps Script or an API do not fire edit triggers, so the refresh logic should not rely on its own writes re-triggering the handler. [Apps Script event objects](https://developers.google.com/apps-script/guides/triggers/events); [Apps Script triggers](https://developers.google.com/apps-script/guides/triggers)

## Runtime and credential isolation

A simple Apps Script trigger cannot call services that require authorization, such as external URL Fetch. An installable trigger runs with the authorization of its creator. Local tests can cover pure logic and mocked adapters, but they do not prove deployed Google authorization, event delivery, or trigger identity. Node is not an Apps Script emulator; Apps Script's documented V8 runtime limitations differ from Node's environment. [Installable triggers](https://developers.google.com/apps-script/guides/triggers/installable); [Apps Script V8 runtime limitations](https://developers.google.com/apps-script/guides/v8-runtime#limitations)

GitHub Actions regression checks can run on pull requests without live API credentials. Avoid workflows that expose secrets or privileged OIDC to untrusted pull-request code; GitHub warns that secret redaction is not guaranteed. Run live integration tests separately with dedicated credentials and a disposable or staging spreadsheet, not the shared production sheet. [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)

## Suggested regression cases

- Missing, malformed, duplicate, reordered, or partially populated character data.
- HTTP authentication errors, 404, 429, and server failures, with retry behavior using a fake clock.
- Repeated refreshes do not create duplicate rows or overwrite manually maintained columns.
- Multi-cell edits and blank/invalid roster entries in an Apps Script event handler.
- An API/Apps Script write does not depend on an edit event firing again.

These are test candidates, not an accepted implementation contract; acceptance criteria remain a separate decision.

## Limits

Fixtures do not establish that the undocumented WoW Forever API exists or that the desired data is available. Tests with mocks cannot establish real spreadsheet permissions or deployed trigger behavior. Validate those separately with a non-production sheet and dedicated test credentials after API access is confirmed.
