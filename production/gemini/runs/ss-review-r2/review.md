Verdict: NEEDS REVISION
Blocking: 1   Recommended: 3

## Blocking

1. **Core Rule 5 (line 37), Edge Cases (line 116), and Acceptance Criterion 4 (line 190) — exact-fit deposit contradicts Gathering & Carrying phase 4 (`finishing`) and depleted-node phase 3.**
   - Quoted text:
     - Core Rule 5: *"An exact-fit deposit (`put_down = load`, bringing the stock to capacity with no remainder) completes the deposit and does **not** end the job."*
     - Edge Cases: *"If a deposit fits exactly and brings the stock to capacity, `"storage full"` is added once and the job does **not** end."*
     - AC 4: *"GIVEN capacity 150 and stock 145, WHEN a carrier with 5 wood deposits, THEN `put_down` is 5, the stock is 150, the carrier is empty (`load = 0`), `goods deposited` is emitted with `amount = 5`, the event `"storage full"` is added once, and the gather job does **not** end."*
   - What is wrong and why: Core Rule 5 explicitly brings Gathering & Carrying phase 4 (`finishing`) into scope two sentences earlier (*"including from phase 4 (`finishing`), where a partial or refused deposit ends with `no store` instead of `target gone`"*), and then states unconditionally that an exact-fit deposit *"does **not** end the job."* In approved `design/gdd/gathering-carrying.md` Core Rule 7 phase 4(b) (line 76), a completed deposit in phase 4 **always** ends the job with `target gone` (with no new search). Likewise, in Core Rule 10 (line 92), a completed deposit in phase 3 transitions immediately to phase 0 in the same tick and calls `end_job("target gone")` if the target node is depleted and no replacement is in range. Saying unconditionally that the job does not end contradicts Gathering & Carrying for phase 4 (and depleted-node phase 3), and leaves AC 4 ambiguous because AC 4 does not specify a phase-3 carrier with a live target node.
   - How to fix: State in Core Rule 5 and Edge Cases that an exact-fit deposit (`put_down = load`) completes normally and does **not** end the job with `no store` (phase 3 continues to phase 0 as usual, while phase 4 `finishing` still ends with `target gone`), and in AC 4 specify a phase-3 carrier with a live target node.

## Recommended

1. **Edge Cases (line 117) — inaccurate Open Questions citation.**
   - Quoted text: *"no automatic restart in Milestone 1; Gathering & Carrying and Villager Jobs, Open Questions there"*
   - What is wrong and why: Only `design/gdd/villager-jobs.md` Open Questions (line 251, *"Automatic jobs for idle villagers"*) discusses automatic restarting of idle villagers; `design/gdd/gathering-carrying.md` Open Questions has no such entry. Open Questions line 212 here already cites Villager Jobs alone.

2. **Core Rule 4 / Formulas (lines 35, 80–82) and Open Questions (line 209) — interaction with the `2,147,483,647` stock ceiling and proposed `store_capacity` load validation.**
   - Quoted text: `capacity(f, k) = Σ_{s in built stores of f} store_capacity(s)` and `free_space(f, k) = max(0, capacity(f, k) − stock(f, k))`.
   - What is wrong and why: Unreachable with Milestone 1 defaults on a 128×128 map, but if modded data sets a large `store_capacity`, the sum of built stores could exceed Resources & Goods' `2,147,483,647` integer ceiling (Resources & Goods Edge Cases line 146). Clarifying that `free_space` (or `deposit`) remains bounded by `2,147,483,647 − stock` and noting the proposed Content Database load validation for `store_capacity` (whole integer `0` to `2,147,483,647`, and whether `is_store = true` requires `store_capacity >= 1`) would remove any ambiguity when Content Database adopts the field.

3. **Open Questions (line 215) — Simulation Core Dependencies row and registry `referenced_by`.**
   - `design/gdd/simulation-core.md` Dependencies (line 197) still lists `Storage` among *"ordered systems that change their slice of state"*, whereas Core Rule 13 here declares no tick slot and no state; adding a follow-up note in Open Questions will keep Simulation Core aligned at its next revision. In addition, Game Feel (line 160) converts 80 build ticks to 8 seconds using `tick_hz = 10`, so appending `design/gdd/storage-stockpiles.md` to `referenced_by` of `tick_hz` in `design/registry/entities.yaml` would keep the registry complete.

## Checked and correct

