# Review Log: World & Map Generation

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 5 | Recommended: 9
Summary: First review. All worked examples and stated numbers recompute (noise 401/456, river 72/8, land height 16, pad blend 15, column height 12, h0 range 9..32 from 1023*1024*24//1048576 = 23, start z >= 41, 4,194,304 columns, 8,388,608 triangles). The river, ford and deep-column invariants hold by construction. The problems are in the step sweep (its water bound does not propagate back, so lo <= hi is not guaranteed and the pad can break the sweep), in top-up (can cut the free region and break the reachability rule), in a false claim about the systems index, and in the earth-colour extent.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Formulas / Step sweep and Start pad: the claim "lo <= hi holds (the water bound is at least 10 and any two land neighbours differ by at most 6)" proves only hW vs hN. The water bound hi = water + 3 = 10 is applied only when a tile is visited, after its north and west neighbours are final, and lo = hN - 3 can be up to 29. Example: pad_level 32 (h0(start) = 32 is allowed), pad flat to start z + 8, blend to + 15, bank row at about start z + 16: the descent is at most 3 per row (32, 29, ... 11 at +15), so the bank tile has lo = 11 > hi = 10 and the map is refused by the invariant check. It gets worse off column 64, where the river centre line can sit up to about 4 tiles closer within the 8 columns of the flat pad (rc moves up to 0.535 tiles per column), so pad_level above about 22 already fails there. "The pad never reaches the water" is proved only for column 64 (the margin is one tile at the blend end, and the blend reaches 15 columns sideways). Core Rule 5 / AC 3, 7 and 11 (200 seeds, none refused) are therefore not guaranteed. Needs a two-sided sweep, a cap on pad_level from the distance to the bank, or a proof with the actual bound.
- [BLOCKING] Formulas / Start pad and AC 8: "every tile within 8 tiles has the same height" is not guaranteed after the sweep: the pad row at dist 8 gets lo = hN - 3, and the chain down from dist 15 only descends 21 in 7 rows; with pad_level 10 and h0 = 32 at dist 15 (22 apart) the pad row is raised to 11. Smaller cases hit the water bound above. State the limit or constrain pad_level.
- [BLOCKING] Core Rule 10 (c) / AC 10: top-up requires four free, reachable neighbours, which only prevents taking a node's last free neighbour. It does not prevent the new node from being a cut vertex of the free region (a plus-shaped clearing whose arms are held by diagonal nodes), after which a node whose only reachable neighbour was on the cut-off arm has none, against AC 10 and step (b) ("computed once"). The reachable set is not recomputed. Either require the free set to stay connected (recompute or check the candidate) or run the prune after top-up with a re-top-up loop.
- [BLOCKING] Dependencies, Cross-References, Open Questions (Systems index): "Construction and Voxel Rendering & Models are to be added there" and "the index does not list this dependency yet" are false: systems-index.md already lists World & Map Generation in the Depends On cell of Construction (row 10) and of Voxel Rendering & Models (row 5), and in the Dependency Map (lines 96 and 113). The Open Question "Systems index" is moot.
- [BLOCKING] Core Rule 11 vs Visual/Audio vs AC 21: earth is "on the start pad" (radius 8 flat, 17 x 17) in Rule 11, "within 3 tiles of the start tile" in Visual/Audio, and "on the clearing" (radius 7) in AC 21. Three different extents for one colour rule; pick one.
- [RECOMMENDED] Core Rule 2 / Formulas: `hash32` is left to "chosen at implementation"; a cross-platform map needs the exact function (Simulation Core pins its generator with parity fixtures). Pin it in the GDD, or say AC 20's golden hash is the only reference and the function is an ADR.
- [RECOMMENDED] Formulas: "all divisions are floor divisions" but negative numerators occur (rc, rw, vnoise deltas, ax // 32); GDScript `/` truncates. Say "use floori / floor_div" and add a test on a negative case.
- [RECOMMENDED] Formulas / River: rc range is 1024 to 1343 and rw is 48 to 111 (floor of (511 x W) // 512); the stated 1024 to 1344 and 48 to 112 are safe bounds, not the ranges. The "start z >= 41" holds either way.
- [RECOMMENDED] Core Rule 10 (c): ties in "smallest hash32" are not broken (use scan order). The step order "near for every kind, then area" versus "for each kind in the order" is ambiguous; state the loop nesting.
- [RECOMMENDED] Tuning Knobs: `RIVER_CENTRE_CUBES` safe range "40 to 60 % of the map" with wander 240 and half width 112 puts the start tile at z about 13 and the pad out of the map; the SHALLOW_BAND row says 1 breaks the step rule while its safe range includes 1 (the band absorbs 11 cubes of bank shift per column, so 1 is safe). Fix the ranges.
- [RECOMMENDED] Acceptance Criteria: no criterion tests the first-match order of the chance table, the noise functions (smooth, vnoise range 0 to 1023), the rc and rw ranges, the prune step on its own, or Core Rule 12 (AC 19 is N). Add them. AC 18 is typed A but needs a Content Database table that the approved Content Database GDD does not have yet; mark it N until then.
- [RECOMMENDED] Dependencies: Simulation Core row says "Hard" while Simulation Core lists World & Map Generation as Soft (one-way at game creation); align the wording.
- [RECOMMENDED] Core Rule 12 / Edge Cases: the "parameter change that moves the terrain is also a generator-version change, increased by hand" has no test; add a golden-hash test that fails when parameters change and the version does not (AC 20 covers the default seed only).
- [RECOMMENDED] Detailed Rules / Rule 6 and Rule 9: "holds by construction" is true for rivers and ford, but nodes block movement; state that walkable connectivity is about terrain only and that the clearing keeps the village free.
Reviewed-Content-Hash: design/gdd/world-map-generation.md 45888848ded9aaf52bcd3481569b5d83a9acca6f
Reviewed-Content-Hash: design/registry/entities.yaml f6516c904052277af39971108bd8d5b91cd59350
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/systems-index.md 05b812b5791bdeef02dde0c8d8ecd38d76c66d94
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 2 | Recommended: 9
Summary: Round 2. Everything in the terrain half re-verifies: the three hash32 goldens and corner 265 (recomputed in Python), the noise, river, pad, column-height and h0 examples, B = 13 (brute force: vnoise1 steps at most 29 and 39), G_min = 64, start z 38 to 61 (302 seeds: 39 to 60), and a full simulation of the document's rules over seeds 0, 4,294,967,295 and 1 to 300 shows no violation of step <= 3, land 9 to 32, deep/shallow beds, exact flat 17 x 17 pad, no land next to deep, pad >= 4 steps from water, one connected walkable region, one ford, column step <= 1; the step limiter proof is sound. The node half does not hold: top-up with the 8-neighbour candidate rule refuses about 3 % of seeds (6 of 202 in the AC 11 set), and AC 24's distinct-value floor is wrong for a uniform hash.
Prior verdict resolved: Yes for the five round-1 blocking items (sweep, pad flatness, top-up cut, index claim, earth extent); two new blocking items found.
Findings:
- [BLOCKING] Core Rule 10 (c) / Edge Cases / AC 11: the top-up candidate rule (all eight neighbours in R, tile removed from R after each node) leaves too few candidates, so the map is refused for some seeds with the default parameters. Simulated per the document's own rules (hash32, salts 6 to 11, defaults of Formulas): seeds 13 (bush, near), 26, 53, 83, 98, 131 (bush, area) are refused, 6 of the 202 seeds 0, 4,294,967,295, 1 to 200, all six inside AC 11's 1 to 200; seeds 201 to 700 refuse 15 of 500 (bush, rock, near and area). Seed 26 needs one more bush while 605 eligible reachable tiles remain that fail only the eight-neighbour test (checkerboard spacing: the new node's tile and its eight neighbours are both barred). AC 11 ("none is refused") and Edge Cases ("rare", AC 11 checks 200 seeds) are false as written. The no-cut proof itself is correct (fresh reachability check: 0 unreachable nodes in all non-refused maps); the supply is the problem. Needs a candidate rule with more supply (for example four free reachable sides plus a connectivity test of R minus the tile, or top-up before sealing), larger natural counts, or an explicit seed-retry rule with AC 11 rewritten.
- [BLOCKING] AC 24: "1,000 consecutive values of `corner` ... use at least 900 distinct values" is wrong: 1,000 draws from 1,024 values give about 640 distinct on average (computed: 640 and 621 for two input patterns). A correct hash32 fails this criterion. Use a statistic that holds (for example at least 550 distinct, or a bucket chi-square) or a count over far more samples.
- [RECOMMENDED] Core Rule 10 (a) / Game Feel: with TREE_CHANCE 55 % forest regions seal. In seed 13 the whole start pocket is ringed by firs and the reachable set R holds only the pocket (172 eligible tiles, one rock, no bush within 20); the village starts walled in. Cap tree density or guarantee an opening in the clearing ring before the first minute.
- [RECOMMENDED] Core Rule 7: "it can only lower a hill, never raise one, except under the start pad": the blend ring target T can also be above h0 (pad_level above h0), so the limiter input is raised there. Say "T" rather than the hills.
- [RECOMMENDED] Dependencies (Save/Load row) and Cross-References: "row 6 lists Simulation Core and Content Database only" is a mislabel: Save/Load is row 22 of the table (item 6 of the Core Layer in the Dependency Map); row 6 is Time Controls. The substance is true.
- [RECOMMENDED] Formulas (Bank step): "the largest steps seen are well inside them" is not true for rw: observed 3 equals the bound 3 (rc 9 of 10, nb 10 of 13). Say "never above".
- [RECOMMENDED] Tuning Knobs: `FORD_MIN` 32 and `FORD_MAX` 95 are hard-coded for 128 tiles and are not knobs, although MAP_SIZE 96 to 256 is a safe range; add them or tie them to MAP_SIZE.
- [RECOMMENDED] Core Rule 11 versus Visual/Audio: "within 2 tiles of water" has no metric in Rule 11 (Visual/Audio says Chebyshev); say Chebyshev in both and in AC 21.
- [RECOMMENDED] Tuning Knobs (RIVER_WANDER 240): the default pad checks fail at 240 through `PAD_LEVEL_MAX <= 4 + 3 m` (G_min 32, m 2), not through `m >= 1`; the safe range should carry the PAD_LEVEL_MAX condition.
- [RECOMMENDED] Acceptance Criteria 5 and 7: AC 5 says the ford columns "hold none and hold only shallow_water across the river" in one clause; split it. AC 18 and 19 stay N until Content Database and Save/Load tables exist (correct).
- [RECOMMENDED] Core Rule 10 (c): the refusal message in AC 12 and Edge Cases uses different wording ("not enough nodes of kind K within R tiles of the start" versus "names the node kind and the radius"); pin one string.
Reviewed-Content-Hash: design/gdd/world-map-generation.md 485f023ca4fa53c8a659083d991201848e65e593
Reviewed-Content-Hash: design/registry/entities.yaml f6516c904052277af39971108bd8d5b91cd59350
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/systems-index.md 05b812b5791bdeef02dde0c8d8ecd38d76c66d94
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 2 | Recommended: 9
Summary: Round 3. The node half now holds: simulating the document's own rules (open lanes, exact top-up test, edge-row exclusion as written in Core Rule 10 (a)) over seeds 0, 4,294,967,295, 1 to 1,200 and 800 further seeds (1,201 to 1,800, 200 random 32-bit) gives 0 refusals, 0 nodes without a reachable free neighbour, 0 natural nodes on a lane, 0 nodes on invalid tiles, every near/area minimum met, at least 1,433 candidate tiles left at the end of top-up. Hash goldens, AC 24 count 640, RIVER_WANDER 192/194, FORD 32/95, B, G_min, start z and all worked examples recompute, and the sibling and index claims are true. Two blocking problems remain: a contradiction about how the resource minimums are validated at load, and wrong sample statistics in Core Rule 10 (c) and AC 24 (they came from a script that let nodes stand on the map-edge row, against rule (a)).
Prior verdict resolved: Yes for both round-2 blocking items (top-up refusals: none under the document's rules; AC 24 floor: now correct); two new blocking items.
Findings:
- [BLOCKING] Formulas (Resource minimums) vs Edge Cases vs AC 18 vs Tuning Knobs: three incompatible load rules for the minimums. Formulas says "The area minima are validated at load ... only as 'greater than 0'; the factor of 3 is a design margin, not a computed value"; AC 18 and Tuning Knobs make `AREA_MIN` below 3 x net (27, 6, 42) a load refusal; Edge Cases says "a minimum of 0 or below the Content Database's net count" is refused, which as written also hits the default `NEAR_MIN` (4 firs, 1 rock, 3 bushes, all below the net 9, 2, 14). Pick one rule (AREA_MIN >= 3 x net, NEAR_MIN >= 1 and below AREA_MIN) and use it in all four places.
- [BLOCKING] Core Rule 10 (c) and AC 24: stated sample numbers are wrong. "at least 10,709 tiles" in `R` in every map examined is false under the document's rules: the smallest `R` over 2,000 maps re-simulated is 10,377 (seeds from 1,201 up) and 10,645 inside AC 11's own range. The 96 % lane-tile figure does hold (minimum 96.7 %). AC 24 says the standard deviation of the distinct count is "about 15"; measured over 2,000 seeds it is 10.05 (mean 638.8, range 599 to 668), and the stated "614 to 653" is only a sample range. The conclusions (floor 500, golden 640) stay right. Cause: the earlier script treated map-edge tiles as allowed node tiles (it skipped out-of-bounds neighbours); Core Rule 10 (a) forbids them. Re-state the figures from a run that follows the rule (or say "about 10,400 or more").
- [RECOMMENDED] Core Rule 10 (c) / Edge Cases: "cannot fail with the default parameters" is evidence, not proof (1,202 + 800 seeds clean, margin of at least 1,433 spare candidates against at most 40 additions). Say "has not occurred in N seeds and the margin is large" and state what the game-start flow does if a refusal ever occurs.
- [RECOMMENDED] Core Rule 10 (c): "within the radius" does not say inclusive; write `dx² + dz² <= radius²` (tile indices from the start tile), since it changes the node list and the golden hash.
- [RECOMMENDED] Core Rule 10 (a) / Tuning Knobs: `LANE_SPACING` "0 only in test fixtures" has no rule (posmod by 0 is undefined); define 0 as "no lanes".
- [RECOMMENDED] Tuning Knobs: `NEAR_RADIUS` 12 to 30 and `AREA_RADIUS` 24 to 48 overlap (near 30, area 24); require near < area. The safe ranges of the radii and minimums are not verified together.
- [RECOMMENDED] Visual/Audio, AC 21, Open Questions: the lanes put a one-tile free grid every 8 tiles through every forest; nothing says how that reads against "a dense dark mass" (art bible). Add it to AC 21's sign-off and to Open Questions.
- [RECOMMENDED] Player Fantasy / Core Rule 10: bushes are topped up in about 80 % of maps (natural count within 32 tiles averaged 35 of the 45 needed over 40 seeds); top-up bushes ignore the forest value, so "berry bushes where the forest thins" is often a hash placement. Fine for MVP; say so, or add a forest-edge preference to the bush candidates.
- [RECOMMENDED] AC 10: "no natural node stands on an open lane" needs a test hook that exposes the natural list before top-up; say so. AC 24 has a stray "; ;".
- [RECOMMENDED] Tuning Knobs (`LANE_SPACING` too high): at any spacing the lanes keep the village open; "forests can seal large areas" only concerns blocks between lanes. Reword. States table: "parameters invalid" is a load refusal (Edge Cases), not a map build refusal.
- [RECOMMENDED] Core Rule 12 / AC 20 / AC 31: no golden hash value is written in the text, so nothing is stale; add one line that the seed-1 hash and generator version are recorded at implementation after the lane rule was added.
Reviewed-Content-Hash: design/gdd/world-map-generation.md 63c6a97b376f1811298b76366ac3a0c6c8540798
Reviewed-Content-Hash: design/registry/entities.yaml f6516c904052277af39971108bd8d5b91cd59350
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/systems-index.md 05b812b5791bdeef02dde0c8d8ecd38d76c66d94
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 2 | Recommended: 6
Summary: Round 4. The round-3 fixes hold: the node-minimum rule (AREA_MIN >= 3 x net 27/6/42; 0 <= NEAR_MIN <= AREA_MIN; NEAR_RADIUS < AREA_RADIUS; LANE_SPACING 4 to 16) reads the same in Formulas, Edge Cases, Tuning Knobs, AC 18 and Core Rule 10; defaults satisfy it; all rule and AC cross-references and the sibling and index claims resolve; goldens, examples and G_min/B/start z recompute; re-simulation of the document's rules over seeds 2,000 to 2,149, 60 random 32-bit seeds and the extreme radius corners (12/28, 24/28, 12/48 with NEAR_MIN 10/3/10) gives no refusal, no node without a reachable free neighbour, all minimums met. Two Tuning Knobs safe ranges are wrong against the stated invariants.
Prior verdict resolved: Yes for both round-3 blocking items; two new blocking items (both in Tuning Knobs).
Findings:
- [BLOCKING] Tuning Knobs (`HILL_AMPLITUDE` safe range 4 to 28): land height is `9 + (1023 x 1024 x A) // 1048576`; this is 32 only up to A = 24 (23). At A = 25 it is 33 and at 28 it is 36, which breaks Core Rule 5 ("at most 32"), the Formulas output ranges (h0 9 to 32, h and column_height 4 to 32, proof item (v) `H <= 32`) and AC 7 (land 9 to 32). Cap the range at 24, or raise the 32 limit everywhere and derive it from LAND_MIN + A - 1.
- [BLOCKING] Tuning Knobs (`MAX_TILE_STEP` safe range 1 to 4) vs Core Rule 5, Formulas (step limiter, proof items (ii) and (iv), `Lo` cone, pad rule `4 + 3 x m`) and AC 7/28: the step limiter and the proofs use the literal 3, and the water beds themselves differ by 3 (deep 4, shallow 7), so a value of 1 or 2 breaks the invariant by definition (and 1 would give land at 8, under LAND_MIN), while 4 breaks AC 7's "at most 3". Either fix the knob at 3 (not a knob) or write every formula with MAX_TILE_STEP and state the real safe range (3 only, given the beds).
- [RECOMMENDED] AC 18 vs Edge Cases: Edge Cases lists "a radius that is not a whole number" and "a size that does not match the river and start rules" as load refusals; AC 18's list does not name them. Make the two lists identical.
- [RECOMMENDED] States table vs "After a refusal ... the previous game, if any, is kept": Refused leaves only to Not built, so a previously Built map would be dropped; say Refused returns to the previous state.
- [RECOMMENDED] Edge Cases (top-up): "the exact test ... accepts every tile whose removal keeps it connected" omits conditions (ii) and (iii); say "keeps R connected and every neighbouring node attached".
- [RECOMMENDED] Tuning Knobs (`MAP_SIZE` 96 to 256, `RIVER_CENTRE_CUBES` as percentages, AC 4, "0 to 2047"): several numbers are only valid at 128 tiles; mark MAP_SIZE as fixed in M1 or list which values scale with it.
- [RECOMMENDED] AC 20 and AC 31: the seed-1 golden hash and generator version do not exist yet; the criteria are testable only once implementation records them. State that the story that adds the generator records them.
- [RECOMMENDED] Core Rule 10 (c) sample statistics: smallest `R` 10,377, 1,433 spare candidates and bush average 35 of 45 are reproducible only by the old scripts; spot re-runs (R at least 10,745 over 210 new seeds, lane share at least 96.9 %) agree with the "more than 10,000" and "96 %" wording, so no change is required; consider moving the numbers to an evidence note.
Reviewed-Content-Hash: design/gdd/world-map-generation.md c42d84e0a37573fba90eb897413e3389ddf4d1a4
Reviewed-Content-Hash: design/registry/entities.yaml f6516c904052277af39971108bd8d5b91cd59350
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/systems-index.md 05b812b5791bdeef02dde0c8d8ecd38d76c66d94
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c

## Review � 2026-11-30 � Verdict: APPROVED
Review mode: lean � Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 0 | Recommended: 5
Summary: Round 5 (last allowed). Both round-4 blocking items hold: HILL_AMPLITUDE 4 to 24 (general bound 9 + (1023 x A) // 1024, 32 at 24, refused above) and the fixed MAX_TILE_STEP = 3 read the same in Core Rule 5, Formulas, Edge Cases, Tuning Knobs and ACs 7, 18 and 28; goldens, examples, B, G_min, m and the start rows recompute. A new grid of knob corners (RIVER_CENTRE 900/1184/1400, RIVER_WANDER 0/192, HALF_WIDTH 72/112, SHALLOW_BAND 1 to 3, FORD 1/6, AMPLITUDE 4/24, RAMP 4/30, PAD radius 6/12, blend +4/+10, PAD_LEVEL_MAX 10/16/22, GAP 19/28; 1,191 runs of those that pass the document's load checks, on seeds 0, 4,294,967,295 and one random) gave no step above 3, no land outside 9 to 32, no land next to deep water, a flat pad on land at least m steps from water, all walkable tiles connected and the ford the only crossing. Top-up at NEAR 12 / AREA 28 and 48 with NEAR_MIN 10/3/10 and START_CLEAR_RADIUS 10 gave no refusal. Siblings and index claims are true. Only non-blocking gaps remain.
Prior verdict resolved: Yes (both round-4 blocking items).
Findings:
- [RECOMMENDED] Formulas (variable table) / Tuning Knobs: `LAND_MIN` is listed as "data file" (a knob by the document's own rule) but has no knob row, and only 9 or 10 keep "land is at least LAND_MIN" true (land next to shallow water is at least 10, so 11 or more breaks it; `pad_level` also uses `LAND_MIN + 1`). Make it a fixed constant like `MAX_TILE_STEP`.
- [RECOMMENDED] Formulas / Tuning Knobs: `RIVER_WIDTH_VARIATION_CUBES` and the noise cell sizes P (56, 40, 28, 8, 14, 7) are data that feed `B` (the bound 13 is only valid for P = 56 and 40 and variation 32) but have no knob row or fixed-constant statement; `STRAY_CHANCE` and the `ROCK_*` / `OUTCROP_*` values have no safe range ("see Formulas").
- [RECOMMENDED] Tuning Knobs (`RIVER_HALF_WIDTH_CUBES` deep-core condition `half width - variation - 16 x SHALLOW_BAND >= 8` and `RIVER_CENTRE_CUBES` "south bank under 4 tiles"): these checks are named only in the table; Edge Cases, Formulas and AC 18 do not list them as load refusals, so a value that breaks them is not refused by anything written down.
- [RECOMMENDED] Tuning Knobs (`MAP_SIZE` 96 to 256) vs Simulation Core (Tuning Knobs: "`MAP_SIZE` ... fixed on purpose, not knobs"): one document offers a safe range, the other says it is not a knob. Say that M1 fixes it at 128 and that 96 to 256 is only the range the formulas were written to scale over.
- [RECOMMENDED] Core Rule 10 (c) statistics ("at most 40 additions", 10,377, 1,433, 96.7 %): reproducible only by old scripts; spot runs agree with the "more than 10,000" and "96 %" wording, so no change is required; consider an evidence note.
Reviewed-Content-Hash: design/gdd/world-map-generation.md 0c1e95b6b769eaa535a7617ed82d30e77432d362
Reviewed-Content-Hash: design/registry/entities.yaml f6516c904052277af39971108bd8d5b91cd59350
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/systems-index.md 05b812b5791bdeef02dde0c8d8ecd38d76c66d94
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c

## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 2 | Recommended: 6
Summary: Round 6, first review of the mountains, biomes and terrain-modifiers revision. R1 to R9 of the Terrain GDD are met in the text, and the numbers hold: the hash goldens, the worked examples (seed 1 tiles (5,100), (74,127), (84,66), (60,120); seeds 37 and 14), the 96 x 16 repair fixture (352 peaks, 1 round, 22 tiles), the exact Chebyshev chamfer (full-map brute force), the step-limiter proofs and the valley and 31 + 3L bounds all recompute; my own run over seeds 3000 to 3150 plus 40 random seeds (191 maps) and 72 knob-end runs gave no refusal and no invariant failure, and the author's 1,402-seed statistics reproduce. Two claims about the registry and the systems index are stale or false, so the revision needs one small pass before approval.
Prior verdict resolved: Yes (round 5 was APPROVED for the gentle-hills form; this is the first review of the revised text).
Findings:
- [BLOCKING] Cross-References (row on `ground_column_height`) and Open Questions ("The registry"): both say the registry entry "still says 4 to 32" / "has `ground_column_height` with output range [4, 32]" and that the registry owner must change it. `design/registry/entities.yaml` already has `output_range: [4, 96]` and a note about the mountain revision, so the claim about the registry is false. State that the registry already says 4 to 96 (or drop the open question).
- [BLOCKING] Dependencies (Save/Load row): "Save/Load is row 22 of its table (item 6 of the Core Layer in its Dependency Map)". Row 22 is right, but since Terrain, Biomes & Modifiers became item 1 of the Core Layer, Save/Load is item 7 there (item 6 is Resources & Goods). Fix the item number (or drop it).
- [RECOMMENDED] Edge Cases vs Acceptance Criterion 18 vs Tuning Knobs: the load-refusal list is not identical. Edge Cases names "a start valley radius `R_V` above 55 (Terrain V8)" and AC 18 does not; the `AREA_RADIUS` knob row names the Terrain V7 condition (`AREA_RADIUS` above `START_BIOME_RADIUS`) and neither Edge Cases nor AC 18 does. Say in all three that V7 and V8 are Terrain refusals, or list them in all three.
- [RECOMMENDED] Formulas (step-limiter proof items v, vii, viii; Peak repair c and e) and AC 8: "`Lo` ≤ `pad_level` ≤ 16" holds only for `PAD_LEVEL_MAX` 16, but the knob row allows `PAD_LEVEL_MAX` up to 4 + 3 × m (a run with `START_RIVER_GAP` 24 and `PAD_LEVEL_MAX` 22 gave a pad level of 19). The conclusions still hold because `pad_level` ≤ max(10, h0(start)) ≤ 31 (all invariants passed in those runs); restate the bound as min(`PAD_LEVEL_MAX`, 31) and AC 8's "at most 16" as "at most `PAD_LEVEL_MAX`".
- [RECOMMENDED] Formulas (`R_V` variable row) and Tuning Knobs (`FOOT_START`): "R_V ... 36 to 55" and "35 at the lowest `R_V` of 36" assume `AREA_RADIUS` 32; the `AREA_RADIUS` knob goes down to 28 and Terrain V7 only needs `START_BIOME_RADIUS` ≥ `AREA_RADIUS`, so `R_V` can be 32. Say "36 with the default `AREA_RADIUS`" or tie the range to `AREA_RADIUS` + 4.
- [RECOMMENDED] Acceptance Criteria: no criterion pins the new foothill and mountain formulas (`lift`, `base`, `mm`, `mt`, `T`); AC 32 checks only global bounds and AC 20's golden hash does not exist until implementation. Add a fixture or the two worked examples of Formulas (seed 1 tile (5,100): T = H = 41; tile (74,127): H = 79).
- [RECOMMENDED] AC 34 and AC 36 to 39 are typed N as a whole; the exact `water_distance` half of AC 34 needs no Terrain data and AC 33 already allows a fixture with the Terrain GDD's M1 data, so these can be split or typed A with that fixture, leaving N only for the Content Database tables.
- [RECOMMENDED] AC 28: "random target heights from 4 to 96" for land tiles breaks the proof premise `T` ≥ 9 on land (4 and 7 are water beds); say 9 to 96 for land. AC 20 and AC 31 still say the hash is recorded "after the lane rule"; the sentence now refers to the revision.
Reviewed-Content-Hash: design/gdd/world-map-generation.md 04ead86e24d56755bc47989461ddf1a2e9ad5717
Reviewed-Content-Hash: design/registry/entities.yaml e7cc3c498f968dd33f070095ff2a53fe1768d992
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md aa589d3c58c7d7b661ebf1602c52adf141bb90d4
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/systems-index.md a1a0c883e9cc29d09c122ee9fdb72c952ee84783
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c

## Review — 2026-11-30 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 0 | Recommended: 5
Summary: Round 7, re-review of the mountains, biomes and terrain-modifiers revision after the round-6 fixer. Both round-6 blocking items hold (registry `ground_column_height` already reads [4, 96]; Save/Load is item 7 of the Core Layer, row 22). Every number the fixer changed recomputes: AC 40 (all eight fixtures and the two seed-1 tiles), AC 18 fixtures (44 + 12 gives 56, refused; 43 + 12 gives 55, loads; 31 with AREA_RADIUS 32 refused), R_V 32 to 55, FOOT_START up to 31, the bound P = min(PAD_LEVEL_MAX, 31) and AC 28. My own runs (seeds 5000 to 5120 plus 40 random seeds, 161 maps with nodes; 64 corner runs with R_V 32, AREA_RADIUS 28 and 48, GAP 24 and 28 with PAD_LEVEL_MAX 22, 30 and 34, PAD_LEVEL_MAX 10; AC 32, 35, 36, 37 checked on seeds 0, 4,294,967,295 and 1 to 400) gave no refusal and no invariant failure (step, land 9 to HEIGHT_MAX, valley 31, 31 + 3L, flat pad, connectivity, peaks non-walkable, node rules, minimums, temperate start); at most 3 repair rounds. Remaining gaps are load rules that are only safe ranges, not refusals.
Prior verdict resolved: Yes (both round-6 blocking items; the six recommended items were addressed too).
Findings:
- [RECOMMENDED] Formulas (Peak repair c, e; proof items v, vii) / Edge Cases refusal list: the proofs need `PEAK_MIN` (first non-walkable band) above 31, but nothing refuses a band table where it is lower. Terrain V10 bounds only the bands with ids highland (32), mountain and peak (48), so a table with `hills` (16) non-walkable passes V1 to V12 and the world list, and then the start valley is not walkable. Add "the first non-walkable band starts below 32" to the refusals (Edge Cases, AC 18).
- [RECOMMENDED] Formulas (proof item iv "`pad_level` >= 10") / Tuning Knobs (`PAD_LEVEL_MAX` 10 to 4 + 3 x m) / AC 18: only the upper bound is a load check. `PAD_LEVEL_MAX` 5 passes `m >= 1`, `PAD_LEVEL_MAX <= 4 + 3 x m`, `B <= 16 x SHALLOW_BAND` and gives a flat pad of land at height 5 (below `WATER_LEVEL`; run with seed 1). Refuse below 10 or write `pad_level = max(LAND_MIN + 1, min(...))`; same for other divisors and ramps that are only safe ranges (`INLAND_RAMP` 0, `PAD_BLEND_END` equal to `PAD_FLAT_RADIUS`).
- [RECOMMENDED] Tuning Knobs (`RIVER_HALF_WIDTH_CUBES` deep-core check, `RIVER_CENTRE_CUBES` south bank under 4 tiles, `FORD_MIN - FORD_HALF_LENGTH >= 0`) vs Edge Cases and AC 18: these checks are named only in the knob table; the refusal lists say "a size that does not match the river and start rules". Name them in all three lists (carried over from round 5).
- [RECOMMENDED] Acceptance Criteria 33: typed N, but its fixture part (96 x 16 map, seeds 37 and 14) runs now with the Terrain Milestone 1 data, like ACs 34 to 39 which are typed "A / N". Type it "A / N" too.
- [RECOMMENDED] Tuning Knobs (`MAP_SIZE` 96 to 256) vs Simulation Core Tuning Knobs ("`MAP_SIZE` ... fixed on purpose, not knobs"): one document offers a safe range, the other says it is not a knob. Say that Milestone 1 fixes it at 128 (carried over from round 5).
Reviewed-Content-Hash: design/gdd/world-map-generation.md 7bc0c73986a201e965fef0e483b9a829ae3cfe05
Reviewed-Content-Hash: design/registry/entities.yaml e7cc3c498f968dd33f070095ff2a53fe1768d992
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md aa589d3c58c7d7b661ebf1602c52adf141bb90d4
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md 92cd987247d21ce1e8ba097e7315389ddf13e0bc
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/systems-index.md dd3469b98c29199aaf82986f6f38d58123445ea6
Reviewed-Content-Hash: design/art/art-bible.md 3ab8943e6ca56ccd0b65fb94ca67f6e8a738460c


## Review — 2026-12-01 — Verdict: APPROVED (alignment pass: 18-base palette and stale sibling text)
Review mode: lean · Workflow: standard · Reviewer: Gemini gemini-4-neon-medium via tools/delegate.py (runs pal-review-wmg 292 s NEEDS REVISION 4 blocking; wmg-fix-r2 246 s; pal-review-wmg2 259 s APPROVED 0 blocking, 5 recommended)
Summary: Deep water is base 17 shade 4 and bases are 0 to 17, matching Voxel Rendering & Models. Stale text fixed: shallow water now slows movement (Terrain +40), Content Database has its twelve tables, Simulation Core reads the map at creation or load and through tile queries, the index row is Approved, V8 general form. Claude final check: registry clean, the stale phrases are gone (grep 0), STATUS OK and no unexpected changes. Left open (recommended): W1 wording (fixed reference counts, not recomputed at load), W12 for custom-named non-walkable bands, which Tuning Knobs bounds are hard refusals, P/LAND_MIN/RIVER_WIDTH_VARIATION_CUBES rows, header.
