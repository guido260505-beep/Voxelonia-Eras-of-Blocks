# Story 004: Previous position and drawing interpolation formula

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/simulation-core.md`
**Requirement**: `TR-simulation-core-007`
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

- [ ] **AC 10**: GIVEN a villager moving from position 1,408 to 1,536 in one tick, WHEN the state is read, THEN previous position is 1,408 and current position is 1,536.
- [ ] **AC 14**: GIVEN previous 1,408 and current 1,536, WHEN alpha is 0, 0.25 and 0.999, THEN the drawn position is 1,408, 1,440 and below 1,536; a new entity is drawn at its current position at any alpha.

---

## Implementation Notes

*Derived from ADR-0003 and the control manifest:*

Derive `prev_pos` by copying `curr_pos` before movement in `sim/` (it is not stored in saves or hashes, and is equalised after creation or load). The drawn-position formula uses a float alpha, so it lives in `present/` as a pure function (floats are allowed only there) and is unit-tested without a scene: alpha 0, 0.25 and 0.999 give 1,408, 1,440 and below 1,536 for the AC example, and a new entity is drawn at its current position at any alpha. TR-007 is graded Partial: the copy rule is in the GDD but no Accepted ADR decides it; keep it behind one function so a later ADR can move it. ADR-0010 owns the snap-over-MAX_STEP rule, implemented in the render epic.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Render epic: drawing, MAX_STEP snap
- Pathfinding epic: the movement step that writes curr_pos

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/core/prev_pos.gd
- src/present/render/draw_position.gd
- tests/unit/simulation_core/simulation_core_interpolation_test.gd

---

## QA Test Cases

*From the sprint 001 QA plan (`production/qa/qa-plan-sprint-001-2026-12-03.md`):*

**Test file path**: `tests/unit/simulation_core/simulation_core_interpolation_test.gd`

**What to test**:
- AC 10: a villager moving from 1,408 to 1,536 in one tick has previous 1,408 and current 1,536
- AC 14: previous 1,408 and current 1,536 at alpha 0, 0.25 and 0.999 gives 1,408, 1,440 and a value below 1,536; a new entity is drawn at its current position at any alpha

**Edge cases to cover**:
- alpha exactly 0 and just below 1
- an entity that did not move (previous equals current)
- a newly created entity in the same frame
- the float math must live in `present/`, never in `sim/` (lint)

**Estimated test count**: ~5 unit tests


---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/simulation_core/simulation_core_interpolation_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/simulation-core/story-001-state-records-and-entity-lifecycle.md`
- Unlocks: `production/epics/simulation-core/story-005-state-export-and-import.md`
