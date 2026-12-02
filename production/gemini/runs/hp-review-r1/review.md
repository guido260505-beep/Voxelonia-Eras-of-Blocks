Verdict: NEEDS REVISION
Blocking: 5   Recommended: 7

## Blocking

1. **Formulas — Examples (line 92): wrong food arithmetic for tick 600.**
   - Quoted: *"A Hut completed at tick 250 gives housing 8: the beat at tick 300 spends 20 food (food 30) and a sixth villager appears beside the Chief's Hut; the next beat at tick 600 gives the seventh if food reaches 20 again; the eighth is possible at tick 900; the ninth needs a second Hut."*
   - What is wrong: Starting from 50 food (a Hut costs 30 wood, 0 food), spending 20 food at tick 300 leaves **30 food**, which is already ≥ 20. The beat at tick 600 therefore gives the seventh villager immediately (leaving **10 food**), without needing food to "reach 20 again". It is the **eighth** villager at tick 900 that needs food to reach 20 again (at least 10 more food gathered).

2. **Formulas — Variables (line 88) vs Edge Cases (line 101) & AC 11 (line 171): contradictory `birth_timer` domain and overbroad Save/Load claim.**
   - Quoted (Variables, line 88): `` `birth_timer` | int | 1 to `birth_interval` | faction record (state) | Ticks until the next beat ``
   - Quoted (Edge Cases, line 101): *"a content update that lowers `birth_interval` below the saved timer is legal (the timer simply runs down; Save/Load never refuses a value-only change)."*
   - Quoted (AC 11, line 171): *"GIVEN a saved state with a birth timer above the current `birth_interval` (a content update), WHEN it is loaded, THEN it loads (value-only change) and the timer runs down; GIVEN a timer of 0 or less, or an unknown faction, THEN the load is refused (proposed Save/Load validation)."*
   - What is wrong: `Save/Load` Core Rule 7 step 7 validates every state integer against the domain defined by its owning state-slice schema and refuses any value outside that domain. Listing `birth_timer`'s range as `1 to birth_interval` directly contradicts Edge Cases and AC 11, which require values above `birth_interval` to be accepted on load. Change the schema range to `1 upward` (or `1 to 2,147,483,647`, with `1 to birth_interval_ticks` in normal play, matching `Construction`'s `progress` table). In addition, the blanket claim *"Save/Load never refuses a value-only change"* is false for `Save/Load` as a whole (`Save/Load` Core Rule 7 step 7 refuses a save if `carry_capacity` drops below a saved carried load, and `Construction` Core Rule 15 refuses footprint changes that push a building out of bounds or into an overlap); scope the statement to `birth_interval_ticks` (or to this field).

3. **Core Rule 3 (line 33) vs Interactions (line 68) & Voxel Rendering & Models Core Rule 12: missing `"entity created"` event / broken rendering contract.**
   - Quoted (Core Rule 3, line 33): *"When all hold: the food is **spent** (`spend`, all or nothing, Resources & Goods; the event 'goods spent' carries the reason `birth`), a new villager record is created (Rule 5) and the event **'villager born'** (faction, villager id, tile) is added to the events of the frame (Simulation Core, Core Rule 11)."*
   - Quoted (Interactions, line 68): *"Voxel Rendering & Models | out | A new villager appears at its spot (the creation event) | Voxel Rendering & Models"*
   - What is wrong: Approved `Voxel Rendering & Models` Core Rule 12 creates drawn models on `"entity created"` (*"An entity created gets its model (first drawn with `prev_pos = curr_pos`)"*), not on `"villager born"` (compare `Construction` Core Rule 5, which explicitly adds `"entity created"`). Core Rule 3 here emits `"villager born"` (and `"goods spent"` via `spend`) but never emits `"entity created"`, and AC 3 only checks `"villager born"`, while Interactions line 68 tells Voxel Rendering & Models to use *"the creation event"*. Either Core Rule 3 (and AC 3) must also emit `"entity created"`, or Interactions and Open Questions must explicitly propose an extension to `Voxel Rendering & Models` to create unit models from `"villager born"`.

4. **Core Rule 2 (line 31), Interactions (line 62), Formulas (lines 86, 88), Edge Cases (line 101), Dependencies (line 113), Tuning Knobs (line 126), AC 11 (line 171): wrong Content Database field name (`birth_interval` instead of `birth_interval_ticks`).**
   - Quoted (Dependencies, line 113): `` `housing`, `birth_interval`, `birth_food_cost` and the start setup (villager and population tuning). ``
   - What is wrong: `Content Database` Core Rule 2(e) defines the field in the villager and population tuning record as **`birth_interval_ticks`**, not `birth_interval`. The other Content Database fields (`housing`, `birth_food_cost`, `need_population`) are cited by their exact names; using `birth_interval` as a Content Database field name is a false claim about `design/gdd/content-database.md`.

