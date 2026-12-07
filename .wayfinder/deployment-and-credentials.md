# Google Sheets deployment and credential options

Label: `wayfinder:research`
Status: closed
Assignee: Erich Schroeter
Blocked by: none
Parent: [Guild worksheet implementation plan](map.md)

## Question

What supported approaches connect a public GitHub repository to a Google Sheet, including GitHub Actions with the Sheets API and Google Apps Script deployment from Git? Compare automated code deployment versus manual copy/paste, scheduled and manual data refresh, credential storage, permissions, and practical limitations using authoritative sources.

## Preliminary research

- GitHub Actions can run a Sheets API client on a schedule or by manual trigger. The service account also needs access to the spreadsheet; Cloud IAM alone does not grant it. [Google credentials](https://developers.google.com/workspace/guides/create-credentials#service-account)
- Apps Script source can live in Git and be pushed using `clasp`, including through an Actions pipeline, so copy/paste is not inherently required. Updating an existing versioned deployment is separate from pushing code. [clasp](https://developers.google.com/apps-script/guides/clasp), [deployments](https://developers.google.com/apps-script/concepts/deployments)
- Actions schedules can be delayed and may be disabled after 60 days of inactivity in a public repository; manual workflow runs require repository write access. Apps Script offers time triggers and sheet menus, with triggers running as their creator. [Actions schedule](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), [manual runs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow), [Apps Script triggers](https://developers.google.com/apps-script/guides/triggers/installable)
- Consider GitHub OIDC and Google Workload Identity Federation instead of long-lived Google service-account keys. Google's documented clasp CI flow stores an OAuth credential in GitHub Secrets. Repository writers can access secrets through workflows; bound-sheet editors can edit the script, so script properties are not a strong boundary against them. [OIDC](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-google-cloud-platform), [clasp CI](https://developers.google.com/apps-script/guides/clasp#cicd_for_apps_script_with_clasp_and_github_actions), [secure use](https://docs.github.com/en/actions/reference/security/secure-use), [bound scripts](https://developers.google.com/apps-script/guides/bound)
- Sheets API scopes apply to entire spreadsheet files, not individual tabs; quotas and execution limits apply. [Sheets scopes](https://developers.google.com/workspace/sheets/api/scopes), [Sheets quotas](https://developers.google.com/workspace/sheets/api/limits), [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas)

## Resolution

Both GitHub Actions with the Sheets API and Git-managed Apps Script with `clasp` can avoid manual copy/paste. They differ in scheduling, manual access, authorization, credential exposure, and deployment semantics. Google Workload Identity Federation is an option for a Sheets API service account; do not assume it works with `clasp`. See the [research findings](research/google-sheets-deployment.md) for sources, constraints, and remaining end-to-end verification.
