# Immediate sheet-edit refresh architecture

Label: `wayfinder:grilling`
Status: closed
Assignee: Erich Schroeter
Blocked by: [Immediate Google Sheets edit-trigger options](immediate-edit-trigger-options.md), [Validate Forever character API access](validate-forever-api.md)
Parent: [Guild worksheet implementation plan](map.md)

## Question

Given the requirement that a character's Armory data populate immediately after an invited sheet editor adds the character, which supported architecture should handle the edit and lookup while protecting credentials and preserving the agreed owner-only administration, public repository, sheet-sharing model, and free-only constraint? Decide whether to use bound or standalone Apps Script, a hybrid with GitHub Actions, or revise the immediacy requirement. Account for editor access to code/secrets, execution identity, and failure behavior.

## Resolution

The immediate-trigger and editor-trust decisions remain in effect. The separate Python writer and GitHub Actions secret mentioned below are superseded by [Apps Script-only refresh architecture](apps-script-only-refresh.md).

Use an owner-installed, bound Apps Script edit trigger to start a Blizzard lookup when a character is added or changed. The trigger starts promptly, but the availability and freshness of Blizzard data are not guaranteed. Show pending or error states when lookup data is unavailable and target only imported-data/status cells. Updates from this trigger and the separate daily Python/GitHub Actions job use the best-effort safeguards in [Concurrent Sheet update design](sheet-concurrency-decision.md), not a shared lock.

Store the Blizzard client secret outside source control in Apps Script Script Properties, separately from the GitHub Actions secret. The user explicitly accepts that invited spreadsheet editors can edit bound script code, potentially obtain that secret, and exercise the trigger owner's authorized permissions. GitHub-reviewed script changes are an operating convention, not an enforceable boundary. Keep script permissions as limited as practical.

Maintain script source in Git; the owner uploads reviewed code using `clasp`, without copy/paste. Keep daily and owner-triggered refreshes in the existing Python/GitHub Actions design. Verify the setup, actual permissions and deployment behavior, and free-only constraint in [Verify bound script setup and permissions](verify-bound-script-setup.md); pause if a necessary service requires payment.
