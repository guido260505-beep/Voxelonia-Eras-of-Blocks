# Auto-decisions: World & Map Generation (fixer pass after the 2026-11-30 review)

Plain-language notes on what was decided on the project owner's behalf. Nothing here changes a registry fact (map 128 tiles, water level 8 cubes, the ground column height formula are untouched).

## Blocking findings
- **1. Step sweep could give an impossible range (lo > hi).** The row-by-row sweep was replaced by a "step limiter": every hill is cut to at most 3 cubes of slope per tile by a two-pass minimum over the whole map (water beds count as fixed sources), plus a lift under the start pad. The step limit then holds for every pair of neighbours by a short proof in the text, not by a check that might fail. Cost: hills near the river and the pad become slopes of exactly 3 per tile where they used to be steeper.
- **1b. Pad could reach the water.** Added a proof ("pad clearance") that every flat pad tile is land and at least 4 steps from any water tile, using the largest possible shift of the river bank per column (13 cubes, derived and tested). To make the proof work: `START_RIVER_GAP` 16 to 19, and a new knob `PAD_LEVEL_MAX` = 16 (the pad is never higher than 1.6 m). These are checked when the parameters load; the only refusal left is bad parameters (AC 18, 27).
- **2. Pad flatness (AC 8).** All 289 pad tiles are now fixed at one height by construction; AC 8 says so exactly.
- **3. Top-up could cut the free region.** A top-up node now needs all eight neighbours in the reachable set, and its tile is removed from the set after each addition. The text shows why no tile becomes unreachable. AC 10 checks it on the final node list, AC 30 tests a plus-shaped clearing.
- **4. Systems index claim.** Corrected in Dependencies, Cross-References and Open Questions (the index already lists this system in rows 3, 5, 9 and 10 and its Dependency Map; only Save/Load is not listed there, which is now stated). The moot Open Question was replaced by a new one about how the pad looks.
- **5. Extent of the "earth" ground.** One definition everywhere: earth on the 17 x 17 flat pad (`PAD_FLAT_RADIUS` = 8) and on land within 2 tiles of water. Rule 11, Visual/Audio and AC 21 now agree; the 15 x 15 node-free clearing is a separate thing.

## Recommended findings (all applied)
- **hash32 pinned:** MurmurHash3 finaliser chain with three golden values (AC 24), cross-checked in Python and JavaScript. Salts listed (1 to 11).
- **Floor division:** `floor_div` / `posmod` helpers named, with negative examples and a test (AC 26).
- **rc and rw ranges:** 1024 to 1343 and 48 to 111, recomputed.
- **Top-up tie-break and loop nesting:** tie goes to smaller z then x; loops are "for radius: for kind: while below the minimum".
- **Tuning knobs:** RIVER_CENTRE 900 to 1400 with a start-row check (the old "40 to 60 %" was not the real problem with the new gap, but any value needs the check); SHALLOW_BAND 1 is declared safe and why; half-width, wander, gap and pad radius ranges now tied to the pad rules.
- **Missing acceptance criteria:** AC 25 to 31 added (chance order, noise/river ranges, pad clearance, step limiter against brute force, prune, top-up, version change). AC 18 retyped N (provisional, needs a Content Database table).
- **Simulation Core dependency:** now Soft, matching the Simulation Core GDD.
- **Terrain-only connectivity:** stated in Rules 6 and 9 and AC 6; nodes and buildings block separately.

## Choices worth a look
- The hills are now cut at exactly 3 cubes per tile near the pad and the river. Whether that looks good is judged on the AC 21 screenshot (new Open Question).
- Start z now ranges 38 to 61 (was 41 and up) because of the larger gap.

## Round 2 fixer pass (after the second 2026-11-30 review)

### Blocking
- **Top-up refused some seeds (for example 13, 26, 53, 83, 98, 131).** Two causes, two fixes. (1) The test for "may a new node stand here" was too strict (all eight neighbours free); it is now exact: a tile is allowed when the free region stays in one piece without it and no neighbouring node loses its last free side. This accepts everything the old test accepted and more. (2) Seed 13 had its whole start pocket walled in by firs, so no test could help. Natural placement now leaves **open lanes** (every 8th tile row and column through the start tile has no natural node), so a forest can never close the village in. Why: it is simple, deterministic, integer-only and keeps the dense-forest look (blocks of 7 x 7 tiles). Cost: a slightly less random forest. Checked with a script over seeds 0, 4,294,967,295 and 1 to 1,200 plus the six old failures: 0 refusals, 0 unreachable nodes. Refusal now remains only for invalid parameters or an artificial test fixture. New knob `LANE_SPACING` = 8 (safe 4 to 16).
- **AC 24 asked for a statistic a correct hash fails.** Now: exact golden values, range 0 to 1023, and for 1,000 draws exactly 640 distinct values (golden) and at least 500 (a correct hash gives 614 to 653 in all patterns tried).

