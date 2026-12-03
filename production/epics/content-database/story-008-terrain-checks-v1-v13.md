# Story 008: Terrain load checks V1 to V13

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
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

- [ ] **AC 26**: GIVEN one fixture per refusal class of the Terrain GDD (V1 to V12: the fixtures of its Acceptance Criterion 14), WHEN each is loaded, THEN each is Rejected with a message naming the table or record, the entry and the problem, no entry can be read and no game can be created; and GIVEN the boundary fixtures that must load (a last band that is walkable, `START_BIOME_RADIUS` 43 with `START_BIOME_BLEND` 12, `T_BASE` 340, a highland band from 32, thresholds 256, 512, 768 and 341, 683, `SNOW_TEMP` 300 with `ARCTIC_TEMP` 100), THEN each is accepted.
- [ ] **AC 33**: GIVEN `ARCTIC_TEMP = 1100`, `SNOW_TEMP = 1200`, `T_BASE = 1500` and other defaults, WHEN loaded, THEN V13 refuses although V9 and V12 pass. Each threshold above 1023 is refused independently; a fixture with `ARCTIC_TEMP = 100`, `SNOW_TEMP = 1023` and other defaults passes V13.

---

## Implementation Notes

*Derived from ADR-0007, the GDD Core Rules and the control manifest:*

Implement the Terrain GDD load validations V1 to V12 and the adopted V13 as one validator function per check in `src/sim/content/validate_terrain.gd`, using the one-line list in Formulas, Load validation of the land and map tables, and the owner text in the Terrain GDD (that GDD is the authority: if the two disagree, fix this document first, Core Rule 10). Each refusal names the table or record, the entry and the problem, publishes nothing, and no game can be created. V13 refuses `ARCTIC_TEMP` or `SNOW_TEMP` above 1023 (each independently) even when V9 and V12 pass; the fixture `ARCTIC_TEMP` 100 with `SNOW_TEMP` 1023 passes. AC 26 also lists the boundary fixtures that must load (a last band that is walkable, `START_BIOME_RADIUS` 43 with `START_BIOME_BLEND` 12, `T_BASE` 340, a highland band from 32, thresholds 256, 512, 768 and 341, 683, `SNOW_TEMP` 300 with `ARCTIC_TEMP` 100): they must pass every check including the World checks of story 010 once it exists, so keep the fixtures as data files and re-run them there. The checks are code that reads the data; the database holds no formulas and no randomness.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 010: World checks W2 to W17 and the additions
- Story 009: computed W1
- Generic defects of the land tables: story 010 (AC 28)

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/content/validate_terrain.gd
- tests/fixtures/content/terrain_*/ (one fixture per refusal class and per boundary)
- tests/unit/content_database/content_database_terrain_checks_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_terrain_checks_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-007-land-and-map-tables-and-queries.md`
- Epic dependency (other epic): `production/epics/simulation-core/story-002-deterministic-helpers.md` (floor_div and posmod for any division on a signed value, ADR-0002)
- Unlocks: `production/epics/content-database/story-010-world-checks-and-additions.md`
