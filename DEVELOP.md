# Development and setup

This project uses a bound Apps Script for a manually curated NA Normal roster. The owner deploys reviewed code with `clasp`; Python, Google OIDC, and a service account are not required.

**Not ready for real guild data.** Forever endpoints and schemas are undocumented, and Blizzard's status and retention requirements remain unresolved. Clearing old cells does not guarantee compliance: triggers can fail, and Sheet history or copies can retain data. Resolve those requirements and complete the [non-production checks](.wayfinder/verify-bound-script-setup.md), including scheduled and manual refresh, 60-character capacity, DST, and no-billing setup, before real use.

## Trust and data

- **Access:** Invite only trusted editors. They can modify the bound script, potentially access the Blizzard secret, and use owner-authorized triggers. Git review does not prevent this.
- **Roster:** Character, Role, Spec/build, Notes, and Main character are manual; other fields are imported or automation-owned. Enter one character per row, leaving Main character blank for mains and using the main's full name for alts. Renaming preserves manual fields but clears imported data; deleting a row deletes its manual data. Do not copy hidden metadata: duplicate IDs stop refreshes.
- **Gear and status:** Gear is keyed to the roster by Row ID. Its `iLvl est.` formula averages equipped non-cosmetic items equally, including ranged items and counting a two-handed weapon once; missing item levels count as zero. It is not Blizzard's verified in-game calculation. The narrow `lvl` column beside each item uses the linked Blizzard item record's `level`, which is not a verified effective in-game item level. A blank means the slot is empty or the level could not be obtained; Gear status is Partial when any equipped-item lookup fails. Editors may enter non-negative integer levels manually; a manual value is retained on refresh for the same item, identified by item ID, context, and bonus list (or by name when identity is unavailable). Changing the item resets its manual value. Manual values are cleared with the Gear row on character rename, removal, or expiry. Imported and manual values already present during migration have no separate provenance; differing or unavailable API values are retained as manual to avoid overwriting them. Item lookups add requests per distinct equipped item per worker batch, subject to retries; workload and quotas require live verification. Refresh status shows progress; section statuses and timestamps show freshness and errors. A profile 404 does not prove deletion.
- **Item-level fallback:** A Forever item 404 triggers a lookup of the same item ID in Blizzard's Classic Era namespace. That value is not verified for Forever: the level cell is yellow and Gear status is Partial while the fallback is displayed. A manual override takes precedence and removes the fallback marking on the next refresh. Other errors do not trigger this fallback; a missing or invalid fallback remains blank. Each fallback adds another item lookup, subject to retries and the same unverified workload and quota limits.
- **Resistance:** Values are approximate gear-stat subtotals; `0` is not confirmed zero. Missing stats arrays or malformed matching values yield **Unknown** for affected schools. Only `SHADOW_RESISTANCE` has been observed in a Forever sample; the other identifiers and completeness, including enchantments, are unverified.
- **Onyxia:** The boolean checks final-quest candidate IDs `6502` and `6602`. Those IDs and completed-list completeness are unverified for Forever; false may be a false negative and does not check for the amulet. Failed or malformed responses show **Unknown** or eligible stale data. Profile status covers both profile and Onyxia, with separate timestamps.
- **Retention and concurrency:** Data older than 30 days is cleared only when the row is next processed, not necessarily at expiry. Locks and identity checks coordinate script executions, but human edits can still cause stale or wrong-row writes. Reruns and Sheet history may help recovery but cannot guarantee it.

## Local checks

Requires Node.js 22 or newer. Do not run these commands with `sudo`:

```sh
npm_config_cache="$PWD/.npm-cache" npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
```

The local `.npm-cache` can be removed afterward. Tests use synthetic data and mocks, make no Blizzard or Google requests, and run in CI without production credentials.

## Disposable setup and deployment

1. Use a disposable Sheet and trusted test accounts. Choose **Extensions → Apps Script** to create its bound project, enable the Apps Script API if prompted, and copy its script ID from project settings.
2. Create the ignored `.clasp.json` in this repository with `{"scriptId":"YOUR_SCRIPT_ID","rootDir":"build"}`. Verify the ID: deployment **overwrites** that project.
3. Authenticate the repository-local `clasp` into the ignored local auth file:

   ```sh
   umask 077
   ./node_modules/.bin/clasp -A .clasprc.json login
   ```

   If a desktop OAuth client is required, use `login --creds /private/path/to/client.json`. Keep the client file and `.clasprc.json` private and out of Git; verify current `clasp` authorization requirements. Do not enable billing or add a payment method for this test.
4. Run `npm run deploy`, then `setupGuildSheet` in the bound script editor. It creates missing sheets, migrates compatible layouts, and refuses mismatched headers. Roster migration removes obsolete Onyxia status columns and converts resistance subtotals to numbers; Gear migration adds the estimated score, item-level columns, and hidden item state. Trailing custom columns are retained. Do not run setup on incompatible data.
5. Add `BLIZZARD_CLIENT_ID` and `BLIZZARD_CLIENT_SECRET` under **Project Settings → Script Properties**. Use dummy values for deployment and permission checks; use protected real credentials and an explicitly authorized test character only for live lookups. Never share secrets or place them in the Sheet, source, logs, screenshots, or chat.
6. As owner, run `installGuildTriggers` and authorize its scopes. It replaces this account's edit, change, and daily triggers for the project; avoid duplicates under other accounts. The daily trigger targets midnight–1 AM `America/Chicago`, approximately; DST behavior remains unverified.
7. Enter two-part names in `Roster` column A to queue lookups, or run `refreshAll` for a manual refresh. Processing uses bounded batches and continuation triggers. For paused or failed runs, inspect `Refresh status`, Apps Script executions and trigger-failure email; fix the issue and run `resumeRefresh`.
8. Complete the [live acceptance checks](.wayfinder/test-acceptance.md). Remove disposable triggers, project/Sheet, local auth and test credentials; separately revoke temporary OAuth grants.

`npm run deploy` builds and pushes `build/Code.js`; no copy/paste is needed. Generated files, local auth, project configuration and `.credentials` are Git-ignored. Never deploy untrusted pull-request code with privileged credentials.
