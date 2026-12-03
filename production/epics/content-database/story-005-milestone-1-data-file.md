# Story 005: The Milestone 1 data files and the link to a new game

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-001`, `TR-content-database-012`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0007: Content data format and loader ; also ADR-0016: Test strategy and fixtures
**ADR Decision Summary**: JSON, one file per table in `data/content/` (`{ "rows": [...] }`, or a single object for single-row tables); `Content.load_from(dir_path)` reads with FileAccess and JSON, converts numbers with a checked integer cast, validates everything and only then publishes immutable tables, or returns all diagnostics and publishes nothing; checks V1 to V13 and W1 to W17 are code in `sim/content/validate_*.gd`, one function per check with a failing fixture; ids are StringName and `has_id(table, id)` is the Save/Load guard; any directory can be loaded so tests use a fixture folder. ADR-0016: Small fixture content databases live in `tests/fixtures/` and are loaded through `Content.load_from` (the same validation); each GDD acceptance criterion maps to a test or an evidence file; tests do not depend on real time, files outside a `user://` temp folder or unfixed seeds; profiling tests are advisory until the first Recommended-tier profile exists.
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

- [ ] **AC 1**: GIVEN the real Milestone 1 data file, WHEN it is loaded, THEN the state is Loaded, the tables hold 3 resources, 3 nodes, 4 buildings, 6 eras, 1 villager tuning record, 1 start setup, 8 terrain types, 4 biomes, 5 altitude bands, 1 climate record (3 temperature thresholds, 2 humidity thresholds, 12 cells), 1 terrain rules record and 1 map generation record (with 3 node roles and 3 node minimums), and the values equal the Milestone 1 data set in Formulas (for example the hut costs 30 wood, takes 150 build ticks and houses 3; the Stone Age asks for 200 food, 200 wood, 100 stone, 15 villagers and 2 gatherers' camps), and the start era is the first declared era, the Stone Age; and the ids equal the Milestone 1 ids and display names table in Formulas (resources `wood`, `stone`, `food`; nodes `tree`, `rock`, `bush`; buildings `chief_hut`, `hut`, `stockpile`, `gatherers_camp`; eras `stone`, `bronze`, `iron`, `medieval`, `industrial`, `modern`; terrain types `grass`, `steppe`, `sand`, `earth`, `rock`, `snow`, `shallow_water`, `deep_water`; biomes `temperate`, `steppe`, `desert`, `mountain`; altitude bands `lowland`, `hills`, `highland`, `mountain`, `peak`), and the unlock era of all four buildings is `stone`, and all 33 display names of tables (a) to (d) and (g) to (i) equal that table (resources `"Wood"`, `"Stone"`, `"Food"`; nodes `"Fir"`, `"Rock"`, `"Berry bush"`; buildings `"Chief's Hut"`, `"Hut"`, `"Stockpile"`, `"Gatherers' Camp"`; eras `"Stone Age"`, `"Bronze Age"`, `"Iron Age"`, `"Medieval Age"`, `"Industrial Age"`, `"Modern Age"`; terrain types `"Grass"`, `"Steppe"`, `"Sand"`, `"Earth"`, `"Rock"`, `"Snow"`, `"Shallow water"`, `"Deep water"`; biomes `"Temperate"`, `"Steppe"`, `"Desert"`, `"Mountain"`; altitude bands `"Lowland"`, `"Hills"`, `"Highland"`, `"Mountain"`, `"Peak"`), and every building carries a non-empty `description` string.
- [ ] **AC 2**: GIVEN the Milestone 1 database, WHEN Simulation Core creates a new game from seed S, THEN the faction holds 50 wood, 0 stone and 50 food and the game has 5 villagers.

---

## Implementation Notes

*Derived from ADR-0007, the GDD Core Rules and the control manifest:*

Write the real Milestone 1 data in `data/content/` (twelve JSON files, rows in the declared order) from the Milestone 1 data set in the GDD Formulas (3 resources, 3 nodes, 4 buildings, 6 eras, villager tuning, start setup, and the land and map tables whose values are those of the owning Terrain and World GDDs, Core Rule 11: copy the values there, do not invent them) and the ids and display names table. The old TypeScript prototype (`src/content/buildings.ts` in the GDD text; in this repository it lives at `riferimento-web/src/content/buildings.ts`) may be read as a source of building descriptions, but is not changed or deleted (Open Questions track it). The loader of story 001 must report Loaded, the tables must hold the counts listed in AC 1 and the first era declared must be the Stone Age, and the building store capacities are those of AC 32 (Chief's Hut 150 per kind, Stockpile 100); the land and map rows are checked against the owner numbers in story 007 (AC 24) and validated in stories 008 to 010, so until then this story loads them under the generic checks of story 002 only. AC 2 is the link to Simulation Core: creating a game from a seed with this database gives the faction 50 wood, 0 stone and 50 food and 5 villagers; if Simulation Core's game creation is not built yet when this story is worked, test the start-setup query and leave AC 2's creation step to the Integration test that Simulation Core story 006 enables.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 006: derived figures
- Story 007: the land and map spot checks of AC 24
- Stories 008 to 010: land and map validation

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- data/content/*.json (twelve files)
- tests/integration/content_database/content_database_milestone_1_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Integration
**Required evidence**: `tests/integration/content_database/content_database_milestone_1_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-001-loader-states-and-file-errors.md`
- Depends on: `production/epics/content-database/story-002-schemas-ids-and-validation.md`
- Depends on: `production/epics/content-database/story-003-query-api-and-immutability.md`
- Depends on: `production/epics/content-database/story-004-era-requirement-rules.md`
- Epic dependency (other epic): `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md` (new game from a seed)
- Epic dependency (other epic): `production/epics/simulation-core/story-001-state-records-and-entity-lifecycle.md` (the start stock and villagers are created as state)
- Unlocks: `production/epics/content-database/story-006-derived-figures-and-balance-totals.md`, `production/epics/content-database/story-007-land-and-map-tables-and-queries.md`, `production/epics/content-database/story-009-computed-w1-and-node-minimums.md`, `production/epics/content-database/story-010-world-checks-and-additions.md`, `production/epics/content-database/story-011-content-version.md`, `production/epics/content-database/story-013-content-query-profile.md`
