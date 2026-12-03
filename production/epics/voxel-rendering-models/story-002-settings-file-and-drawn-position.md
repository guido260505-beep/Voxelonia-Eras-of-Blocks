# Story 002: Presentation settings file and the drawn-position blend

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-011`, `TR-voxel-rendering-models-007`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` - read fresh at review time)*

**ADR Governing Implementation**: ADR-0010: Voxel rendering strategy ; also ADR-0007: Content data format and loader
**ADR Decision Summary**: Ground is static chunked ArrayMesh built once; buildings are one cached merged ArrayMesh per (model id, rotation); resource nodes and units use MultiMesh (per part kind for units); one shared 144-colour palette, few shared materials, ambient occlusion baked into vertex colours; no model LOD. ADR-0007: Presentation values live in a separate validated file `data/presentation_settings.json` (not state, not hashed), read with FileAccess and JSON and validated like the Content Database: a missing, non-numeric or out-of-range value is rejected with a message that names it. The values are floats, so the integer-only rule of the simulation tables does not apply to this file.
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

- [ ] **AC 25**: GIVEN a presentation settings file with a missing, non-numeric or out-of-range value for any of STEP_LENGTH, WALK_SPEED_MIN, BLEND_RATE, AO_BRIGHTNESS or TURN_RATE, WHEN it is read, THEN it is rejected with a message that names the value; GIVEN a valid file, THEN the values equal the Tuning Knobs table and are used by the formulas. Provisional until the file's format is decided in an ADR.
- [ ] **AC 10**: GIVEN previous 1,408 and current 1,536 sub-tile units, WHEN alpha is 0, 0.25 and 0.999, THEN the drawn positions are 8.8 m, 9.0 m and below 9.6 m; GIVEN a distance of 255, THEN it is blended; GIVEN a distance of 256 or more, THEN the unit is drawn at its current position; GIVEN a diagonal step of 180 on both axes (254.56), THEN it is blended, and of 181 on both axes (255.97), THEN it is a jump; GIVEN a new entity, THEN it is drawn at its current position at any alpha.

---

## Implementation Notes

*Derived from ADR-0010 and the control manifest:*

Read `data/presentation_settings.json` (a separate validated file, not state, not hashed; ADR-0007 owns the format): `STEP_LENGTH`, `WALK_SPEED_MIN`, `BLEND_RATE`, `AO_BRIGHTNESS` and `TURN_RATE` each rejected with a message that names the value when missing, non-numeric or out of range. Provide the drawn-position blend: interpolate `prev_pos` to `curr_pos` with `alpha`, snap to `curr_pos` when the Euclidean distance over the two horizontal axes is greater than `MAX_STEP` = 255 (255 blends, 256 jumps; a diagonal step of 180 per axis is 254.56 and blends, 181 per axis is 255.97 and jumps), and a new entity is drawn at its current position at any alpha. Also define the world-scale helper here in `src/present/render/world_scale.gd`, which wraps (does not edit) `draw_position.gd` (sub-tile units to metres: 0.1 m per cube, 16 cubes per tile, 256 sub-tile units per tile, so 1,408 units are 8.8 m) so the drawn positions of AC 10 are in metres; story 003 reuses it. The float math lives in `present/`; reuse the function of `production/epics/simulation-core/story-004-previous-position-and-interpolation.md` (`src/present/render/draw_position.gd`) for the blend itself. AC 25 only validates and exposes the five values here; the clause "and are used by the formulas" is completed end to end only once story 005 (`AO_BRIGHTNESS`; story 001 takes it as a parameter) and story 008 (`STEP_LENGTH`, `WALK_SPEED_MIN`, `BLEND_RATE`, `TURN_RATE`) are done.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 008: facing and walk angle that use TURN_RATE and STEP_LENGTH
- Picking from the blended position (AC 22): Camera & Input epic

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- src/present/render/settings.gd
- src/present/render/world_scale.gd
- data/presentation_settings.json
- tests/unit/voxel_rendering_models/voxel_rendering_models_settings_test.gd

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above*

---

## Test Evidence

**Story Type**: Logic
**Required evidence**: `tests/unit/voxel_rendering_models/voxel_rendering_models_settings_test.gd` - must exist and pass
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: no story of this epic
- Epic dependency (other epic): `production/epics/simulation-core/story-004-previous-position-and-interpolation.md` (interpolation function)
- Epic dependency (other epic): Content Database epic, no stories yet: JSON loading helper (ADR-0007)
- Unlocks: `production/epics/voxel-rendering-models/story-003-voxel-model-data-and-registry.md`, `production/epics/voxel-rendering-models/story-005-meshes-materials-and-tribe-colours.md`, `production/epics/voxel-rendering-models/story-008-unit-facing-and-walk-cycle.md`, `production/epics/voxel-rendering-models/story-009-frame-update-and-model-lifecycle.md`
