Verdict: NEEDS REVISION
Blocking: 3   Recommended: 9

## Blocking

1. **False claim about Content Database's Stone Age requirements (`350` vs `200`), breaking the balance reasoning and AC 6** — *Overview (line 17), Detailed Design Core Rule 12 (line 51), Formulas Examples (line 99), Tuning Knobs (line 134), Cross-References (line 155), Acceptance Criteria AC 6 (line 173), Open Questions (line 187).*
   - Quoted text: *"The Stone Age needs 350 wood and 350 food to be left (Content Database), more than the Chief's Hut alone can hold, so the first thing the player must build to progress is a Stockpile"* (Overview); *"the largest Stone Age requirement is 350 (wood and food), more than the 200 of the Chief's Hut alone, so one Stockpile (a total of 400) is needed to leave the Stone Age"* (Core Rule 12); *"the Stone Age requirements 350 wood, 120 stone, 350 food"* (Cross-References); *"GIVEN the Stone Age requirement of 350 wood, WHEN the capacity of a faction with only the Hut is read, THEN it is below the requirement; with the Hut and one Stockpile it is at least the requirement"* (AC 6).
   - What is wrong and why: In `design/gdd/content-database.md` (Formulas, lines 98 and 130), the actual Stone Age exit requirements (`need_stock`) are **200 food, 200 wood, 100 stone** (plus 15 villagers and 2 Gatherers' Camps). The numbers `350 wood, 120 stone, 350 food` in `content-database.md` (lines 135–141) are the **net totals to gather** over the entire Stone Age (gross totals of 400 wood, 120 stone, 400 food covering 4 huts, 2 camps, 10 births, and the held stock, minus the 50 wood and 50 food start stock). Because the Chief's Hut alone has `store_capacity = 200`, a faction with only the Chief's Hut already satisfies `200 >= 200` wood, `200 >= 200` food, and `200 >= 100` stone without building any Stockpile. This contradicts `content-database.md` and causes AC 6 to fail against the Milestone 1 starting data. Either lower the Chief's Hut's `store_capacity` below 200 (design decision for the owner) or update the balance reasoning, examples, Tuning Knobs, Cross-References, and AC 6 to reflect the real 200/100/200 `need_stock` thresholds.

2. **Division by zero in `stack_level` and `fill_percent` when `capacity = 0`** — *Detailed Design Core Rule 10 (line 47), Formulas (line 81), Variables table (line 88), Edge Cases (lines 107, 111).*
   - Quoted text: *"Stack level: `stack_level = 0` if `stock = 0`, else `min(STACK_LEVELS, max(1, (stock × STACK_LEVELS + capacity − 1) // capacity))` ... Fill percent for the HUD: `stock × 100 // capacity`."* (Formulas, line 81); *"`capacity(f, k)` | int | 0 upward"* (Variables, line 88); *"If there is no built store: no deposit is possible (`capacity` 0)"* (Edge Cases, line 107); *"If the capacity is 0 for a faction while its stock is not: the same as above; the HUD shows 'stock / 0'"* (Edge Cases, line 111).
   - What is wrong and why: `capacity = 0` is an explicitly allowed and documented boundary case (no built store). When `capacity = 0`, `stock × 100 // capacity` divides by zero for **every** stock value (including `stock = 0`), and `stack_level` divides by zero whenever `stock > 0`. Both formulas cannot be implemented as written without an explicit `capacity = 0` branch (for example, `fill_percent = 0` when `stock = 0` and `100` when `stock > 0`, and `stack_level = 0` or no stack drawn when `stores_of(faction)` is empty / `capacity = 0`).

3. **Unmarked false claim about approved `Gathering & Carrying` (Core Rules 7 and 10) and internal contradiction on partial deposits** — *Overview (line 19), Detailed Design Core Rule 5 (line 37), Edge Cases (line 103), Interactions (line 62), Dependencies (line 121), Cross-References (line 156), AC 2 (line 169), Open Questions (lines 184–193).*
   - Quoted text: *"When a deposit puts down less than the whole load (the remainder stays on the carrier) or is refused, Gathering & Carrying ends the job with `no store` (Gathering & Carrying, Core Rule 10: a deposit that cannot be completed)"* (Core Rule 5, line 37); *"A deposit that cannot complete ends the job with `no store`"* (Cross-References, line 156); *"If nothing fits, the villager keeps its load and the job ends because there is no room (Gathering & Carrying, Core Rule 10)"* (Overview, line 19); *"If a deposit would exceed the capacity: it puts down what fits and the carrier keeps the rest (Core Rule 4); if nothing fits it is refused, the job ends with `no store`, the villager is idle with its load and the event 'storage full' is added (Core Rules 5 and 6)"* (Edge Cases, line 103).
   - What is wrong and why:
     - (a) **False claim about an approved sibling GDD:** Approved `design/gdd/gathering-carrying.md` Core Rule 10 (line 92) and Core Rule 7 phase 4(b) (`finishing`, line 76) state that `deposit` moves the carrier's whole load into the stock and fails **only** at the integer ceiling `2,147,483,647`. Neither Gathering & Carrying nor `villager-jobs.md` Core Rule 5 (line 49, defining `no store`) currently has a partial-deposit or capacity-refusal rule, nor does this GDD specify what Gathering & Carrying's phase 4 (`finishing`) does on a partial/refused deposit (ending with `no store` instead of `target gone`). Unlike `Resources & Goods` Core Rule 13, this change to `Gathering & Carrying` (and `Villager Jobs`'s `no store` definition) is cited as existing fact rather than marked as a **proposed revision** in Core Rule 5, Interactions, Dependencies, AC 2–4, and Open Questions.
     - (b) **Internal contradiction:** Overview (line 19) and Edge Cases (line 103) state that the job ends with `no store` (and `"storage full"` is added) *"if nothing fits"*, whereas Core Rule 5 (line 37), Core Rule 6 (line 39), and AC 2 (line 169) state that a **partial** deposit (`0 < put_down < load`) also ends the job with `no store` and adds `"storage full"`. Reconcile Overview and Edge Cases with Core Rules 5–6 and AC 2.

## Recommended

1. **`stock(f, k)` range in the Variables table contradicts over-capacity rules** — *Formulas, Variables table (line 90) vs Core Rule 9 (line 45), Edge Cases (lines 110–111), AC 10 (line 177).*
   - The Variables table lists `stock(f, k)` as `0 to capacity`, while Core Rule 9, Edge Cases lines 110–111, and AC 10 explicitly allow `stock > capacity` (e.g. if a store is removed). Change the range to `0 upward` (noting `0 to capacity` in normal Milestone 1 play, up to the `2,147,483,647` ceiling of Resources & Goods).

2. **Clarify `goods deposited` event behaviour on partial and refused deposits** — *Detailed Design Core Rules 4 and 6 (lines 35, 39).*
   - `resources-goods.md` Core Rule 11 emits `goods deposited (faction, kind, amount)`. State explicitly that a partial deposit (`put_down > 0`) emits `goods deposited` with `amount = put_down` (not `load`), and a refused deposit (`put_down = 0`) emits no `goods deposited` event.

3. **Clarify `"storage full"` event deduplication and AC coverage** — *Detailed Design Core Rule 6 (line 39), AC 2 and AC 3 (lines 169–170).*
   - Core Rule 6 triggers `"storage full"` when a deposit is refused or partial **or** when a stock reaches its capacity exactly. When a partial deposit also brings stock to `capacity` (as in AC 2: `198 + 2 = 200`), state that only one `"storage full"` event is emitted per deposit. Also add `"storage full"` assertions to AC 3 (refused deposit at 200/200) and cover an exact-fit deposit (e.g. `195 + 5 = 200`, where `"storage full"` fires without ending the job).

4. **Dependencies table omits `Simulation Core`, `Save/Load`, and `Villager Jobs`; Open Questions omits the proposed `Save/Load` validation** — *Dependencies (lines 115–128), Interactions (lines 70–71), Open Questions (lines 184–193).*
   - `Simulation Core` (event `"storage full"`, faction symmetry), `Save/Load` (proposed load validation of `stock <= capacity`), and `Villager Jobs` (`end_job("no store")` and `"villager idle"`) are used in Core Rules, Interactions, and ACs but missing from the Dependencies table. Add them there, and add the proposed Save/Load validation (Core Rule 7 step 7 of `save-load.md`) to Open Questions.

5. **Save/Load interaction with `content_version` changes that lower `store_capacity`** — *Edge Cases (line 112), AC 9 (line 176).*
   - `content-database.md` Core Rule 9 and `save-load.md` Core Rule 7 step 4 allow a save from a different `content_version` to load with a warning when only numeric values changed and all ids still exist. If a content update lowers `store_capacity` below a saved stock, AC 9's refusal would reject that save. Clarify in Open Questions whether Milestone 1 refuses such saves anyway or lets them enter Core Rule 9's over-capacity state.

6. **Incomplete claim that "the rest of Resources & Goods is unchanged"** — *Open Questions (line 186).*
   - Quoted text: *"This document proposes that `deposit` puts down `min(load, free_space)` and that Core Rule 13 (no capacity in Milestone 1) is replaced by the capacity of this document; the rest of that GDD is unchanged"*.
   - In `resources-goods.md`, States and Transitions (lines 45–46: `Full`/`Loading` always transition to `Empty` on `deposit`) and AC 23 (*"the carrier is empty"*) also assume full deposits. Note those minor follow-ups in the proposed revision of `resources-goods.md`.

7. **State explicitly that this system has no tick slot of its own** — *Detailed Design Core Rules (lines 27–52).*
   - `simulation-core.md` Core Rule 3 asks every gameplay GDD to state its slot in the tick order. Add a short sentence (matching `resources-goods.md` Core Rule 12) stating that Storage & Stockpiles has no slot of its own and runs only through read-only queries and the `deposit` call inside the `gathering` slot.

8. **Align Core Rule 2 ("Next to a store") with Edge Case line 113 and Pathfinding Core Rule 5** — *Detailed Design Core Rule 2 (line 31), Edge Cases (line 113).*
   - Core Rule 2 says *"an orthogonal neighbour of a tile of the store's footprint ... The deposit is allowed from any such tile"*, while Edge Case line 113 adds *"only the tiles inside the map and free count as 'next to'"* (matching `pathfinding-movement.md` Core Rules 2 and 5: inside the map, walkable, unoccupied). Add *"inside the map, walkable and unoccupied"* to Core Rule 2 so the rule and edge case match exactly.

9. **Mark AC 4 as provisional (`N`) and note `fill_percent` behaviour above capacity** — *Formulas (line 81), AC 4 (line 171).*
   - AC 4 tests partial deposit sharing (`5` and `1` into `6` free space), which depends on the proposed `deposit` revision just like AC 2 and AC 3; tag it `A (the deposit revision is N)` for consistency. Also note whether `fill_percent` (`stock × 100 // capacity`) is intended to exceed 100% or clamp to 100% when `stock > capacity > 0`.

## Checked and correct

1. **Completeness (lean mode, `standard` workflow)**: All 6 required sections (`Overview`, `Detailed Design`, `Formulas`, `Edge Cases`, `Dependencies`, `Acceptance Criteria`) plus all advisory and optional sections (`Summary`, `Player Fantasy`, `Tuning Knobs`, `Visual/Audio Requirements`, `Game Feel`, `UI Requirements`, `Cross-References`, `Open Questions`) are present and populated.
2. **Proposed revision of `Resources & Goods` Core Rules 4 and 13**: Clearly marked as a proposed revision in Core Rule 4, Interactions, Dependencies, Cross-References, AC 2–3, and Open Questions — not presented as a false claim about `resources-goods.md`.
3. **Capacity arithmetic**: Chief's Hut `200`, Hut + 1 Stockpile `400`, Hut + 2 Stockpiles `600` — verified.
4. **Deposit & shared-room arithmetic**:
   - Capacity 200, stock 198, load 5 → `free_space = 2`, `put_down = 2`, stock `200`, carrier keeps `3` — verified.
   - Capacity 200, stock 194, two carriers with 5 each in id order → first puts down `5` (stock `199`, load `0`), second puts down `1` (stock `200`, load `4`) — verified.
5. **Stack level and fill percent arithmetic (for `capacity = 200`, `STACK_LEVELS = 8`)**:
   - `stock = 0` → level `0`
   - `stock = 1` → `ceil(8/200) = 1`
   - `stock = 25` → `ceil(200/200) = 1`
   - `stock = 26` → `ceil(208/200) = 2`
   - `stock = 42` → `ceil(336/200) = ceil(1.68) = 2`, fill `42 * 100 // 200 = 21%`
   - `stock = 200` → `ceil(1600/200) = 8`, fill `100%`
   - All recomputed and verified with `production/gemini/runs/ss-review-r1/scratch/verify.py`.
6. **Content Database building fields and values**: `is_store` exists in table (c); Chief's Hut (5×5, store) and Stockpile (2×2, 20 wood, 80 build ticks = 8 s at `tick_hz = 10`, store) match `content-database.md` lines 24, 123, 125; `store_capacity` is properly marked as a proposed field.
7. **Voxel Rendering & Models and Resources & Goods stack ownership**: Drawing the faction stock as one stack at the first built store in id order matches `resources-goods.md` Core Rule 9 and Open Questions, and `voxel-rendering-models.md` Core Rule 2 and Interactions; the stack-level contract with Voxel Rendering is properly marked as proposed.
8. **Simulation Core alignment**: Faction symmetry (Core Rule 11) matches `simulation-core.md` Core Rule 8; `"storage full"` is properly marked as a proposed addition to `simulation-core.md` Core Rule 11; adding no simulation state preserves determinism (AC 12).
9. **Game concept and systems index alignment**: "a full stockpile" bottleneck matches `design/gdd/game-concept.md` line 69; Pillars 2 and 3 match; `systems-index.md` row 11 dependencies (`Resources & Goods, Content Database`) match what Dependencies line 127 reports; no conflict with `design/registry/entities.yaml` (`tick_hz = 10` matches 80 build ticks = 8 s).
