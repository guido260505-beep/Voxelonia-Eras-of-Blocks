# Story 006: Ground colour: terrain base, height shade and jitter

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-010`, `TR-voxel-rendering-models-005`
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

- [ ] **AC 26**: GIVEN a fixture map with one column of each Milestone 1 terrain type (grass, steppe, sand, earth, rock, snow, shallow water, deep water) at column height 17 and the jitter replaced by 0, WHEN each is coloured, THEN the bases are 2, 1, 0, 3, 4, 9, 12 and 17 and the indices are 20, 12, 4, 28, 36, 76, 100 and 140; GIVEN grass columns at heights 4, 9, 17, 25 and 96 with jitter 0, THEN the shades are 2, 3, 4, 5 and 5; GIVEN a terrain id with no palette base, THEN a test build reports a programming error and a non-test build draws it bone (base 7, shade 4).
- [ ] **AC 30**: GIVEN seed 1, WHEN the ground colours of every column are computed in two separate runs and again after a save and load, THEN they are identical, every jitter is −1, 0 or +1 (0 for water), each of the three values is between 30 % and 37 % of the land columns, and the simulation's random generator state is unchanged.
- [ ] **AC 31**: GIVEN the whole ground of seed 1 and a fixture with columns of heights 4 and 96, WHEN every ground cube's colour is read, THEN each is a palette index from 0 to 143, its base is one of 0, 1, 2, 3, 4, 9, 12 and 17, land shades are 1 to 6 and water shades 4, and none is the selection warm white `#FFF4D6`.

---

## Implementation Notes

*Derived from ADR-0010 and the control manifest:*

Colour every ground cube from its terrain type, column height and a deterministic jitter: bases 2, 1, 0, 3, 4, 9, 12, 17 for grass, steppe, sand, earth, rock, snow, shallow water, deep water; shade by height; a terrain id with no palette base asserts in a test build. The jitter is a pure integer function of the seed and the column (-1, 0 or +1, 0 for water, each value 30 to 37 percent of land columns, identical across runs and after a save and load). Every ground colour is a palette index 0 to 143, land shades 1 to 6, water shade 4, never `#FFF4D6`. The simulation generator state is untouched. Open question owned by World & Map Generation: the jitter salt; use a test fixture salt until it is decided.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 007: the ground mesh and unit height

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/present/render/ground_colour.gd
- tests/unit/voxel_rendering_models/voxel_rendering_models_ground_colour_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/voxel_rendering_models/voxel_rendering_models_ground_colour_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/voxel-rendering-models/story-001-palette-and-shade-colours.md`
- Epic dependency (other epic): World & Map Generation epic, no stories yet: column_height, terrain_of
- Epic dependency (other epic): Terrain, Biomes & Modifiers epic, no stories yet: palette_base(terrain_id)
- Unlocks: `production/epics/voxel-rendering-models/story-007-ground-mesh-and-unit-height.md`
