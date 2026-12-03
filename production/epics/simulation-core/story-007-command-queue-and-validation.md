# Story 007: Command queue, submit pre-check, rejection and the event buffer

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/simulation-core.md`
**Requirement**: `TR-simulation-core-003`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0005: Command queue and frame events
**ADR Decision Summary**: Commands are an ordered saved queue with a read-only submit pre-check and apply-time validation; events are a typed append-only per-frame buffer cleared once per frame by the frame driver; rejection reasons come from one catalog.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: LOW
**Engine Notes**: Plain GDScript, no engine API.

**Control Manifest Rules (Foundation layer)**:
- Required: submit(cmd) runs a read-only pre-check and returns {ok, reason}; due commands are validated again at apply time.
- Forbidden: Never emit simulation truth as a Godot signal; never append an event type that is not in the schema table.
- Guardrail: Queue ceiling 4,096 commands; beyond it submit refuses with reason "queue full".

---

## Acceptance Criteria

*From GDD `design/gdd/simulation-core.md`, Acceptance Criteria table (numbers kept; any other source is named on its line):*

- [ ] **AC 4**: GIVEN two identical games A and B from the same seed, a faction with 0 wood in both, and only B holding a build command needing 10 wood due at the next tick, WHEN both run that one tick, THEN their world hashes (state without tick counter and queue) are equal, B's events hold a "command rejected" entry with the reason "not enough wood" and A's events hold none.
- [ ] **AC 15**: GIVEN two commands with the same tick that change the same villager, WHEN the tick runs, THEN they are applied in queue order and the second one wins.
- [ ] **AC 28**: GIVEN a command whose target villager has been removed, WHEN its tick runs in one game and an identical game without that command runs the same tick, THEN the two world hashes are equal and a "command rejected" event with the reason "target gone" is in the first game's events for that tick.
- [ ] **AC 29**: GIVEN a command that needs 10 wood and a faction with 0 wood, WHEN the pre-check runs (also while paused), THEN it returns "not enough wood" and the state hash and generator state are unchanged.

---

## Implementation Notes

*Derived from ADR-0005 and the control manifest:*

The command queue is an ordered saved array; `submit(cmd)` runs a read-only pre-check returning `{ok, reason}` and changes only the queue (ceiling 4,096, then reason "queue full"). Each due command is validated again at apply time by its effect owner and is applied or rejected with a `command rejected` event whose reason is from the catalog. Create here the minimal `frame_events` buffer and the `sim/core/events.gd` schema table (types and rejection reasons) that rejection needs; story 009 verifies the buffer lifecycle in full. Two same-tick commands on one villager apply in queue order and the second wins. Content-dependent reasons (not enough wood, target gone) use test stubs for the effect owners.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 008: ownership and faction parity
- Story 009: event buffer lifecycle across ticks and frames
- Later epics: the real effect owners (jobs, construction)

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/core/commands.gd
- src/sim/core/events.gd
- tests/unit/simulation_core/simulation_core_commands_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/simulation_core/simulation_core_commands_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/simulation-core/story-001-state-records-and-entity-lifecycle.md`
- Depends on: `production/epics/simulation-core/story-003-state-hash-and-world-hash.md`
- Depends on: `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md`
- Unlocks: `production/epics/simulation-core/story-008-faction-ownership-and-parity.md`, `production/epics/simulation-core/story-009-frame-event-buffer.md`, `production/epics/simulation-core/story-011-replay-determinism-tests.md`
