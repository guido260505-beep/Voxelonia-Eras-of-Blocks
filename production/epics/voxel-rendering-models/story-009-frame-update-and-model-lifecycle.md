# Story 009: Frame update: events, model lifecycle and load rebuild

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Integration
> **Estimate**: L
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-009`, `TR-voxel-rendering-models-007`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0010: Voxel rendering strategy ; also ADR-0005: Command queue and frame events
**ADR Decision Summary**: Ground is static chunked ArrayMesh built once; buildings are one cached merged ArrayMesh per (model id, rotation); resource nodes and units use MultiMesh (per part kind for units); one shared 144-colour palette, few shared materials, ambient occlusion baked into vertex colours; no model LOD. ADR-0005: Events are a typed append-only per-frame buffer from the simulation, cleared once per frame by the frame driver; presentation applies the events of all ticks of a frame in tick order.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: HIGH
**Engine Notes**: Rendering APIs (ArrayMesh, MultiMesh, StandardMaterial3D) are post-cutoff for the model (HIGH): verify each call against docs/engine-reference/godot/ before use; never allocate meshes or materials per frame.

**Control Manifest Rules (rendering rules)**:
- Required: One shared 144-entry palette and a small fixed set of materials, no per-entity material instances; ground built once from column_height into static ArrayMesh chunks; settings from the validated presentation settings file.
- Forbidden: Never allocate meshes or materials per frame; never use one instance per cube; never use a GridMap or VoxelTools addon for the world; no distance LOD for models.
- Guardrail: Spike (stress machine): MultiMesh per part kind 3.85 ms at 720p and 6.82 ms at 1080p for 1,000 units x 8 parts; one node per part 12.05 and 14.70 ms. Presentation share about 6 ms.

---

## Acceptance Criteria

*From GDD `design/gdd/voxel-rendering-models.md`, Acceptance Criteria table (numbers kept):*

- [ ] **AC 3**: GIVEN a state with a building, a villager, a tree and a villager carrying 5 wood, WHEN it is drawn, THEN each has a model and the carried wood is drawn on that villager.
- [ ] **AC 15**: GIVEN a frame whose events create one entity, remove another, complete a building, and create and remove a third inside the same frame, WHEN the frame ends, THEN the first has a model, the second has none, the building shows its finished model, and the third was never built.
- [ ] **AC 18**: GIVEN 3 ticks in one frame, WHEN it is drawn, THEN a unit is drawn between its positions at tick 2 and tick 3 (never between positions more than one tick apart), the drawn position advanced by at most 4 ticks of movement since the previous frame (0.675 m at speed 27), the walk angle advanced by that drawn distance divided by 0.8 m × π, and the events of all 3 ticks are applied in tick order.
- [ ] **AC 20**: GIVEN a save loaded at tick 500 with 20 units, WHEN the next two frames are drawn, THEN every model was rebuilt, no unit moved across those frames, and every unit is drawn at its current position; GIVEN a new game created while another runs, THEN the old models are gone.

---

## Implementation Notes

*Derived from ADR-0010 and the control manifest:*

`update_frame(sim, alpha, presentation_speed)` applies the events of every tick of the frame in tick order: an entity created gets a model, one removed loses it, a completed building shows its finished model, and an entity created and removed inside one frame is never built. A state with a building, a villager, a tree and a villager carrying 5 wood draws a model for each and the carried wood on the villager. With 3 ticks in one frame a unit is drawn between its positions at tick 2 and tick 3 (at most 4 ticks of movement since the previous frame, 0.675 m at speed 27) and the walk angle follows the drawn distance. After a save loaded at tick 500 with 20 units every model is rebuilt, no unit moves across the next two frames and each is drawn at its current position; creating a new game removes the old models. Units use `MultiMesh` per part kind (build this mode first for the full-size scene).

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 010: proving the simulation is unaffected
- Story 012: timing
- `build_draw_snapshot()` (ADR-0010 interface, ADR-0011) and AC 22: Camera & Input epic

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/present/render/renderer.gd
- src/present/render/unit_batches.gd
- tests/integration/voxel_rendering_models/voxel_rendering_models_frame_update_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Integration
**Required evidence**: `tests/integration/voxel_rendering_models/voxel_rendering_models_frame_update_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/voxel-rendering-models/story-002-settings-file-and-drawn-position.md`
- Depends on: `production/epics/voxel-rendering-models/story-004-model-placement-and-variation.md`
- Depends on: `production/epics/voxel-rendering-models/story-005-meshes-materials-and-tribe-colours.md`
- Depends on: `production/epics/voxel-rendering-models/story-007-ground-mesh-and-unit-height.md`
- Depends on: `production/epics/voxel-rendering-models/story-008-unit-facing-and-walk-cycle.md`
- Epic dependency (other epic): `production/epics/simulation-core/story-005-state-export-and-import.md`, `production/epics/simulation-core/story-006-tick-scheduler-and-game-lifecycle.md` and `production/epics/simulation-core/story-009-frame-event-buffer.md`
- Epic dependency (other epic): Time Controls epic, no stories yet: alpha and presentation speed
- Unlocks: `production/epics/voxel-rendering-models/story-010-simulation-unaffected-by-rendering.md`, `production/epics/voxel-rendering-models/story-011-lead-approved-look.md`, `production/epics/voxel-rendering-models/story-012-rendering-profile-on-the-tiers.md`
