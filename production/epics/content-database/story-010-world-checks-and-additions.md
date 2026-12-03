# Story 010: World load checks W2 to W17, additions (a) to (m) and the defect fixtures

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: L
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-010`, `TR-content-database-005`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0007: Content data format and loader
**ADR Decision Summary**: JSON, one file per table in `data/content/` (`{ "rows": [...] }`, or a single object for single-row tables); `Content.load_from(dir_path)` reads with FileAccess and JSON, converts numbers with a checked integer cast, validates everything and only then publishes immutable tables, or returns all diagnostics and publishes nothing; checks V1 to V13 and W1 to W17 are code in `sim/content/validate_*.gd`, one function per check with a failing fixture; ids are StringName and `has_id(table, id)` is the Save/Load guard; any directory can be loaded so tests use a fixture folder.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: LOW
**Engine Notes**: FileAccess and JSON are unchanged in the relevant ways. JSON numbers arrive as float: confirm and convert with a checked cast that rejects non-integral values, so no float enters sim/.

**Control Manifest Rules (content data and tests)**:
- Required: Content is JSON, one file per table, in `data/content/`; `Content.load_from(dir_path)` converts numbers with a checked integer cast, validates everything and only then publishes immutable tables; V1 to V13 and W1 to W17 are code in `sim/content/validate_*.gd`, one function per check with a failing-fixture test; ids are StringName and `has_id(table, id)` is the Save/Load guard; table arrays keep declaration order; gameplay values come from data, never hardcoded.
- Forbidden: Never mutate a loaded table (deep-copy before any local edit); never publish partial content; never accept an unknown field or a wrong type; never call World or Terrain functions inside a validator beyond what the GDD owner-checks name; never let a float enter `sim/`.
- Guardrail: Load time is small and happens once at application start; the content queries take at most 5% of the 99th-percentile tick cost (GDD AC 22).

---

## Acceptance Criteria

*From GDD `design/gdd/content-database.md`, Acceptance Criteria table (numbers kept):*

- [ ] **AC 27**: GIVEN one fixture per refusal class of the World GDD (W1 to W17, the fixtures of its Acceptance Criterion 18: `AREA_MIN` 26, 5 or 41 for a kind, `NEAR_MIN` above `AREA_MIN` and below 0, `NEAR_RADIUS` equal to `AREA_RADIUS`, a chance of 1025, a radius of 12.5, `LANE_SPACING` 0, 3 and 17, `HILL_AMPLITUDE` 24, `HEIGHT_MAX` 71 with `MOUNT_AMP` 40 (isolating W8 from W9), `MOUNT_AMP` 66 with `HEIGHT_MAX` 96, `MOUNT_THRESHOLD` 1023, `FOOT_START` 14 and 52, a walkable band after a non-walkable one, `START_BIOME_RADIUS` 44 with `START_BIOME_BLEND` 12, `MAP_SIZE` 96 with `START_BIOME_RADIUS` 32 and `START_BIOME_BLEND` 8 (R_V 40 above the limit 96 - 1 - 48 - 8 = 39), `START_BIOME_RADIUS` 31 with `AREA_RADIUS` 32, `RIVER_CENTRE_CUBES` 814 (W15: `nb_lo` 543, `sz_lo` 14, the ring reaches row 14 - 15 = -1), a node role or a node minimum naming a node that does not exist, `RIVER_WANDER_CUBES` 240 with `PAD_LEVEL_MAX` 16 (W17 pad branch: `B` = 17, `m` = 2, 16 > 4 + 3 × 2 = 10), `START_RIVER_GAP` 15 with `PAD_LEVEL_MAX` 4 and `LAND_MIN` 3 (W17 `m >= 1` branch isolated from addition (k): `B` = 13, `G_min` = 0, `m` = 0 < 1, 4 <= 4 and 4 >= 3 + 1), `SHALLOW_BAND` 1 with `RIVER_WANDER_CUBES` 240 and `PAD_LEVEL_MAX` 10 (W17 bank-step branch: `B` = 17 > 16 × 1 = 16, `m` = 2, 10 <= 10, 10 >= 9 + 1)), WHEN each is loaded, THEN each is Rejected with a message naming the parameter; and GIVEN the boundary values that must load (`AREA_MIN` 30, 6 and 42, `LANE_SPACING` 4 and 16, `HILL_AMPLITUDE` 23, `HEIGHT_MAX` 72 with `MOUNT_AMP` 41, `MOUNT_AMP` 65 with `HEIGHT_MAX` 96, `MOUNT_THRESHOLD` 0 and 1022, `FOOT_START` 15 and 51, `MAP_SIZE` 96 with `START_BIOME_RADIUS` 32 and `START_BIOME_BLEND` 7 (R_V 39), `MAP_SIZE` 256 with `START_BIOME_RADIUS` 40 and `START_BIOME_BLEND` 20 (R_V 60 at most the limit 119, which the old fixed 55 would have refused), `RIVER_CENTRE_CUBES` 815 (`sz_lo` 15, the ring reaches row 0), `START_RIVER_GAP` 17 with `PAD_LEVEL_MAX` 10 (`G_min` = 32, `m` = 2 >= 1, 10 <= 4 + 3 × 2 = 10, 10 >= 9 + 1), `SHALLOW_BAND` 1 with `RIVER_WANDER_CUBES` 224 and `PAD_LEVEL_MAX` 10 (`B` = 16 <= 16, `G_min` = 40, `m` = 3, 10 <= 13, 10 >= 9 + 1)), THEN each is accepted; the fixtures change only the parameters named and leave the rest of the Milestone 1 data unchanged.
- [ ] **AC 28**: GIVEN one fixture per generic defect of the land and map tables (a terrain type without `walkable`, a biome with an unknown field `colour`, the terrain id `Grass`, a modifier naming the stat `speed`, a node role named `pine`, a `palette_base` of -1, the number 12.5 in `T_BASE`, the number 2,147,483,648 in a modifier, the number -2,147,483,648 in a modifier, `WATER_REACH` 0, `START_BIOME_BLEND` 0, `MIN_COST_PCT` 0, `MAX_COST_PCT` 0, `MIN_RATE_PCT` 0, `MAX_RATE_PCT` 0, `INLAND_RAMP` 0, `MOUNT_P` 0, a climate cell naming a biome that does not exist, a growth percentage of -5), plus one fixture per **addition of this document** (a `palette_base` of 18, the biome id `none`, the stat `move_cost` twice in one modifiers list, the node id `tree` twice in one growth list, twice in the node minimums, the role `fir` twice in the node roles, a climate record with 13 cells, a climate record with 2 temperature thresholds, one with 4 temperature thresholds, one with 1 humidity threshold, one with 3 humidity thresholds, `MIN_COST_PCT` 50 with `MAX_COST_PCT` 1 (reversed cost limits), `MIN_RATE_PCT` 10 with `MAX_RATE_PCT` 9 (reversed rate limits), `node roles` missing `fir` on the non-empty Milestone 1 `nodes` table, `temperate`'s `growth` list missing `tree` on the non-empty Milestone 1 `nodes` table, `FORD_HALF_LENGTH` 0 and `FORD_HALF_LENGTH` 7, `RIVER_HALF_WIDTH_CUBES` 32 with `RIVER_WIDTH_VARIATION_CUBES` 0 (addition (j): deep core `32 − 0 − 16 × 2 = 0 < 8`), `PAD_LEVEL_MAX` 0 (addition (k): `0 < 9 + 1`), a band table `lowland` 0 walkable, `blocked` 16 not walkable, `highland` 32 not walkable, `mountain` 48 not walkable, `peak` 72 not walkable (addition (l): first non-walkable band at `16 < 32`), `MAP_SIZE` 21 with `FORD_HALF_LENGTH` 6 (addition (m): with `RIVER_CENTRE_CUBES` 176, `RIVER_WANDER_CUBES` 0, `RIVER_HALF_WIDTH_CUBES` 48, `RIVER_WIDTH_VARIATION_CUBES` 0, `SHALLOW_BAND` 1, `PAD_FLAT_RADIUS` 0, `PAD_BLEND_END` 1, `PAD_LEVEL_MAX` 10, `START_RIVER_GAP` 2, `START_BIOME_RADIUS` 1, `START_BIOME_BLEND` 1, `NEAR_RADIUS` 0, `AREA_RADIUS` 1, `FOOT_START` 1, so every other check passes and `21 // 4 − 6 = −1 < 0`); the divisor fixtures above also test addition (a)), WHEN each is loaded, THEN each is Rejected with a message naming the table, the entry and the problem (the fixtures of the thirteen additions test this document's own checks and are dropped if the owners decline them); and GIVEN the values that must load (a `move_cost` of -10 on `earth`, a `gather_rate` of -25 on `mountain`, a modifier of 0, a modifier of -2,147,483,647, a `palette_base` of 17 and of 0, equal endpoints `MIN_COST_PCT` 50 with `MAX_COST_PCT` 50 and `MIN_RATE_PCT` 10 with `MAX_RATE_PCT` 10, `FORD_HALF_LENGTH` 1 and `FORD_HALF_LENGTH` 6, `RIVER_HALF_WIDTH_CUBES` 40 with `RIVER_WIDTH_VARIATION_CUBES` 0 (`40 − 0 − 32 = 8`), `PAD_LEVEL_MAX` 10 (with `LAND_MIN` 9), a band table with `highland` 32 as the first non-walkable band (`lowland` 0 walkable, `hills` 16 walkable, `highland` 32 not walkable, `mountain` 48 not walkable, `peak` 72 not walkable), and the `MAP_SIZE` 21 fixture above with `FORD_HALF_LENGTH` 5 (`21 // 4 − 5 = 0`)), THEN each is accepted (modifier points are the only numbers that may be negative).
- [ ] **AC 30**: GIVEN the Milestone 1 database, WHEN the validations of Formulas (Milestone 1 data against the validations) are computed from the data, THEN V8 gives 52 at most `MAP_SIZE - 1 - MAP_SIZE // 2 - 8` = 55, V9 gives a lowest start temperature of 240 at least 100, W1 computes minimums 30, 6 and 42 against the data 30, 6 and 45, W9 gives 65 at most 65, W15 gives start rows 38 and 61 and a ring from row 23 to row 76 inside 0 to 127, and W17 gives `B` 13, `G_min` 64, `m` 4 and 16 at most 16; if a value changes this fails and that table must be redone.