### Recommended
- Rule 7 sentence about raising hills corrected (the blend target can be above the hill height; raising happens only under the pad).
- "Row 6" corrected: Save/Load is row 22 of the index (Dependency Map core item 6); row 6 is Time Controls.
- Bank step: now says the steps never go above the bounds (for rw the largest seen, 3, equals the bound).
- `FORD_MIN` and `FORD_MAX` are now derived from `MAP_SIZE` (a quarter and three quarters of the map), listed in Tuning Knobs.
- "Within 2 tiles of water" now says Chebyshev distance in Rule 11, Visual/Audio (already) and AC 21.
- RIVER_WANDER safe range: it fails at 240 through `PAD_LEVEL_MAX <= 4 + 3 m` (m = 2), not through `m >= 1`. Recomputed: with the other defaults the highest passing value is 194, so the stated safe range is now 0 to 192 (it was 0 to 240, which did not pass).
- AC 5 split into two statements. The refusal message is one identical string in Edge Cases and AC 12.

## Round 3 fixes
- **Minimum validation contradicted itself (blocking).** Choice: one rule, used in Formulas, Edge Cases, Tuning Knobs and AC 18: AREA_MIN must be at least 3 times the net count (27, 6, 42); NEAR_MIN is only checked as 0 to AREA_MIN; NEAR_RADIUS must be smaller than AREA_RADIUS; all checked at load. Why: it keeps the safety margin as a real check and does not wrongly refuse the default near minimums.
- **Wrong sample numbers (blocking).** Choice: "more than 10,000 tiles" (smallest seen 10,377), lane figure 96 % stated as measured (min 96.7 %), AC 24 standard deviation about 10 (10.05), verification seeds named, edge-row rule stated. Why: the old figures came from a script that broke the edge rule.
- **Recommended items.** "Cannot fail" reworded as evidence not proof with AC 11 as guard; radius test made inclusive (dx² + dz² <= radius²); LANE_SPACING 0 is invalid and refused at load; radii safe ranges made non-overlapping (12 to 24 / 28 to 48); lane-grid and top-up-bush look added to AC 21 and Open Questions; AC 10 test hook stated; stray ";" fixed; golden hash and generator version are recorded at implementation. Why: wording and clarity, no gameplay change; defaults unchanged.

