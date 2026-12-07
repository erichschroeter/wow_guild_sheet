# Immediate Google Sheets edit-trigger research

## Findings

### Bound Apps Script

An Apps Script project bound to a spreadsheet can respond to edits. However, Google states that spreadsheet editors can view, edit, and run its bound script. An installable trigger runs with the authorization of the account that created it. This means a bound script using the owner's authority to call external services or write data creates a code-integrity risk when ordinary sheet editors can change the script. [Bound-script access](https://developers.google.com/apps-script/guides/bound#access_to_bound_scripts); [installable trigger restrictions](https://developers.google.com/apps-script/guides/triggers/installable#restrictions)

A simple trigger cannot call services that require authorization and is limited to 30 seconds. An installable edit trigger can use its creator's authorization; external HTTP requests through `UrlFetchApp` require the `script.external_request` scope. New scopes may require renewed authorization. [Trigger restrictions](https://developers.google.com/apps-script/guides/triggers#restrictions); [authorization](https://developers.google.com/apps-script/guides/services/authorization); [URL Fetch](https://developers.google.com/apps-script/reference/url-fetch/url-fetch-app)

An edit event provides a range; `value` and `oldValue` are available only for single-cell edits, and the active user may be unavailable. Script or API writes to the sheet do not cause edit triggers, so code must avoid depending on a second trigger to process its own writes. The two-event queue limitation is documented for simple `onEdit`; Google does not explicitly extend that statement to installable triggers in the cited documentation. [Trigger events](https://developers.google.com/apps-script/guides/triggers); [event object](https://developers.google.com/apps-script/guides/triggers/events#edit)

### Standalone Apps Script

Google documents creating an installable spreadsheet edit trigger from a standalone project with `ScriptApp.newTrigger('handler').forSpreadsheet(id).onEdit().create()`. Its documentation also says users need at least view access to the standalone script for triggers to run properly. The documentation does not clearly establish which users this restriction applies to in this scenario, so a private standalone project must be tested with separate owner and editor accounts before relying on it to protect code or secrets. [Trigger builder](https://developers.google.com/apps-script/reference/script/trigger-builder#forSpreadsheet(String)); [installable trigger restrictions](https://developers.google.com/apps-script/guides/triggers/installable#restrictions)

Script Properties are shared among users of a script and do not provide a secret boundary against people who can edit that script. Google Secret Manager supports per-secret IAM access, but putting a secret there does not by itself make an editor-controlled program safe to run with that secret. [Properties](https://developers.google.com/apps-script/guides/properties#comparison_of_property_stores); [Secret Manager access control](https://cloud.google.com/secret-manager/docs/access-control)

### GitHub Actions and hybrid approaches

A GitHub Actions schedule or manual dispatch is not itself a Google Sheets cell-edit event, so the existing Actions-only design cannot react immediately to a cell edit. Google Drive push notifications can notify an HTTPS webhook that a watched file changed, but their notification bodies are empty; a consumer must fetch current state, renew channels, and handle overlapping notifications. A `files` watch expires after at most one day. The documentation does not promise immediate delivery or establish a GitHub Actions event bridge for spreadsheet cell edits. [Drive push notifications](https://developers.google.com/workspace/drive/api/guides/push); [Actions schedules](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)

### Limits and cost caveat

Apps Script documents a six-minute maximum execution time and daily URL Fetch quotas of 20,000 calls for consumer accounts and 100,000 for Workspace accounts; trigger runtime quotas are 90 minutes and six hours per day, respectively. These quotas can change and are not an execution-latency guarantee. [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas)

The Sheets API documents per-minute read/write quotas of 300 per project and 60 per user per project. The quotas documentation does not list a per-request fee; it does not establish that every associated Google Cloud product, account configuration, or usage pattern is free. Confirm the user's free-only requirement before enabling billing or relying on a paid component. [Sheets API limits](https://developers.google.com/workspace/sheets/api/limits)

## Implications and open verification

- An installable Apps Script edit trigger is the most direct documented mechanism for reacting to a user's cell edit, but a bound script is editable by spreadsheet editors and should not be given owner-level secrets under the agreed sharing model.
- A standalone project may offer a different access boundary, but its trigger visibility requirement is ambiguous. Test actual permissions and trigger behavior with distinct owner/editor accounts before selecting it.
- A Drive webhook/hybrid is not an edit-event API and has no documented immediate-delivery guarantee in these sources.
- None of these findings establish that the undocumented WoW Forever API works or has the required fields. The separate API validation task remains a prerequisite.
- Before setup, verify the full solution remains free-only and has no hidden billing requirements.