5. **Interactions (line 65) & Dependencies (line 117): wrong owner of `is_walkable` (and omitted World & Map Generation).**
   - Quoted (Interactions, line 65): *"Pathfinding & Movement | in | `is_walkable`, the occupied tiles around the hut | Pathfinding & Movement"*
   - Quoted (Dependencies, line 117): *"Pathfinding & Movement | Soft | `is_walkable` and the occupied tiles."*
   - What is wrong: `Pathfinding & Movement` does not own `is_walkable` (or `in_bounds`); **World & Map Generation** owns `is_walkable(tile)` and `in_bounds(tile)` (`Simulation Core` Core Rule 12; `Pathfinding & Movement` Interactions line 87; `Construction` Interactions line 84). `Pathfinding & Movement` only defines tile occupancy and enterability on top of `World & Map Generation`'s `is_walkable`. Add `World & Map Generation` to Interactions and Dependencies as the owner of `in_bounds` and `is_walkable`, and keep `Pathfinding & Movement` for occupancy / non-blocking units.

## Recommended

1. **Interactions (line 60) & Open Questions (line 183): `"villager born"` is already in Simulation Core Core Rule 11.**
   - Quoted (Interactions, line 60): *"the events 'villager born' and 'birth skipped' (\*proposed addition\*)"*
   - `Simulation Core` Core Rule 11 already lists `"a villager born"`; only its exact payload `(faction, villager id, tile)` is proposed here, whereas `"birth skipped"` is a new proposed event. Distinguish the two as `Construction` Open Questions does for `"entity created"` and `"building completed"`.

2. **Interactions (line 61) & AC 8 (line 168): unused `"building completed"` event and stale `N` tag.**
   - Quoted (Interactions, line 61): *"The `built` flag of buildings (only built buildings house) and the event 'building completed'"*
   - Quoted (AC 8, line 168): *"A (the completion event is N)"*
   - Housing & Population Growth computes `housing(f)` directly from the `built` flag in state (Core Rule 1) and never reads the per-frame events buffer (nor should it, per `Simulation Core` Core Rule 11 and `Pathfinding & Movement` Core Rule 7). Moreover, `Construction` is already Approved and owns `"building completed"` in its Core Rule 8. Drop `"building completed"` from Interactions line 61 and mark AC 8 as plain `A`.

