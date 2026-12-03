# Story 011: Replay determinism test suite

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/simulation-core.md`
**Requirement**: `TR-simulation-core-012`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0016: Test strategy and fixtures
**ADR Decision Summary**: gdUnit4 tests in four layers (unit, system, replay, evidence) with small fixture databases in tests/fixtures and helpers (make_sim, run_ticks, assert_same_hash); golden values are pinned.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: MEDIUM
**Engine Notes**: gdUnit4 for Godot 4.7 is installed and the current suite (37 tests) passes.

**Control Manifest Rules (Foundation layer)**:
- Required: Fixtures in tests/fixtures, helpers in tests/helpers; tests never use real time or unfixed seeds.
- Forbidden: Never skip or disable a failing test to make CI pass.
- Guardrail: The whole suite stays headless and independent of execution order.

---

## Acceptance Criteria

*From GDD `design/gdd/simulation-core.md`, Acceptance Criteria table (numbers kept; any other source is named on its line):*

- [ ] **AC 2**: GIVEN seed S and a fixed command list, WHEN 100 ticks run in one batch, one by one, or as 10 batches of 10, THEN the final state hash is identical (same result at every speed).
- [ ] **AC 6**: GIVEN two games with the same seed and command list, WHEN both run 1,000 ticks, THEN their state hashes are equal at every 100th tick.
- [ ] **AC 20**: GIVEN a game saved at tick 500 and loaded, WHEN 100 more ticks run, THEN its hash equals that of an uninterrupted game at tick 600 (the hash covers current positions only, so the missing previous positions do not matter).

---

## Implementation Notes

*Derived from ADR-0016 and the control manifest:*

Using the helpers `make_sim`, `run_ticks` and `assert_same_hash`: the same seed and command list gives the same hash after 100 ticks run in one batch, one by one, or 10 batches of 10; two games run 1,000 ticks with equal hashes at every 100th tick; a game saved at tick 500, loaded and run 100 more ticks equals an uninterrupted game at tick 600. These tests use fixture databases from tests/fixtures/ and no real time. (AC 36 and 39 need movement on a hilly map: they are Pathfinding stories.)

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Time Controls epic: AC 19 (3x batching with a fake clock)
- Pathfinding epic: AC 26, 34, 36, 39

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- tests/helpers/sim_helpers.gd
- tests/fixtures/
- tests/integration/simulation_core/simulation_core_replay_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Integration
**Required evidence**: `tests/integration/simulation_core/simulation_core_replay_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/simulation-core/story-005-state-export-and-import.md`
- Depends on: `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md`
- Depends on: `production/epics/simulation-core/story-007-command-queue-and-validation.md`
- Unlocks: none (leaf story)
