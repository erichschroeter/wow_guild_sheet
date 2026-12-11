# WoW Forever guild sheet

Track your guild's characters in a Google Sheet. Character details and gear are refreshed automatically; teammates can add roles, builds, and notes.

**Not ready for real guild data:** setup and Blizzard's data-retention requirements still need verification.

To use the sheet, enter each character's two-part name on a separate row in **Roster**. Use **Refresh status** to check progress. **Gear** shows Blizzard's item `level` beside each equipped item; blank levels are unavailable or the slot is empty. Enter missing levels manually if known. The `iLvl est.` column averages equipped items equally, excluding shirts and tabards, and counts missing levels as zero; it may differ from the in-game value. Resistance values are incomplete gear estimates; `0` does not confirm zero resistance. Onyxia attunement is based on reported final-quest completion; it may be inaccurate and does not check whether the amulet is carried.

Yellow `lvl` cells use an unverified Classic Era fallback when the Forever item lookup returns 404. Color and Gear status reflect the last refresh.

Only invite trusted editors: they can modify the script, potentially access its Blizzard secret, and use the owner's permissions.

For setup, testing, and deployment, see [DEVELOP.md](DEVELOP.md).