1. **Completeness (standard workflow, lean mode):** All 6 required sections (Overview, Detailed Design, Formulas, Edge Cases, Dependencies, Acceptance Criteria) plus all advisory/optional sections (Summary, Player Fantasy, Tuning Knobs, Visual/Audio Requirements, Game Feel, UI Requirements, Cross-References, Open Questions) are present and populated.
2. **Proposed-revision framing for Resources & Goods capacity:** Core Rule 4 (line 35), Interactions (line 63), Dependencies (line 132), Cross-References (line 170), ACs 2–4 (type `N`), and Open Questions (line 207) clearly state that adding store capacity and partial/refused deposits is a **proposed revision** of approved `design/gdd/resources-goods.md` (Core Rules 4 and 13, States and Transitions, AC 23), not a claim about what Resources & Goods currently specifies.
3. **All formulas and numeric fixtures (recomputed via `production/gemini/runs/ss-review-r2/scratch/verify.py`):**
   - Capacities: Chief's Hut `150`, Hut + 1 Stockpile `250`, Hut + 2 Stockpiles `350`.
   - Partial deposit (`stock = 148, cap = 150, load = 5`): `free_space = 2, put_down = 2, new_stock = 150, remainder = 3`.
   - Exact-fit deposit (`stock = 145, cap = 150, load = 5`): `free_space = 5, put_down = 5, new_stock = 150, remainder = 0`.
   - Refused deposit (`stock = 150, cap = 150, load = 5`) and over-capacity (`stock = 200, cap = 150, load = 5`): `free_space = 0, put_down = 0`, stock unchanged.
   - Shared-room deposit (`stock = 144, cap = 150`, two carriers of 5 in id order): first puts down `5` (`stock = 149, load = 0`), second puts down `1` (`stock = 150, load = 4`).
   - `stack_level` integer ceiling formula `(stock * 8 + capacity - 1) // capacity` clamped to `[1, 8]` matches `ceil(stock * 8 / capacity)` for all `stock` in `1..300` and `capacity` in `1..300`; for `capacity = 150`, stocks `0, 1, 18, 19, 20, 42, 150` give levels `0, 1, 1, 2, 2, 3, 8`, and `fill_percent(42, 150) = 28 %`, `fill_percent(150, 150) = 100 %`.
   - `capacity = 0` guard: `stack_level = 0` for `stock = 0` and `stock = 42`; `fill_percent = 0 %` for `stock = 0` and `100 %` for `stock = 42`, with no division by zero.
4. **Content Database claims:** Chief's Hut (`5×5`, store) and Stockpile (`2×2`, `20` wood, `80` build ticks = `8` s at `10` Hz, store) match `design/gdd/content-database.md` Formulas (lines 123, 125). Stone Age `need_stock` (`200` wood, `200` food, `100` stone, plus `15` villagers and `2` Gatherers' Camps) matches Content Database (lines 98, 130), and Cross-References (line 171) correctly distinguishes those thresholds from the `350 / 120 / 350` net gather totals (lines 139–141). Hut alone (`150`) is below `200` wood/food while fitting `100` stone; Hut + 1 Stockpile (`250`) satisfies all three. `store_capacity` is properly marked as a proposed addition.
5. **Resources & Goods claims:** Core Rules 2(c), 4, 5, 8, 9, 11, 13, conservation formula, and Open Questions are all accurately cited.
6. **Gathering & Carrying claims (aside from Blocking #1 and Recommended #1):** Ascending id order in the gathering slot (Core Rule 1), `no store` vs `target gone` in current Core Rules 7 and 10 (properly marked as proposed revisions), and same-tick deposit timing all match `design/gdd/gathering-carrying.md`.
7. **Pathfinding & Movement claims:** Core Rule 2 ("next to a store": orthogonal neighbours of the footprint inside the map, walkable and unoccupied) matches `design/gdd/pathfinding-movement.md` Core Rules 2 and 5.
8. **Villager Jobs claims:** `end_job("no store")` and `"villager idle"` match `design/gdd/villager-jobs.md` Core Rule 5, and extending `no store` to cover storage full is properly marked as a proposed revision.
9. **Save/Load claims:** No state saved here, capacity derived from loaded buildings, content-version warning behaviour (Core Rule 7 step 4), and stock validation `0` to `2,147,483,647` without refusing over-capacity stocks (Core Rule 7 step 7) match `design/gdd/save-load.md`.
10. **Voxel Rendering & Models, Simulation Core, Game Concept, Systems Index, and Registry:** Stack-at-first-built-store contract matches `design/gdd/voxel-rendering-models.md` Core Rule 2; `"storage full"` event is properly marked as a proposed addition to `design/gdd/simulation-core.md` Core Rule 11; faction symmetry (Core Rule 8) and no tick slot (Core Rule 3) match; "a full stockpile" bottleneck matches `design/gdd/game-concept.md` (line 69); Systems Index row 11 matches `design/gdd/systems-index.md` (line 42); no value conflicts with `design/registry/entities.yaml`.
