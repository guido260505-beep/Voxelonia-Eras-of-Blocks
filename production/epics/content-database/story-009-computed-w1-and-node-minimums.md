# Story 009: Computed W1: minimum node counts recomputed from the data

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-010`, `TR-content-database-012`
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

- [ ] **AC 3**: GIVEN the 2-villager, 7-wood fixture of Formulas / Net node counts, WHEN loaded with unchanged map minimums 30/6/45, THEN it is Rejected by computed W1 (needs 36/6/51); GIVEN minimums raised to 36/6/51 and the fixture passed to two new games, THEN both start with 2 villagers and 7 wood and the data file was read once.
- [ ] **AC 23**: GIVEN the Milestone 1 database, WHEN the minimum node counts for the map are computed from the data as `nodes = max(0, ceil((total − start stock) / node amount))` with totals 420 wood, 120 stone, 400 food, THEN they are 10 firs (ceil(370 / 40)), 2 rocks (ceil(120 / 60)) and 14 berry bushes (ceil(350 / 25)), and computed W1 compares the real data minimums 30/6/45 with 3 times these results; these are worked-example counts only. Changing costs, requirements, node amounts or start setup must recompute W1, as ACs 3 and 31 demonstrate.
- [ ] **AC 31**: GIVEN an empty nodes table with non-empty node minimums, WHEN loaded, THEN it is Rejected (W16); GIVEN the growth lists, node roles and node minimums also empty, THEN it is accepted (W1 has no present kind to check). GIVEN the unchanged M1 land/map tables with 2 starting villagers and 7 wood, THEN computed W1 refuses: 12/2/17 nodes require 36/6/51, exceeding tree 30 and bush 45. GIVEN 5 villagers and 0 food, THEN it refuses: 16 bushes require 48, above 45. Raising the respective minimums to the computed limits passes W1.

---

## Implementation Notes

*Derived from ADR-0007, the GDD Core Rules and the control manifest:*

W1 recomputes the minimum node counts from the loaded data instead of using fixed numbers: for each node kind `nodes = max(0, ceil((total - start stock) / node amount))`, where the totals are the totals to leave the first era with requirements (story 006), and refuses when the map minimum (`AREA_MIN`) is below 3 times that count. With the Milestone 1 data this gives 10 firs, 2 rocks and 14 berry bushes (minimums needed 30, 6 and 42, against the data 30, 6 and 45, AC 30). Include W16 (an empty nodes table with non-empty node minimums is refused; with growth lists, roles and minimums also empty it is accepted because there is no present kind to check) and the three fixtures of AC 3 and AC 31 (2 villagers and 7 wood: needs 36, 6 and 51 and is refused until the minimums are raised, then two new games start with 2 villagers and 7 wood and the data file was read once; 5 villagers and 0 food: 16 bushes need 48, above 45). Changing costs, requirements, node amounts or the start setup must recompute W1 (AC 23); this is why the checks read the data rather than constants. The "read once" part of AC 3 is the one-load rule of story 001: count file reads in the test with a counting wrapper around the loader.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 010: the other W checks (W2 to W17 and the additions)
- Creating the two games of AC 3 through the full simulation: Simulation Core story 006

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/content/validate_w1.gd
- tests/unit/content_database/content_database_computed_w1_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_computed_w1_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-005-milestone-1-data-file.md`
- Depends on: `production/epics/content-database/story-006-derived-figures-and-balance-totals.md`
- Epic dependency (other epic): `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md` (new game from a fixture database)
- Epic dependency (other epic): `production/epics/simulation-core/story-002-deterministic-helpers.md` (floor_div and posmod for the ceiling on signed values, ADR-0002)
- Unlocks: `production/epics/content-database/story-010-world-checks-and-additions.md`
