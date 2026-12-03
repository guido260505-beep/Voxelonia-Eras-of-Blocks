# Story 011: The calm-day look: village and terrain screenshots

> **Epic**: Voxel Rendering & Models
> **Status**: Ready
> **Layer**: Foundation (rules from the Core layer of the control manifest: ADR-0010 and ADR-0018 are Core ADRs)
> **Type**: Visual/Feel
> **Estimate**: S
> **Manifest Version**: 2026-12-02
> **Last Updated**: not started

## Context

**GDD**: `design/gdd/voxel-rendering-models.md`
**Requirement**: `TR-voxel-rendering-models-005`, `TR-voxel-rendering-models-010`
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

- [ ] **AC 23**: GIVEN the Milestone 1 village (Chief's Hut, 5 villagers, trees and rocks) in the strategy camera at calm day, WHEN a screenshot is taken, THEN it is retained in `production/qa/evidence/` and the lead confirms warm light with cool shadows, quiet ground and no saturated colour except the tribe's.
- [ ] **AC 33**: GIVEN a map region with mountains (heights up to 96 cubes), a river and a village in the strategy camera at calm day, WHEN a screenshot is taken, THEN it is retained in `production/qa/evidence/` and the lead confirms stair-stepped slopes with soft shadows, the ground colours of the terrain types with higher ground a little lighter, snow quiet and not bright, deep water darker than shallow water, the same palette as the models, and no ground vanishing at the far end of the map.

---

## Implementation Notes

*Derived from ADR-0010 and the control manifest:*

Take the two retained screenshots on a windowed build in the strategy camera at calm day: the Milestone 1 village (Chief's Hut, 5 villagers, trees and rocks) and a map region with mountains up to 96 cubes, a river and a village. The lead confirms warm light with cool shadows, quiet ground, no saturated colour except the tribe's, stair-stepped slopes with soft shadows, lighter higher ground, quiet snow, deep water darker than shallow water, the same palette as the models and no ground vanishing at the far end of the map. Record the lead sign-off in the evidence file.

---

## Out of Scope

*Handled by neighbouring stories or other epics - do not implement here:*

- Story 012: frame-time measurements

---

## Files

*Planned (code root `src/`, test root `tests/`); `/dev-story` replaces this list with the files it changed.*

- production/qa/evidence/lead-approved-look-evidence.md

---

## QA Test Cases

*N/A - no qa-lead specs at this tier; implement against the Acceptance Criteria above. Verification steps: build windowed, set the strategy camera at calm day, capture the screenshot, and the lead checks each point of the criterion.*

---

## Test Evidence

**Story Type**: Visual/Feel
**Required evidence**: two retained screenshots and the lead sign-off in `production/qa/evidence/lead-approved-look-evidence.md`
**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/voxel-rendering-models/story-005-meshes-materials-and-tribe-colours.md`
- Depends on: `production/epics/voxel-rendering-models/story-007-ground-mesh-and-unit-height.md`
- Depends on: `production/epics/voxel-rendering-models/story-009-frame-update-and-model-lifecycle.md`
- Epic dependency (other epic): Camera & Input epic, no stories yet: the strategy camera
- Unlocks: none (leaf story)
