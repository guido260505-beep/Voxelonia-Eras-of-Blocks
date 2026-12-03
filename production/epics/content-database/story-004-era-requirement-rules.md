# Story 004: Era requirements: the rule, no-requirement eras and the last era

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-006`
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

- [ ] **AC 13**: GIVEN the Stone Age requirements, WHEN a village has 200 food, 200 wood, 99 stone, 15 villagers and 2 camps, THEN the rule is false; with 100 stone it is true; with 14 villagers it is false; with 1 camp it is false; with every value exactly at its threshold it is true.
- [ ] **AC 14**: GIVEN an era with no requirements, WHEN the rule is asked with a very large stock, THEN it is false; GIVEN the last era with requirements, WHEN loaded, THEN the database is Rejected.

---

## Implementation Notes

*Derived from ADR-0007, the GDD Core Rules and the control manifest:*

Implement `era_requirements_met(era, stock, population, building_counts)` exactly as the GDD formula: all listed goods at or above `need_stock`, population at or above `need_population`, every listed building count at or above `need_count`, with every value exactly at its threshold counting as met. An era with no requirements (the sub-record absent or null) can never be left: the rule is false whatever the stock. TR-006 is graded Partial because ADR-0007 does not list the era rules; this story settles them from the GDD: an absent or null `requirements` is "no requirements", a present sub-record whose values are all 0 is refused at load (Core Rule 6), the last era must have no requirements, and a requirement may not name a building that unlocks in a later era, with any count (a zero count is allowed only for a building unlocked in the era being left or earlier, AC 8 and AC 9). Those load checks are built and tested in story 002 (AC 8); this story only relies on them: AC 14 loads the last-era case through the same refusal. The rule is a pure helper here so that Era Progression (a later epic) calls it and does not copy it.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Era Progression epic: when and how the rule is evaluated during play
- The era load checks, built in story 002 (validate_eras.gd)

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/content/era_rules.gd
- tests/unit/content_database/content_database_era_rules_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_era_rules_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-002-schemas-ids-and-validation.md`
- Depends on: `production/epics/content-database/story-003-query-api-and-immutability.md`
- Unlocks: `production/epics/content-database/story-005-milestone-1-data-file.md`
