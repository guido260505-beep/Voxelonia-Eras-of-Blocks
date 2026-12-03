Verdict: NEEDS REVISION
Blocking: 4   Recommended: 6

## Blocking

1. **False peak-free radius bound in Proof (viii), Core Rule 12, and Acceptance Criterion 32 (wrong math and unguaranteed invariant).**
   - *Detailed Design, Core Rule 12*: `"With the zones plains, light forest and desert no peak tile can occur within 65 tiles of the start (Formulas, item viii), so inside the start area only water can cut the ground, and check C4 rejects any site where it does."`
   - *Formulas, Step limiter, Proof item (viii)*: `"With valley_cap 31 a peak (72) needs L ≥ 14, so no peak tile is within Chebyshev R_V + 13 = 65 of the start (beyond START_AREA_RADIUS 64); with 47 a peak needs L ≥ 9."`
   - *Acceptance Criteria, AC 32*: `"and for plains, light forest and desert no tile within Chebyshev 65 of the start is a peak tile."`
   - **Why it is wrong:** `L(t) = max(0, |tx − sx| − R_V) + max(0, |tz − sz| − R_V)` is the L1 distance to the valley square, not the Chebyshev excess. In the four corner quadrants (where both `|tx − sx| > R_V` and `|tz − sz| > R_V`), the two terms add up: at Chebyshev distance `d > R_V`, a corner tile `(sx ± d, sz ± d)` has `L = 2 × (d − R_V)`. With `R_V = 52` and `valley_cap = 31`:
     - At Chebyshev `59` (e.g. `(sx + 59, sz + 59)`, inside `START_AREA_RADIUS = 64`), `L = 7 + 7 = 14` and `valley_cap + 3 × L = 31 + 42 = 73 ≥ 72` (peak band).
     - At Chebyshev `64` (start-area corner `(sx + 64, sz + 64)`), `L = 12 + 12 = 24` and `valley_cap + 3 × L = 103` (so `T` and `H` can reach `HEIGHT_MAX = 96`).
     - Therefore `L ≤ 13` only guarantees no peak within Chebyshev `R_V + 6 = 58`, not `R_V + 13 = 65`. Peaks can occur in the corners of the start area (Chebyshev 59–64) for plains, light forest and desert, so Core Rule 12's claim that only water can cut the start area is false and AC 32 tests an invariant that is not guaranteed. (Check C4 still enforces start-area reachability on the final terrain, including around any corner peaks; the bound in Proof (viii), Core Rule 12, and AC 32 must be corrected to `L ≤ 13` / Chebyshev `≤ R_V + 6 = 58`, or the valley/start-area radii changed.)

2. **Wrong distance metric and height bound in Proof (F3) ("A ford crosses").**
   - *Formulas, Rivers, Facts used by the proofs, (F3)*: `"every tile of the 7 × 7 square around it is shallow or land (DEEP_RADIUS + 1 ≤ FORD_HALF_LENGTH and the ford rule), and their heights are at most 7 + 3 × 3 = 16 (step limiter), below any peak; so the square is walkable and four-connected and joins the two sides."`
   - **Why it is wrong:**
     - The step limiter bounds height by L1 (side-step) distance, not Chebyshev distance. A corner of the 7 × 7 square around ford centre `c` is at L1 distance `2 × 3 = 6` from `c`, not `3`, so the step-limiter bound from `H(c) = 7` is `7 + 3 × 6 = 25`, not `7 + 3 × 3 = 16`.
     - Furthermore, `FORD_HALF_LENGTH` is a knob up to `6` and `SHALLOW_BAND` can be `1`. With `DEEP_RADIUS = 1`, `SHALLOW_BAND = 1`, and `FORD_HALF_LENGTH = 6`, the corner `(cx + 6, cz + 6)` is land at L1 distance `8` from the nearest shallow tile `(cx + 2, cz + 2)` (and L1 distance `12` from `c`), so its height can reach `7 + 3 × 8 = 31` (exceeding `16`), while the general bound from `H(c) = 7` is `7 + 6 × FORD_HALF_LENGTH ≤ 43` (still below the peak band). (With the default `DEEP_RADIUS = 1, SHALLOW_BAND = 2, FORD_HALF_LENGTH = 3`, every tile in the 7 × 7 square actually has `ld ≤ 3` and is shallow water of height 7.)