## Round 4 fixes (2026-11-30)
- HILL_AMPLITUDE safe range 4 to 28 broke the 32-cube land limit. Choice: range is now 4 to 24; the general bound 9 + (1023 x A) // 1024 is written in Core Rule 5 and Formulas; values above 24 are a load refusal (Edge Cases, AC 18). Why: keeps every "at most 32" statement and AC 7 true without touching the default.
- MAX_TILE_STEP was a knob (1 to 4) but the proofs and the water beds need exactly 3. Choice: fixed constant 3, removed from the Tuning Knobs table, named as a constant in Core Rule 5, Formulas and the knob notes. Why: any other value breaks the invariant, so it is not a real choice.
- AC 18 / Edge Cases lists made identical (radius not whole, size not matching river/start rules, HILL_AMPLITUDE above 24). States table: Refused returns to the previous state (Built if a map existed). Edge Cases top-up now names all three exact-test conditions. MAP_SIZE-dependent numbers (0 to 2047, river percentages, AC 4's 128, start rows) are marked "for MAP_SIZE = 128" or expressed through MAP_SIZE. AC 20 and AC 31 say the seed-1 hash and generator version do not exist until implementation records them. Statistics wording left as is.

## Revision for mountains and biomes (2026-11-30, after the owner's decision)
Plain-language notes on what was decided on the owner's behalf while revising the document for real hills and mountains, Earth-like biomes and unit modifiers (the Terrain, Biomes & Modifiers GDD owns those; requirements R1 to R9 are listed in its own section and answered in the Dependencies section of the revised document). Nothing here touches the registry or another GDD. Rule numbers 1 to 14 and the acceptance criterion numbers 1 to 31 keep their meaning; new rules are 15 and 16 and new criteria are 32 to 39.

### Decisions (what, and why)
- **Highest ground: `HEIGHT_MAX` = 96 cubes (9.6 m).** Why: the Terrain GDD needs at least 72 so that the peak band exists; 96 leaves a real band of peaks above it. Range 72 to 128, refused below 72.
- **The start valley stays low: 31 cubes at most, up to 52 tiles from the start.** Why: the Terrain GDD requires it (R3) so that snow and mountains never reach the village. To make this provable the ordinary hills now stop at 31: `HILL_AMPLITUDE` goes from 24 to 23 (safe range 4 to 23, a value above is refused). Cost: the top hills of every map are 1 cube lower than before.
- **Mountains only outside the start valley.** A smooth mask noise (cell 24 tiles, plus a rougher layer) times a height (up to 65 cubes), scaled by the distance from the river so banks stay low and the ford and pad proofs stay valid. Why: simple, whole numbers, and the valley has no mountain by construction.
- **Added foothills (not asked, but needed).** From 28 tiles out the ordinary hills are lifted by up to 16 cubes at the valley edge (capped at 31), so the valley is a bowl with a rim. Why: the step limit of 3 cubes per tile means a mountain can only rise 3 per tile from its base. Without the rim, peaks appeared in 8 of 30 test maps; with it 26 of 30 and many more mountain tiles. New knobs `FOOT_START` 28 and `FOOT_LIFT` 16.
- **The step limiter proof was redone for 96 cubes.** The limiter still guarantees a step of at most 3 by construction. New proof items show that every tile in the valley is at most 31 and that every tile is at most `31 + 3 x L` (L = steps outside the valley), exactly the bound the Terrain GDD states. Result of that bound: how high a mountain gets depends on how far it is from the valley, so mountains live in the outer strips (west, east, south, corners) and peaks mostly in the south and corners, as the Terrain GDD predicted.
- **Peaks cannot be walked on, and everything walkable is still connected (strong guarantee kept).** A deterministic "peak repair": if a ridge of peaks cuts off walkable ground, it finds the shortest chain of peak tiles joining it to the start region, lowers those tiles to 71 cubes (a pass) and runs the step limiter again. The text proves that it ends (each round joins at least two regions, and only the chosen tiles become walkable), that it is deterministic, and that every older invariant (step 3, flat pad, ford, land at least 9) still holds. Why not the weaker "only what is reachable": it would have left unreachable tiles and needed a prune. It rarely acts: 162 of 1,402 maps, at most 4 rounds and 22 lowered tiles. New load refusal: a walkable altitude band declared after a non-walkable one (the repair needs peaks to be the last bands).
- **Climate pipeline (R2).** Per tile: the two noises (cells 40 and 32, salts 12 and 13), the biome dither (salt 14), the exact distance to water by a two-pass distance transform, then the Terrain functions; the results are stored in the map. Salts 1 to 11 unchanged. Two more salts (15, 16) are used for the mountain mask; the Terrain GDD only reserved 12 to 14.
- **Earth (R5).** On land within 2 tiles of water and on the flat pad (radius 8), only where the ground would be grass, steppe or sand. Rule 11 and the colour text now point to this one definition.
- **Queries (R1, R6).** `kind` stays as the three-way view (deep water, shallow water, land); `terrain_of` gives the ground type (water kinds have the same names as their terrain types); `biome_of` is `none` for water; `is_walkable` is the single source (terrain and band walkable, false outside); `is_buildable` follows the terrain flag. I also added `temperature_of` and `humidity_of` because R1 asks to store them (water tiles get values too, informational).
- **Nodes follow the biome (R6, R8, R9).** Every natural chance is multiplied by the biome's growth percent and capped at 1024; the table of used chances is in Formulas. The stray-node rule is split into half for firs and half for bushes so each uses its own percent (identical to before at 100 %). Nodes never stand on non-walkable or peak tiles. The top-up ignores biomes because it works inside the temperate valley (the Terrain rule that the start radius is at least the area radius). Validation checks the base chances; the capped result is never refused.
- **Colours.** Ground colours now come from the terrain type (grass 2, steppe 1, sand 0, earth 3, rock 4, snow 9, shallow 12, deep 12 at shade 0). The shade-by-height and jitter rule is unchanged (so mountains stop getting lighter above 25 cubes); that is raised as an open question to judge on screenshots.
- **Acceptance criteria.** New ones: 32 mountains and valley bound, 33 peaks and repair (with a real fixture: a 96 x 16 map where one cut of 22 tiles is needed), 34 climate arrays and exact water distance, 35 temperate valley, 36 biomes present, 37 earth, 38 queries, 39 node growth. Those that need the Terrain tables (not in the Content Database yet) are typed N (provisional). Seed ranges are the ones actually run.
- **Generator version.** This revision changes the map of every seed. The golden hash of seed 1 and the generator version are recorded at implementation and must be recorded again whenever generation changes; the text says so.

### Checks that were run (Python, same script style as the earlier rounds)
- 1,402 seeds: 0, 4,294,967,295, 1 to 1,200 and 200 random: no refusal, no step above 3, land 9 to 96 (highest seen 93), valley at most 31, the 31 + 3 L bound, pad exactly flat and 4 steps from water, ford the only crossing, all walkable tiles connected, peaks never walkable, start area temperate and free of snow, earth exactly as specified, exact water distance equal to brute force on samples, no node on a lane or a non-walkable tile, every node with a reachable free neighbour, all minimums met (smallest reachable region 10,424 tiles, at least 1,305 spare candidates, at most 40 top-up additions, lane share at least 96.7 %).
- Knob ends: 70 random combinations of the ends of the new ranges and of the river and pad knobs, three seeds each (210 runs): 0 failures, at most 5 repair rounds, highest tile 121 at `HEIGHT_MAX` 128.
- Real worlds: mountain band about 10 % of tiles on average (at least 215 tiles), peaks in about 4 maps of 5, desert in only about 1 map in 5 (a Terrain balance question).

### Choices worth a look
- The mountains are broad slopes (3 cubes per tile) and are only in the outer strips; whether that is the "real mountains" you want is judged on the screenshots (criterion 21).
- A pass cut by the peak repair looks like a small notch in a ridge.
- Deserts are rare, and the map holds about 3,400 nodes (many rocks on mountains); both are noted as open questions for their owners.
- The registry entry `ground_column_height` still says the range is 4 to 32; it is now 4 to 96 (the registry owner must change it).

## Round 6 fixes (review of the mountains revision: 2 blocking, 6 recommended)
Written for the owner, who is not technical: each line is the finding, what was chosen and why.
- Registry range (blocking): the document said the registry still had 4 to 32. It already has 4 to 96, so both places now say that, and the open question only remains for a future change of `HEIGHT_MAX`. Why: a false statement would send someone to fix something already fixed.
- Save/Load position (blocking): "item 6" became "item 7" of the Core Layer (item 6 is Resources & Goods), checked against the systems index.
- Refusal lists (recommended): Edge Cases, the `AREA_RADIUS` knob row and criterion 18 now name the same Terrain refusals (V7: start radius below `AREA_RADIUS`; V8: `R_V` above 55), with fixtures in criterion 18. Why: one list, three places, so they cannot disagree.
- Pad height bound (recommended): chose the "restate" option, not a tighter knob range. The proofs now use `P = min(PAD_LEVEL_MAX, 31)`; every step was rechecked and still holds (the peak steps also assume the peak band starts above 31, true for 72). Criterion 8 says "at most `PAD_LEVEL_MAX`". Why: keeps the designer's freedom on the knob and the proofs stay valid.
- `R_V` minimum (recommended): the range is 32 to 55 (the lowest `AREA_RADIUS` 28 plus the lowest blend 4), 36 with the default; `FOOT_START` upper bound is 31 at the lowest `R_V`, and the default 28 still fits.
- New criterion 40 (recommended): pins `lift`, `base`, `mm`, `mt` and `T` with seven fixed-input fixtures (numbers recomputed with a script) plus the two seed-1 worked tiles; automated.
- Criteria 34 to 39 (recommended): typed "A / N". The part that runs on a fixture with the Terrain Milestone 1 data is automated now; only the run against the real Content Database tables stays not assessed.
- Smaller fixes (recommended): criterion 28 uses land targets 9 to 96; criteria 20 and 31 no longer say "after the lane rule" but name the current revision.

## 2026-12-01 — Palette alignment (`palette-fix-r1`)
- Aligned `design/gdd/world-map-generation.md` with the approved 18 × 8 (144-colour) palette in `design/gdd/voxel-rendering-models.md` (Core Rules 6 and 16, Open Questions):
  - Visual/Audio Requirements (Colour): updated deep water from base 12 at shade 0 (`#2B464A`) to base 17 (shade 4, `#24485A`) in the 18 × 8 palette; shallow water kept at base 12 (shade 4, `#4F7F86`), both with shade 4 and no jitter.
  - Cross-References: updated `16 × 8 palette` to `18 × 8 palette (bases 0 to 17, deep water base 17 at shade 4)` and added Core Rule 16.
  - Open Questions (Deep-water colour): marked resolved per the 2026-11-30 palette decision (base 17, shade 4, `#24485A`; implementation follow-up tracked in Voxel Rendering & Models).


## 2026-12-01 — Alignment fixes after `pal-review-wmg` (`wmg-fix-r2`)
Verified every finding against the approved sibling GDDs (`terrain-biomes-modifiers.md`, `content-database.md`, `simulation-core.md`, `voxel-rendering-models.md`, `systems-index.md`) before editing; none of the 4 blocking or 5 recommended findings was false. No sibling file was edited, and the 18-base palette alignment (deep water base 17, shade 4) was left untouched.

### Blocking (4 of 4 fixed)
- **1. Shallow-water movement speed (Edge Cases).** Verified `shallow_water` has `move_cost` +40 in `terrain-biomes-modifiers.md` (line 145) and Simulation Core Core Rule 13 applies `effective_speed(speed, move_cost_pct_from(...))` in Milestone 1. Rewrote the shallow-water Edge Case to state this slowing (`2700 // 140 = 19` sub-tile units/tick on flat ground for speed 27) and that only wetting or other water effects are a later design.
- **2. Content Database tables (g) to (l) and V1–V12 / W1–W17 (Interactions, Dependencies, Tuning Knobs, Cross-References, AC 18, AC 33–39, Open Questions).** Verified `content-database.md` (Approved, `systems-index.md` row 18) defines twelve tables including (g)–(k) for Terrain data and (l) for map generation parameters, plus load validations V1–V12 and W1–W17. Updated Interactions, Dependencies, Tuning Knobs and Cross-References to reference tables (g)–(l) and V1–V12 / W1–W17 instead of a provisional seventh table; retyped AC 18 and AC 33–39 from `N` / `A / N` to `A` (noting that what remains pending is implementation and fixtures, not missing GDD tables) and simplified the AC type legend; marked both resolved Open Questions ("Where the generation parameters live" and "Terrain data in the Content Database") as resolved.
- **3. Simulation Core map-reading scope (Interactions, Dependencies, Cross-References).** Verified `simulation-core.md` (Core Rule 12, Dependencies table line 181) rebuilds the map when a game is created or loaded and reads tile queries (`is_walkable`, `terrain_of`, `height`) while commands are validated and units move. Updated Interactions, Dependencies and Cross-References so all three agree with `simulation-core.md`.
- **4. Systems index row 2 status (Dependencies).** Verified `systems-index.md` row 2 is `Approved`. Replaced "marked Needs Revision until this revision is reviewed" with "row 2 of the index is marked Approved".

### Recommended (5 of 5 addressed)
- **1. V8 general form for `R_V`.** Added `MAP_SIZE − 1 − MAP_SIZE // 2 − 8` (55 at `MAP_SIZE` = 128, 39 at 96, 119 at 256) in Formulas (`R_V` table), Edge Cases, Tuning Knobs (intro and `NEAR_RADIUS`/`AREA_RADIUS` row) and AC 18.
- **2. Land shade formula and range (Visual/Audio Requirements).** Aligned with `voxel-rendering-models.md` (Formulas, ground colour, lines 179–188): `shade = clamp(3 + min(2, (column_height − 9) // 8) + jitter, 0, 7)`, shade 2 to 5 before jitter and 1 to 6 after (since a land column next to shallow water can have `column_height` 8).
- **3. Implicit `PEAK_MIN > 31` precondition for custom band tables (Formulas, Peak repair proof item c).** Stated explicitly in proof item (c) that `peak` starts at ≥ 48 by Terrain V10 (72 by default) and that for a custom-named non-walkable band the proof assumes `PEAK_MIN > 31`. Did **not** add a new load refusal to Edge Cases / AC 18 because `content-database.md` is approved and final with W1–W17; adding a new refusal here without updating Content Database would create a cross-document mismatch.
- **4. Drawn unit height smoothing (Edge Cases).** Updated to cite `voxel-rendering-models.md` Core Rule 17, which already decided to interpolate drawn unit height smoothly between surrounding columns.
- **5. Header metadata.** Updated `Last Updated` to `2026-12-01`; kept `Status: In Design` (approval is set only after the fresh review and Claude's final check).
