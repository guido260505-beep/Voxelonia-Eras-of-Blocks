# ADR-0010: Voxel rendering strategy

## Status

Proposed — Needs Revision (2026-12-03): the World & Map Generation revision (infinite chunked world, tall mountains, edit overlay) makes parts of this ADR stale; see docs/architecture/change-impact-2026-12-03-world-map-generation.md. Rewrite in design-change plan step 4b, then `/architecture-decision accept`. Previously Accepted 2026-12-02.

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02. Measurement gate passed (spike 2026-12-02).

## Summary
The world is built from 0.1 m cubes (16 per tile) and the game must show about 1,000 units at 60 fps; the index flags 8 to 19 draw calls per unit as a high risk. We decide: static chunked `ArrayMesh` for the ground, one cached merged mesh per building model and rotation, units drawn as batched `MultiMesh` per part kind once the count nears 1,000 (the 2026-12-02 spike found both modes fit 16.6 ms on a stress machine, MultiMesh with the larger margin) and from shared part meshes below that, one shared 144-colour material set and vertex-colour ambient occlusion. (Architecture document: ADR-A10.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Rendering |
| **Layer** | Core |
| **Knowledge Risk** | HIGH |
| **References Consulted** | `docs/engine-reference/godot/modules/rendering.md`, `breaking-changes.md` |
| **Post-Cutoff APIs Used** | None required (Forward Plus on Vulkan; Shader Baker available from 4.5) |
| **Verification Required** | Done in the 2026-12-02 spike (8-box units, no AO, shadows or HUD; both unit modes fit 16.6 ms on the stress machine). Still to do: `/perf-profile` of draw calls, triangles, memory and frame time with real cube-grid parts (ADR-0018), the whole-map ground and the simulation in the same frame, on the Recommended tier (ADR-0017); choose chunk size from numbers (only 16 x 16 was tried) |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0008, ADR-0018 |
| **Enables** | ADR-0017; Voxel Rendering & Models and World ground epics |
| **Blocks** | Voxel Rendering & Models and World ground epics |
| **Ordering Note** | Accepted 2026-12-02 after the rendering spike |

## Context

### Problem Statement
Voxel Rendering & Models Core Rules 5 to 10, 14 and 15 to 18 set the model, material and ground rules; triangle, draw-call and memory ceilings and batching techniques are GAPs. The whole map is static terrain; units move and animate by parts.

### Constraints
- World scale 0.1 m cube, 16 cubes per tile, 256 sub-tile units per tile; +X east, +Z south.
- Shared 144-colour palette, matte materials, ambient occlusion, no image textures, no distance LODs for models.
- Interpolated drawing from `prev_pos` to `curr_pos` using `alpha`.

### Requirements
- 1,000 on-screen units at 60 fps; ground built once.

## Decision

1. **Ground:** built once from `column_height` into static `ArrayMesh` chunks (initial 16 x 16 tiles; changed after profiling), faces merged per column, only visible faces emitted, water surfaces as separate surface; vertex colours from the terrain palette; one `StandardMaterial3D` with vertex colours enabled.
2. **Buildings:** one merged `ArrayMesh` per (model id, rotation), cached and shared by `MeshInstance3D`s; construction progress reveals parts by a clip/part-visibility rule from the Rendering GDD.
3. **Resource nodes:** `MultiMesh` per node model (many identical trees and rocks), instance colour/variation derived from entity id.
4. **Units (decided from the spike, 2026-12-02): both modes fit 16.6 ms at 1,000 units x 8 parts; `MultiMesh` per part kind (as the spike measured it: one `MultiMesh` per box part kind, 8 of them) with per-instance transform arrays is recommended near 1,000 units** and is the mode to build first for the full-size scene. One `MeshInstance3D` per body part sharing part meshes (the GDD's per-part approach) fits as well (12.05 ms mean at 720p and 14.70 ms at 1080p, p99 16.67 ms, which equals the whole frame at 1080p, so it has no margin on the stress machine) and may be used below about 500 units where its simpler code helps. Both are animated by transforms from the walk-angle formula, and the simulation contract does not change. **Gate:** if 1,000 units with real cube-grid parts miss 60 fps on the Recommended tier, add one merged mesh per unit "pose bucket".
5. **Palette and materials:** one shared 144-entry palette; a small fixed set of materials; no per-entity material instances.
6. **Ambient occlusion:** baked into vertex colours at mesh build, scaled by `AO_BRIGHTNESS`.
7. **No distance LOD** for models (GDD); culling by Godot's frustum culling only.
8. **Presentation settings** (`STEP_LENGTH`, `WALK_SPEED_MIN`, `BLEND_RATE`, `AO_BRIGHTNESS`, `TURN_RATE`) from the validated settings file (ADR-0007).

### Key Interfaces
```gdscript
func build_ground(world: World) -> void
func model_for(content_id: StringName, rotation: int) -> ArrayMesh
func update_frame(sim: Sim, alpha: float, presentation_speed: float) -> void
func build_draw_snapshot() -> DrawSnapshot    # ADR-0011
```

### Implementation Guidelines
- Must never allocate meshes or materials per frame.
- Must derive visual variation from entity id and model seed only (no stored presentation state).
- Must snap to `curr_pos` when displacement exceeds `MAX_STEP`.

## Alternatives Considered

### Alternative 1: `GridMap`/`VoxelTools` addon
- **Description**: Third-party voxel module.
- **Pros**: Ready-made.
- **Cons**: Dependency risk on 4.7, does not match the shared-palette/AO rules.
- **Estimated Effort**: Medium.
- **Rejection Reason**: Own meshes are simple enough and under control.

### Alternative 2: GPU instancing of every cube
- **Description**: One instance per cube.
- **Pros**: Simple model.
- **Cons**: Huge instance counts, no face culling.
- **Estimated Effort**: Low.
- **Rejection Reason**: Too many instances.

## Consequences

### Positive
- Few draw calls for ground and buildings; clear fallback for units.

### Negative
- Mesh-building code and a spike before acceptance.

### Neutral
- Chunk size to be tuned.

## Risks
- Unit draw calls too high (mitigation: the gate and fallback).
- Memory of cached meshes (mitigation: sharing by model id).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| voxel-rendering-models.md | Core Rules 2 to 10: scale, building boxes, palette, AO, variation, interpolation | Decisions 2 to 6 |
| voxel-rendering-models.md | Core Rule 14, AC 17, 34: 1,000 units at 60 fps, whole-map ground cost | Decisions 1, 4 and the gate |
| world-map-generation.md | Core Rule 11: ground built once as static cube columns | Decision 1 |
| storage-stockpiles.md | Core Rule 10: stack drawing derived, no state | Models from derived `stack_level` |

## Performance Implications
- **CPU**: Per-frame transform updates for units; ground and buildings static.
- **Memory**: Mesh caches; to be measured.
- **Load Time**: Ground build once at game start.
- **Network**: None.

## Migration Plan
New code. The existing trial model scripts in `src/units` and `src/buildings` are reference.

**Rollback plan**: Switch the unit drawing mode behind `update_frame`.

## Validation Criteria
- 60 fps with 1,000 units on the Recommended tier (30 fps on the Minimum tier, ADR-0017); draw-call and triangle counts recorded in `production/qa/evidence/`.

## Related
- ADR-0009, ADR-0011, ADR-0017, ADR-0018, `design/gdd/voxel-rendering-models.md`

## Spike Results (2026-12-02)

Measured at 1,000 units x 8 parts: one node per part 12.05 ms mean at 720p and 14.70 ms at 1080p (p99 16.67); MultiMesh 3.85 ms and 6.82 ms. Both fit 16.6 ms; MultiMesh is the safe choice near 1,000 units (written into Decision 4). The spike units are 8 boxes with one directional light and no cube-grid parts, vertex AO, overlays or HUD, so the numbers are lower bounds.

Evidence: `production/qa/evidence/perf-spike-m1-2026-12-02.md`. Measured on the owner laptop (Intel Core i5-1235U, integrated UHD graphics): a stress check below the Minimum tier, not a reference machine. Budgets are checked on the Recommended tier (see ADR-0017 Hardware Tiers). Accepted by the owner on 2026-12-02.
