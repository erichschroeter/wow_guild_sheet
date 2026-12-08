# Automation and credential security

Label: `wayfinder:grilling`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Google Sheets deployment and credential options](deployment-and-credentials.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Which deployment and refresh architecture should the implementation use, how will code changes reach the sheet, and how will credentials and permissions be managed safely with a public GitHub repository and a link-viewable sheet?

## Resolution

The Python, OIDC, service-account, and Actions refresh choices below are superseded by [Apps Script-only refresh architecture](apps-script-only-refresh.md). The public repository, credential protection, no-billing requirement, and invited-editor trust considerations still apply.

Use a Python program run by GitHub Actions to write to the Google Sheet with the Sheets API for daily and owner-triggered refreshes. The user's Gmail account owns the sheet; it does not supply a password or personal credential to that automation. Share the sheet with an automation service account. Prefer GitHub OIDC and Google Workload Identity Federation for short-lived Google credentials; store the Blizzard client secret in GitHub Actions Secrets. Never commit credentials or expose privileged secrets to untrusted pull-request code or logs.

Run regression checks on pull requests and refresh only from merged default-branch code. The owner alone administers the repository and manually starts refreshes using `workflow_dispatch`. Invited sheet editors can edit; anyone with the link can view. Before provisioning or enabling anything, verify that the complete setup and expected usage are free. If a necessary component incurs cost, pause for the user's approval rather than enable billing or silently change the architecture.

These are planning decisions, not a deployment. See [Google Sheets deployment and credential options](research/google-sheets-deployment.md) for security boundaries and operational caveats, including the need to verify OAuth scopes, spreadsheet access, and OIDC integration in a non-production setup.

The later requirement for immediate lookups adds a bound Apps Script path with an explicitly accepted editor-trust risk; see [Immediate sheet-edit refresh architecture](immediate-sheet-edit-refresh.md).
