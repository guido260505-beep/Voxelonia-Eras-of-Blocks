# Story 005: Model meshes, shared materials and tribe colours

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-005`, `TR-voxel-rendering-models-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0010: Voxel rendering strategy
**ADR Decision Summary**: Ground is static chunked ArrayMesh built once; buildings are one cached merged ArrayMesh per (model id, rotation); resource nodes and units use MultiMesh (per part kind for units); one shared 144-colour palette, few shared materials, ambient occlusion baked into vertex colours; no model LOD.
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

- [ ] **AC 7**: GIVEN every model, WHEN its cubes are read, THEN each colour is a palette index from 0 to 143, every shape-script call passes a jitter parameter of at most 1, the surface roughness is 0.9, no image texture is used, and the number of material objects is at most the number of looks (fails today: `VoxelMesher.build_mesh` creates a material per mesh, Open Questions).
- [ ] **AC 14**: GIVEN a unit built with a red tribe colour and rebuilt with a blue one, WHEN the two models are compared, THEN only the cubes of banner, shield, sash and main roof differ, and no model contains the selection warm white `#FFF4D6`, and every tribe colour used is one of the six tribe palette colours, all of which are in the 144-colour palette (brick red base 8, cornflower base 14, ochre base 13, forest green base 15, plum base 16, bone base 7), checked for all six. The danger colour is added to this check when its hex is recorded in the art bible (Open Questions).
- [ ] **AC 8**: GIVEN one unit seen from the camera at 10 m and at 200 m, WHEN its mesh is read, THEN the triangle count is identical.

---

## Implementation Notes

*Derived from ADR-0010 and the control manifest:*

Convert a VoxelModel cube list to one merged `ArrayMesh` with vertex colours and baked ambient occlusion, cached per (model id, rotation). Every colour is a palette index 0 to 143, shape-script jitter is at most 1, roughness is 0.9, no image texture is used, and the number of material objects is at most the number of looks (this fails today because `VoxelMesher.build_mesh` creates a material per mesh). A unit rebuilt in another tribe colour differs only in banner, shield, sash and main roof cubes; no model contains the selection warm white `#FFF4D6`; every tribe colour is one of the six tribe palette colours. A unit has the same triangle count at 10 m and at 200 m (no LOD). Meshes build headless, with no window.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 009: drawing models on screen
- Story 011: the lead-approved look

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/present/render/mesher.gd
- src/present/render/materials.gd
- tests/unit/voxel_rendering_models/voxel_rendering_models_mesh_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/voxel_rendering_models/voxel_rendering_models_mesh_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/voxel-rendering-models/story-001-palette-and-shade-colours.md`
- Depends on: `production/epics/voxel-rendering-models/story-002-settings-file-and-drawn-position.md`
- Depends on: `production/epics/voxel-rendering-models/story-003-voxel-model-data-and-registry.md`
- Depends on: `production/epics/voxel-rendering-models/story-004-model-placement-and-variation.md`
- Unlocks: `production/epics/voxel-rendering-models/story-007-ground-mesh-and-unit-height.md`, `production/epics/voxel-rendering-models/story-009-frame-update-and-model-lifecycle.md`, `production/epics/voxel-rendering-models/story-011-lead-approved-look.md`
