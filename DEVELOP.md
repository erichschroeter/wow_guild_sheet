# Development and setup

The project uses a bound Apps Script for a manually curated NA Normal roster. The owner uploads a reviewed Git build with `clasp`; Python, Google OIDC, and a service account are not required.

**Not ready for production use.** The Forever endpoints and response schemas are undocumented; Blizzard's status and retention requirements for Forever remain unresolved. Clearing old cells is not proof of compliance: triggers can fail or be disabled, and Sheet version history or copies can retain data. Scheduled and manual execution, 60-character capacity, daylight-saving behavior, and the complete no-billing setup still require the non-production checks in [Verify bound script setup and permissions](.wayfinder/verify-bound-script-setup.md). Do not use real guild data until the requirements are resolved and those checks pass.

## Trust and data

- The Sheet can be link-viewable and editable by invited teammates. Bound-script collaborators can view or run the script; editors can modify it and potentially obtain its Blizzard secret and exercise owner-authorized triggers. Invite only trusted editors. Git review is a convention, not a boundary against Sheet editors.
- `Roster` columns are ordered as Character, lvl, Class, Onyxia Attuned, Role, Spec/build, Notes, Main character, Primary professions, five resistance values, then statuses and hidden metadata. Character, Role, Spec/build, Notes, and Main character are manual. Give every character a row; leave Main character blank for mains and enter the main's full name for alts. Deleting a roster row deletes its manual data. Renaming a character in place preserves the manual fields but clears imported data until the new lookup succeeds.
- `Gear` has one row per roster row, keyed by an internal ID and laid out by equipped slot. `Refresh status` reports run progress. The hidden roster metadata columns and Gear sheet are automation-owned. Don't paste or copy hidden metadata; duplicate IDs cause refresh to stop rather than guessing which row is correct.
- Fire, Frost, Nature, Shadow and Arcane resistance cells show approximate numeric subtotals of matching equipment stats. They can omit item stats, enchantments, and other effects; `0` means no matching stats were reported, not confirmed zero resistance. No stats arrays or a malformed matching value yields **Unknown** for the affected schools. Only `SHADOW_RESISTANCE` has been observed in a Forever sample; the other identifiers follow the expected pattern but are unverified.
- `Onyxia Attuned` is a boolean: true if the completed-quest list contains either final quest's Classic candidate ID (Alliance `6502` or Horde `6602`), false otherwise. These IDs and list completeness are not verified for Forever, so false may be a false negative. This is not a check that the required amulet is currently carried. Failed or malformed responses show **Unknown** or an eligible stale value. `Profile status` covers both profile and Onyxia lookups; their update timestamps remain separate.
- Section status and timestamps distinguish fresh, pending, stale and error data. Profile 404 does not prove deletion. Imported cells older than 30 days are cleared the next time a row is processed, not necessarily at the expiration instant. A missed or stopped trigger, version history, and unresolved Blizzard requirements prevent this from being a complete retention guarantee.
- Script executions use a short lock, identity checks and narrow writes. Human edits do not take the lock; a row move or edit can still race after a check and cause wrong-row or stale data. Version history and reruns may help recovery but are not guaranteed repairs.

## Local checks

Requires Node.js 22 or newer. Dependencies are installed only in this repository; the cache location below is an example of a private, isolated directory. Do not run these commands with `sudo`.

```sh
npm_config_cache="$PWD/.npm-cache" npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
```

`.npm-cache` is local and can be removed after use. Tests use synthetic data and mocked services; they make no Blizzard or Google requests. CI runs only these unprivileged checks, with no production credentials.

## Disposable setup and deployment

1. Use a disposable Sheet and trusted test accounts. In the Sheet, choose **Extensions → Apps Script** to create its bound project. Enable the Apps Script API for your account if prompted. Copy only its script ID from project settings; don't share tokens or credentials.
2. Create an ignored `.clasp.json` in this repository with `{"scriptId":"YOUR_SCRIPT_ID","rootDir":"build"}`. This identifies the project that `npm run deploy` will **overwrite**. Double-check it is the disposable project.
3. Authenticate the repository-local `clasp` into the ignored local auth file:

   ```sh
   umask 077
   ./node_modules/.bin/clasp -A .clasprc.json login
   ```

   `clasp` may require a separately created desktop OAuth client; if so, use `login --creds /private/path/to/client.json`. Keep both the client file and `.clasprc.json` private, never commit them, and revoke temporary grants separately if needed. The previously tested `clasp` default OAuth client is scheduled for retirement; verify the current `clasp` authorization requirements. No billing or payment method should be enabled for this test.
4. Run `npm run deploy`, then in the bound script editor run `setupGuildSheet` once. It creates `Roster`, `Gear`, and `Refresh status` only if absent and refuses mismatched headers. Compatible existing rosters migrate on setup or refresh to the documented column order; obsolete Onyxia status columns are removed, resistance subtotals are converted to numbers, and custom columns after the roster are retained. Existing Gear sheets migrate on setup or use, moving Row ID after Updated while retaining item formatting and trailing columns. Do not run it on a Sheet containing incompatible data.
5. In **Project Settings → Script Properties**, add `BLIZZARD_CLIENT_ID` and `BLIZZARD_CLIENT_SECRET`. Use dummy values when testing deployment and permissions. Only use protected real credentials and an explicitly authorized test character for a live Blizzard lookup. Never paste secrets into the Sheet, source, logs, screenshots, or chat.
6. As the owner, run `installGuildTriggers` and authorize the requested scopes. It replaces this account's existing triggers for this project's edit, change, and daily handlers. The daily trigger targets midnight–1 AM in `America/Chicago`; execution is approximate and DST behavior must be verified. Other accounts' triggers are not visible to the owner, so avoid installing duplicates under other accounts.
7. Enter a two-part character name in `Roster` column A. An edit queues the lookup; pasting multiple names queues each row. Run `refreshAll` from the script editor for a manual refresh. Work is processed in bounded batches with a continuation trigger. On a paused/error run, fix the problem and run `resumeRefresh`; inspect `Refresh status`, Apps Script executions, and owner trigger-failure email for stalled or failed work.
8. Perform the remaining isolated live checks described in [Regression and acceptance criteria](.wayfinder/test-acceptance.md). Remove the disposable triggers, project/Sheet, local auth file, and test credentials afterward; separately revoke temporary OAuth grants as appropriate.

Deployments are owner-controlled: `npm run deploy` builds `build/Code.js` and pushes it to the bound project without copy/paste. The generated `build/` and `dist/` folders, local auth, project ID configuration, and `.credentials` are ignored by Git. Never run privileged deployments from untrusted pull-request code.
