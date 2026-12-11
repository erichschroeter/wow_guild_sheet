# WoW Forever guild sheet

Track your guild's characters in a Google Sheet. Character details and gear are refreshed automatically; teammates can add roles, builds, and notes.

**Not ready for real guild data:** setup and Blizzard's data-retention requirements still need verification.

To use the sheet, enter each character's two-part name on a separate row in **Roster**. Use **Refresh status** to check progress. **Gear** shows the `level` returned by Blizzard's item data beside each equipped item; blank levels are unavailable or the slot is empty. Item levels may not match the in-game effective level. Resistance values are incomplete gear estimates; `0` does not confirm zero resistance. Onyxia attunement is based on reported final-quest completion; it may be inaccurate and does not check whether the amulet is carried.

Only invite trusted editors: they can modify the script, potentially access its Blizzard secret, and use the owner's permissions.

For setup, testing, and deployment, see [DEVELOP.md](DEVELOP.md).
