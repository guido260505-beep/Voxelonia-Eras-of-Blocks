# Story 003: VoxelModel data, model registry and world scale

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-002`, `TR-voxel-rendering-models-003`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0018: Procedural model scripts ; also ADR-0010: Voxel rendering strategy
**ADR Decision Summary**: Every model is one script with `static func build(seed) -> VoxelModel` returning plain data (cube grid of palette indices, bounds, anchor, named parts); a registry maps content id and unit kind to its build function; models never touch Mesh, Node or Material; variation is a pure function of entity id and model seed. ADR-0010: Ground is static chunked ArrayMesh built once; buildings are one cached merged ArrayMesh per (model id, rotation); resource nodes and units use MultiMesh (per part kind for units); one shared 144-colour palette, few shared materials, ambient occlusion baked into vertex colours; no model LOD.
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

- [ ] **AC 4**: GIVEN the drawn villager, WHEN its size is measured, THEN it is 1.8 m tall (18 cubes of 0.1 m); GIVEN position 1,408 sub-tile units, THEN it is drawn at 8.8 m; GIVEN the Chief's Hut model, THEN its occupied bounding box does not exceed 8.0 m (80 cubes, 5 tiles of 1.6 m), and the measured width and depth in cubes (about 77 to 80 today) are recorded by the test.
- [ ] **AC 5**: GIVEN every building id and resource node id in the Milestone 1 Content Database, WHEN each model is requested, THEN each returns a model; GIVEN the id `castle`, THEN a test build reports a programming error and a non-test build returns a one-cube placeholder.
- [ ] **AC 6**: GIVEN every building model, WHEN its width and depth in cubes are compared with its footprint times 16, THEN none is larger, using the occupied bounding box (Chief's Hut at most 80×80; Hut at most 64×64; Stockpile and Gatherers' Camp at most 32×32); GIVEN a fixture whose Hut footprint is 3×3 while its model is 64 cubes wide, THEN the check fails and names the building; GIVEN a rotation of 1 quarter turn, THEN width and depth swap.

---

## Implementation Notes

*Derived from ADR-0018 and the control manifest:*

Define `VoxelModel` as plain data (cube grid as a `PackedInt32Array` of palette indices with dimensions, occupied bounds, anchor, named parts with pivots) and the registry from content id and unit kind to a `static func build(seed)`. Scale: 0.1 m cubes, 16 cubes per tile, 256 sub-tile units per tile, +X east and +Z south (a villager is 18 cubes = 1.8 m; position 1,408 draws at 8.8 m). Every building and node id in the Milestone 1 content has a model; an unknown id asserts in a test build and returns a one-cube placeholder elsewhere. The occupied bounding box of each building model must fit its footprint times 16 (Chief's Hut at most 80 x 80, Hut 64 x 64, Stockpile and Gatherers' Camp 32 x 32); a quarter turn of the cube grid is implemented here and swaps width and depth. The test records the measured width and depth of the Chief's Hut.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 004: placing and centring, the front direction per rotation, id-based variation
- Story 005: meshes and materials

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/present/render/models/voxel_model.gd
- src/present/render/models/registry.gd
- src/present/render/models/ (one script per Milestone 1 model: villager, Chief's Hut, Hut, Stockpile, Gatherers' Camp, resource nodes)
- tests/unit/voxel_rendering_models/voxel_rendering_models_model_registry_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/voxel_rendering_models/voxel_rendering_models_model_registry_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/voxel-rendering-models/story-001-palette-and-shade-colours.md`
- Depends on: `production/epics/voxel-rendering-models/story-002-settings-file-and-drawn-position.md`
- Epic dependency (other epic): Content Database epic: the Milestone 1 content ids
- Unlocks: `production/epics/voxel-rendering-models/story-004-model-placement-and-variation.md`, `production/epics/voxel-rendering-models/story-005-meshes-materials-and-tribe-colours.md`, `production/epics/voxel-rendering-models/story-007-ground-mesh-and-unit-height.md`, `production/epics/voxel-rendering-models/story-008-unit-facing-and-walk-cycle.md`