3. **Dependencies (lines 107–120) & Open Questions (line 184): missing `Save/Load` and `Voxel Rendering & Models` rows, and incomplete systems-index note.**
   - `Save/Load` (Interactions line 69, Edge Cases line 101, AC 11, Open Questions line 183) and `Voxel Rendering & Models` (Interactions line 68, Visual/Audio line 132, Open Questions line 183) are both omitted from `## Dependencies`.
   - Line 120 and Open Questions line 184 say row 12 of `design/gdd/systems-index.md` should add `Simulation Core` and `Villager Jobs`, omitting `Pathfinding & Movement` (already in the Dependencies table) and `World & Map Generation` (Blocking #5).

4. **Core Rule 1 (line 29) & Edge Cases (line 105): negative `free(f)` after a value-only content update.**
   - Quoted (Core Rule 1, line 29): *"(never negative in Milestone 1: no villager is removed and housing only grows)"*
   - If a value-only content update lowers a building's `housing` below the current population (similar to the `birth_interval_ticks` update in Edge Cases line 101), `free(f) = housing(f) - population(f)` can become negative in Milestone 1. Edge Cases line 105 already handles `population > housing` safely (no birth, nobody removed), so softening Core Rule 1's parenthetical avoids a minor tension.

5. **Core Rule 4 (line 35): specify *"live resource node"*.**
   - `Pathfinding & Movement` Core Rule 2 and `Construction` Core Rule 4(e) specify a **live** resource node. Because depleted nodes are removed at the end of the tick after all systems (including `population`) have run (`Simulation Core` Edge Cases; `Resources & Goods` Core Rule 4), writing *"a building or a live resource node"* aligns with sibling GDDs and clarifies same-tick depletion behavior.

6. **AC 11 (line 171): clarify *"or an unknown faction"* and state the integer upper bound.**
   - Since `birth_timer` is a field inside each faction record in `state.factions` (Core Rule 2), clarify what *"an unknown faction"* tests here (e.g., a villager or building referencing a faction id absent from `state.factions`), and note the upper integer ceiling (`2,147,483,647`) if `Save/Load` enforces it on `birth_timer`.

7. **Core Rule 3 (line 33), Core Rule 5 (line 37) & Open Questions (line 184): minor citation and registry polish.**
   - Core Rule 3 cites `Resources & Goods, Core Rule 7` for `can_afford`, which is defined in `Resources & Goods` Formulas and Core Rule 10 (Core Rule 7 covers command pre-check/apply rejections).
   - Core Rule 5 cites `Simulation Core, Core Rule 1; ids only grow`; `next entity id` is in Core Rule 1 while *"ids only grow"* is in Core Rule 6 (and Edge Cases).
   - Open Questions line 184 notes `tick_hz` for `design/registry/entities.yaml` `referenced_by`; `tile_centre` (used in Core Rule 5) is also in `design/registry/entities.yaml` and can be listed there too.

## Checked and correct

1. **Completeness (standard workflow, lean mode):** all 6 required sections (`Overview`, `Detailed Design`, `Formulas`, `Edge Cases`, `Dependencies`, `Acceptance Criteria`) plus all advisory/optional sections (`Summary`, `Player Fantasy`, `Tuning Knobs`, `Visual/Audio Requirements`, `Game Feel`, `UI Requirements`, `Cross-References`, `Open Questions`) are present and populated.
2. **Core numeric checks (recomputed via `scratch/verify.py`):**
   - Housing progression: Chief's Hut alone = 5; +1 to +4 Huts (+3 each) = 8, 11, 14, 17 (matches `Content Database` Milestone 1 data set and balance reasoning).
   - Beat schedule and tick numbering: starting at tick 0 with `birth_timer = 300`, decrementing in `population` slot each tick produces beats at ticks 300, 600, 900, 1200, 1500, 1800, 2100, 2400, 2700, 3000 (no off-by-one error).
   - Stone Age growth minimum: 5 → 15 villagers requires 10 births, 3,000 ticks = 300 s = 5 minutes at `tick_hz = 10`, 200 food (`10 × 20`), and at least 15 housing places (Chief's Hut 5 + four Huts 12 = 17).
   - 5×5 Chief's Hut orthogonal ring (anchor `(62, 62)` for centre `(64, 64)`): 20 orthogonal tiles, deterministic ascending `(z, x)` order from `(62, 61)` to `(66, 67)`.
   - Boundary cases: `birth_food_cost = 0` is legal in `Content Database` and always affordable in `Resources & Goods`; a saved `birth_timer = 300` loaded after `birth_interval_ticks` drops to 100 fires after 300 ticks and resets to 100.
3. **Simulation Core alignment:** `population` is the last system slot in Core Rule 3 (after `construction` and `workplaces`, including with `Villager Jobs`'s proposed `jobs` slot); `Created` state builds the player's faction, Chief's Hut and 5 villagers at tick 0; `tile_centre` and `prev_pos = curr_pos` match Formulas and Core Rule 10; faction symmetry matches Core Rule 8 and AC 8; command application step (b) runs before system slots (Edge Cases line 103).
4. **Content Database alignment:** `housing` (Chief's Hut 5, Hut 3, Stockpile 0, Gatherers' Camp 0), `birth_food_cost` 20, interval 300 ticks, start setup (5 villagers, 50 food, 50 wood, 0 stone), and Stone Age `need_population` 15 match `Content Database` (aside from the `birth_interval` vs `birth_interval_ticks` field name in Blocking #4).
5. **Resources & Goods alignment:** `spend` is all-or-nothing, `goods spent` carries reason `birth` (Core Rule 11), births are paid in the `population` slot (Core Rule 12), food is spent only by births and building costs in Milestone 1 (Core Rule 6), and AC 4 matches `Resources & Goods` AC 12 (19 vs 20 food).
6. **Construction alignment:** only `built` buildings count for housing (Core Rule 8), `construction` runs before `population` so a Hut completed in tick T counts at tick T's beat, Chief's Hut starts `built` (Core Rule 11), and `Construction` Dependencies lists Housing & Population Growth as a downstream reader of `built`.
7. **Villager Jobs alignment:** a newborn starts with job `idle` (Core Rule 1) and does nothing until ordered (Core Rule 7); `Villager Jobs` Interactions line 104 matches.
8. **Pathfinding & Movement alignment:** units never occupy tiles or block each other (Core Rule 2), so multiple births on the same ring tile are valid and units can move off when ordered.
9. **Storage & Stockpiles alignment:** spending food on a birth frees storage room immediately (`Storage & Stockpiles` Core Rule 7 and Interactions line 70); a full food store does not block a birth.
10. **Prototype files (`src/sim/systems/population.ts`, `src/content/villager.ts`):** `BIRTH.intervalTicks = 300`, `BIRTH.foodCost = 20`, `START.villagers = 5`, `START.stock.food = 50`, timer resets whether or not a birth happens, newborn starts idle with empty path and no load. (Note: the prototype checks food before housing silently, whereas Core Rule 3 deliberately checks housing before food for clearer player hints.)
11. **Entity Registry (`design/registry/entities.yaml`):** `tick_hz = 10` (300 ticks = 30 s, 3,000 ticks = 300 s) and `tile_centre` have no value conflicts.
12. **Dependency Graph on disk:** all declared upstream GDDs exist in `design/gdd/` (`construction.md`, `resources-goods.md`, `content-database.md`, `storage-stockpiles.md`, `simulation-core.md`, `villager-jobs.md`, `pathfinding-movement.md`, plus `save-load.md`, `voxel-rendering-models.md`, and `world-map-generation.md`); `Era Progression` and `HUD & Era Panel` are correctly marked as not yet designed.
