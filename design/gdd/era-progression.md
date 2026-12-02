# Era Progression

> **Status**: Approved
> **Author**: user + Claude (autonomous mode)
> **Last Updated**: 2026-12-02
> **Last Verified**: 2026-12-02
> **Implements Pillar**: Pillar 3 (slow progression: each era is earned by meeting its requirements, never handed out), Pillar 1 (direct control: the player decides the moment to move on), Pillar 2 (physical logistics: the requirements are goods in the stock, villagers and buildings that exist)

## Summary

Era Progression is the game's spine: it tracks the era each faction is in (Stone Age first), shows what the faction must have to leave it, and moves it to the next era when the player asks and the requirements are met. The requirements are thresholds on what the faction already has (goods in the stock, villagers, built buildings), so nothing is spent by advancing. The era decides which buildings can be placed (the Content Database lists the buildings each era unlocks). In Milestone 1 only the Stone Age has requirements (200 food, 200 wood, 100 stone, 15 villagers, 2 Gatherers' Camps); reaching the Bronze Age is the goal of the milestone.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Construction, Resources & Goods, Content Database`

## Overview

The village starts in the **Stone Age**. Its panel lists what the tribe needs to leave it: stocks of food, wood and stone, a population, and a number of built Gatherers' Camps. Each line shows how much the faction has and how much it needs, so the player always knows what is missing: more stone, one more camp, five more villagers. When every line is met the player presses **Advance**, a command (`advance_era`) that is checked like any other, and the faction enters the Bronze Age at the next tick: a message marks the moment, and the buildings that era unlocks become available in the build menu.

Three design choices keep the system small and honest. **Requirements are thresholds, not costs**: advancing spends nothing, so a village never loses the goods it worked for. **Only built buildings count**: a camp under construction does not satisfy a requirement. **Advancing is the player's act**: the game never moves a faction on by itself; the requirements simply become satisfied and wait. The era data itself (names, the order of the six eras, the requirements and the unlocked buildings) lives in the Content Database; this system owns the faction's current era, the check, the command and the event.

## Player Fantasy

Every era is a goal you can see and reach for. You read the list, you know which wood, which stone, which camps you still owe, and you work toward it with your own hands and then your workers'. When the last line turns green you press one button and the world moves on: new buildings, a new name for your tribe, a new horizon.

## Detailed Design

### Core Rules

1. **The era of a faction.** Every faction has a **current era**: an era id of the Content Database's list of eras (`stone`, `bronze`, `iron`, `medieval`, `industrial`, `modern` in Milestone 1, in this order), a field of the faction record in the state (saved and hashed; Simulation Core, Core Rule 1). A new faction starts in the **first era of the list** (the Stone Age). The era only moves forward, one era at a time, and never back.

2. **The requirements.** The requirements to leave an era are its `requirements` sub-record in the Content Database (Core Rules 6 and 7 there): `need_stock` (units of some goods), `need_population` (villagers) and `need_count` (built buildings of some types). The Stone Age asks for 200 food, 200 wood, 100 stone, 15 villagers and 2 Gatherers' Camps. An era with **no** `requirements` (the Bronze Age and the later eras in Milestone 1, whose content is not designed) **cannot be left**.

3. **`era_requirements_met(f)`.** The check is the formula of the Content Database (Formulas there) evaluated on the faction's **current era**: every listed stock `stock(f, g) ≥ need_stock[g]`, `population(f) ≥ need_population` and for every listed building type `built_count(f, b) ≥ need_count[b]`, all of them. `stock(f, g)` is the faction's stock (Resources & Goods), `population(f)` the number of its villagers (Housing & Population Growth) and `built_count(f, b)` the number of **built** buildings of type `b` of the faction: a site (a building under construction) does **not** count (Construction, Core Rule 1), and a building does not count as built twice. The check reads the state; it spends and changes nothing.

4. **Requirements are thresholds.** Advancing **spends nothing**: no goods leave the stock, no villager or building is consumed. The faction keeps all it has (Resources & Goods, Core Rule 3 is untouched: no `spend` happens). Whether later eras ask for goods to be consumed is an Open Question.

5. **The command `advance_era`.** The player advances with the command `advance_era` (a **proposed addition** to the catalog of Selection & Commands, Core Rule 11 there: no unit in its payload; the faction is the command's faction). It is checked in the read-only pre-check and again when applied (Simulation Core, Core Rule 4). Before checks (a) to (c), a direct `advance_era` command with an unknown `faction` is rejected whole with `"invalid command"` (changing nothing, world hash unchanged; as Construction, Core Rules 4 and 6 do). Otherwise the checks run in this order, the first failure rejecting the command whole with its reason and changing nothing (world hash unchanged): (a) **no next era**: the faction is in the last era of the list; (b) **cannot be left yet**: the current era has no requirements (its content is not designed yet); (c) **requirements not met**: `era_requirements_met` is false. Both the pre-check and the apply-time `"command rejected"` event for `"requirements not met"` carry a typed missing-items payload with three groups (so ids from different Content Database tables cannot collide; Content Database, Core Rule 3): `stock` (list of `{resource_id, missing}` entries in Content Database declared order for each listed good with `missing > 0`), `population` (the missing villager count as a positive integer, or `none` when met), and `buildings` (list of `{building_type, missing}` entries in Content Database declared order for each listed building type with `missing > 0`), for example `stock: [{stone, 12}], population: none, buildings: [{gatherers_camp, 1}]`, so the interface can list what is missing. Because `advance_era` is triggered from the HUD Era Panel and has no world target (tile or entity), HUD & Era Panel shows an apply-time `"command rejected"` event in the era panel or message line rather than as a world marker (Selection & Commands, Core Rule 14(c)). While the game is paused the command is accepted and applied on the first tick after the resume.

6. **Advancing.** When `advance_era` is applied successfully, in step (b) of the tick: the faction's current era becomes the **next era of the list**, and the event **"era advanced"** (faction, the new era id) is added to the events of the frame (a proposed addition to Simulation Core's event list, Core Rule 11 there). Nothing else changes in the state. From that moment the buildings that the new era unlocks can be placed (Rule 8).

7. **Reaching the Bronze Age in Milestone 1.** The Bronze Age has no requirements, so a faction that reaches it stays there: `advance_era` is rejected "cannot be left yet" (Rule 5(b)). **Milestone 1 is complete for the player when the faction reaches the Bronze Age** (the interface says so once, with the event). The game goes on; nothing ends and nothing is lost.

8. **What an era unlocks.** The buildings an era unlocks are listed in the Content Database (each building has an unlock era). A faction may place a building when its type is unlocked in the faction's current era **or an earlier one** (the one-way query of the Content Database that Construction reads, Construction, Core Rule 4(b)); Construction reads the faction's current era from this system's field. In Milestone 1 all four buildings belong to the Stone Age, so nothing new is unlocked by reaching the Bronze Age.

9. **No loss.** A faction never returns to an earlier era. After advancing, the goods, villagers and buildings may change freely; the era does not depend on them any more.

10. **Progress for the panel.** The interface shows, for the current era, one line per requirement with `current`, `needed` and a met mark (never colour alone): the stocks, the population and each building type (Formulas). These are queries computed on demand from the state; this system stores nothing for them.

11. **Same road for every faction.** A rival advances with the same command and the same rules (Simulation Core, Core Rule 8), from its own stock, villagers and buildings; each faction has its own era.

12. **No slot and no randomness.** The system has no slot in the tick order: it acts only when a command is applied. It uses no random number, so the same seed and commands advance the same factions at the same ticks at every speed.

### States and Transitions

| State of a faction | Meaning | Enters when | Leaves when |
|---|---|---|---|
| In an era with requirements, not met | `era_requirements_met` is false | The faction enters the era, or a stock or count falls below a need | The requirements are met |
| In an era with requirements, met | The faction can advance | The requirements are met | `advance_era` is applied (to the next era), or a need is no longer met |
| In an era that cannot be left | The era has no requirements (or it is the last) | Entering the era | Never in Milestone 1 |

The era itself only moves forward: Stone Age, Bronze Age, Iron Age, Medieval Age, Industrial Age, Modern Age.

### Interactions with Other Systems

| System | Direction | What is exchanged | Owner of the interface |
|---|---|---|---|
| Content Database | in | The eras in order, their requirements (`need_stock`, `need_population`, `need_count`), the unlock era of each building, names | Content Database |
| Resources & Goods | in | `stock(f, g)` (read-only) | Resources & Goods |
| Housing & Population Growth | in | `population(f)` (read-only) | Housing & Population Growth |
| Construction | in | `built_count(f, b)` (built buildings only); Era Progression is downstream — it writes the faction's `current_era` field in Simulation Core's state, while Construction reads that field and queries Content Database one-way for unlocks (matching `design/gdd/construction.md`) | Construction (the buildings and counts), this document (the era field in state) |
| Selection & Commands | in | The command `advance_era` (*proposed addition to its catalog*) and its pre-check | Selection & Commands (the command), this document (the checks and effect) |
| Simulation Core | both | The era field of the faction record; the event "era advanced" (*proposed addition*); the command path | Simulation Core, this document (the field) |
| HUD & Era Panel | out | The era name, the requirement lines, the Advance button, the "era advanced" message and the Milestone 1 notice (*not yet designed: proposed contract*) | HUD & Era Panel |
| Save/Load | out | The era field is saved with the faction and validated | Save/Load |
| Voxel Rendering & Models | out | Nothing in Milestone 1 (era looks come with later content) | — |

## Formulas

**Requirements met:** `met(f) = ALL(stock(f, g) ≥ need_stock[g]) AND population(f) ≥ need_population AND ALL(built_count(f, b) ≥ need_count[b])`, over the items listed in the current era's `requirements` (an item not listed asks for 0); false for an era with no requirements.

**Missing items (for the pre-check, the rejection and the panel):** for each requirement `r` with a current value `c(r)` and a need `n(r)`: `missing(r) = max(0, n(r) − c(r))`. The payload groups every item with `missing > 0` by kind so ids from different tables cannot collide: `stock` (list of `{resource_id, missing}`), `population` (positive integer, or `none` when `missing = 0`), and `buildings` (list of `{building_type, missing}`).

**Progress per line:** `percent(r) = min(100, c(r) × 100 // n(r))` for `n(r) > 0` (a line with a need of 0 is not shown). **Overall progress** shown to the player: the number of requirement lines met out of the total (for example 3 of 5).

**Variables**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `need_stock[g]` | int | 0 upward | Content Database (eras table) | Units of good g needed |
| `need_population` | int | 0 upward | Content Database | Villagers needed |
| `need_count[b]` | int | 0 upward | Content Database | Built buildings of type b needed |
| `current_era` | era id | an era of the list | faction record (state) | The faction's era |
| `built_count(f, b)` | int | 0 upward | calculated | Built buildings of type b |

**Examples (Stone Age, Milestone 1 data):**
- A village with 200 food, 200 wood, 99 stone, 15 villagers and 2 built `gatherers_camp` buildings (Gatherers' Camps): not met; the pre-check and rejection of `advance_era` carry `stock: [{stone, 1}], population: none, buildings: []`; with 100 stone it is met.
- A village with 200 food, 200 wood, 100 stone, 15 villagers, 1 built `gatherers_camp` and a second `gatherers_camp` under construction: not met (`stock: [], population: none, buildings: [{gatherers_camp, 1}]`); when the second `gatherers_camp` is completed it is met.
- 150 wood of 200: 75 %; 15 villagers of 15: 100 %; 1 Gatherers' Camp (`gatherers_camp`) of 2: 50 %.
- After `advance_era` the stocks are unchanged (nothing is spent) and the faction's era is `bronze`; a second `advance_era` is rejected "cannot be left yet".
- Reaching 200 wood needs a capacity of at least 200 (Storage & Stockpiles): the Chief's Hut alone holds 150, so one Stockpile is part of the path.

## Edge Cases

- **If a requirement falls again after being met** (goods spent on a building): the faction is no longer ready; `advance_era` is rejected at apply time if it is not met then (the pre-check passed earlier).
- **If the command is applied in the same tick that completes the second Camp**: construction runs in a system slot after step (b), so the Camp still counts as a site at that moment; the command is rejected and the player presses again next tick (the interface can show the Advance button only when the check passes).
- **If a direct `advance_era` command carries an unknown `faction`**: rejected whole with `"invalid command"` before checks (a) to (c); nothing changes and the world hash is unchanged.
- **If the faction is in the last era or in an era with no requirements**: rejected (Rule 5 (a) and (b)).
- **If the requirements are met with exactly the needed amounts**: it is met (`≥`); a stock exactly equal to the need counts.
- **If two `advance_era` commands arrive in the same tick**: the first advances; the second is checked against the new era (Bronze Age: "cannot be left yet") and rejected.
- **If a rival advances**: it uses its own state; the player's era is unchanged.
- **If the game is paused**: the command is accepted and queued; it is applied on the first tick after the resume (Simulation Core, Core Rule 5).
- **If a game is saved and loaded**: the era field is restored; a loaded era id that does not exist in the Content Database refuses the load (content reference check); a content update that changes the requirements takes effect at once (the check is a live query).
- **If a content update lowers an era's requirements below what the faction has**: the faction can advance at once; if it raises them, the faction waits.
- **If the Content Database lists no eras beyond the first** (a test database): `advance_era` is rejected "no next era".
- **If a building type listed in `need_count` does not exist**: the Content Database refuses the load (Core Rule 6 there); nothing special here.

## Dependencies

| System | Type | Notes |
|---|---|---|
| Content Database | Hard (data) | The eras, their requirements and the unlock era of each building; its document says Era Progression evaluates the rule and decides the open items (spending, counting sites), which this document settles. |
| Construction | Hard | `built_count` (built buildings only); Era Progression is downstream — it writes `current_era` in Simulation Core's faction record, while Construction reads that field and queries Content Database one-way for unlocks (the systems index resolves the cycle). |
| Resources & Goods | Hard | The stock, read-only. |
| Housing & Population Growth | Hard | The population, read-only. |
| Simulation Core | Hard | The era field in the faction record, the command path and the event. |
| Selection & Commands | Soft upstream | The proposed command `advance_era`. |
| HUD & Era Panel | Downstream (not yet designed) | The era panel. |
| Save/Load | Soft | The era field is saved and validated. |

The systems index lists Era Progression (row 17) as depending on Construction, Resources & Goods and Content Database; it also depends on Housing & Population Growth (the population) and Simulation Core (the field and the command), see Open Questions.

## Tuning Knobs

| Knob | Default | Safe range | Affects |
|---|---|---|---|
| Stone Age requirements | 200 food, 200 wood, 100 stone, 15 villagers, 2 Camps | stock 50 to 1,000; villagers 5 to 100; Camps 0 to 10 | How long the first era takes: about 10 births (5 minutes) set the floor for 15 villagers, and the stocks set the gathering time (Content Database, balance reasoning). |
| The unlock era of each building | `stone` for all four | any era of the list | Which era opens each building (Content Database). |

## Visual/Audio Requirements

- **Visual:** the era panel shows the era name, a list of requirement lines with a bar or a number and a met mark each, and the Advance button, enabled only when everything is met; advancing is marked by a clear message and a short, calm visual moment (the panel's decision). The world does not change its look in Milestone 1.
- **Audio:** a distinct, satisfying cue at "era advanced" (Audio's decision); a soft cue when the last requirement becomes met.

## Game Feel

The era is the long arc of the game, and the panel must make it feel close: seeing "2 of 5 met" turn into "5 of 5" is the reward of a session. The button press is an event, not a number ticking over: the moment is clear and calm, never rushed. Nothing is lost by advancing, so the player never fears the button.

## UI Requirements

The HUD & Era Panel shows the current era name, the next era name (if it can be reached), one line per requirement ("Wood 150 / 200", "Villagers 15 / 15", "Gatherers' Camps 1 / 2") with a met mark that does not depend on colour alone, the Advance button (disabled with the missing items from the typed payload when not met, for example "Missing: 50 wood, 1 Gatherers' Camp"), and, once in the Bronze Age in Milestone 1, a notice "Milestone 1 complete". Because `advance_era` has no world target, an apply-time `"command rejected"` event is shown in the era panel or message line rather than as a world marker (Selection & Commands, Core Rule 14(c)). Text at least 16 px at 1080 p (art bible).

## Cross-References

| This document says | Source | File |
|---|---|---|
| The six eras in order; the Stone Age requirements 200 food, 200 wood, 100 stone, 15 villagers, 2 Gatherers' Camps; an era with no requirements is never met; this system decides spending and counting sites | Content Database, Core Rules 6 and 7, Formulas and the Milestone 1 data set | `design/gdd/content-database.md` |
| Only a built building counts; the faction's current era is read for the unlock check; the unlock query is one-way from the Content Database | Construction, Core Rules 1, 4(b) and 8 | `design/gdd/construction.md` |
| The stock is per faction and spending is all or nothing | Resources & Goods, Core Rules 2 and 4, and Formulas | `design/gdd/resources-goods.md` |
| The population is a count of villagers | Housing & Population Growth, Core Rule 1 | `design/gdd/housing-population.md` |
| Commands are checked twice; paused commands apply on the first tick after the resume; the same road for every faction | Simulation Core, Core Rules 4, 5, 8 | `design/gdd/simulation-core.md` |
| The command catalog (to which `advance_era` is proposed) | Selection & Commands, Core Rule 11 | `design/gdd/selection-commands.md` |
| The Chief's Hut holds 150 and a Stockpile adds 100, so 200 wood needs a Stockpile | Storage & Stockpiles, Core Rule 3 | `design/gdd/storage-stockpiles.md` |
| The prototype's era requirements display | Prototype | `src/sim/queries.ts` |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4) with a small fake game; **R** = review or screenshot; **N** = provisional until an owner document of an interface exists.

| # | Criterion | Type |
|---|---|---|
| 1 | GIVEN a new faction, WHEN it is created, THEN its current era is the first era of the list (`stone`). | A |
| 2 | GIVEN 200 food, 200 wood, 99 stone, 15 villagers and 2 built `gatherers_camp` buildings, WHEN the pre-check and `advance_era` run, THEN it is not met and rejected `"requirements not met"` with payload `stock: [{stone, 1}], population: none, buildings: []`; with 100 stone it is met. | A |
| 3 | GIVEN 200 food, 200 wood, 100 stone, 15 villagers, 1 built `gatherers_camp` and a second `gatherers_camp` under construction, WHEN the check runs, THEN it is not met and the missing-items payload is `stock: [], population: none, buildings: [{gatherers_camp, 1}]`; WHEN the second `gatherers_camp` is completed, THEN it is met. | A |
| 4 | GIVEN the requirements met, WHEN `advance_era` is applied, THEN the faction's era is `bronze`, the event "era advanced" is added once with the faction and the era id, and every stock, the population and the buildings are unchanged. | A |
| 5 | GIVEN the faction in the Bronze Age (no requirements), WHEN `advance_era` is applied, THEN it is rejected `"cannot be left yet"`; GIVEN the last era, THEN `"no next era"`; GIVEN an unknown `faction`, THEN `"invalid command"`; the world hash is unchanged in all three cases. | A |
| 6 | GIVEN two `advance_era` commands in the same tick with the requirements met, WHEN both are applied in queue order, THEN the first advances and the second is rejected "cannot be left yet". | A |
| 7 | GIVEN the requirements met at the pre-check and goods spent before the command is applied, WHEN it is applied, THEN it is rejected "requirements not met". | A |
| 8 | GIVEN exactly the needed amounts, WHEN the check runs, THEN it is met (`≥`); with one unit less in any item it is not. | A |
| 9 | GIVEN a paused game and an `advance_era` command, WHEN it is submitted and the game resumes, THEN it is accepted at once and applied on the first tick after the resume. | A |
| 10 | GIVEN a player and a rival faction in different states, WHEN each submits `advance_era`, THEN each is checked against its own stock, villagers and buildings, and the other's era is unchanged (Simulation Core, AC 8). | A |
| 11 | GIVEN a game saved and loaded, WHEN it is loaded, THEN the era is restored; GIVEN an era id that does not exist in the Content Database, THEN the load is refused (content reference check); GIVEN a changed requirement in the content, THEN it loads and the live check uses the new values. | A (faction `current_era` field is N; Save/Load Core Rule 7 step 4 already validates the era id) |
| 12 | GIVEN the same commands run at 1x and 3x, WHEN both reach the same tick, THEN the state hashes are equal. | A |
| 13 | GIVEN the panel for a Stone Age faction with 200 food, 150 wood, 100 stone, 15 villagers and 1 built `gatherers_camp`, WHEN the percentages and missing items are computed, THEN wood is 75 %, villagers 100 % and `gatherers_camp` 50 % (food and stone 100 %), the line met marks are correct and the Advance button is disabled showing the missing-items payload `stock: [{wood, 50}], population: none, buildings: [{gatherers_camp, 1}]`. | A (the panel is N) |
| 14 | GIVEN a screenshot of the era panel with some lines met and one missing, WHEN it is retained in `production/qa/evidence/`, THEN the lines, the met marks and the button state are readable without colour. | R |

Coverage: 1 covers the start; 2-3 cover the check and the counting of built buildings; 4 covers advancing and that nothing is spent; 5-7 cover refusals and races; 8-9 cover thresholds and pause; 10-12 cover factions, saving and determinism; 13-14 cover the panel.

## Open Questions

- **Later eras.** The requirements and unlocks of the Bronze Age and later eras are not designed; each needs content (new materials, buildings, automation) and may ask for goods to be consumed; this system's rules (thresholds, built only, a command) would be revisited then.
- **Automatic advance.** A faction advances only when the player presses the button; whether the game should offer an automatic mode is for the playtest.
- **Rival AI.** A rival uses the same command; when it decides to advance is the Rival Village AI's.
- **Milestone 1 notice.** "Milestone 1 complete" is shown when the Bronze Age is reached; whether anything else (a summary, a save prompt) happens is for the HUD and the milestone plan.
- **Proposed contracts.** The command `advance_era` in Selection & Commands' catalog; the `current_era` field of the faction record (Simulation Core — Save/Load already validates the era id on every load in its Core Rule 7 step 4); the event "era advanced" (Simulation Core); the era panel (HUD & Era Panel).
- **Simulation Core Dependencies wording.** `design/gdd/simulation-core.md` (`Dependencies`, Downstream) still lists Era Progression among the ordered systems that register in the tick list, whereas this document declares no tick slot (Core Rule 12: Era Progression acts only when `advance_era` is applied). Align Simulation Core's Dependencies row at its next revision.
- **Villager tuning by era or faction.** `design/gdd/content-database.md` (Open Questions) assigns to Villager Jobs and Era Progression whether there is one villager tuning record for the whole game or whether it varies by era or faction. Milestone 1 keeps one record; revisit when later eras or factions are designed.
- **Third era display name.** `design/gdd/content-database.md` (Open Questions) assigns to the project owner and Era Progression confirming whether the third era (`iron`) uses `"Iron Age"` (kept in Milestone 1 from `src/content/eras.ts`) or `"Iron / Classical"` (as in `docs/superpowers/specs/2026-11-28-voxelonia-game-design.md`).
- **Systems index and registry.** Row 17 should also list Housing & Population Growth and Simulation Core; the registry needs no entry now.
