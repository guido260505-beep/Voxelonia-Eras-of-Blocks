# Story 003: State hash, world hash and occupancy version in the hash

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/simulation-core.md`
**Requirement**: `TR-simulation-core-006`, `TR-simulation-core-013`, `TR-simulation-core-014`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0006: State hash and hash32
**ADR Decision Summary**: The state hash is FNV-1a 64-bit over the canonical export stream (integers as 8 bytes little-endian); the world hash omits tick and queue; the same writer feeds save export.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: MEDIUM
**Engine Notes**: Verify on 4.7.2 that signed 64-bit multiplication wraps modulo 2^64 and reproduces the published FNV-1a vectors; pin golden values.

**Control Manifest Rules (Foundation layer)**:
- Required: FNV-1a 64-bit over integers as 8 bytes little-endian in the canonical export order; pin golden values in unit tests.
- Forbidden: Never hash or save the search heap, scratch arrays or generation stamps.
- Guardrail: Hash export is linear in state size and must fit the 50 ms p99 save snapshot budget together with the export (the architecture review r6 estimates 160 to 320 ms, unmeasured, open risk): do not change the hash order without measuring.

---

## Acceptance Criteria

*From GDD `design/gdd/simulation-core.md`, Acceptance Criteria table (numbers kept; any other source is named on its line):*

- [ ] **AC 9**: GIVEN a state, WHEN 1,000 read-only queries run, THEN the state hash and the generator state are unchanged.
- [ ] **AC 41**: GIVEN a game with `occupancy_version` v, WHEN a resource node or a building is removed at the end of a tick, THEN `occupancy_version` is v + 1 for each such removal (v + 2 for two) and is part of the state hash; WHEN a tick removes nothing that changes occupancy, THEN it is unchanged.

---

## Implementation Notes

*Derived from ADR-0006 and the control manifest:*

Hash the canonical stream with FNV-1a 64-bit (each integer as 8 bytes little-endian, header `seed, tick, rng_state, next_id, occupancy_version`, then factions, nodes, buildings, villagers, search records, queue); the world hash is the same stream without tick and queue. First write a unit test that GDScript 64-bit signed multiplication wraps modulo 2^64 and reproduces the published FNV-1a vectors; if it does not, use two 32-bit halves. Declare each record class field order once in a `FIELDS` constant used by both the hash and the export. Pin golden hashes for fixed seeds (including a state with at least two pending search records) and pin `hash32` and a short `rng_next` sequence as golden values. Read-only queries never change the hash or the generator state. For AC 41: removing a node or building at tick end raises `occupancy_version` by 1 per removal and the value is part of the hash.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 005: export and import and the round-trip hash equality (AC 7)
- Save/Load epic: the 16-digit hex header string
- Open risk: hash export cost (160 to 320 ms estimate vs the 50 ms row) is measured in story 012

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/core/hash.gd
- src/sim/core/state.gd
- tests/unit/simulation_core/simulation_core_hash_test.gd

---

## QA Test Cases

*From the sprint 001 QA plan (`production/qa/qa-plan-sprint-001-2026-12-03.md`):*

**Test file path**: `tests/unit/simulation_core/simulation_core_hash_test.gd`

**What to test**:
- AC 9: 1,000 read-only queries change neither the state hash nor the generator state
- AC 41: removing a node or a building at the end of a tick raises `occupancy_version` by 1 per removal (2 removals = +2) and the version is part of the state hash
- Golden values: the FNV-1a 64-bit test vectors and the signed offset basis -3750763034362895579 of ADR-0006 (64-bit multiplication must wrap)
- The world hash is the state hash without the tick and the queue

**Edge cases to cover**:
- empty tables (counts are written, so an empty table still changes the stream)
- two states that differ in exactly one field must hash differently
- row boundaries: moving one row from one table to another must change the hash
- no floats and no previous positions in the hash

**Estimated test count**: ~8 unit tests


---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/simulation_core/simulation_core_hash_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/simulation-core/story-001-state-records-and-entity-lifecycle.md`
- Depends on: `production/epics/simulation-core/story-002-deterministic-helpers.md`
- Unlocks: `production/epics/simulation-core/story-005-state-export-and-import.md`, `production/epics/simulation-core/story-007-command-queue-and-validation.md`, `production/epics/simulation-core/story-012-tick-cost-profiling.md`
