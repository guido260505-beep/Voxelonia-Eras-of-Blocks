# Story 005: State export, import and per-tile map separation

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

- [ ] **AC 1**: GIVEN a new game from seed S, WHEN the state is written out, THEN it holds seed, tick, generator state, next id, factions, villagers (current positions only, no previous positions), nodes, buildings, queue, the pending route-search records and the occupancy version, and reading it back gives an equal state.
- [ ] **AC 7**: GIVEN any state, WHEN it is written out and read back, THEN it is equal and has the same hash; GIVEN a base state and variants that each differ from it in exactly one field (tick, generator state, one villager position, one stock, one queued command), THEN every variant's hash differs from the base and from every other variant.
- [ ] **AC 30**: GIVEN a game saved at tick 500, WHEN it is loaded, THEN for every moving entity previous position = current position, and drawing at any alpha gives the current position.
- [ ] **AC 35**: GIVEN a game from seed S, WHEN the state is written out and hashed, THEN it contains no terrain, biome, band, height or other per-tile map array (only the fields of AC 1, including the pending route-search records and the occupancy version, with the nodes created from `initial_nodes`); GIVEN the same state paired with the map of a different seed (the map object swapped, no state field touched), THEN the state hash and the world hash are unchanged; and no event or written-out field holds a speed or a step cost.

---

## Implementation Notes

*Derived from ADR-0003 and the control manifest:*

`export_state()` writes the canonical dictionary in the ADR-0003 order (scalar header, factions, nodes, buildings, villagers with the movement record last, search records, queue) and `import_state()` reads it back to an equal state with the same hash; variants that differ in exactly one field have different hashes (AC 7). After import every `prev_pos` equals `curr_pos`. The exported state holds no terrain, biome, band, height or other per-tile map array: the map is rebuilt from the saved seed and generator version and lives outside state and hash. Search heap, scratch arrays and generation stamps are never exported.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 010: refusing damaged or unknown states
- Save/Load epic: files, slots, backups

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/core/export.gd
- tests/unit/simulation_core/simulation_core_export_test.gd

---

## QA Test Cases

*From the sprint 001 QA plan (`production/qa/qa-plan-sprint-001-2026-12-03.md`):*

**Test file path**: `tests/unit/simulation_core/simulation_core_export_test.gd`

**What to test**:
- AC 1: the written-out state of a new game holds exactly the fields of the criterion (seed, tick, generator state, next id, factions, villagers with current positions only, nodes, buildings, queue, pending route-search records, occupancy version)
- AC 7: write out then read back gives an equal state with the same hash; each one-field variant gives a different hash
- AC 30: after loading a save made at tick 500, previous position equals current position for every moving entity, and drawing at any alpha gives the current position
- AC 35: the written state contains no terrain, biome, band, height or other per-tile array

**Edge cases to cover**:
- saving at tick 0
- an entity that is mid-move
- empty queue and empty search records
- a variant that changes only the order of two rows

**Estimated test count**: ~8 unit tests


---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/simulation_core/simulation_core_export_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/simulation-core/story-001-state-records-and-entity-lifecycle.md`
- Depends on: `production/epics/simulation-core/story-003-state-hash-and-world-hash.md`
- Depends on: `production/epics/simulation-core/story-004-previous-position-and-interpolation.md`
- Unlocks: `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md`, `production/epics/simulation-core/story-009-frame-event-buffer.md`, `production/epics/simulation-core/story-010-load-validation-and-refusal.md`, `production/epics/simulation-core/story-011-replay-determinism-tests.md`, `production/epics/simulation-core/story-012-tick-cost-profiling.md`
