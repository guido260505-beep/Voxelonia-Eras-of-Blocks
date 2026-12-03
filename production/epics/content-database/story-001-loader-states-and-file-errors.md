# Story 001: The loader: Loaded and Rejected states, file errors, load once

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-007`, `TR-content-database-005`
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

- [ ] **AC 10**: GIVEN a Rejected database, WHEN a game is created or loaded, THEN it is refused with the validation message; WHEN any query runs in a test build, THEN it reports a programming error.
- [ ] **AC 11**: GIVEN a missing data file and a file with a syntax error, WHEN each is loaded, THEN each is Rejected and the message names the file.
- [ ] **AC 21**: GIVEN a loaded database, WHEN the data file is edited on disk, THEN queries still return the loaded values until the application restarts.

---

## Implementation Notes

*Derived from ADR-0007, the GDD Core Rules and the control manifest:*

Create the loader entry point `Content.load_from(dir_path: String) -> Result` and the three states of the GDD (Not loaded, Loaded, Rejected; Loaded and Rejected are final). It reads the twelve files of ADR-0007 with `FileAccess`, parses each with `JSON.parse_string`, and collects problems as diagnostics (table, entry, problem); a missing file or a syntax error is Rejected and the message names the file. A Rejected database publishes no table: every query in a test build is a programming error (assertion) and the creation or loading of a game is refused with the validation message. A Loaded database is read once: the loader keeps its own copies, nothing watches the disk, and there is no reload, so editing the data file afterwards changes no query result until the application restarts (AC 21 reads the loaded values through a minimal raw read of the loaded tables on `Content`; story 003 builds the full query API on top of it). Also add the checked integer cast used by every later story (finite, integral, inside the field domain, else a diagnostic; never `int(float)`), and the first fixture folder `tests/fixtures/content/` with a tiny valid set of twelve files and a helper that builds a broken copy in a `user://` temp folder, so later stories add their defect fixtures the same way (ADR-0016). Field-level validation (ids, ranges, references) is story 002; this story only reads, parses and publishes or rejects.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 002: schemas, ids, ranges and references
- Story 003: the query API
- Wiring the refusal into game creation and loading: Simulation Core epic (story 006 creates games, story 010 refuses invalid loads); here the Rejected state and the message are tested with a stub that asks for a game

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/content/content.gd
- src/sim/content/loader.gd
- src/sim/content/checked_int.gd
- tests/fixtures/content/ (tiny valid set of twelve files)
- tests/unit/content_database/content_database_loader_test.gd

---

## QA Test Cases

*From the sprint 001 QA plan (`production/qa/qa-plan-sprint-001-2026-12-03.md`):*

**Test file path**: `tests/unit/content_database/content_database_loader_test.gd`; `tests/fixtures/content/ (fixture folder with a tiny valid set of twelve files)`

**What to test**:
- AC 11: a missing file and a file with a syntax error are each Rejected and the message names the file
- AC 10: a Rejected database refuses game creation with the validation message, and any query in a test build reports a programming error
- AC 21: after editing the data file on disk, queries still return the loaded values
- The checked integer cast: accepts whole numbers, refuses 12.5 and values outside the field domain

**Edge cases to cover**:
- all twelve files missing
- an empty file
- a file that is valid JSON but not an object
- a second load call (the states Loaded and Rejected are final)
- the temp-folder helper must clean up after itself (no leftovers in `user://`)

**Estimated test count**: ~8 unit tests


---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_loader_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: no story of this epic
- Epic dependency (other epic): `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md` (game creation that must refuse a Rejected database)
- Unlocks: `production/epics/content-database/story-002-schemas-ids-and-validation.md`, `production/epics/content-database/story-003-query-api-and-immutability.md`, `production/epics/content-database/story-005-milestone-1-data-file.md`
