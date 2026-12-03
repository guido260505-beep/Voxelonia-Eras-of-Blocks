# Story 007: Ground mesh chunks and the drawn height of units and buildings

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-010`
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

- [ ] **AC 28**: GIVEN a fixture ground with a column of 96 cubes (neighbours 95 and 96), WHEN the ground is drawn headlessly, THEN its top is 9.6 m above the bottom of the world, it has no gap or missing cube, and no column is drawn shorter or taller than its height times 0.1 m.
- [ ] **AC 29**: GIVEN columns 10 and 11 of 12 and 13 cubes and a unit at 168, 176 and 184 sub-tile units on X, WHEN its drawn height is read, THEN it is 1.2 m, 1.25 m and 1.3 m; GIVEN the unit walking from 168 to 184 at speed 27 at 60 fps and 1x, THEN its drawn height never changes by more than 0.03 m between two frames; GIVEN a shallow-water column of 7 cubes, THEN a unit on it is at 0.8 m; GIVEN a position outside the first or last column, THEN the height is that of the nearest column; GIVEN a building footprint over columns of 12, 13 and 14 cubes, THEN the model's bottom is at 1.4 m (provisional until Construction decides the levelling).

---

## Implementation Notes

*Derived from ADR-0010 and the control manifest:*

Build the ground once at game start from `column_height` into static `ArrayMesh` chunks (initial 16 x 16 tiles), faces merged per column, only visible faces, water as a separate surface, one material with vertex colours. A column of 96 cubes draws 9.6 m high with no gap and no missing cube; no column is shorter or taller than its height times 0.1 m. Units use smoothed column heights (columns 10 and 11 of 12 and 13 cubes at 168, 176, 184 sub-tile units draw at 1.2 m, 1.25 m, 1.3 m; never more than 0.03 m change between frames at speed 27; shallow water of 7 cubes draws at 0.8 m; outside the map the nearest column is used); buildings rest on the maximum column under their footprint. Chunk size changes only from profiling numbers.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 012: ground timing on the tiers
- Construction epic: levelling or slope limit under a footprint

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/present/render/ground_mesh.gd
- src/present/render/unit_height.gd
- tests/unit/voxel_rendering_models/voxel_rendering_models_ground_mesh_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/voxel_rendering_models/voxel_rendering_models_ground_mesh_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/voxel-rendering-models/story-003-voxel-model-data-and-registry.md`
- Depends on: `production/epics/voxel-rendering-models/story-005-meshes-materials-and-tribe-colours.md`
- Depends on: `production/epics/voxel-rendering-models/story-006-ground-colour-rules.md`
- Epic dependency (other epic): World & Map Generation epic, no stories yet
- Unlocks: `production/epics/voxel-rendering-models/story-009-frame-update-and-model-lifecycle.md`, `production/epics/voxel-rendering-models/story-011-lead-approved-look.md`, `production/epics/voxel-rendering-models/story-012-rendering-profile-on-the-tiers.md`
