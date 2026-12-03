# Story 010: Rendering leaves the simulation untouched

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Integration
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0001: Simulation / presentation split
**ADR Decision Summary**: The simulation lives under src/sim/ as scene-free code; presentation under src/present/ only reads it through queries and events and never changes simulation state.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: HIGH
**Engine Notes**: GDScript 4.5 to 4.7 changes: a typed override must contain an explicit return; packed-array setters changed in 4.7.

**Control Manifest Rules (rendering rules)**:
- Required: present/ reads sim/ only through queries and events and never writes simulation state; anything a test needs from present/ is injected through an interface.
- Forbidden: Never let present/ write simulation state or cache simulation data across ticks as authority.
- Guardrail: The rendering must be removable: a game with no rendering attached hashes identically.

---

## Acceptance Criteria

*From GDD `design/gdd/voxel-rendering-models.md`, Acceptance Criteria table (numbers kept):*

- [ ] **AC 1**: GIVEN the same seed and command list, WHEN a game runs 1,000 ticks with the rendering attached and again with no rendering, THEN the state hashes are equal at every 100th tick, and the rendering built its models and meshes with no window.
- [ ] **AC 2**: GIVEN a game state, WHEN 100 frames are drawn, THEN the state hash and the random generator state are unchanged.

---

## Implementation Notes

*Derived from ADR-0001 and the control manifest:*

Run the same seed and command list for 1,000 ticks with the rendering attached and again with no rendering: the state hashes are equal at every 100th tick, and the rendering built its models and meshes with no window. Drawing 100 frames changes neither the state hash nor the random generator state. The rendering consumes no simulation randomness and only reads through queries and events.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 009: the renderer itself

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- tests/helpers/render_helpers.gd
- tests/integration/voxel_rendering_models/voxel_rendering_models_isolation_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Integration
**Required evidence**: `tests/integration/voxel_rendering_models/voxel_rendering_models_isolation_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/voxel-rendering-models/story-009-frame-update-and-model-lifecycle.md`
- Epic dependency (other epic): `production/epics/simulation-core/story-011-replay-determinism-tests.md` (replay helpers)
- Unlocks: none (leaf story)
