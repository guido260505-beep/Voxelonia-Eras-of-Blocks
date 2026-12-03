# Story 008: Unit facing, turn rate and the walk cycle

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-008`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0018: Procedural model scripts ; also ADR-0008: Frame driver and time scaling
**ADR Decision Summary**: Every model is one script with `static func build(seed) -> VoxelModel` returning plain data (cube grid of palette indices, bounds, anchor, named parts); a registry maps content id and unit kind to its build function; models never touch Mesh, Node or Material; variation is a pure function of entity id and model seed. ADR-0008: The frame driver computes alpha and the presentation speed, which is 0 while the game is paused; modules expose update(dt) called in a fixed order.
**ADR Version**: 2026-12-02

**Engine**: Godot 4.7.2 | **Risk**: HIGH
**Engine Notes**: Mostly plain GDScript; the mesh conversion happens in the renderer (rendering APIs HIGH).

**Control Manifest Rules (rendering rules)**:
- Required: One script per model with `static func build(seed) -> VoxelModel`; palette indices only, never hardcoded colours; rotation is quarter turns of the cube grid; variation is a pure function of entity id and model seed.
- Forbidden: Never import 3D models or hand-authored .vox files for world models; never keep nodes in model scripts.
- Guardrail: Parts are built once and shared; models are built once and cached.

---

## Acceptance Criteria

*From GDD `design/gdd/voxel-rendering-models.md`, Acceptance Criteria table (numbers kept):*

- [ ] **AC 11**: GIVEN a new unit (facing south) at `TURN_RATE` 2π and 60 frames per second at 1x, WHEN it moves east, THEN its facing reaches east (a 90° turn) within 0.25 s plus or minus one frame (15 frames, 14 to 16) and never overshoots; GIVEN it then moves west (a 180° turn), THEN it faces west within 0.5 s plus or minus one frame (30 frames, 29 to 31), turning clockwise seen from above; GIVEN a turn of 0° or a target equal to the facing, THEN the facing does not change; GIVEN the unit stops, THEN it finishes a turn in progress and then keeps its facing; GIVEN a movement slower than 0.05 m/s, THEN its target and facing do not change; GIVEN a loaded save, THEN every unit faces the default direction.
- [ ] **AC 12**: GIVEN a villager at speed 27 that has moved in a straight line on a continuing flat-grass route for at least 2 seconds (excluding the final tile), WHEN the unwrapped walk angle is read before and after the next 1 second (60 frames, 10 ticks at 1x), THEN it gained 6.283 radians (1.6 m / 0.8 m × π) within 5%; with 30 ticks in that second (3x) it gained 18.850 radians (3 times as much) within 5%; GIVEN a jump frame or a standing unit, THEN the angle did not advance; GIVEN a unit starting to walk, THEN `walk_amount` reaches 1 in 1/6 s (0.167 s) plus or minus one frame.
- [ ] **AC 32**: GIVEN continuing routed straight-line fixtures on flat grass, repeated +3-cube grass ascents and flat snow, with base speed 27 and effective speeds 27/18/15, WHEN drawn displacement is integrated after warm-up over whole tile periods (10/15/18 ticks per tile, excluding the final route tile), THEN angle rates are 6.283185/4.188790/3.490659 rad per game second within 5%, or 18.849556/12.566371/10.471976 rad per real second at 3x, and all remain walking. GIVEN `dt` 0, THEN walk angle and facing do not change.
- [ ] **AC 19**: GIVEN a paused game, WHEN 120 frames are drawn, THEN positions, the walk angle and the facing are unchanged, and the breathing offset of a standing villager changes.

---

## Implementation Notes

*Derived from ADR-0018 and the control manifest:*

Facing turns toward the drawn movement direction at `TURN_RATE` (a 90 degree turn takes 0.25 s plus or minus one frame at 60 fps and 2 pi rad per second; a 180 degree turn takes 0.5 s, clockwise seen from above; no overshoot; a unit that stops finishes its turn). The walk angle advances by drawn distance divided by 0.8 m times pi (6.283 rad per second at speed 27 on flat grass, 3 times as much at 3x, within 5 percent; the three route fixtures 27/18/15 give 6.283185/4.188790/3.490659 rad per game second), freezes on a jump frame or a standing unit, and `dt` 0 changes neither angle nor facing. A paused game keeps positions, walk angle and facing unchanged for 120 frames while the breathing offset of a standing villager still changes. TR-008 is graded Partial: ADR-0008 only decides that the presentation speed is 0 while paused (ADR-0018 decides code transforms of named parts); keep animation freeze and breathing behind one function so an ADR can settle them. No `AnimationPlayer` in M1.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 009: applying poses to the on-screen parts

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/present/render/unit_pose.gd
- tests/unit/voxel_rendering_models/voxel_rendering_models_unit_pose_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/voxel_rendering_models/voxel_rendering_models_unit_pose_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/voxel-rendering-models/story-002-settings-file-and-drawn-position.md`
- Depends on: `production/epics/voxel-rendering-models/story-003-voxel-model-data-and-registry.md`
- Unlocks: `production/epics/voxel-rendering-models/story-009-frame-update-and-model-lifecycle.md`
