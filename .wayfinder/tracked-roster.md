# Tracked roster ownership and identity

Label: `wayfinder:grilling`
Status: closed
Assignee: Erich Schroeter
Blocked by: none
Parent: [Guild worksheet implementation plan](map.md)

## Question

How should people maintain the curated tracked roster, identify characters across regions and rulesets, and handle additions, removals, renames, and alternate characters without losing teammate-entered information?

## Resolution

The editable Sheet roster tab is the source of truth. Each row represents one character; the North America region and Normal ruleset are configured for the roster, and editors enter the character name. Use a stable API identity as well if Forever API validation confirms one is available.

Each alt has its own row linked to its main character and can be filtered out. If a teammate changes their main, relink the alt rows without recreating them. A rename updates the existing row so teammate-entered data remains attached. Any invited editor may permanently remove a character row; this also deletes its manually entered data.
