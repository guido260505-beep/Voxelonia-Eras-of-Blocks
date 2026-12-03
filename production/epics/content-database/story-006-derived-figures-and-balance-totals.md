# Story 006: Derived figures: speed in tiles per second, seconds from ticks, totals to leave the Stone Age

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-012`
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

- [ ] **AC 12**: GIVEN speeds 1, 27 and 255, WHEN `tiles_per_second` is computed, THEN the results are 0.04, 1.05 and 9.96 (within 0.005).
- [ ] **AC 15**: GIVEN the Milestone 1 database, WHEN the totals to leave the Stone Age are computed from the data (huts needed = ceil((15 − 5) / 3) = 4, camps 2, one Stockpile (20 wood; capacity 150 + 100 = 250), plus the stock held and the food for 10 births), THEN they are 420 wood, 120 stone and 400 food (net gathered 370, 120, 350); if a value changes this fails and the balance reasoning in Formulas must be redone, together with the worked-example net counts of computed W1.
- [ ] **AC 16**: GIVEN the Milestone 1 database, WHEN ticks are converted with `seconds = ticks / TICK_HZ`, THEN the hut takes 15 s, the stockpile 8 s, the camp 20 s and a birth interval is 30 s.

---

## Implementation Notes

*Derived from ADR-0007, the GDD Core Rules and the control manifest:*

Pure functions over the loaded Milestone 1 data, all display or balance checks and never stored: `tiles_per_second = speed * TICK_HZ / SUB` (speeds 1, 27 and 255 give 0.04, 1.05 and 9.96 within 0.005); `seconds = ticks / TICK_HZ` (hut 15 s, stockpile 8 s, camp 20 s, a birth interval 30 s; the `TICK_HZ` and `SUB` constants come from Simulation Core, not from the content); and the totals to leave the Stone Age computed from the data (4 huts, 2 camps, one Stockpile with capacity 150 + 100 = 250, plus the stock held and the food for 10 births, giving 420 wood, 120 stone, 400 food and net gathered 370, 120, 350). Floats appear only in these display helpers and never reach `sim/` state; put them where the lint rule for `sim/` allows (a `present/` or test-only helper, or integer arithmetic with a scaled result), and say which in the story notes when done. If a value in the data changes AC 15 fails on purpose: the balance reasoning in the GDD Formulas must then be redone together with the worked-example net counts of computed W1 (story 009). Use `floor_div` and `posmod` from the epic dependency below for every division on a signed value (ADR-0002); a ceiling is `-floor_div(-a, b)`.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 009: computed W1 and the minimum node counts of AC 23
- Display of these values: HUD epics

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/present/content_display.gd (or a test-only helper, see notes)
- src/sim/content/balance_totals.gd
- tests/unit/content_database/content_database_derived_figures_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_derived_figures_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-003-query-api-and-immutability.md`
- Depends on: `production/epics/content-database/story-005-milestone-1-data-file.md`
- Epic dependency (other epic): `production/epics/simulation-core/story-002-deterministic-helpers.md` (TICK_HZ and SUB constants)
- Unlocks: `production/epics/content-database/story-009-computed-w1-and-node-minimums.md`
