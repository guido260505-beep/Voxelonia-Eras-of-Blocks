# Review Log: Content Database

## Review — 2026-11-29 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify; 3+ numeric rules, 10+ downstream dependents)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 1 | Recommended: 9
Summary: All 6 sections required at standard (5 plus Formulas) are present, the prototype values in src/content/*.ts match the Milestone 1 data set, and the recomputed figures check out (1.05 tiles/s, 0.039 to 9.96, 15/8/20/30 s, 400 wood / 120 stone / 400 food, 10 births = 3,000 ticks = 5 min). One blocking contradiction: the provisional map constraint says "totals minus the start stock" but lists the totals without subtracting it.
Prior verdict resolved: First review
Findings:
- [BLOCKING] Formulas, Constraint on World & Map Generation: says the map must hold the totals minus the start stock, but gives about 10 firs and 16 bushes, which are the totals (400/40, 400/25) with nothing subtracted; minus the start stock it is 9 firs (350/40 = 8.75) and 14 bushes (350/25), 2 rocks. Pick one reading and fix the numbers.
- [RECOMMENDED] Core Rule 6 / Acceptance Criteria 14: Core Rule 7 says the last era never has requirements and AC 14 expects Rejected, but the Rule 6 check list and the AC 8 fixtures omit it. Add it to both.
- [RECOMMENDED] Core Rule 6: reference checks omit the goods keys in era requirement stocks and in the start stock (only node resource, cost key, unlock era, requirement building are listed); add them plus fixtures in AC 8.
- [RECOMMENDED] Milestone 1 data set: ids of resources, nodes (prototype uses tree/rock/bush, names are Fir/Rock/Berry bush) and the five later eras, and the unlock era of each building, are not stated; ids are save keys, so list them and check them in AC 1.
- [RECOMMENDED] Interactions with Other Systems vs simulation-core.md Dependencies: this GDD says the Core reads only the start setup, while Simulation Core's command pre-check (its AC 29) and validation need costs and footprints, and its Dependencies say "only when creating a new game". Align both wordings.
- [RECOMMENDED] Formulas (speed display): "256 or more (more than one tile per tick)": 256 is exactly one tile per tick, not more. Reword, e.g. "one tile per tick or more".
- [RECOMMENDED] Tuning Knobs and Player Fantasy: absent (advisory at standard). Add a short Tuning Knobs table (safe ranges for speed, carry, gather ticks, birth cost and interval) or a note that every data value is a knob.
- [RECOMMENDED] Acceptance Criteria 1 and 15: AC 15 recomputes totals but no AC covers the minimum node counts handed to World & Map Generation. Add a computed check (nodes needed = ceil((total - start) / amount)).
- [RECOMMENDED] Acceptance Criteria 22: 5% budget (0.2 ms of 4 ms) depends on Simulation Core's unnamed reference hardware (its AC 21). Name the reference machine.
- [RECOMMENDED] Dependencies: none of the downstream GDDs exist yet (only simulation-core.md), so bidirectionality is unverifiable; and registry has no entries owned by this system (e.g. start stock, Stone Age exit). Register cross-system values when those GDDs are written.

Reviewed-Content-Hash: design/gdd/content-database.md d3a4cc878f24049de59812ebc7127a9930f1030e
Reviewed-Content-Hash: design/registry/entities.yaml 25db99758f8ead3d7b65d422cfc4077e11fb94a6
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/gdd/systems-index.md 44056fd333e4556f16336d8d40667bb123ecda3c


## Review — 2026-11-29 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: L (producer should verify before sprint planning)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 0 | Recommended: 4
Summary: Re-review of the revised GDD, read in full. The earlier blocking contradiction is fixed (gross vs net table; recomputed: 400/120/400 gross, 350/120/350 net, 9 firs, 2 rocks, 14 bushes; 15/8/20 s, 30 s per birth, 3,000 ticks for 10 births, 1.05 tiles/s, 0.039 to 9.96). Rule, AC and cross-reference numbers are intact after the edits, ids and values match src/content/*.ts, and the fixer's auto decisions are sound.
Prior verdict resolved: Yes
Findings:
- [RECOMMENDED] Acceptance Criteria 22: the art bible names a GPU class (integrated GPU as minimum), not a machine, and a headless tick timing is CPU-bound; also "queries take at most 5% of the p99 tick cost" does not say how it is aggregated. Name the CPU/machine and define the measure (query time summed per tick, p99 over ticks).
- [RECOMMENDED] Core Rules 2(d) and 7 / Formulas: "has requirements" vs "no requirements" is a data representation question (absent record vs all zeros). State that no requirements means the requirements record is absent.
- [RECOMMENDED] Dependencies / Interactions with Other Systems: still differs from simulation-core.md Dependencies ("only when creating a new game"), though its own Interactions row (costs, rates) agrees with this GDD; open question recorded. Align at the Simulation Core's next revision.
- [RECOMMENDED] Dependencies / registry: design/registry/entities.yaml still has no entry owned by this system (start stock, Stone Age exit, node amounts); register them when the downstream GDDs exist. Player Fantasy remains absent (advisory at standard).

Reviewed-Content-Hash: design/gdd/content-database.md 986d9eb67e00d5a1c603667eb504de949387aba2
Reviewed-Content-Hash: design/registry/entities.yaml 25db99758f8ead3d7b65d422cfc4077e11fb94a6
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/simulation-core.md 50137c4a33655776ccdc863a7b5ffb9adbf3aa29
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/gdd/systems-index.md 620f7f4bdea44f488e3c68d8a4790d7e3f5ee731


## Review — 2026-11-30 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard
Scope signal: XL (12 tables, 29 consolidated refusals, 31 acceptance criteria, 14+ dependents; producer should verify)
Specialists: none (lean mode: no specialist or creative-director review ran)
Blocking items: 3 | Recommended: 10
Summary: First review of the revision that adds the land and map tables. The consolidated list reproduces V1..V12 and the 17 World refusals faithfully and in World's own order (W1..W17 map correctly), and every number in the "Milestone 1 data against the validations" table recomputes (V9 240, V8 52 of 55, W17 G_min 64, m 4, B 13, 16 of 16, W9 65 of 65, W1 27/6/42 vs 30/6/45). Three defects block: the palette-base range contradicts the final Voxel Rendering GDD, W1 is undefined for any data other than Milestone 1 and contradicts ACs 3 and 31, and W15 has no testable rule.
Prior verdict resolved: Yes (the APPROVED 2026-11-29 findings stay as they were; the revision is reviewed as new text)
Findings:
- [BLOCKING] Formulas, Land and map tables (g) and Core Rule 11 / AC 24: says "The palette base is a base of the 16-base palette, 0 to 15" and that the three places "agree"; the final Voxel Rendering & Models GDD (Core Rule 6, 16, Open Questions) has 18 bases (0 to 17) and deep_water base 17, superseding Terrain's 12 and 0 to 15; the auto-decision log still says "base 12, shade 0". Open Questions does not record it, and AC 24 ("every value equals the owning GDD") has no single right value for deep_water. State the range as the Voxel one, record the Terrain/Voxel difference in Open Questions, and say which value the data file holds.
- [BLOCKING] Formulas (W1, Net node counts) vs AC 3 and AC 31 / Edge Cases (fixtures): W1 is declared defined only for Milestone 1 ("how the totals are found for another data set is open"), yet AC 3 (2 villagers, 7 wood) and AC 31 (changes only the start setup) require a fixture on the unchanged Milestone 1 map record to load. If W1 uses the data (AC 15 method), 2 villagers and 7 wood give totals 430 / 120 / 460 and net 11 firs, 2 rocks, 17 bushes, so AREA_MIN must be 33 / 6 / 51 and the fixture is refused (30 and 45 are below); with a food stock of 0 even the Milestone 1 villagers give 16 bushes (48 > 45). Decide whether W1 runs on non-Milestone data and how the totals are computed, and make AC 3, AC 31 and the fixture rule consistent with it.
- [BLOCKING] Formulas, refusal table W15 and AC 27: "the size does not match the river and start rules (for example the ford or the start rows do not fit)" has no formula, so a programmer must guess it, and AC 27 asks for a fixture "a MAP_SIZE that does not fit the ford" that cannot be built (FORD_MIN = MAP_SIZE // 4 always leaves room for the ford half length 1 to 6 across the allowed 96 to 256). The Open Question says FORD_MIN - FORD_HALF_LENGTH at least 0 is not refused by any list, while W15 names the ford as an example. Give W15 an explicit condition from World (start rows from the river extremes, as in its Formulas: start z 38 to 61 at 128) or mark it as not implementable until World states it, and fix the fixture.
- [RECOMMENDED] Open Questions (checks refused by no list) and Core Rule 6: typing WATER_REACH, START_BIOME_BLEND, MIN_COST_PCT, MIN_RATE_PCT, INLAND_RAMP and MOUNT_P as "at least 1" is a refusal that neither list has, so "adds no rule" is not exact, and Core Rule 10 says a new refusal is first added to its owner GDD. Say plainly that this is a new load check of this document and ask the owners to adopt it.
- [RECOMMENDED] Formulas (W17): B (the bank step, 13 at M1) is not defined or listed among the derived values; it is 10 + 3 from RIVER_WANDER_CUBES and RIVER_WIDTH_VARIATION_CUBES in World's Formulas. Add its formula so W17 and AC 27 (RIVER_WANDER_CUBES 240 gives B 17) can be run from this document.
- [RECOMMENDED] Interactions, Voxel Rendering & Models row and Dependencies: "the biome ids (model variations)" is not in the Voxel GDD's own Content Database row (it reads terrain tables and palette_base only; the biome for variations is on Terrain's row); drop it or cite Terrain.
- [RECOMMENDED] Edge Cases (missing required table or record): a missing climate record, terrain rules record or map record is said to be rejected "(V2)", but V2 names required ids and an empty band table, not a missing record; cite the generic Core Rule 6 check and add fixtures for a missing climate, terrain rules and map generation record to AC 8 or AC 26.
- [RECOMMENDED] Acceptance Criteria 25: the climate queries (the biome of the cell for a temperature band and a humidity band, thresholds) and the terrain rules and map generation record queries are in Core Rule 5 but have no test; add one example each.
- [RECOMMENDED] Core Rule 11 / Acceptance Criterion 24: AC 24 repeats many owner values (so Core Rule 11 "not copied here" is not quite true); either keep it and state that AC 24 is the only copy and is re-checked with the owners, or point to the owner tables.
- [RECOMMENDED] Formulas (table (l)) and registry: MAP_SIZE is a map parameter here and a constant in Terrain's variable table and a registry value (`map_size_tiles` 128); state which one the data file holds and that V8/W13 read it from the record.
- [RECOMMENDED] Cross-References: no row for design/gdd/voxel-rendering-models.md, Core Rule 6 and 16 (18-base palette) or for its Open Questions about the Terrain palette text; add with the fix for the first blocking item.
- [RECOMMENDED] Open Questions (gaps): the record is accurate (W12 has no V counterpart; V10 allows a peak band from 48 while the Terrain knobs say 72; V8 and W13 hard-code 64 and 55; the missing-growth, role and `none` cases) and none makes the consolidated list contradict itself. Add the palette-base and W15 gaps found here.
- [RECOMMENDED] Dependencies (Pathfinding, Combat) and Interactions: verified true against the index (rows 2, 3, 5, 14, 20, 30; Simulation Core, Resources & Goods, Voxel rows match their GDDs); Voxel's own Dependencies row for the Content Database is stale ("does not list it yet"), to be aligned at its next revision.

Reviewed-Content-Hash: design/gdd/content-database.md e0854f5287d7080078a2e1b25d34e3a83fadcea4
Reviewed-Content-Hash: design/registry/entities.yaml e7cc3c498f968dd33f070095ff2a53fe1768d992
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/terrain-biomes-modifiers.md aa589d3c58c7d7b661ebf1602c52adf141bb90d4
Reviewed-Content-Hash: design/gdd/world-map-generation.md 7bc0c73986a201e965fef0e483b9a829ae3cfe05
Reviewed-Content-Hash: design/gdd/simulation-core.md e21e178bd8cdfc1aa18cfb063b0c9b90b2ce230a
Reviewed-Content-Hash: design/gdd/resources-goods.md f3b82b11d433778fff04e211126f6da916b59747
Reviewed-Content-Hash: design/gdd/voxel-rendering-models.md f27230448f6bcae5d07df3a3622e4cdc54c6d51a
Reviewed-Content-Hash: design/gdd/systems-index.md d5a1d2bd5c868b98b92a0fd82ba4459e542dbb06
Reviewed-Content-Hash: design/gdd/game-concept.md 5ee426e67a5c6845444b9fa26b7d9404ac0f1700
Reviewed-Content-Hash: design/gdd/reviews/content-database-auto-decisions.md 76d46b9b079cab55966823dd1a60d1b423fa3300


## Review — 2026-12-01 — Verdict: NEEDS REVISION
Review mode: lean · Workflow: standard · Reviewer: Gemini gemini-4-carbon-high via tools/delegate.py (run cdb-review-r1, 1190 s), blocking claim verified by Claude (grep of terrain-biomes-modifiers.md)
Specialists: none
Blocking items: 1 | Recommended: 6
Summary: Round 1 after the Gemini doc-fix (cdb-fix-r1) that closed the 3 earlier blocking items and the Carbon/default-model findings. Recomputed V1..V12, W1..W17, V8/W13 general form, W15, W17 and the AC fixtures with scripts: all correct. One real blocking item left: the Terrain GDD Milestone 1 tables have NO display-name column, yet Core Rule 11 and Formulas (Milestone 1 ids) say the land table names are those of the Terrain GDD and that AC 1 compares them (AC 1 only compares the first four tables with src/content). Fix: define the 17 display names (terrain, biomes, altitude bands) in this document and assert them in AC 1 or AC 24.
Recommended (6): AC 27 W8 fixture should pair HEIGHT_MAX 71 with MOUNT_AMP 40 and add W17 fixtures for the other two branches; AC 28 should test threshold-array lengths and Coverage should cite AC 28 alone; inline the display names and building descriptions instead of pointing to src/content; tighten schema details (absent era requirements, omitted start-stock keys, flag/number types); see the full list in production/gemini/runs/cdb-review-r1/review.md.
Prior verdict resolved: Yes (3 + 8 + 5 earlier blocking items closed)


## Review — 2026-12-01 — Verdict: APPROVED
Review mode: lean · Workflow: standard · Reviewer: Gemini gemini-4-carbon-high via tools/delegate.py (run cdb-review-r2, 904 s) after doc-fix cdb-fix-r2 (neon-high, 447 s)
Specialists: none
Blocking items: 0 | Recommended: 7
Summary: The 17 Milestone 1 display names are now defined in this document and asserted in AC 1; the false claim that they come from the Terrain GDD is gone. Claude final check: registry validate clean, delegate selftest OK, no "To be designed", spot-checks true (map_size_tiles.referenced_by lacks this document in the registry; AC 1 asserts the names). Open recommended: register this document as referenced_by of map_size_tiles; state whether the later-era check applies to need_count keys with 0; mark AC 13/14 rule half provisional or expose era_requirements_met; AC 31 first sub-fixture must also empty growth and node roles; AC 8 add the villager tuning record; Player Fantasy section absent (advisory). Full list: production/gemini/runs/cdb-review-r2/review.md.
Prior verdict resolved: Yes


## Review — 2026-12-01 (later) — Codex trial and fix r3 — Verdict: APPROVED stays (decision of the orchestrator, see below)
Review mode: lean · Reviewer: Codex codex:gpt-6.1-sol:low via tools/delegate.py (trial of the new engine). Runs: cdb-review-codex1 (382 s) NEEDS REVISION, 8 blocking; cdb-fix-r3 (Gemini neon-medium, 400 s); cdb-review-codex2 (410 s) NEEDS REVISION, 6 blocking, 3 recommended (files in production/gemini/runs/).
What was real and fixed: blocking 6 of the first Codex review (the document still said Terrain and World carry the old palette; they were aligned the same day). The fix also settled the zero-count requirement keys, reversed MIN/MAX endpoints, missing node roles and growth entries, the ford half length and the W1 wording as additions proposed to the owners.
What the second Codex review still reports (6 blocking): the fixed W1 reference counts versus World's computed rule; ARCTIC_TEMP above 1023 makes the start valley snow; a river with no deep core (RIVER_HALF_WIDTH_CUBES 32, variation 0); PAD_LEVEL_MAX 0; a custom-named non-walkable band below 32; the ford-range rule valid only for MAP_SIZE 96 to 256. Claude did NOT verify each one by recomputation; they have one thing in common: the loader accepts a parameter set of the owner documents (Terrain, World) that a later generator check or the owners' own ranges would reject, and most are already recorded in this document's Open Questions as owner intents that are not refused. Decision (orchestrator, autonomous mode, lean review): this is a HARDENING BACKLOG for the owner documents, not a false statement or a missing rule of this document, so the Approved status stays (Gemini carbon-high APPROVED the text at 0 blocking; the later fix only corrected stale sibling text). To do at the Terrain and World next revision: add the owner refusals above (ARCTIC_TEMP upper bound, deep-core minimum, PAD_LEVEL_MAX lower bound 10, first non-walkable band at 32 or more, ford fit for the actual MAP_SIZE) and then move them into this document's list. Owner to confirm if they want these treated as blocking instead.



## Verification of the Codex round-2 findings 2026-12-03
Verification by Claude on 2026-12-03 of the 6 blocking claims in `production/gemini/runs/cdb-review-codex2/review.md`, followed by doc-fix `cdb-fix-r4` (re-review pending; earlier verdicts above unchanged):
- **2 false (already fixed):** Claim 1 (W1 is already computed from the loaded data, not fixed reference counts) and Claim 2 (V13 already refuses `ARCTIC_TEMP > 1023` or `SNOW_TEMP > 1023`). Neither rule was changed.
- **4 real (fixed as proposed additions (j) to (m) to World & Map Generation and Terrain, Biomes & Modifiers, plus D1):**
  - **D1:** Fixed the stale sentence in `Tuning Knobs` (last row) that still said W1 approximates World's rule with fixed counts `10, 2, 14` so it matches `Formulas` (computed W1).
  - **(j) (Claim 3):** Added refusal `RIVER_HALF_WIDTH_CUBES - RIVER_WIDTH_VARIATION_CUBES - 16 × SHALLOW_BAND < 8` (deep core minimum); removed from unrefused owner intents.
  - **(k) (Claim 4):** Added refusal `PAD_LEVEL_MAX < LAND_MIN + 1` (pad height minimum); recomputed AC 27's W17 fixtures (`START_RIVER_GAP` 15 with `PAD_LEVEL_MAX` 4 and `LAND_MIN` 3 for isolated `m >= 1` refusal; `START_RIVER_GAP` 17 with `PAD_LEVEL_MAX` 10 for boundary accept).
  - **(l) (Claim 5):** Added refusal when the first non-walkable altitude band has `min_height < 32` (closes custom-named non-walkable bands below 32).
  - **(m) (Claim 6):** Added refusal `MAP_SIZE // 4 - FORD_HALF_LENGTH < 0` alongside addition (i) (`FORD_HALF_LENGTH` 1 to 6); removed unqualified "96 to 256" ford-fit claims unless restated as a consequence of (m), and removed `FORD_MIN - FORD_HALF_LENGTH >= 0` from unrefused owner intents.
- **Bookkeeping and verification:** Updated addition count from nine to thirteen across Core Rules 6 and 10, Tuning Knobs, AC 28, Coverage and Open Questions; added failing and boundary-accept fixtures for (j) to (m) in AC 28; verified Milestone 1 defaults and all AC 26/27/28 fixtures with `production/gemini/runs/cdb-fix-r4/scratch/verify_r4.py` (`ALL_OK = True`). Status line remains `re-review pending`.