3. **Missing load-validation refusals in Edge Cases that allow division by zero or break Proofs (iv), (vi), (vii) and AC 8.**
   - *Edge Cases (line 263)*: `"If the parameters are invalid at load: refused with a message naming the parameter: ... a zone with pad_level_max above its valley_cap or valley_cap above 47 ... INLAND_RAMP above 30 ..."`
   - **Why it is wrong:** Several invariants proved in Formulas and checked by AC 8 rely on parameter bounds that are absent from the Edge Cases load-refusal list:
     - `valley_cap < 31` is not refused. When `Z.valley_mountains` is false (plains, light forest, desert), `T = base` (Formulas, line 161) is not clamped to `Z.valley_cap` and can reach `31`, breaking Proof (vii) (`T ≤ valley_cap` inside the valley square) and Proof (viii).
     - `pad_level_max < LAND_MIN + 1` (i.e. `< 10`) is not refused (Tuning Knobs lists safe range `10 to valley_cap`, and AC 8 asserts `pad_level` is `at least 10`). If `pad_level_max < 9`, `pad_level = min(Z.pad_level_max, max(10, T_v(s)))` drops below `LAND_MIN`, breaking Proof (iv) (`H ≥ 9` on land) and allowing `m = 0` (water on the flat pad).
     - Zero or non-positive divisors used directly in Formulas are not refused in Edge Cases: `RIVER_P ≤ 0`, `MOUNT_P ≤ 0`, `FORD_CELL ≤ 0`, `INLAND_RAMP ≤ 0` (only `above 30` is checked), and `PAD_BLEND_END ≤ PAD_FLAT_RADIUS` (divisor `PAD_BLEND_END − PAD_FLAT_RADIUS` in Start pad, line 180). `CHUNKS_PER_TICK < 1` is also unrefused and would halt chunk generation permanently.

4. **Internal contradiction on the largest halo (Core Rule 5 vs Formulas).**
   - *Detailed Design, Core Rule 5*: `"The largest halo is the step limiter's, HALO = (HEIGHT_MAX − 2) // 3 tiles (31 with the default HEIGHT_MAX 96), on top of the halos of the water and noise layers"`
   - *Formulas, Rivers*: `"Halo of the kind: the ford cells that meet the square of radius FORD_HALF_LENGTH around t, plus one tile for their line tiles (at most FORD_CELL + FORD_HALF_LENGTH + 1 = 36 tiles)."`
   - *Formulas, Water distance*: `"WD_CAP = 32 (fixed constant) ... Halo 32."`
   - **Why it is wrong:** With the defaults (`HEIGHT_MAX = 96`, `WD_CAP = 32`, `FORD_CELL = 32`, `FORD_HALF_LENGTH = 3`), the step limiter's halo (`31`) is smaller than both the water-distance halo (`32`) and the river/kind halo (`36`, exact worst case `35`).

## Recommended

1. **Acceptance Criterion 28 fixture size does not test `HALO = 42` without clipping.** AC 28 uses a `96 × 96` fixture for both `HALO = 31` (`HEIGHT_MAX = 96`) and `HALO = 42` (`HEIGHT_MAX = 128`). For an inner `32 × 32` block `[32..63]`, growing by `42` tiles clips to `[0..95]` (the entire `96 × 96` fixture), making the windowed pass identical to the whole-fixture pass. Use a fixture of at least `116 × 116` (e.g. `128 × 128`) for the `HEIGHT_MAX = 128` case.
2. **Core Rule 18 vs States and Transitions (2 vs 3 chunk states).** Core Rule 18 opens with `"A chunk is either ungenerated or generated"`, while States and Transitions lists three states (`Ungenerated`, `Queued`, `Generated`). Align Core Rule 18's opening sentence to name all three states.
3. **Acceptance Criterion 34 stale wording ("stored climate values").** AC 34 says `"the stored climate values"`, whereas Overview and Core Rule 17 state that terrain/climate is never stored, only recomputed and cached per chunk. Reword to `"the climate query values"`.
4. **Acceptance Criteria 10 and 11 omit the zone.** ACs 10 and 11 run over `"seeds 0, 4,294,967,295 and 1 to 200 and each difficulty"` without naming whether to use each difficulty's preset zone or all four zones (unlike AC 1 and AC 43). State the zone(s) explicitly.
5. **Non-walkable altitude band `min_height` precondition.** Proof (F3) (up to height 43 when `FORD_HALF_LENGTH = 6`) and the mountain zone (`valley_cap = 47`) rely on non-walkable bands starting at `min_height ≥ 48` (which Terrain V10 currently enforces for `mountain`/`peak`). Reference that check explicitly in Edge Cases alongside `"a walkable band declared after a non-walkable one"`.
6. **Minor reference and bounds hygiene (per `design-review` Phase 1).** In Dependencies, `Menus & Settings`, `Minimap`, and `Rival Village AI (later)` do not yet have GDD files in `design/gdd/` (expected at this stage), and `Overlays` corresponds to `design/gdd/selection-danger-overlays.md`. In Formulas, the `vnoise` variable table lists `x, z` as `−1,000,000 to 1,000,000`, though border-chunk halos evaluate `vnoise` slightly outside that range (safe because `hash32` handles all 32-bit signed integers).

## Checked and correct

