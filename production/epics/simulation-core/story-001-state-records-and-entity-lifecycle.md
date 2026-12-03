# Story 001: State records and entity lifecycle

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/simulation-core.md`
**Requirement**: `TR-simulation-core-001`, `TR-simulation-core-011`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Entity and state storage
**ADR Decision Summary**: The state is plain data in typed record classes (RefCounted) kept in ascending id order behind accessors, with a fixed export order; creation is visible next tick and removal is applied at tick end; occupancy_version only rises through bump_occupancy_version().
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: HIGH
**Engine Notes**: Typed arrays and packed arrays: write by element or whole-array assignment, never rely on a setter for an invariant (Godot 4.7).

**Control Manifest Rules (Foundation layer)**:
- Required: Access records only through accessors; one Array[Record] per kind in ascending id order plus an id-to-index Dictionary rebuilt at tick end.
- Forbidden: Never put game state on nodes; never keep a record reference across a tick end; never reuse an entity id.
- Guardrail: 1,000 villagers: 0.96 ms mean, 1.90 ms p99 measured with records (the tick gate is 4 ms p99; the mean is lower).

---

## Acceptance Criteria

*From GDD `design/gdd/simulation-core.md`, Acceptance Criteria table (numbers kept; any other source is named on its line):*

- [ ] **AC 18**: GIVEN an entity created during tick 10, WHEN tick 10 finishes, THEN it has not been updated; its first update is on tick 11.
- [ ] **AC 24**: GIVEN an entity removed during tick 10, WHEN tick 10 runs, THEN it is still present while the systems run and gone when the tick ends; WHEN a new entity is created later, THEN its id is greater than every earlier id, including the removed one.

---

## Implementation Notes

*Derived from ADR-0003 and the control manifest:*

Create the typed record classes for factions, nodes, buildings, villagers and the SearchRecord table, each behind accessors, with ascending-id tables. `create_villager` is visible from the next tick; `remove_entity` only marks and removal is applied at tick end; ids are never reused (`next_id` only grows). Also add `occupancy_version()` and `bump_occupancy_version()` (adds exactly 1) here, and make the tick-end removal in `state.gd` call it once per removed node or building; the hash effect and the test of AC 41 are in story 003 (which also touches `state.gd`). Never keep a record reference across a tick end.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 002: mulberry32 and the integer formulas
- Story 003: hashing, including occupancy_version (AC 41)
- Story 005: export and import of this state

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/core/state.gd
- src/sim/core/records.gd
- tests/unit/simulation_core/simulation_core_state_test.gd

---

## QA Test Cases

*From the sprint 001 QA plan (`production/qa/qa-plan-sprint-001-2026-12-03.md`):*

**Test file path**: `tests/unit/simulation_core/simulation_core_state_test.gd`

**What to test**:
- AC 18: an entity created during tick 10 is not updated in tick 10; its first update is tick 11
- AC 24: an entity removed during tick 10 is still present while the systems run and gone when the tick ends
- AC 24: a later new entity gets an id greater than every earlier id, including ids of removed entities

**Edge cases to cover**:
- create and remove in the same tick
- removing the entity with the highest id, then creating another (the id must still rise)
- creating many entities in one tick (order of ids)
- removing an id that does not exist (must be refused, never silently ignored)

**Estimated test count**: ~6 unit tests


---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/simulation_core/simulation_core_state_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: none (first story of the epic)
- Unlocks: `production/epics/simulation-core/story-003-state-hash-and-world-hash.md`, `production/epics/simulation-core/story-004-previous-position-and-interpolation.md`, `production/epics/simulation-core/story-005-state-export-and-import.md`, `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md`, `production/epics/simulation-core/story-007-command-queue-and-validation.md`
