# Story 004: Model placement, anchor, rotation and id-based variation

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-004`, `TR-voxel-rendering-models-006`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0018: Procedural model scripts
**ADR Decision Summary**: Every model is one script with `static func build(seed) -> VoxelModel` returning plain data (cube grid of palette indices, bounds, anchor, named parts); a registry maps content id and unit kind to its build function; models never touch Mesh, Node or Material; variation is a pure function of entity id and model seed.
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

- [ ] **AC 24**: GIVEN a building with anchor tile (10, 20), footprint 5×5 and models of 77×77 and of 80×80 cubes, WHEN it is placed, THEN the model's north-west corner is at (16.1 m, 32.1 m) and at (16.0 m, 32.0 m); GIVEN a 4×4 footprint and a 60×40 model at rotation 1, THEN the box is 40 wide and 60 deep with margins of 1.2 m on X and 0.2 m on Z; GIVEN a marked front cube on the model, WHEN rotations 0, 1, 2 and 3 are drawn, THEN the front faces south (+Z), west (−X), north (−Z) and east (+X); GIVEN a model whose occupied box is 5 × 3 cubes and a marked cube at its north-west corner (offset (−2, −1)), WHEN it is turned one quarter turn, THEN the cube is at offset (1, −2), the north-east corner of the 3 × 5 box, whatever size the allocated grid has. Provisional until Simulation Core defines the anchor and rotation.
- [ ] **AC 9**: GIVEN entity id 42 drawn in two separate runs and after a save and load, WHEN its shade pattern and villager look are compared, THEN they are identical, and the simulation's random generator state is unchanged.

---

## Implementation Notes

*Derived from ADR-0018 and the control manifest:*

Place a model by its north-west footprint anchor with the occupied box centred inside the footprint on the cube grid (anchor tile (10, 20), footprint 5 x 5: a 77 x 77 model starts at 16.1 m, 32.1 m and an 80 x 80 model at 16.0 m, 32.0 m; a 4 x 4 footprint with a 60 x 40 model at rotation 1 is 40 wide and 60 deep with margins 1.2 m on X and 0.2 m on Z). Rotation is quarter turns: the marked front cube faces south, west, north, east for rotations 0 to 3. Visual variation (shade pattern and villager look) is a pure function of entity id and model seed: identical in two runs and after a save and load, and the simulation generator state is untouched.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 003: the model data itself
- Story 005: turning models into meshes

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/present/render/models/placement.gd
- tests/unit/voxel_rendering_models/voxel_rendering_models_placement_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/voxel_rendering_models/voxel_rendering_models_placement_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/voxel-rendering-models/story-003-voxel-model-data-and-registry.md`
- Unlocks: `production/epics/voxel-rendering-models/story-005-meshes-materials-and-tribe-colours.md`, `production/epics/voxel-rendering-models/story-009-frame-update-and-model-lifecycle.md`
