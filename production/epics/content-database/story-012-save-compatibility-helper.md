# Story 012: Save compatibility: same version, changed content, missing id

> **Epic**: Content Database
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/content-database.md`
**Requirement**: `TR-content-database-009`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0012: Save format, IO and threading ; also ADR-0007: Content data format and loader
**ADR Decision Summary**: A save header holds `content_version` (stored as 16 lowercase hex digits of the unsigned 64-bit value); the load path checks every saved content id through `Content.has_id` even at equal content versions; a changed version with every id present loads with a warning, a missing id refuses the load. ADR-0007: JSON, one file per table in `data/content/` (`{ "rows": [...] }`, or a single object for single-row tables); `Content.load_from(dir_path)` reads with FileAccess and JSON, converts numbers with a checked integer cast, validates everything and only then publishes immutable tables, or returns all diagnostics and publishes nothing; checks V1 to V13 and W1 to W17 are code in `sim/content/validate_*.gd`, one function per check with a failing fixture; ids are StringName and `has_id(table, id)` is the Save/Load guard; any directory can be loaded so tests use a fixture folder.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: MEDIUM
**Engine Notes**: Plain dictionary and int logic only; the helper must not touch the file system or any node.

**Control Manifest Rules (content data and tests)**:
- Required: Validate every saved content id with `Content.has_id`, even at equal content versions; `content_version` is stored as 16 lowercase hex digits of the unsigned value.
- Forbidden: Never touch the simulation or a node from the compatibility helper; never use `int(float)` for a number read from a file.
- Guardrail: The compatibility check is a few id lookups and one integer comparison.

---

## Acceptance Criteria

*From GDD `design/gdd/content-database.md`, Acceptance Criteria table (numbers kept):*

- [ ] **AC 18**: GIVEN a save made with content version V and a database of version V, WHEN the save is checked, THEN it loads with no warning.
- [ ] **AC 19**: GIVEN a save made with version V1 and a current database of version V2 in which only the hut cost differs and every id still exists, WHEN the save is checked, THEN it loads with the warning "content changed since this save" and the hut costs the new value.
- [ ] **AC 20**: GIVEN a save that refers to a building id `watchtower` that the current database does not have (or an id that now sits in another table), WHEN it is checked, THEN the load is refused with a message naming the id; GIVEN an id added since the save, THEN the load is not affected.

---

## Implementation Notes

*Derived from ADR-0012, the GDD Core Rules and the control manifest:*

Provide the content side of the Save/Load check as a pure helper `check_saved_content(saved_version, saved_refs) -> {ok, warning, missing}` in the content module, where `saved_refs` is the list of (table, id) pairs a saved state refers to. Same version: loads with no warning. Different version with every id still existing in the same table: loads with the warning "content changed since this save" and the game continues with the current values (a changed hut cost is read from the new database). Any id that is missing, or that now sits in another table: refused with a message naming the id. An id that was added since the save does not matter. ADR-0012 requires the id check even at equal versions, so the helper always checks ids, and Save/Load's load path (a later epic) calls it at its step 4. The database does not own or compute the generator version and does not call terrain or world generation (TR-009). The helper reads only the content queries; it touches no file, thread or node.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Save/Load epic: reading the header, the load path order, UI of the warning and refusal messages
- Story 011: computing the version

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/content/compat.gd
- tests/unit/content_database/content_database_save_compat_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/content_database/content_database_save_compat_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/content-database/story-003-query-api-and-immutability.md`
- Depends on: `production/epics/content-database/story-011-content-version.md`
- Unlocks: none (leaf story)