---

## Implementation Notes

*Derived from ADR-0007, the GDD Core Rules and the control manifest:*

Implement the World GDD parameter refusals W2 to W17 (W1 is story 009 and its fixtures run next to these) and the thirteen additions (a) to (m) of Core Rule 6, one validator function per check in `src/sim/content/validate_world.gd` and `validate_additions.gd`, and one failing fixture per refusal class: the fixtures of the World GDD Acceptance Criterion 18 (AC 27), one fixture per generic defect of the land and map tables plus one per addition (AC 28), and the Milestone 1 values against the validations (AC 30: V8 gives 52 at most 55, V9 a lowest start temperature of 240 at least 100, W9 65 at most 65, W15 start rows 38 and 61 with a ring from row 23 to row 76 inside 0 to 127, W17 `B` 13, `G_min` 64, `m` 4 and 16 at most 16; the computed W1 minimums come from story 009). The additions are checks of this document that were proposed to the owners; their fixtures are dropped if the owners decline them (AC 28). Every accept fixture must pass every check, so after adding a check re-run all accept fixtures of stories 008 and 010 (the AC 27 and AC 28 accept fixtures were recomputed against all thirteen additions on 2026-12-03). Build the fixtures from a small helper that edits one parameter of the Milestone 1 set, so that each refusal isolates its own check. A refusal names the table, the entry or parameter and the problem.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 009: computed W1 and the W16 empty-nodes case (AC 3, 23 and 31); the unknown-node fixtures of W16 in AC 27 (a node role or minimum naming a node that does not exist) are tested here
- Story 008: V1 to V13

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/content/validate_world.gd
- src/sim/content/validate_additions.gd
- tests/fixtures/content/world_*/
- tests/unit/content_database/content_database_world_checks_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_world_checks_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-002-schemas-ids-and-validation.md`
- Depends on: `production/epics/content-database/story-005-milestone-1-data-file.md`
- Depends on: `production/epics/content-database/story-007-land-and-map-tables-and-queries.md`
- Depends on: `production/epics/content-database/story-008-terrain-checks-v1-v13.md`
- Depends on: `production/epics/content-database/story-009-computed-w1-and-node-minimums.md`
- Epic dependency (other epic): `production/epics/simulation-core/story-002-deterministic-helpers.md` (floor_div and posmod for any division on a signed value, ADR-0002)
- Unlocks: `production/epics/content-database/story-013-content-query-profile.md`
