# Verify bound script setup and permissions

Label: `wayfinder:task`
Status: in_progress
Assignee: Erich Schroeter
Blocked by: [Immediate sheet-edit refresh architecture](immediate-sheet-edit-refresh.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

With a disposable spreadsheet, dummy credentials, and separate owner/editor accounts, verify that an owner-installed bound Apps Script edit trigger runs as intended, that the agreed editor access and secret risks are understood, that the owner can deploy reviewed Git source using `clasp`, and that the required Google and GitHub setup and expected usage meet the free-only constraint. Do not use production credentials or enable paid services. Record observed behavior and limitations before finalizing the handoff.

## Progress

The user tested a disposable Sheet: an owner-installed edit trigger responded to a second account's edit, and the second account could view and edit the bound script. With `clasp` 3.4.1, the owner cloned and pushed the disposable bound project; a test marker appeared in the script editor and the trigger still fired after the push. The user removed the test trigger and moved the disposable Sheet to Trash. The temporary local OAuth credential and test workspace were removed; removing that local credential does not itself revoke the Google account grant.

The [Sheets API](https://developers.google.com/workspace/sheets/api/limits) is documented as no additional cost, and [standard GitHub-hosted runners for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions) are free. [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas) apply. The actual Google Cloud OIDC setup, projected usage, account/billing requirements, and full free-only feasibility have not been verified. This task remains in progress.
