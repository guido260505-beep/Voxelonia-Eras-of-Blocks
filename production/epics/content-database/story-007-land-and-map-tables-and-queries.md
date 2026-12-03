# Story 007: Land and map tables: owner values and table queries

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-001`, `TR-content-database-011`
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

- [ ] **AC 24**: GIVEN the real Milestone 1 data file, WHEN the land and map tables are read, THEN every numeric and structural value equals the owning GDD's table (the 17 display names match Terrain's Milestone 1 tables and the Milestone 1 ids and display names table in Formulas, checked in Acceptance Criterion 1; the palette bases follow Voxel Rendering & Models, Core Rule 16, and match Terrain and World; this list is the only copy of owner numeric and structural values in this document and is re-checked with the owners whenever one changes a default, Core Rule 11), and the spot checks hold: terrain `grass` has palette base 2, `shallow_water` 12, `deep_water` 17, every base 0 to 17, `sand` a `move_cost` of +25, `earth` -10, `rock` +30, `snow` +70 and is not buildable, `deep_water` is not walkable; band `highland` starts at 32 with a `gather_rate` of -10, `mountain` at 48 with -25 and a `defence` of +30, `peak` at 72 and is not walkable; the growth percentages (trees, bushes, rocks) are 100/100/100 for `temperate`, 25/100/100 for `steppe`, 0/20/150 for `desert` and 15/10/250 for `mountain`; the thresholds are 256, 512, 768 and 341, 683, and the cells (hot, dry) = `desert`, (hot, medium) = `steppe`, (cold, dry) = `steppe`, (cold, wet) = `temperate`; the terrain rules are `T_BASE` 480, `LAT_RANGE` 300, `T_NOISE_AMP` 150, `H_BASE` 420, `H_NOISE_AMP` 300, `LAPSE_START` 16, `LAPSE_PER_CUBE` 6, `WATER_REACH` 24, `WATER_BONUS_MAX` 300, `SNOW_TEMP` 300, `ARCTIC_TEMP` 100, `START_BIOME_RADIUS` 40, `START_BIOME_BLEND` 12, uphill 15, downhill 5 and 30, step cost limits 50 and 400, rate limits 10 and 300; the map parameters are `MAP_SIZE` 128, `HEIGHT_MAX` 96, `MOUNT_AMP` 65, `MOUNT_THRESHOLD` 350, `MOUNT_P` 24, `FOOT_START` 28, `FOOT_LIFT` 16, `LANE_SPACING` 8, radii 20 and 32, `NEAR_MIN` 4, 1, 3 and `AREA_MIN` 30, 6, 45 for `tree`, `rock`, `bush`, and the node roles map `fir` to `tree`, `rock` to `rock` and `bush` to `bush`.
- [ ] **AC 25**: GIVEN a loaded database, WHEN the queries for a terrain type, a biome and an altitude band by id are asked for `rock`, `mountain` and `peak`, THEN each returns its row (the palette base of `rock` is 4); WHEN the id `castle` is asked in a test build, THEN it reports a programming error and the "does this id exist" query is false for `castle` and for `none` as a biome; WHEN the terrain types, the biomes, the altitude bands, the 12 climate cells and the node minimums are listed 10 times, THEN each list is in exactly the declared order (the bands in rising height, the cells row by row cold, cool, warm, hot and dry, medium, wet); WHEN the climate record is queried, THEN it returns the thresholds 256, 512, 768 and 341, 683, and the cell of (hot, dry) is `desert` and the cell of (cold, wet) is `temperate`; WHEN the terrain rules record is queried, THEN it returns `T_BASE` 480 and `ARCTIC_TEMP` 100; WHEN the map generation record, its node roles and its node minimums are queried, THEN they return `MAP_SIZE` 128, the role `fir` with the node `tree`, and for `tree` a `NEAR_MIN` of 4 and an `AREA_MIN` of 30; and GIVEN a review of the query interface, THEN the database offers table queries only (no query takes a height, a temperature or a tile: `band_for_height` and the other rules are Terrain's), which is checked in `/architecture-review`.

---

## Implementation Notes

*Derived from ADR-0007, the GDD Core Rules and the control manifest:*

Add the land and map queries of Core Rule 5 over the tables loaded in story 005: terrain type, biome and altitude band by id, the climate record (thresholds, and the biome of the cell for a temperature band and a humidity band), the terrain rules record, the map generation record, its node roles and its node minimums. They are table queries only and never the result of a rule: `band_for_height` and the other rules belong to Terrain, Biomes & Modifiers and World & Map Generation. Lists (terrain types, biomes, bands, the 12 climate cells row by row cold, cool, warm, hot and dry, medium, wet, node minimums) keep the declared order, `has_id` is false for `castle` and for `none` as a biome, and a missing id asserts in a test build. AC 24 is the one test that holds the owner numbers (every value in the land and map tables equals the owning GDD, with the spot checks listed in the criterion); it is re-checked with the owners whenever one changes a default (Core Rule 11), so the test names the owner document next to each value group. The review half of AC 25 (the interface offers table queries only) is checked in `/architecture-review`; add a test that no land query takes a height, temperature or tile.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Stories 008 to 010: refusals of bad land and map data
- Story 011: content version

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/content/queries_land.gd
- tests/unit/content_database/content_database_land_queries_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_land_queries_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-002-schemas-ids-and-validation.md`
- Depends on: `production/epics/content-database/story-003-query-api-and-immutability.md`
- Depends on: `production/epics/content-database/story-005-milestone-1-data-file.md`
- Epic dependency (other epic): Terrain, Biomes & Modifiers and World & Map Generation epics, no stories yet: the owner functions that call these queries
- Unlocks: `production/epics/content-database/story-008-terrain-checks-v1-v13.md`, `production/epics/content-database/story-010-world-checks-and-additions.md`, `production/epics/content-database/story-011-content-version.md`, `production/epics/content-database/story-013-content-query-profile.md`
