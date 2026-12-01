# Review Log: Terrain, Biomes & Modifiers

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 8 | Recommended: 9
Summary: First review, read in full. All numeric examples recompute (temperature 516/396/324, humidity 703, ground 367/295, speeds 18/31/12/30 and 0.70/1.21/0.47 tiles/s, clamp 255, gather 8/9/11/80, dither 512, band lookups). The blocking items are one wrong edge-case example, a contradictory band rule, an undefined start-area versus mountain precedence, false or ambiguous claims about World & Map Generation (`is_walkable`, `ground_of`, earth ownership), a false index claim in Open Questions, undefined noise parameters, and unmarked dependencies of ACs 5, 20 and 21 on the unrevised World & Map Generation.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Edge Cases (temperature/humidity outside 0 to 1023): "a very high noise on a hot southern tile gives 1023" is impossible with the defaults: the maximum is 480 + 300 + (511 x 150) // 512 = 929 (humidity max 1019). Wrong example.
- [BLOCKING] Edge Cases (bands): "there is no `peak`-like last band: refused at load" contradicts the next sentence "If every band is walkable that is valid (no peak)"; AC 14 lists neither case.
- [BLOCKING] Core Rules 6 and 7, Formulas (Start area), Edge Cases (start area with a mountain tile): precedence between the mountain-biome rule (6a) and the start rule (6d/7) is undefined, especially in the blend ring (dist 41 to 51), where only the radius itself is promised mountain-free; the Edge Case sentence ("a temperate biome on a mountain tile still gives rock ... only if the tile is mountain ... start rule overrides the climate, never the height") is self-contradictory and calls a World & Map Generation refusal "its invariant", which it is not today.
- [BLOCKING] Core Rule 5/7, Queries, AC 5: biomes exist only for land tiles, yet Rule 7 and AC 5 say "every tile within 40 tiles" is temperate (the river is inside that square); `biome_of` of a water tile is undefined.
- [BLOCKING] Queries (`is_walkable`), Interactions, Dependencies: says this is "the walkable test World & Map Generation's `is_walkable` uses", but World & Map Generation currently defines it as land or shallow water, false outside the map (this GDD: programming error outside); both GDDs name themselves the source of `is_walkable` for Pathfinding; Interactions says World & Map Generation calls `ground_of`, which is not in the query list (`terrain_of` is). Must be stated as a requirement on World & Map Generation with one owner.
- [BLOCKING] Core Rule 8(d), Interactions, Queries: `earth` is placed by World & Map Generation ("it owns where") but `terrain_of(tile)` takes only a tile and the GDD says queries are pure and the data read-only; where the per-tile terrain is stored or derived, and who computes temperature, humidity and `noise_t`/`noise_h` (no lattice size P or salt given for `vnoise`, no `S_BIOME` salt exists in World & Map Generation), is unspecified, so the map is not reproducible. No AC covers earth.
- [BLOCKING] Open Questions (Systems index): says Voxel Rendering & Models "already list[s] it"; the index row 5 does not list Terrain, and the Dependencies section of this GDD says so itself. Also Open Questions on World & Map Generation omit the requirement that non-walkable peaks must keep the "everything walkable is connected" invariant (its Core Rule 9, AC 6) and keep nodes off peak tiles; `HEIGHT_MAX` is used (Formulas, h and Δ ranges) but never defined (current maximum is 32).
- [BLOCKING] Acceptance Criteria 5, 20, 21: they need maps from a World & Map Generation that does not yet produce biomes, mountains or a mountain-free start (AC 21 cites its AC 11); they are typed A, not N or provisional.
- [RECOMMENDED] Core Rule 11: no rule for the last tile of a path or a target inside the current tile; centre-to-centre movement crosses the border half way, so say what speed applies after the crossing.
- [RECOMMENDED] Formulas (Step cost table): Δ range is written as plus or minus (HEIGHT_MAX - 4); the real limit is World & Map Generation's MAX_TILE_STEP (3).
- [RECOMMENDED] Core Rule 5 / M1 data set: how `growth_pct` multiplies World & Map Generation's chances (rounding, cap at 1024: 563 x 400 % exceeds its "chance above 1024" validation) is not defined.
- [RECOMMENDED] Core Rule 9 / Formulas (rate): `rate_pct` adds a terrain term, but the M1 terrain table has no `gather_rate` column; state that it is 0.
- [RECOMMENDED] Tuning Knobs (`START_BIOME_RADIUS` 32 to 56): World & Map Generation's `AREA_RADIUS` may go to 48 and is Euclidean; make "radius at least AREA_RADIUS" a load validation.
- [RECOMMENDED] Core Rule 8, Core Rule 7: snow can appear on highland tiles (32 to 47) inside the temperate start valley (about 226 at h 47 with low noise, under 300), non-buildable; and ARCTIC_TEMP is unreachable below the mountain band with defaults (minimum about 330 at h 10), so AC 6's "temperature 90 at height 10" is a synthetic input.
- [RECOMMENDED] Climate table / Overview: cold, cool and warm rows are identical and cold is unreachable at low height (minimum about 330), so "cold in the north" is not delivered; only hot differs.
- [RECOMMENDED] AC 5: "decreasing trend over the seeds" is vague; the rule is exact (92 % at dist 41, 8 % at dist 51), test `r < threshold` per tile.
- [RECOMMENDED] Formulas (clamp) / AC 9: MIN_COST_PCT 50 is unreachable with the defaults (lowest cost is 100 - 10 - 30 = 60); fine as a fixture, but say so.
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md 05bb5b4c95d90f3c68d8c96a9ae18532a7fc3003
Reviewed-Content-Hash: design/registry/entities.yaml f632dbb305339e170508f4102d033bca0867587a
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/world-map-generation.md 0c1e95b6b769eaa535a7617ed82d30e77432d362
Reviewed-Content-Hash: design/gdd/systems-index.md 819a2413fd0c21efa935f4b97a4e45dcf03d9def
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 5 | Recommended: 6
Summary: Round 2, read in full and recomputed with Python. All round-1 numbers hold (939/86 thresholds, clamp -6 to 0, maxima 929 and 1019, start-area minimum 240 at the defaults, speeds 18/31/12/30, gather 8/9/11) and the ownership split with the sibling GDD is mostly consistent with its current text. Five blocking items remain: a wrong "lowest cost 60" (it is 75 with the step limit of 3), pure functions that the rules and ACs need but that are not named or owned, a "no snow in the start valley" guarantee that the safe range of T_BASE breaks, an AC 14 that differs from the load refusals stated elsewhere, and an undefined "village clearing" for earth.
Prior verdict resolved: Yes for all 8 round-1 blocking items except as re-raised below (the fixer's decisions on ownership, water biome `none`, mountain precedence, R1 to R9 and AC types N are sound).
Findings:
- [BLOCKING] Formulas (MIN_COST_PCT row), AC 9, Tuning Knobs (MIN_COST_PCT): "the lowest reachable cost is 100 - 10 - 30 = 60" is wrong with the stated data: the 30-point descent cap needs a drop of 6 cubes, but delta is limited to 3 (MAX_TILE_STEP), so the lowest cost is 100 - 10 (earth) - 15 = 75. AC 9's "a cost below 60 cannot occur" and the knob note repeat it. Fix the number (75) or state it as conditional on a step limit of at least 6.
- [BLOCKING] Core Rule 16, Interactions (pure functions), AC 2, 3, 4, 6, 24: the temperature formula, humidity formula, start-area biome rule, mountain-over-climate precedence and ground-type rule (Core Rules 6 to 8) are not in the list of pure functions, so they have no name or owner; `biome_for_climate(temperature, humidity)` cannot give "mountain for any climate" (AC 4) because it has no band input; AC 2, 3 and 6 test "the temperature/humidity/ground rule" with no function to call; AC 24 calls `effective_speed(27, ·)` but the signature has no way to say "no next tile" (cost 100). Name, sign and assign each function, or retype those ACs.
- [BLOCKING] Core Rule 7 ("no snow can occur in the valley"), Formulas (Ground type), Tuning Knobs (T_BASE 300 to 600): the guarantee holds only at the defaults. With T_BASE 300 (inside the safe range) the start-valley minimum at height 31 is 300 - 150 - 90 = 60, below ARCTIC_TEMP 100, so snow (non-buildable) appears in the start valley; LAPSE_PER_CUBE up to 10 and ARCTIC_TEMP up to 200 do the same. The T_BASE note "below about 330 the cold band and ARCTIC_TEMP start to be reachable at low height" is also wrong (cold band below T_BASE 406, arctic below 250). Add a load validation or narrow the ranges.
- [BLOCKING] Edge Cases (items 1 and 2), AC 14, Tuning Knobs (START_BIOME_RADIUS): the three lists of load refusals differ. Edge Cases refuses a missing terrain type, biome or band and a duplicate biome or band id, which AC 14 does not test (it tests only a duplicate terrain id); Tuning Knobs states a load validation "START_BIOME_RADIUS is at least AREA_RADIUS" that is in neither Edge Cases nor AC 14.
- [BLOCKING] Core Rule 8(d), R5, AC 23: earth on "the village clearing" is undefined and does not match World & Map Generation's current text, where earth is on the river bank and the flat start pad (17 x 17, radius 8) and "the clearing outside the pad stays grass" (its Visual/Audio), while its "clearing" is the node-free radius 7. AC 23 cannot be written without guessing the tile set; define it (for example dist at most PAD_FLAT_RADIUS).
- [RECOMMENDED] R3, Tuning Knobs (START_BIOME_RADIUS up to 56, BLEND up to 24): with start x = 64, start z 38 to 61 and a 128 map, a flat area of radius 52 leaves strips of 12 tiles east and west, where the step limit of 3 allows at most height 67 (31 + 3 x 12), so a peak (72) can exist only in the south strip, for some seeds; radius plus blend of 80 covers the whole map and no mountain. State the consequence or bound the knobs.
- [RECOMMENDED] Core Rule 12 / Formulas (effective_speed) vs registry: `design/registry/entities.yaml` registers `effective_speed(speed, move_cost_pct)`, the GDD defines `effective_speed(speed, terrain_id_entered, delta)`; one name, two signatures.
- [RECOMMENDED] Game Feel vs Core Rule 11: "a change of speed happens at the tile border, never in the middle of a step", but centre-to-centre movement crosses the border half way through the step; reword.
- [RECOMMENDED] Core Rule 16: "the pure functions treat a tile outside the map as the caller's error" though none takes a tile; the sentence belongs to the tile queries.
- [RECOMMENDED] Requirements intro: "World & Map Generation is approved in its current form"; its log says APPROVED but systems-index row 2 says Needs Revision; word it as "its latest review verdict was APPROVED; the index marks it Needs Revision until revised".
- [RECOMMENDED] Core Rule 8 / Formulas (Ground type): snow (non-buildable) can still occur on highland tiles (32 to 47) outside the start valley, even in a `temperate` biome tile (climate-chosen); say so or note that the Construction GDD handles it.
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md 8f1af59885bb58392fe648cb223afc1971267c4b
Reviewed-Content-Hash: design/registry/entities.yaml f632dbb305339e170508f4102d033bca0867587a
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/world-map-generation.md 0c1e95b6b769eaa535a7617ed82d30e77432d362
Reviewed-Content-Hash: design/gdd/systems-index.md 40023b9062b841616c239abcf649fbf3b1be7778
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 3 | Recommended: 9
Summary: Round 3 recomputed every number and example by hand and with Python: V8 (55) and V9 (T_BASE 340 gives exactly 100), the T_BASE range, the AC 25 dither fixtures (939, 938, 86, 85), the AC 14 V7/V8/V9 fixtures, the cost clamps (35 to 50, 445 to 400), speeds 36/18/31/12/30, the temperature, humidity and gather examples, the east 11, west 12 and south 14 to 37 strips, the peak needing 14 tiles and the mountain band 6: all correct. The 14 pure functions, the nine load refusals (Edge Cases, Tuning Knobs, AC 14), the registry entries and the index claims (row 2 Needs Revision, row 30 this GDD) agree. Three blocking items remain: a wrong claim about the north strip and about the 55 limit in R3 and the knob table, a "no snow for every data set that loads" guarantee that the unvalidated highland threshold breaks, and an AC 26 type that the legend does not define.
Prior verdict resolved: Yes for all 5 round-2 blocking items (lowest cost 75, 14 named functions, V9 for snow, one list V1 to V9, earth defined as water within 2 plus the pad of radius 8); the three items below are new.
Findings:
- [BLOCKING] Requirements R3, Tuning Knobs (START_BIOME_RADIUS): "there is no strip to the north (start z minus 52 is below 0)" is false for start z 53 to 61 (start z is 38 to 61): with radius plus blend 52 the north strip is 1 to 9 tiles (9 at z 61; up to 58 high, mountain band yes, peak no). "the narrowest (east) strip" in V8's rationale is then wrong too (with 55 and z 61 the north strip is 6, narrower than the east 8). The knob row "beyond 55 no mountain fits" is false: 56 leaves 7 east tiles and 57 leaves 6, and the 6-tile climb to the mountain band (31 + 3 x 6 = 49) fits; 55 is a margin, not a limit.
- [BLOCKING] Core Rule 7, R3, Formulas (Ground type), Edge Cases V9, Tuning Knobs (altitude band thresholds): the guarantee "holds for every data set that loads" hardcodes 32 (R3) and 31 (V9) as the highland start, but the band table is data and the knob only requires strictly increasing thresholds. With highland at 24, V9 and V1 to V8 pass, R3 ("below 32") no longer keeps the valley below the highland band, and snow (temperature 240 at height 31 is below SNOW_TEMP 300) or the mountain biome can occur in the start valley. Add a load validation (highland min_height at least 32, and mountain above it) or define R3 and V9 by highland.min_height minus 1 and add an AC fixture.
- [BLOCKING] Acceptance Criteria (legend, AC 26): the type "A (map part N)" is not one of the three types the legend defines (A, V, N); the criterion mixes an automated function check with a provisional map check. Split it into 26a (A) and 26b (N) or define the mixed type.
- [RECOMMENDED] AC 10: "for a rate of 10 the base is multiplied by ten (80 ticks)" has no fixture; `gather_ticks` takes terrain and band ids, not a rate, and no M1 data gives a rate below 75. State a fixture data set as AC 9 does.
- [RECOMMENDED] AC 22: typed N, but the `move_cost_pct_from(deep_water, delta)` part is a pure-function check that can run now; split A and N.
- [RECOMMENDED] AC 17: typed A, but it needs a running Simulation Core tick loop; type it N or rewrite it on the pure functions.
- [RECOMMENDED] Formulas (Step cost, Rate): `slope_mod`, `terrain_move_mod`, `terrain_mod` and `band_mod` are used and named but are neither in the 14 pure functions nor declared internal helpers; the HUD tooltip (Game Feel, Interactions) needs per-source values that no listed function returns.
- [RECOMMENDED] Edge Cases / Tuning Knobs: the climate band thresholds ("50 apart at least") and the SNOW_TEMP versus ARCTIC_TEMP order have no load validation; either add one (V10) or say they are not validated.
- [RECOMMENDED] Registry (move_cost_pct output_range [50, 400], effective_speed note): true for the defaults only; the knob ranges for MIN_COST_PCT (25 to 100) and MAX_COST_PCT (200 to 800) change them; add "with the default limits".
- [RECOMMENDED] Core Rule 12, Edge Cases (speed 256): cites "Content Database, Core Rule 6" for the 256 rule; the text is in its Formulas (speed range) and Tuning Knobs.
- [RECOMMENDED] Player Fantasy: "climb back up with a load" - no rule makes a load slow a unit; reword to "climb back up".
- [RECOMMENDED] Open Questions (Movement integration, World & Map Generation must be revised): "Simulation Core's GDD does not mention terrain" is literally false (its interactions row lists terrain in the map); say "terrain effects on movement". "Owner: the next step of this session" names no owner.
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md e8410ea259e7e932b3b90ad121d12de0a0a69332
Reviewed-Content-Hash: design/registry/entities.yaml f632dbb305339e170508f4102d033bca0867587a
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/world-map-generation.md 0c1e95b6b769eaa535a7617ed82d30e77432d362
Reviewed-Content-Hash: design/gdd/systems-index.md 40023b9062b841616c239abcf649fbf3b1be7778
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 1 | Recommended: 6
Summary: Round 4 recomputed every changed number by hand (strips for radius plus blend 52 and 55, V8 55, V9 T_BASE 340, V10 fixtures, AC 14 fixtures against V1 to V12, AC 25 and 26a, rate_to_ticks 80/11/9/8/1, speeds 36/18/31/12/30, temperature 516/396/324, humidity 703/478) and all are right; the 15 pure functions, the twelve refusals (Edge Cases, Tuning Knobs, AC 14), R1 to R9, AC types and cross-references agree, and the sibling and index claims match their text. One blocking item remains: the strip height bound in R3 uses Chebyshev distance, but World & Map Generation's step limit is per shared edge (its limiter uses L1), so corner tiles can be much higher than "31 + 3k" and the "no peak in the west, east and north strips, peaks only in the south" claim is false.
Prior verdict resolved: Yes for all 3 round-3 blocking items (north strip and 55 margin recomputed, V10 added, AC 26 split).
Findings:
- [BLOCKING] Requirements R3, Tuning Knobs (START_BIOME_RADIUS): "a tile k tiles outside the square of radius R can be at most 31 + 3k cubes high", hence "west ... up to 67 cubes, east up to 64, north up to 58, no peak except in the south strip". World & Map Generation's step limit (Core Rule 5, Formulas step limiter) bounds tiles that share an edge, with L1 distance (|dx| + |dz|). A tile's height is at most 31 + 3 x L1 to the nearest square tile: the corner tile (0, 0) with start z 61 and R = 52 is 12 + 9 = 21 steps away (up to 94 cubes), and (0, 127) is 12 + 14 = 26 steps away, so peaks (need L1 of 14) can exist in the corner regions of the west, east and north strips. The claims "no peak" and "peaks only in the south strip" are wrong; only the mountain-band statement (6 steps, axis-aligned strip of 8) and the strip widths hold. Fix: bound by L1, say peaks can occur in the corners (or in any tile 14 or more edge steps from the square), and keep the margin argument for the mountain band only.
- [RECOMMENDED] Acceptance Criteria (AC 9, AC 10): the rate clamp `MIN_RATE_PCT` 10 and `MAX_RATE_PCT` 300 (Formulas, Rate; Edge Cases) has no fixture; only the cost clamp does. Add one (for example a band mod of -50 plus a terrain mod of -50 gives 10, and +300 gives 300).
- [RECOMMENDED] Formulas (rate_to_ticks): "any rate can be tested" but rate 0 or negative divides by zero or gives a negative time; state the precondition rate of at least 1 (the knob keeps `MIN_RATE_PCT` at least 5) or the result.
- [RECOMMENDED] Edge Cases V10: "the mountain band comes after the highland band by V6" is not guaranteed: V6 only requires increasing `min_height` in declared order, nothing requires the declared order highland before mountain (0, 16, 48 mountain, 72 highland loads). Add the order to V6 or V10, or drop the sentence.
- [RECOMMENDED] Formulas (Climate table note): "dry ground gives steppe everywhere" contradicts the hot-dry cell (`desert`); and "the cold band can be reached at heights 17 to 31" is first true at height 29 (330 - 6 x 13 = 252).
- [RECOMMENDED] Tuning Knobs: only `T_BASE` is marked "V9 must pass"; `T_NOISE_AMP` 250, `LAPSE_START` 0 and `LAPSE_PER_CUBE` 10 are each safe alone with the defaults but not together (480 - 150 - 31 x 10 = 20, refused). The closing sentence says combinations are limited; add V9 to those rows' safe range.
- [RECOMMENDED] Registry (move_cost_pct output_range [50, 400], effective_speed note): still states the range without "with the default limits" (unchanged since round 3); the GDD now says it holds for the defaults only.
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md 03e2e31cef8d1ebaa73bc912ee2010a4975e166f
Reviewed-Content-Hash: design/registry/entities.yaml f632dbb305339e170508f4102d033bca0867587a
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/world-map-generation.md 0c1e95b6b769eaa535a7617ed82d30e77432d362
Reviewed-Content-Hash: design/gdd/systems-index.md 40023b9062b841616c239abcf649fbf3b1be7778
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700

## Review — 2026-11-30 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L
Specialists: none (lean)
Blocking items: 0 | Recommended: 4
Summary: Round 5 recomputed every number the round-4 fix touched and all hold: the R3 L1 bounds for radius plus blend 52 and 55 (strip widths 12/11/9 and 8, beside-square heights 67/64/58 and 58/55/49, corner L values, brute-force check over every tile and every start z 38 to 61 of where L is at least 14), V8 55, V9 and its combination examples (240, 140, 144, 180, 20, -80), V10 and AC 14 fixtures, the AC 10 clamp fixtures (80 and 3 ticks), the cold band from height 29 (252), plus the speeds, temperatures, humidities and AC 25 thresholds. The 15 pure functions have one owner and one name across Core Rule 16, Interactions, Dependencies, Formulas and ACs; V1 to V12 are identical in Edge Cases, Tuning Knobs and AC 14; R1 to R9 are coherent; the claims about World & Map Generation (step limit 3 per shared edge, L1 limiter, start z 38 to 61, salts 1 to 11, vnoise signature), the registry and the index match their text. No blocking item remains.
Prior verdict resolved: Yes for the round-4 blocking item (R3 now bounded by L1; verified exact).
Findings:
- [RECOMMENDED] Edge Cases V10 (and AC 14 fixtures): the stated reason "a mountain or peak band that starts lower could put the mountain biome in [the start valley]" is only true below 32; the valley is at most 31 high, so a mountain or peak band at 32 to 47 would not reach it. The 48 floor is really the R3 six-step climb figure; reword the reason (the rule itself is harmless).
- [RECOMMENDED] Tuning Knobs (altitude band thresholds): "peak band at least 72" is stricter than V10 (peak at least 48); say it is advice tied to R4 so a reader does not take it for a load refusal.
- [RECOMMENDED] Cross-References: "The Stone Age exit and the node minimums need a temperate start" is attributed to Content Database, which only states the exit costs and the node minimum constraint; "needs a temperate start" is this GDD's inference.
- [RECOMMENDED] Registry (move_cost_pct output_range [50, 400], effective_speed note): still lacks "with the default limits" (Open Questions already asks its owner; unchanged since round 3).
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md aa589d3c58c7d7b661ebf1602c52adf141bb90d4
Reviewed-Content-Hash: design/registry/entities.yaml f632dbb305339e170508f4102d033bca0867587a
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/world-map-generation.md 0c1e95b6b769eaa535a7617ed82d30e77432d362
Reviewed-Content-Hash: design/gdd/systems-index.md b33bb1db105768d494935228d0254786711923a4
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c


## Review — 2026-12-01 — Verdict: APPROVED (alignment pass: 18-base palette and stale sibling text)
Review mode: lean · Workflow: standard · Reviewer: Gemini gemini-4-neon-medium via tools/delegate.py (runs pal-review-tbm 262 s NEEDS REVISION 5 blocking; tbm-fix-r2 317 s; pal-review-tbm2 245 s APPROVED 0 blocking, 5 recommended)
Summary: Deep water is now base 17 (shade 4, #24485A) and palette bases are 0 to 17, matching Voxel Rendering & Models. The first review also found stale text about sibling documents (World, Content Database, Simulation Core, index already approved), a snow-invariant precondition (ARCTIC_TEMP within 0 to 1023, explicit bound proposed for V9 at the next revision), V8 generalised to MAP_SIZE - 1 - MAP_SIZE // 2 - 8, and the 17 display names adopted: all fixed. Claude final check: registry clean, "Provisional" notes rewritten to "until implemented". Left open (recommended): V9 upper bound on ARCTIC_TEMP, V10 peak wording in Tuning Knobs, adopt Content Database proposed checks, header Status/Last Verified, registry referenced_by.
