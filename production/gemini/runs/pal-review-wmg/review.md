Verdict: NEEDS REVISION
Blocking: 4   Recommended: 5

## Blocking

1. **Edge Cases (line 252) — Contradiction with Terrain, Biomes & Modifiers on shallow-water movement speed in Milestone 1.**
   - Quote: `"- **If a villager stands on shallow water**: nothing changes in Milestone 1 (same speed, same rules). Slowing or wetting is a later design."`
   - What is wrong and why: `design/gdd/terrain-biomes-modifiers.md` (Formulas, Milestone 1 data set, line 145) gives `shallow_water` a `move_cost` modifier of `+40` ("Snow is the slowest land, then rock, then shallow water", line 163), and `design/gdd/simulation-core.md` (Core Rule 13, line 39) applies `effective_speed(speed, move_cost_pct_from(terrain_of(B), height(B) − height(A)))` in Milestone 1. Entering a shallow-water tile slows a villager (e.g. speed 27 becomes `2700 // 140 = 19` sub-tile units/tick on flat ground), directly contradicting "same speed, same rules" and "Slowing or wetting is a later design".

2. **Interactions with Other Systems (lines 63–64), Dependencies (lines 272–273), Tuning Knobs (line 299), Acceptance Criteria (AC 18 line 390, AC 33 line 405, AC 34–39 lines 406–411), and Open Questions (lines 416, 430) — False claims that `design/gdd/content-database.md` lacks the map parameters and Terrain tables.**
   - Quote (Open Questions, line 416): `"This GDD needs the Content Database to hold a seventh table (the map generation parameters, now also HEIGHT_MAX, MOUNT_AMP, MOUNT_THRESHOLD, MOUNT_P, FOOT_START, FOOT_LIFT and the lower HILL_AMPLITUDE, with the validations of Acceptance Criterion 18) and the Terrain tables (...). The Content Database GDD is approved and lists neither."`
   - Quote (AC 18, line 390): `"Provisional: it needs the table of map parameters and the Terrain tables that the approved Content Database GDD does not have yet (Open Questions), so it is not assessed until those tables exist."` (and AC 33–39: `"the Content Database tables, which do not exist yet"`).
   - Quote (Dependencies, line 272): `"the generation parameters, provisionally a seventh table to add there"` (also echoed in Interactions lines 63–64, Tuning Knobs line 299, and Open Questions line 430).
   - What is wrong and why: `design/gdd/content-database.md` (Approved, `systems-index.md` row 18) already defines all twelve tables (Core Rule 2), including tables `(g)` terrain types, `(h)` biomes, `(i)` altitude bands, `(j)` climate bands, `(k)` terrain rules, and `(l)` map generation parameters, along with consolidated load validations V1–V12 and W1–W17. Claiming it lists neither and needs a seventh table is a false claim about a sibling document, and leaves AC 18 and AC 33 typed `N` (and AC 34–39 typed `A / N`) for a blocker that is already resolved.

3. **Dependencies (line 271) and Cross-References (line 365) — False claim that `design/gdd/simulation-core.md` reads the map "only when a game is created".**
   - Quote (Dependencies, line 271): `"Simulation Core lists this system as Soft, one-way, read-only and only when a game is created (its Dependencies table), and this row agrees."`
   - Quote (Cross-References, line 365): `"| Simulation Core reads the map one way, Soft, when a game is created | Dependencies table of Simulation Core | design/gdd/simulation-core.md |"`
   - What is wrong and why: `design/gdd/simulation-core.md` (Dependencies table, line 181, and Core Rule 12, line 38) lists World & Map Generation as rebuilt `"when a game is created or loaded"` and read via tile queries `"while commands are validated and units move"`. This is both a false claim about `simulation-core.md` and an internal contradiction with `world-map-generation.md`'s own `Interactions with Other Systems` table (line 62: `"when a game is created or loaded... and walkability when it validates move commands"`).