1. **Completeness (lean mode, standard workflow):** All 6 required sections (`Overview`, `Detailed Design`, `Formulas`, `Edge Cases`, `Dependencies`, `Acceptance Criteria`) plus both advisory sections (`Player Fantasy`, `Tuning Knobs`) are present and substantive.
2. **Owner decisions and scope (`production/design-change-plan-2026-12-03.md`):** D1 (infinite ~2,000,000 × 2,000,000 map in 32 × 32 chunks, `WORLD_HALF_EXTENT = 1,000,000`), D5 (multiple fords per river + bridges hook for Construction), D6 (mixable start-zone and difficulty presets, resources following difficulty), and Step 0 M1 test scope (all sweeps bounded to 1,000 tiles of the start) are faithfully reflected.
3. **Registry and sibling GDD claims:** All claims against `design/registry/entities.yaml` (`sub_tile_units = 256`, `tile_cubes = 16`, `cube_size_m = 0.1`, `water_level_cubes = 8`, `ground_column_height` formula and `[4, 96]` range; `map_size_tiles` retirement listed in Open Questions), `terrain-biomes-modifiers.md` (constants, bands, palette bases, growth percentages, pure function signatures, R1–R9), `content-database.md` (Core Rules 2 and 10, net counts 10/2/14, table (l)), `simulation-core.md` (Core Rules 6, 9, 12), and `voxel-rendering-models.md` (palette 18 × 8, shade formula) match; all deliberate divergences from not-yet-propagated sibling GDDs are listed in Open Questions.
4. **Recomputed arithmetic and golden values (verified via `scratch/verify_wmg.py`):**
   - `floor_div` and `posmod` examples: `(-7, 2) -> (-4, 1)`, `(7, 2) -> 3`, `(-40, 28) -> (-2, 16)`.
   - All 7 `hash32` golden values (3 positive, 4 negative), `corner(12345, 3, 7, 9) = 265`, and distinct count of `corner(3, 0..999, 0)` = `640 ≥ 500`.
   - `smooth(0) = 0`, `smooth(1024) = 1024`, monotonic non-decreasing across `0..1024`.
   - `vnoise(28, 1, -40, -1)` with seed 12345 = `343` with all intermediate values (`cx = -2, cz = -1, sx = 620, sz = 1020, c00 = 300, c10 = 299, c01 = 590, c11 = 184, top = 299, bottom = 344`).
   - Land height `h0` max `(1023 × 1024 × 23) // 1048576 = 22` (range 9–31) and worked example (`relief = 600, wd = 8 -> inland = 512, h0 = 15`).
   - All Formulas tent/lift/mountain examples and all 6 AC 40 cases match exactly.
   - Start pad clearance `m` for `pad_level = 16, 44, 10, 12` (`m = 4, 14, 2, 3`) and pad blend example (`T_v(s) = 12, dist = 11, T = 20 -> 15`).
   - `HALO = (HEIGHT_MAX − 2) // 3` = `31` (at 96), `23` (at 72), `42` (at 128), and `4 + 3 × (HALO + 1) ≥ HEIGHT_MAX + 3` holds for every integer `HEIGHT_MAX` from 72 to 128.
   - Climate examples: `w = 1023 -> tz_c = 127, warmth = 300`; `w = 512 -> tz_c = 63, warmth = 148`; `w = 0 -> 0`; `temperature_at(63, 20, 512) = 604`.
   - Spiral counts: rings 0–31 = `3,969` cells, leaving `127` cells in ring 32 for `START_SEARCH_MAX = 4,096`, max coordinate `2,048`.
   - Node placement chance table for all 4 biomes and all 6 columns, plus `used(563, 60) = 337`, `used(563, 25) = 140`, `used(6, 25) = 1`, `used(563, 400) = 1024`, and all AC 25 fixture cases.
   - Ground column height examples (`col 16 -> 12`, `col -1 -> ax = -17, i0 = -1, fx = 15`) and exhaustive check that adjacent columns differ by at most `1` cube for any 3-Lipschitz tile grid.
5. **Proofs and guarantees verified sound:**
   - **Window exactness of the step limiter:** sound for all `HEIGHT_MAX` in 72..128.
   - **(F1) No land shares edge or corner with deep water:** sound (`SHALLOW_BAND ≥ 1`).
   - **(F2) Separation for 4- and 8-direction walkers:** sound (`DEEP_RADIUS ≥ 1`).
   - **Step limiter items (i)–(vii) and the general bound `H(t) ≤ valley_cap + 3 × L(t)` in (viii):** sound once the missing load checks in Blocking #3 are added.
   - **Start-area guarantees:** reachability of walkable tiles within `START_REACH_RADIUS` (C4), flat/dry/buildable pad (C2, C3, Proof vi), node-free clearing (Core Rule 13 (a)/(c)), every start-area node having a reachable free neighbour in `R_final` (Prune + Top-up exact test (i)–(iii), and `AREA_RADIUS ≤ START_AREA_RADIUS − 2` preventing top-up from affecting neighbours outside the start area), and difficulty minimums (C5).
   - **Acceptance criteria testability and scope:** All 45 ACs are concrete, independently testable (or properly typed V/N), and bounded to 1,000 tiles of the start (except AC 32's false peak-free claim in Blocking #1).
