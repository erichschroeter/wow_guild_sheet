# Verify bound script setup and permissions

Label: `wayfinder:task`
Status: in_progress
Assignee: Erich Schroeter
Blocked by: [Immediate sheet-edit refresh architecture](immediate-sheet-edit-refresh.md), [Apps Script-only refresh architecture](apps-script-only-refresh.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

With a disposable spreadsheet, dummy credentials, and separate owner/editor accounts, verify the agreed bound Apps Script architecture, including edit and scheduled triggers, manual refresh, deployment with `clasp`, editor trust, a 60-character workload, and Central-time/DST behavior. Verify that the complete setup and expected usage meet the no-billing constraint. Use an explicitly authorized test character and protected real credentials only for checks that require them; do not enable paid services. Record observed behavior and limitations before finalizing the handoff. [Apps Script-only refresh architecture](apps-script-only-refresh.md) supersedes the OIDC requirement.

## Progress

The user tested a disposable Sheet: an owner-installed edit trigger responded to a second account's edit, and the second account could view and edit the bound script. With `clasp` 3.4.1, the owner cloned and pushed the disposable bound project; a test marker appeared in the script editor and the trigger still fired after the push. The user removed the test trigger and moved the disposable Sheet to Trash. The temporary local OAuth credential and test workspace were removed; removing that local credential does not itself revoke the Google account grant.

The [Sheets API](https://developers.google.com/workspace/sheets/api/limits) is documented as no additional cost, and [standard GitHub-hosted runners for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions) are free. [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas) apply. The actual Google Cloud OIDC setup, projected usage, account/billing requirements, and full free-only feasibility have not been verified. This task remains in progress.

On 2026-12-07, Google's [deployment-pipeline federation guide](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines) instructed users to verify that billing is enabled on the Cloud project; its [IAM pricing page](https://cloud.google.com/iam/pricing) states that IAM API use is free. This does not establish whether the complete integration works without billing or whether other services have costs. Do not enable billing under the agreed acceptance criteria. The local Git repository has no configured remote, so a GitHub Actions OIDC test also needs a GitHub repository. Neither a real OIDC exchange nor a Sheets write has been verified.

The user subsequently configured an `origin` remote and reported having no credit card for a Google Cloud trial. Google's [Free Trial documentation](https://cloud.google.com/free/docs/free-cloud-features) requires a valid payment method, though it also describes a separate monthly Free Tier. A trial or Free Tier is not evidence that the planned setup works without billing. Google's [project-creation documentation](https://cloud.google.com/resource-manager/docs/creating-managing-projects) describes a project-creation API request that does not associate billing, subject to project-creation permissions; this does not establish that federation will work in such a project.

The user wants to revisit the hybrid architecture in favor of Apps Script-only refreshes; [Apps Script-only refresh architecture](apps-script-only-refresh.md) tracks that decision. The OIDC check remains unverified and may no longer be necessary if the architecture changes. The edit trigger and `clasp` tests above do not verify a scheduled refresh or the complete solution.

The user subsequently chose the Apps Script-only architecture. OIDC is no longer required; the scheduled and manual refresh, workload, DST behavior, and complete no-billing setup remain unverified.