4. **Dependencies (line 281) — False claim about the status of row 2 in `design/gdd/systems-index.md`.**
   - Quote: `"the index row of this system is marked Needs Revision until this revision is reviewed."`
   - What is wrong and why: `design/gdd/systems-index.md` (line 33, row 2) marks World & Map Generation as `Approved`, not `Needs Revision`.

## Recommended

1. **Edge Cases (line 244), Tuning Knobs (line 326), and Acceptance Criteria AC 18 (line 390) — Express the V8 upper bound on `R_V` in terms of `MAP_SIZE`.**
   - Quote: `"a start valley radius R_V above 55 (Terrain V8: START_BIOME_RADIUS + START_BIOME_BLEND above 55)"` (line 244; similarly line 326 and AC 18).
   - Suggestion: `design/gdd/terrain-biomes-modifiers.md` (V8) and `design/gdd/content-database.md` (V8/W13) define V8 generally as `MAP_SIZE − 1 − MAP_SIZE // 2 − 8` (55 at `MAP_SIZE = 128`, 39 at 96, 119 at 256). State the general formula alongside the `128` example so non-128 maps are unambiguous.

2. **Visual/Audio Requirements (line 337) — Align the land shade range and clamp with `design/gdd/voxel-rendering-models.md`.**
   - Quote: `"shade = 3 + min(2, (column_height − 9) // 8) (higher ground is slightly lighter, shade 3 to 5), with a jitter of at most one shade"`
   - Suggestion: A land tile next to shallow water (height 7) can have an interpolated `column_height` of 8, giving `3 + (−1) = 2` before jitter. `design/gdd/voxel-rendering-models.md` (Formulas, ground colour, lines 179–188) already writes `shade = clamp(3 + min(2, (column_height − 9) // 8) + jitter, 0, 7)` and notes shade 2 to 5 before jitter (1 to 6 after). Match that formula and range.

3. **Formulas, Peak repair proof item (c) (line 183) and Edge Cases (line 244) — Implicit `PEAK_MIN > 31` precondition for custom band tables.**
   - Quote: `"since Lo ≤ P ≤ 31 and PEAK_MIN is above 31 (72 with the Milestone 1 data: the peak band starts above the valley cap)"`
   - Suggestion: This holds for Milestone 1 (`peak` starts at ≥ 48 by Terrain V10, 72 by default), but neither Terrain V10 nor W12 forbids a custom-named non-walkable band starting at ≤ 31. If custom band names are supported, add `PEAK_MIN > 31` to the load check.

4. **Edge Cases (line 254) — Update stale phrasing on drawn unit height smoothing.**
   - Quote: `"Voxel Rendering & Models decides whether to smooth it; the map gives only the column height."`
   - Suggestion: `design/gdd/voxel-rendering-models.md` (Core Rule 17, line 39) has already decided to interpolate drawn unit height across columns. Update to cite that decision.

5. **Header (lines 3, 5–6) — Update status and date metadata.**
   - Quote: `"> **Status**: In Design"`, `"> **Last Updated**: 2026-11-30"`.
   - Suggestion: Update `Last Updated` (and `Status` once approved) when this revision is finalised.

## Checked and correct

1. **18-base palette alignment (primary focus).** Checked `Visual/Audio Requirements` (line 337), `Cross-References` (line 360), and `Open Questions` (line 421) against `design/gdd/voxel-rendering-models.md` (Core Rules 6 and 16) and `design/gdd/terrain-biomes-modifiers.md` (Formulas and Visual/Audio). All eight Milestone 1 terrain palette bases match (`grass` 2, `steppe` 1, `sand` 0, `earth` 3, `rock` 4, `snow` 9, `shallow_water` 12 at shade 4 `#4F7F86`, `deep_water` 17 at shade 4 `#24485A` in the 18 × 8 = 144-colour palette, no jitter on water). Whole-file search confirmed zero stale references to a 16-base / 128-colour palette, base range 0 to 15, or base 12 / shade 0 for deep water.

