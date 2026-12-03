# Story 009: Frame event buffer lifecycle and schema enforcement

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/simulation-core.md`
**Requirement**: `TR-simulation-core-008`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0005: Command queue and frame events
**ADR Decision Summary**: Commands are an ordered saved queue with a read-only submit pre-check and apply-time validation; events are a typed append-only per-frame buffer cleared once per frame by the frame driver; rejection reasons come from one catalog.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: LOW
**Engine Notes**: Plain GDScript, no engine API.

**Control Manifest Rules (Foundation layer)**:
- Required: `frame_events` is a typed append-only `Array[Dictionary]` (tick, type, payload); `clear_events()` is called once per frame before ticks; the schema table in `sim/core/events.gd` is the single list of event types and rejection reasons.
- Forbidden: Never emit simulation truth as a Godot signal; never append an event type that is not in the schema table; never save or hash the buffer.
- Guardrail: Reading the buffer must not change the state hash or the generator state.

---

## Acceptance Criteria

*From GDD `design/gdd/simulation-core.md`, Acceptance Criteria table (numbers kept; any other source is named on its line):*

- [ ] **AC 23**: GIVEN a cleared events buffer and one tick in which a command is applied, a command is rejected and an entity is created, WHEN that tick ends, THEN the events list holds exactly those three entries, each carrying that tick's number; WHEN the buffer is cleared and the next tick runs with none of them, THEN the list is empty; reading the list leaves the state hash unchanged and the written-out state contains no events.
- [ ] **AC 32**: GIVEN three ticks run in one frame (buffer cleared at the frame start), with a command rejected in the first, an entity created in the second and a command applied in the third, WHEN the frame ends, THEN the events list holds all three entries in tick order, each with its own tick number, and reading it twice gives the same list; WHEN the next frame starts, the buffer is cleared and no tick runs (paused), THEN the list is empty.

---

## Implementation Notes

*Derived from ADR-0005 and the control manifest:*

`clear_events()` clears the `frame_events` buffer once per frame before ticks, so events from several ticks in one frame are kept in tick order, each with its own tick number, and the list reads the same twice. A test fails if a system appends an event type that is not registered in `sim/core/events.gd`. The buffer is never saved or hashed: reading it leaves the state hash unchanged and the exported state contains no events.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 007: creates the buffer and the schema table
- Time Controls epic: calling clear_events from the frame driver

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/core/events.gd
- tests/unit/simulation_core/simulation_core_events_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/simulation_core/simulation_core_events_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/simulation-core/story-005-state-export-and-import.md`
- Depends on: `production/epics/simulation-core/story-007-command-queue-and-validation.md`
- Unlocks: none (leaf story)
