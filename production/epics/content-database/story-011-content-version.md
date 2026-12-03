# Story 011: The content version: deterministic, covers every table, no generator version

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-008`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0006: State hash and hash32 ; also ADR-0007: Content data format and loader
**ADR Decision Summary**: `content_version` is FNV-1a 64-bit over the canonical, ordered, JSON-normalised content tables of ADR-0007, computed at load; the integer writer is the one used by the state hash (each integer as 8 bytes little-endian, strings as UTF-8 preceded by an 8-byte length). ADR-0007: JSON, one file per table in `data/content/` (`{ "rows": [...] }`, or a single object for single-row tables); `Content.load_from(dir_path)` reads with FileAccess and JSON, converts numbers with a checked integer cast, validates everything and only then publishes immutable tables, or returns all diagnostics and publishes nothing; checks V1 to V13 and W1 to W17 are code in `sim/content/validate_*.gd`, one function per check with a failing fixture; ids are StringName and `has_id(table, id)` is the Save/Load guard; any directory can be loaded so tests use a fixture folder.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: MEDIUM
**Engine Notes**: GDScript integers are 64-bit and signed. Verify with a unit test that 64-bit signed multiplication wraps modulo 2^64 and gives the published FNV-1a test vectors (if it does not, use two 32-bit halves), and write the offset basis as the signed value -3750763034362895579.

**Control Manifest Rules (content data and tests)**:
- Required: `content_version` is FNV-1a 64 over the canonical ordered content tables, computed at load; one canonical writer is shared with the state hash.
- Forbidden: Never hash floating point, and never write a second field order for the content tables.
- Guardrail: Hashing the content tables at load takes milliseconds (ADR-0006 Performance Implications).

---

## Acceptance Criteria

*From GDD `design/gdd/content-database.md`, Acceptance Criteria table (numbers kept):*

- [ ] **AC 6**: GIVEN a loaded database and a game state, WHEN 1,000 queries run, THEN the state hash, the random generator state and the content version are unchanged.
- [ ] **AC 17**: GIVEN the same data loaded twice, WHEN the content version is read, THEN it is the same; WHEN one number or one name is changed, THEN it is different.
- [ ] **AC 29**: GIVEN the same data loaded twice, WHEN the content version is read, THEN it is the same; WHEN any one of these is changed in a copy (a terrain modifier, a palette base, a band's minimum height, a climate cell, a growth percentage, a terrain rule, a map generation parameter, a node minimum, the declared order of two terrain types), THEN the content version is different each time; and GIVEN two databases that differ only in `HEIGHT_MAX`, THEN their content versions differ, and the database exposes no generator version (a review of the interface; the generator version is World & Map Generation's, guarded by its Acceptance Criterion 31).

---

## Implementation Notes

*Derived from ADR-0006, the GDD Core Rules and the control manifest:*

Compute `content_version` at load as FNV-1a 64-bit over the canonical, ordered, JSON-normalised content tables, using the integer writer shared with the state hash (ADR-0006 Decision 1 and 4; TR-008 names the algorithm as a GAP that ADR-0006 closes). Every table counts, land and map tables in their declared order: loading the same data twice gives the same version, and changing one number or one name gives a different one (AC 17); also a terrain modifier, a palette base, a band's minimum height, a climate cell, a growth percentage, a terrain rule, a map generation parameter, a node minimum, and the declared order of two terrain types each change it, and two databases that differ only in `HEIGHT_MAX` differ (AC 29). The database exposes no generator version: that belongs to World & Map Generation (its Acceptance Criterion 31); the review half of AC 29 is a check of the interface. Golden test: pin the version of the Milestone 1 set printed as unsigned hexadecimal, so an accidental change of the canonical writer is caught; the value is stored by Save/Load as 16 lowercase hex digits (ADR-0012). The state hash of ADR-0006 does not include the content version (it travels in the save header, ADR-0012). AC 6: run 1,000 queries over a loaded database and a game state and check that the state hash, the random generator state and the content version are unchanged (queries consume no randomness and write nothing); use the state hash of the epic dependency below.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Save/Load: storing and comparing the version
- Story 012: the compatibility helper

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/content/content_version.gd
- tests/unit/content_database/content_database_content_version_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_content_version_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-003-query-api-and-immutability.md`
- Depends on: `production/epics/content-database/story-005-milestone-1-data-file.md`
- Depends on: `production/epics/content-database/story-007-land-and-map-tables-and-queries.md`
- Epic dependency (other epic): `production/epics/simulation-core/story-003-state-hash-and-world-hash.md` (the canonical integer writer shared with the hash, and the state hash used by AC 6)
- Unlocks: `production/epics/content-database/story-012-save-compatibility-helper.md`, `production/epics/content-database/story-013-content-query-profile.md`
