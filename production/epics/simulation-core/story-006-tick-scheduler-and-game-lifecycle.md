# Story 006: Tick scheduler, slot order and game lifecycle

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/simulation-core.md`
**Requirement**: `TR-simulation-core-002`, `TR-simulation-core-009`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0004: Tick scheduler and slot order
**ADR Decision Summary**: One tick is: tick += 1, apply due commands in issue order, run the slots in the constant TICK_SLOTS order, then apply removals; game start and replacement order is fixed and happens outside ticks.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: LOW
**Engine Notes**: Plain GDScript, no engine API.

**Control Manifest Rules (Foundation layer)**:
- Required: TICK_SLOTS is the constant array in sim/core/slots.gd; each system registers run(sim) for its slot.
- Forbidden: Never call another system slot directly; new slots are only appended after population.
- Guardrail: The whole tick must fit the 4 ms p99 gate (ADR-0017).

---

## Acceptance Criteria

*From GDD `design/gdd/simulation-core.md`, Acceptance Criteria table (numbers kept; any other source is named on its line):*

- [ ] **AC 3**: GIVEN a command due at tick 5 that moves a villager, WHEN tick 5 runs, THEN the command is applied before any system runs, and the systems run in the order of the declared list (Core Rule 3), shown by each registered test system recording its name when it runs.
- [ ] **AC 5**: GIVEN a paused game at tick 20, WHEN a command is queued and then one tick runs, THEN the tick counter was 20 until that tick and the command is applied on tick 21, not before.
- [ ] **AC 22**: GIVEN no game exists, WHEN a new game is created, THEN it is Paused at tick 0 and no tick runs until Time Controls steps one; GIVEN a Running game, WHEN a save is loaded, THEN the game is Paused at the saved tick.
- [ ] **AC 27**: GIVEN a Running or Paused game at tick 300, WHEN a new game is created, THEN the game is Paused at tick 0 with the new seed's state and the old state is gone.

---

## Implementation Notes

*Derived from ADR-0004 and the control manifest:*

Implement `tick()`: tick += 1, apply due commands in issue order, run the slots in the TICK_SLOTS order through registered `run(sim)` callables, then apply removals. A command queued while paused applies on the next tick, never earlier. `new_game(seed)` (generator state set from the seed) and replacement of a running game happen outside ticks, in the fixed start order (content loaded, `build_map(seed)`, state built, game Paused at tick 0); loading a save also leaves the game Paused at the saved tick. Test systems record their names to prove the order.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 007: command validation and rejection
- Story 011: batching replay tests

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/core/sim.gd
- src/sim/core/slots.gd
- tests/unit/simulation_core/simulation_core_tick_test.gd

---

## QA Test Cases

*From the sprint 001 QA plan (`production/qa/qa-plan-sprint-001-2026-12-03.md`):*

**Test file path**: `tests/unit/simulation_core/simulation_core_tick_test.gd`

**What to test**:
- AC 3: a command due at tick 5 is applied before any system runs; the systems run in the declared order (each registered test system records its call)
- AC 5: a paused game at tick 20: the counter stays 20, a queued command is applied on tick 21, not before
- AC 22: a new game starts Paused at tick 0; a loaded save leaves the game Paused at the saved tick
- AC 27: creating a new game while another is Running or Paused at tick 300 gives Paused at tick 0 with the new seed's state and the old state gone

**Edge cases to cover**:
- two commands due at the same tick (order of arrival)
- a system that creates an entity during the tick
- stepping one tick while paused
- creating a game twice in a row

**Estimated test count**: ~8 unit tests


---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/simulation_core/simulation_core_tick_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/simulation-core/story-001-state-records-and-entity-lifecycle.md`
- Depends on: `production/epics/simulation-core/story-002-deterministic-helpers.md`
- Depends on: `production/epics/simulation-core/story-005-state-export-and-import.md`
- Unlocks: `production/epics/simulation-core/story-007-command-queue-and-validation.md`, `production/epics/simulation-core/story-010-load-validation-and-refusal.md`, `production/epics/simulation-core/story-011-replay-determinism-tests.md`, `production/epics/simulation-core/story-012-tick-cost-profiling.md`
