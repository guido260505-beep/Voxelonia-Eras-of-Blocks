# Story 002: Table schemas, id format, ranges and references

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: L
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-002`, `TR-content-database-003`, `TR-content-database-005`, `TR-content-database-006`, `TR-content-database-011`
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

- [ ] **AC 8**: GIVEN one fixture per defect (a duplicate id, a missing required field, a node whose resource does not exist, a cost key that does not exist, an unlock era that does not exist, an era requirement naming a building that does not exist, a negative cost, a footprint side of 0, a carry capacity of 0, 0 ticks per unit, 0 ticks between births, a node with 0 units, a building with 4 workers and a work radius of 0, an era with a present `requirements` sub-record whose values are all 0, an unknown field, a non-boolean in `buildable`, a non-string in `name`, the id `Hut`, the number 27.5, the number 2,147,483,648, a missing start setup, an empty resources table, an empty eras table, an era requiring a building that unlocks in a later era, an era whose `need_count` names a building that unlocks in a later era with count 0 alongside a positive requirement such as 1 wood, a goods key that does not exist inside an era requirement's stock, a goods key that does not exist inside the start stock, the last era having a non-null `requirements` sub-record, 0 build ticks, 0 build progress per builder per tick, 0 starting villagers, a missing climate record, a missing terrain rules record, a missing map generation record), WHEN each is loaded, THEN each is Rejected, the message names the table or record, the entry and the problem (the three missing records by the generic check of Core Rule 6), no entry can be read, and no game can be created.
- [ ] **AC 9**: GIVEN fixtures at the limits (speed 1, speed 255, the number 2,147,483,647, 1 build tick, a birth food cost of 0, a cost listing a good with 0 units, an era whose `need_count` lists a building unlocked in that era or earlier with count 0 alongside a positive requirement such as 1 wood, empty nodes and buildings tables with the node-keyed lists of the land and map tables empty too and an eras table whose eras have no building requirements, because a requirement naming a building that does not exist is refused; the number 2,147,483,647 sits in the start stock of wood, a field with no other limit), WHEN each is loaded, THEN each is accepted; GIVEN speed 0 and speed 256, THEN each is Rejected.
- [ ] **AC 32**: GIVEN the building data, WHEN loaded, THEN Chief's Hut capacity is 150 per kind and Stockpile 100, with other buildings absent or 0. The field is accepted as known; missing store capacity, fractional, negative, wrong-type or over-ceiling values refuse under Core Rule 6; absent/0 on non-stores succeeds.

---

## Implementation Notes

*Derived from ADR-0007, the GDD Core Rules and the control manifest:*

Declare the schema of the twelve tables as data (Core Rule 2: required fields, types, units, the optional `requirements` sub-record of an era, `store_capacity` optional for non-stores and absent defaulting to 0, `unlock_era_id`, footprints, node roles and node minimums) and run the generic checks of Core Rule 6 over the whole data set after every table is read, so file order does not matter: duplicate id, missing or unknown field, wrong type, id not matching `[a-z][a-z0-9_]*`, a number that is not a whole number or has an absolute value above 2,147,483,647 (so -2,147,483,648 is refused too), a negative number where 0 or more is required (modifier points are the only numbers allowed to be negative), a number below 1 where at least 1 is required, speed outside 1 to 255, a building with 1 or more workers and a work radius below 1, a store without a capacity or with a capacity above the ceiling, an empty resources or eras table, a missing start setup, climate record, terrain rules record or map generation record, and every broken reference (a node's resource, a cost key, a building's unlock era, an era requirement's building, a goods key in an era requirement or in the start stock). The era requirement load checks of Core Rules 6 and 7 and AC 8 are built here in `validate_eras.gd`: a present `requirements` sub-record whose values are all 0, any non-null `requirements` on the last era, an era requiring a building that unlocks in a later era, and a `need_count` key with count 0 naming a later-unlocked building (a zero count is allowed only for a building unlocked in the era being left or earlier, AC 9). AC 32 is verified here on a fixture (Chief's Hut 150 per kind, Stockpile 100, other buildings absent or 0) and checked again on the real data file in story 005. One validator function per check in `src/sim/content/validate_*.gd`, each with a failing-fixture test, as ADR-0007 requires. The message names the table, the entry and the problem, and all problems are returned together. Land and map specific checks (V1 to V13, W1 to W17 and the additions) are stories 008 to 010. Id representation: ids are `StringName` at the API (ADR-0007); TR-002 names a GAP about text or number in memory, which ADR-0007 settles as `StringName` with later interning only if a measurement asks for it.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 004: the `era_requirements_met` rule itself (AC 13 and 14)
- Stories 008 to 010: land and map specific refusals
- Story 003: queries

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/content/schema.gd
- src/sim/content/validate_generic.gd
- src/sim/content/validate_eras.gd
- tests/fixtures/content/ (one broken copy per defect, built by the helper of story 001)
- tests/unit/content_database/content_database_schema_validation_test.gd

---

## QA Test Cases

*From the sprint 001 QA plan (`production/qa/qa-plan-sprint-001-2026-12-03.md`):*

**Test file path**: `tests/unit/content_database/content_database_schema_validation_test.gd`; `tests/fixtures/content/ (one broken copy per defect)`

**What to test**:
- AC 8: one fixture per defect listed in the criterion (duplicate id, missing field, broken references, negative cost, zero where 1 is the minimum, unknown field, wrong types, id `Hut`, 27.5, 2,147,483,648, missing start setup, empty tables, era rule defects, missing climate, terrain rules or map record); each is Rejected and the message names table, entry and problem
- AC 9: the limit fixtures (speed 1 and 255, 2,147,483,647, 1 build tick, zero-unit cost key, and so on) are accepted; speed 0 and speed 256 are Rejected
- AC 32: Chief's Hut capacity 150 per kind and Stockpile 100, other buildings absent or 0; missing, fractional, negative, wrong-type or over-ceiling capacity is refused
- Each validator function has its own failing fixture (ADR-0007)

**Edge cases to cover**:
- -2,147,483,648 (refused as well as +2,147,483,648)
- several defects in one file: all diagnostics are returned together
- file order of the tables must not matter
- an unknown id inside a goods list

**Estimated test count**: ~14 unit tests


---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_schema_validation_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-001-loader-states-and-file-errors.md`
- Unlocks: `production/epics/content-database/story-003-query-api-and-immutability.md`, `production/epics/content-database/story-004-era-requirement-rules.md`, `production/epics/content-database/story-005-milestone-1-data-file.md`, `production/epics/content-database/story-007-land-and-map-tables-and-queries.md`, `production/epics/content-database/story-010-world-checks-and-additions.md`
