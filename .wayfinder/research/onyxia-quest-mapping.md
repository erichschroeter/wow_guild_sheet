# WoW Forever Onyxia quest-mapping research

**Research date:** 2026-12-07
**Scope:** Publicly documented WoW: Forever attunement, candidate quest IDs and ordering, and what completed-quest data can establish. No credentials, authenticated API requests, or character data were accessed.

## Bottom line

Blizzard's Forever raid guide is authoritative for the requirement to carry the **Drakefire Amulet** in inventory and for the broad Alliance and Horde questlines. It names quests and gives a narrative order, but publishes **no quest IDs**, no API schema, and no instructions for deriving current attunement or raid readiness from a character's completed quests. [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview)

The IDs below are useful **Classic-era candidate IDs**, sourced from Wowhead's Classic quest records and Warcraft Wiki's Classic-era quest-chain records. They are not confirmed Forever API mappings. Wowhead's Classic pages link to separate Forever database pages, but a direct fetch of a Forever page returned 403; the Classic records therefore do not verify Forever's ID data or behavior. Do not convert these candidate IDs into a definite Forever progress/readiness mapping without independent validation. [Wowhead Classic quest records](https://www.wowhead.com/classic/quest=4182/dragonkin-menace) [Warcraft Wiki attunement summary](https://warcraft.wiki.gg/wiki/Onyxia%27s_Lair_attunement)

**Safe mapping result:** show an attunement step only when both the character's faction and the Forever-specific quest-ID mapping are independently verified, and the completed-quest data is known complete and current. Otherwise return **Unknown**. Even a verified final quest completion does not prove the character currently carries the Amulet.

## First-party Forever evidence

Blizzard says Onyxia's Lair requires **each raid member** to carry the Drakefire Amulet in inventory; it does not need to be equipped. The guide says the item is earned through a faction-specific attunement line. This establishes the item requirement, not that any particular quest ID or profile field proves possession. [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview)

### Alliance outline in Blizzard's guide

Blizzard names, in order: **Dragonkin Menace**; six quests titled **The True Masters**; **Marshal Windsor**; **Abandoned Hope**; an item drop, **A Crumpled Up Note**, which starts its quest; **A Shred of Hope**; **Jail Break!**; **Stormwind Rendezvous**; **The Great Masquerade**; **The Dragon's Eye**; and **Drakefire Amulet**, involving General Drakkisath in Upper Blackrock Spire. The step involving the dropped note matters: a quest can be item-started rather than appearing as a simple quest-offer sequence. The guide supplies no IDs. [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview)

### Horde outline in Blizzard's guide

Blizzard names **Blood and Thunder** from Warlord Goretooth, followed by **Warlord's Command**, Eitrigg/Thrall, **For the Horde!**, **What the Wind Carries**, **The Champion of the Horde**, **The Testament of Rexxar**, **Oculus Illusions**, **Emberstrife**, four **Test of Skulls** quests (Scryer, Somnus, Chronalis, Axtroz), **Ascension...**, and **Blood of the Black Dragon Champion**. The guide says to bring the Amulet of Draconic Subversion to Emberstrife and describes the final Drakefire Amulet reward. It gives no quest IDs and does not specify the prerequisite order among the four skull tests. [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview)

### Faction and API availability

Blizzard confirms that Horde and Alliance remain separate and cannot group together in Forever, and that the attunement questlines are faction-specific. This supports treating faction as necessary input to select a candidate chain, but does **not** show whether character faction is exposed by a Forever profile/API field. [Blizzard's Forever ruleset overview](https://news.blizzard.com/en-us/article/24302070/choose-your-ruleset-in-world-of-warcraft-forever) [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview)

The published Blizzard WoW and WoW Classic profile references describe realm-based character routes, while Blizzard describes Forever as realmless; these references do not document a Forever character route, a Forever completed-quest field, or a Forever faction field. This is a documentation gap, **not proof** that no such route or field exists. Faction availability through the application's existing worksheet/API integration is consequently **Unknown** until that source and field are inspected. [WoW Profile API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft/profile-apis.json) [WoW Classic Profile API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/profile-apis.json) [Blizzard's Forever naming overview](https://news.blizzard.com/en-us/article/24304161/create-a-name-of-your-own-in-wow-forever)

## Candidate IDs: Alliance

The following IDs and sequence are the Classic database's recorded chain, not a Blizzard-published or independently verified Forever mapping. The Classic quest records identify the order and individual IDs. [Wowhead Classic chain starting at Dragonkin Menace](https://www.wowhead.com/classic/quest=4182/dragonkin-menace) [Wowhead Classic Marshal Windsor record](https://www.wowhead.com/classic/quest=4241/marshal-windsor)

| Candidate quest ID | Quest |
|---:|---|
| 4182 | Dragonkin Menace |
| 4183, 4184, 4185, 4186, 4223, 4224 | The True Masters (six quests) |
| 4241 | Marshal Windsor |
| 4242 | Abandoned Hope |
| 4264 | A Crumpled Up Note |
| 4282 | A Shred of Hope |
| 4322 | Jail Break! |
| 6402 | Stormwind Rendezvous |
| 6403 | The Great Masquerade |
| 6501 | The Dragon's Eye |
| 6502 | Drakefire Amulet |

The records for the downstream steps confirm their succession: **A Crumpled Up Note → A Shred of Hope**; **Jail Break! → Stormwind Rendezvous**; and **The Great Masquerade → The Dragon's Eye → Drakefire Amulet**. [Wowhead 4264](https://www.wowhead.com/classic/quest=4264/a-crumpled-up-note) [Wowhead 4282](https://www.wowhead.com/classic/quest=4282/a-shred-of-hope) [Wowhead 4322](https://www.wowhead.com/classic/quest=4322/jail-break) [Wowhead 6402](https://www.wowhead.com/classic/quest=6402/stormwind-rendezvous) [Wowhead 6403](https://www.wowhead.com/classic/quest=6403/the-great-masquerade) [Wowhead 6501](https://www.wowhead.com/classic/quest=6501/the-dragons-eye) [Wowhead 6502](https://www.wowhead.com/classic/quest=6502/drakefire-amulet)

**Progression caveat:** the note quest is started by finding an item, and Blizzard explicitly describes it that way. Its absence from a simple indexed chain is not evidence that it is optional or skippable. Whether Forever records its completion, permits any alternate route, or omits it from a completed-quest result is **Unknown**. [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview) [Wowhead 4264](https://www.wowhead.com/classic/quest=4264/a-crumpled-up-note)

## Candidate IDs: Horde

These are Classic-record candidates. In the Classic chain, the initial sequence is **Warlord's Command → Eitrigg's Wisdom → For The Horde!**; later Classic records give **What the Wind Carries → The Champion of the Horde → The Testament of Rexxar → Oculus Illusions → Emberstrife**. None of those ID relationships has been confirmed against Forever data. [Wowhead 4903](https://www.wowhead.com/classic/quest=4903/warlords-command) [Wowhead 4941](https://www.wowhead.com/classic/quest=4941/eitriggs-wisdom) [Wowhead 4974](https://www.wowhead.com/classic/quest=4974/for-the-horde) [Wowhead 6566](https://www.wowhead.com/classic/quest=6566/what-the-wind-carries) [Wowhead 6567](https://www.wowhead.com/classic/quest=6567/the-champion-of-the-horde) [Wowhead 6568](https://www.wowhead.com/classic/quest=6568/the-testament-of-rexxar) [Wowhead 6569](https://www.wowhead.com/classic/quest=6569/oculus-illusions) [Wowhead 6570](https://www.wowhead.com/classic/quest=6570/emberstrife)

| Candidate quest ID | Quest |
|---:|---|
| **Unknown** | Blood and Thunder (named by Blizzard; no matching ID verified) |
| 4903 | Warlord's Command |
| 4941 | Eitrigg's Wisdom |
| 4974 | For The Horde! |
| 6566 | What the Wind Carries |
| 6567 | The Champion of the Horde |
| 6568 | The Testament of Rexxar |
| 6569 | Oculus Illusions |
| 6570 | Emberstrife |
| 6582, 6583, 6584 | The Test of Skulls: Scryer, Somnus, Chronalis |
| 6585 | The Test of Skulls, Axtroz |
| 6601 | Ascension... |
| 6602 | Blood of the Black Dragon Champion |

The three first skull tests are **parallel**, not a verified linear ordering, in the Classic-era chain record: a historical note says they could be obtained simultaneously after patch 1.3.0; the chain then sends the player back to Emberstrife for the Axtroz test. Blizzard's Forever guide also distinguishes those first three from Axtroz in its narrative, but does not state their prerequisites. Do not impose an arbitrary order on IDs 6582–6584. [Warcraft Wiki Warlord's Command chain](https://warcraft.wiki.gg/wiki/Warlord%27s_Command_quest_chain) [Wowhead 6582](https://www.wowhead.com/classic/quest=6582/the-test-of-skulls-scryer) [Wowhead 6583](https://www.wowhead.com/classic/quest=6583/the-test-of-skulls-somnus) [Wowhead 6584](https://www.wowhead.com/classic/quest=6584/the-test-of-skulls-chronalis) [Wowhead 6585](https://www.wowhead.com/classic/quest=6585/the-test-of-skulls-axtroz) [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview)

The Classic records give **Ascension... → Blood of the Black Dragon Champion** after Axtroz. Their descriptions distinguish the Horde final quest from Alliance's **Drakefire Amulet** quest. [Wowhead 6585](https://www.wowhead.com/classic/quest=6585/the-test-of-skulls-axtroz) [Wowhead 6601](https://www.wowhead.com/classic/quest=6601/ascension) [Wowhead 6602](https://www.wowhead.com/classic/quest=6602/blood-of-the-black-dragon-champion)

## Missing names, historical alternatives, and unresolved mapping

- **“Blood and Thunder” vs. the candidate opening ID:** Blizzard names **Blood and Thunder** as the Horde start and says it leads to **Warlord's Command**. The Classic chain identifies **Warlord's Command** as the beginning and gives it ID 4903. The inspected public records do not establish whether Forever has a distinct Blood and Thunder quest, whether the guide uses that phrase/title in error, or whether the Forever quest has another ID. Keep Blood and Thunder's ID and any mapping from it to 4903 **Unknown**. Do not silently substitute 4903 for it. [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview) [Warcraft Wiki Warlord's Command chain](https://warcraft.wiki.gg/wiki/Warlord%27s_Command_quest_chain)
- **Rexxar names vs. later quest variant:** Blizzard's Forever chain explicitly uses Rexxar in Desolace and **The Testament of Rexxar**; the Classic record gives candidate ID 6568. Warcraft Wiki's chain also discusses a later Burning Crusade-era change involving Rokaro and **Mistress of Deception**. That is evidence of a historical variant, not evidence that the later variant is valid in Forever. Follow Blizzard's Forever naming, and leave the latter's Forever applicability **Unknown**. [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview) [Wowhead 6568](https://www.wowhead.com/classic/quest=6568/the-testament-of-rexxar) [Warcraft Wiki Warlord's Command chain](https://warcraft.wiki.gg/wiki/Warlord%27s_Command_quest_chain)
- **Historical removals are not proof of Forever skips:** Warcraft Wiki records removals of these older quests in later retail patches. Blizzard's current Forever guide describes the lines as required attunement. No source reviewed documents a Forever skip, alternative completion route, or guaranteed completed-quest list behavior. Thus whether any individual step may be skipped in Forever is **Unknown**. [Warcraft Wiki Alliance chain](https://warcraft.wiki.gg/wiki/The_Great_Masquerade_quest_chain) [Warcraft Wiki Horde chain](https://warcraft.wiki.gg/wiki/Warlord%27s_Command_quest_chain) [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview)

## What completed-quest data can establish

If a data source supplies a **complete, current, character-specific list of completed quest IDs**, and the faction plus Forever-specific quest-ID mapping are independently validated, a matching entry can support the narrow claim that the corresponding mapped quest is reported complete. A validated final attunement quest may support that it was completed at some point. These are conditional inferences; neither the completeness of a Forever quest list nor these candidate mappings is established by the public Blizzard references cited here.

Completed quests alone cannot establish:

- which quest is currently active or whether an uncompleted step is in progress;
- that an absent ID means “not yet done” rather than missing/stale/incomplete data, an alternate route, or an unmapped quest;
- which faction chain to apply if faction is not explicitly available and verified;
- that the character still possesses the Drakefire Amulet in inventory; or
- raid readiness/entry eligibility at the time of the check.

Blizzard explicitly requires the Amulet to be in inventory, while the published API references describe realm-based profiles and do not document a Forever inventory or attunement endpoint. A quest completion flag is not an inventory snapshot. A list of equipped gear would not establish a carried item either, since Blizzard says the Amulet need not be equipped. [Blizzard's Forever raid overview](https://news.blizzard.com/en-us/article/24303009/world-of-warcraft-forever-raid-overview) [WoW Profile API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft/profile-apis.json) [WoW Classic Profile API reference](https://community.developer.battle.net/api/pages/content/documentation/world-of-warcraft-classic/profile-apis.json)

## Recommended treatment for the map

1. Treat Blizzard's quest names, broad faction distinction, narrative chains, and inventory requirement as verified Forever facts.
2. Keep every numeric quest ID in the tables as a **Classic candidate**, not as a verified Forever match. Keep **Blood and Thunder**, the Forever faction field, active quest state, inventory possession, and readiness **Unknown** unless independently verified.
3. Do not compute a serial Horde skull-test rank: IDs 6582, 6583, and 6584 are a parallel candidate set; 6585 is a later candidate step.
4. Do not treat a missing item-started quest record as a proven skip or as proof of non-completion.
5. If data later validates a required completed step, report that step as completed; report the furthest chain step only when list completeness, mapping, ordering, and any branch prerequisites are all verified. Otherwise return **Unknown**, not “unattuned” or “ready.”
