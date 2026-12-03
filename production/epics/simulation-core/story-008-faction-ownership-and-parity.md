# Story 008: Faction ownership checks and player/rival parity

> **Epic**: Simulation Core
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: S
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

- [ ] **AC 8**: GIVEN a player faction and a rival faction, WHEN each submits the same valid command, THEN both go through the same path and have the same effect on their own faction.
- [ ] **AC 33**: GIVEN a player faction and a rival faction each owning a villager, WHEN the rival submits a move command for the player's villager and its tick runs (and the pre-check is run for the same command), THEN the command is rejected with the reason "not owner", and the world hash equals that of an identical game without the command; a command on a resource node with no owner is not rejected for ownership.

---

## Implementation Notes

*Derived from ADR-0005 and the control manifest:*

Commands carry a faction; the pre-check and the apply step reject a command on an entity owned by another faction with the reason "not owner", leaving the world hash unchanged; a command on an unowned resource node is not rejected for ownership. The player and a rival use the same `submit` path with the same effect on their own faction (rival AI and later network peers call the same function).

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 007: queue mechanics
- Rival AI epic: the AI itself

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/sim/core/commands.gd
- tests/unit/simulation_core/simulation_core_ownership_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/simulation_core/simulation_core_ownership_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/simulation-core/story-007-command-queue-and-validation.md`
- Unlocks: none (leaf story)
