# Story 001: The 144-colour palette, corner darkening and the bone fallback

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Logic
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-005`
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

- [ ] **AC 27**: GIVEN the palette, WHEN it is read, THEN it has 144 colours, index `b × 8 + s` is valid for `b` 0 to 17 and `s` 0 to 7 (the last is 143), base 16 at shade 4 is `#6A3E6E` and base 17 at shade 4 is `#24485A`, the colours of bases 0 to 15 and their indices are the same as before the growth, and the eight shade factors are unchanged (fails today: the code palette has 128 colours, Open Questions).
- [ ] **AC 13**: GIVEN the corner darkening, WHEN the side and corner cubes are (0,0,0), (1,0,0), (1,0,1) and (1,1,0), THEN the brightness factors are 1.0, 0.89, 0.76 and 0.6.
- [ ] **AC 21**: GIVEN a unit whose faction colour is unknown, WHEN it is drawn, THEN it is bone-coloured and a test build reports a programming error.

---

## Implementation Notes

*Derived from ADR-0010 and the control manifest:*

Build the shared palette as plain data: 144 colours, index `b * 8 + s` for base 0 to 17 and shade 0 to 7, with the eight shade factors unchanged and the colours of bases 0 to 15 identical to the current 128-colour palette (bases 16 and 17 are new: base 16 shade 4 is `#6A3E6E`, base 17 shade 4 is `#24485A`). Add the corner darkening: `shade = AO_BRIGHTNESS[ao_level]` with `AO_BRIGHTNESS = [0.6, 0.76, 0.89, 1.0]` (the array is the factor table, loaded from the settings file in story 002; `ao_level` is 0 if both side cubes are filled, otherwise 3 minus the side and corner cubes), so the side and corner cubes (0,0,0), (1,0,0), (1,0,1), (1,1,0) give 1.0, 0.89, 0.76, 0.6. Until story 002 exists, pass the array as a parameter. An unknown faction colour gives bone and asserts in a test build; the unit meshing of story 005 and the renderer of story 009 must route every faction colour through this fallback. The existing prototype code under `src/voxel/` (the GDD names its palette file `voxel_palette.gd`) and the unit scripts are pre-ADR trial code that still uses 128 colours: leave it as reference, do not delete or overwrite it without the owner, and write the new palette in `src/present/render/palette.gd`.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 002: loading AO_BRIGHTNESS from the settings file
- Story 005: applying colours to model meshes

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/present/render/palette.gd
- tests/unit/voxel_rendering_models/voxel_rendering_models_palette_test.gd

---

## QA Test Cases

*From the sprint 001 QA plan (`production/qa/qa-plan-sprint-001-2026-12-03.md`):*

**Test file path**: `tests/unit/voxel_rendering_models/voxel_rendering_models_palette_test.gd`

**What to test**:
- AC 27: 144 colours, index `b x 8 + s` valid for b 0 to 17 and s 0 to 7 (the last is 143), base 16 shade 4 is `#6A3E6E`, base 17 shade 4 is `#24485A`, colours of bases 0 to 15 and their indices unchanged, the eight shade factors unchanged
- AC 13: side and corner cubes (0,0,0), (1,0,0), (1,0,1), (1,1,0) give brightness 1.0, 0.89, 0.76, 0.6
- AC 21: an unknown faction colour is bone-coloured and a test build reports a programming error

**Edge cases to cover**:
- index 143 and index 144 (just outside)
- shade 0 and shade 7
- both side cubes filled (darkest case)
- base 18 (does not exist)

**Estimated test count**: ~7 unit tests


---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/voxel_rendering_models/voxel_rendering_models_palette_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: no story of this epic
- Unlocks: `production/epics/voxel-rendering-models/story-003-voxel-model-data-and-registry.md`, `production/epics/voxel-rendering-models/story-005-meshes-materials-and-tribe-colours.md`, `production/epics/voxel-rendering-models/story-006-ground-colour-rules.md`
