# Story 003: The query API: declaration order, id guard, immutability

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-004`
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

- [ ] **AC 4**: GIVEN data that declares buildings in the order chief_hut, hut, stockpile, gatherers_camp, WHEN the buildings are listed 10 times, THEN every list is in exactly that order, and the query for `hut` returns a cost of 30 wood.
- [ ] **AC 5**: GIVEN a loaded database, WHEN a query asks for the id `castle` in a test build, THEN it reports a programming error (assertion), and the "does this id exist" query returns false for `castle` and true for `hut`.
- [ ] **AC 7**: GIVEN three buildings that unlock in the first era, the first era and the second era, WHEN the buildings unlocked in the first era and in the second era are asked, THEN the first query returns the first two buildings and the second returns all three.

---

## Implementation Notes

*Derived from ADR-0007, the GDD Core Rules and the control manifest:*

Implement the queries of Core Rule 5 and the ADR-0007 interface. The generic `table(name)` and `entry(table, id)` work on all twelve tables; the dedicated land, climate and map accessors are story 007. The original tables: `entry(table, id)` (read-only), `table(name)` in declaration order (listing 10 times gives the same order every time), `tuning(name)`, `era(id)`, the first era, the unlock era of a building, the buildings unlocked in a given era (a building counts as unlocked in its own era and every later one), the start setup record and `has_id(table, id)`. A missing id is a programming error (assertion) in a test build, and `has_id` is the guard that never asserts. Loaded tables are immutable: queries return deep copies or read-only views (the check that 1,000 queries change nothing, AC 6, is in story 011 once the content version exists). Queries take no height, temperature or tile: they are table queries only.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 007: dedicated land and map accessors
- Story 006: derived values such as `tiles_per_second`
- Story 011: AC 6 (1,000 queries change nothing), which needs the content version

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/content/queries.gd
- tests/unit/content_database/content_database_queries_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_queries_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-001-loader-states-and-file-errors.md`
- Depends on: `production/epics/content-database/story-002-schemas-ids-and-validation.md`
- Unlocks: `production/epics/content-database/story-004-era-requirement-rules.md`, `production/epics/content-database/story-005-milestone-1-data-file.md`, `production/epics/content-database/story-006-derived-figures-and-balance-totals.md`, `production/epics/content-database/story-007-land-and-map-tables-and-queries.md`, `production/epics/content-database/story-011-content-version.md`, `production/epics/content-database/story-012-save-compatibility-helper.md`, `production/epics/content-database/story-013-content-query-profile.md`