2. **Completeness (standard workflow, lean mode).** All required sections (`Overview`, `Detailed Design` / Core Rules, `Formulas`, `Edge Cases`, `Dependencies`, `Acceptance Criteria`) and advisory/optional sections (`Summary`, `Player Fantasy`, `Tuning Knobs`, `Visual/Audio Requirements`, `Game Feel`, `UI Requirements`, `Cross-References`, `Open Questions`) are present and substantive.

3. **Registry (`design/registry/entities.yaml`) alignment.** All registered constants and formulas referenced or owned by this GDD match: `map_size_tiles` = 128, `water_level_cubes` = 8, `ground_column_height` expression and `output_range: [4, 96]`, `tile_cubes` = 16, `cube_size_m` = 0.1, `sub_tile_units` = 256, `tile_centre`, and `tick_hz` = 10.

4. **All formulas, golden values, and worked examples recomputed via Python (`scratch/verify_wmg.py`).**
   - `floor_div` and `posmod` examples (`−4, 3, 1, −1`): exact match.
   - All six `hash32` golden values, `corner(12345, 3, 7, 9) = 265`, and 1,000-draw distinct count (`640`): exact match.
   - `smooth` monotonicity (`smooth(0) = 0`, `smooth(1024) = 1024`) and `vnoise1` example (`sx = 401`, result `456`): exact match.
   - River bounds (`rc` 1024..1343, `rw` 48..111, `nb` 913..1295), bank step (`B_rc = 10`, `B_rw = 3`, `B = 13`), `RIVER_WANDER_CUBES` examples at 192 (`B = 14`, `G_min = 56`, `m = 4`), 194 (`m = 4`, passes) vs 195 (`m = 3`, fails), and 240 (`B_rc = 14`, `B = 17`, `G_min = 32`, `m = 2`), and the `PAD_FLAT_RADIUS` inequality `16 × GAP > 29 × R + 56`: exact match.
   - Ordinary hill formula (`h0` example `15`, max `31` at `HILL_AMPLITUDE = 23`, `32` at `24`) and all 8 fixed-input fixtures of AC 40: exact match.
   - Ground column height example (`column_height = 12` at column 16 between heights 10 and 14): exact match.
   - Node placement chance table for all 4 biomes (`temperate`, `steppe`, `desert`, `mountain`) and cap check `used(563, 400) = 1024`: exact match.
   - Full terrain + climate + peak-repair simulation for seed 1 (`nb(64) = 1207`, start `(64, 56)`, `h0(start) = 20`, `pad_level = 16`; tile `(5, 100)` `T = H = 41`; tile `(74, 127)` `T = H = 79`, temp `280`, snow; tile `(84, 66)` `H = 9`, `noise_t = 520`, `noise_h = 216`, `water_distance = 2`, temp `637`, hum `521`, `earth`; tile `(60, 120)` `H = 52`, `noise_t = 213`, temp `459`, `mountain`/`rock`), seed 37 (1 round, cuts `[(3, 127)]`, 1 tile changed), seed 14 (1 round, cuts `[(1, 107), (1, 108), (2, 107), (3, 107), (4, 107)]`, 6 tiles changed), and AC 33's 96 × 16 fixture (352 peak tiles in cols 37..58, 1 round lowering 22 tiles of row 0 to 71): exact match.

5. **Terrain, Biomes & Modifiers requirements R1–R9 and pure-function signatures.** All nine requirements R1–R9 are mapped and satisfied, and every pure function name referenced (`temperature_at`, `humidity_at`, `band_for_height`, `biome_for_climate`, `start_area_biome`, `ground_type_for`, `growth_pct`, `terrain_flags`, `band_flags`, `palette_base`) matches `design/gdd/terrain-biomes-modifiers.md`.

6. **Systems-index dependency links.** `design/gdd/systems-index.md` matches the Dependencies section on upstream dependencies of row 2 (`Simulation Core`, `Content Database`, `Terrain, Biomes & Modifiers`), downstream listings in rows 3, 5, 9, and 10, Save/Load in row 22 (Core Layer item 7), and Time Controls in row 6.
