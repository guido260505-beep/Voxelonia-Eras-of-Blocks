# Story 010: Import validation: unknown version, bad ids and damaged values

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/simulation-core.md`
**Requirement**: `TR-simulation-core-001`, `TR-simulation-core-006`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0012: Save format, IO and threading
**ADR Decision Summary**: The load path stops at the first failure: format version, required fields and types, content ids, generator version, map rebuild, then state validity (integer domains, ascending ids) and the stored hash; a refused load keeps the current game and leaves it Paused.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: MEDIUM
**Engine Notes**: JSON numbers are read as floats: use the checked integer cast, never int(float); 64-bit hashes are 16-digit lowercase hex strings.

**Control Manifest Rules (Foundation layer)**:
- Required: The load path checks, in order, version, fields, content ids, generator version, map rebuild, state validity and the hash, and stops at the first failure.
- Forbidden: Never round, mask or wrap a number from a save silently; never use int(float); a refused load never touches the live state.
- Guardrail: Staged validation: the live state is replaced only after every check passes.

---

## Acceptance Criteria

*From GDD `design/gdd/simulation-core.md`, Acceptance Criteria table (numbers kept; any other source is named on its line):*

- [ ] **AC 16**: GIVEN a Running game and a save with an unknown version, WHEN it is loaded, THEN the load is refused with a message, the current game's hash is unchanged and the game is Paused; GIVEN no game exists and a save with an unknown version, WHEN it is loaded, THEN the load is refused with a message and the state is still No game.
- [ ] **AC 17**: GIVEN a state whose ids are out of order, WHEN it is loaded, THEN the load is refused, the current game is kept and the game is Paused.
- [ ] **AC 25**: GIVEN three saves, one with a negative position, one with a negative stock and one whose stored hash (kept in the save file's container next to the version and the state, owned by Save/Load; the core only computes the hash of the state) does not match, WHEN each is loaded, THEN each load is refused, the current game's hash is unchanged and the game is Paused.

---

## Implementation Notes

*Derived from ADR-0012 and the control manifest:*

`import_state()` validates a staged copy before committing (ADR-0012 load path, steps 2 and 7 and the hash check): an unknown version, ids out of ascending order, a negative position, a negative stock or a hash that does not match the stored hash are each refused with a message; the current game and its hash are unchanged and the game is Paused (or still No game if there was none). Staging means the live state is touched only after every check passes. The stored hash lives in the save container owned by Save/Load; the core only recomputes the hash of the state (ADR-0006). Parsing, content ids and the generator version belong to the Save/Load epic.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Save/Load epic: file parsing, content ids, generator version (AC 40)

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/core/export.gd
- tests/unit/simulation_core/simulation_core_import_validation_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/simulation_core/simulation_core_import_validation_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/simulation-core/story-005-state-export-and-import.md`
- Depends on: `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md`
- Unlocks: none (leaf story)
