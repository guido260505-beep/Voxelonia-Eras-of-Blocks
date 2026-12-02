# ADR-0018: Procedural model scripts

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
Buildings, units, resources and nodes are built from voxel shape code in Godot, with no imported 3D models. We decide that each model is a GDScript shape function over a cube grid registered by content id, producing a cube list that the renderer meshes, with shared shape blocks, deterministic variation from entity id, and a placeholder model for missing entries outside tests. (Architecture document: ADR-A18.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Rendering |
| **Layer** | Core |
| **Knowledge Risk** | HIGH (rendering) but this ADR is mostly plain GDScript |
| **References Consulted** | `docs/engine-reference/godot/modules/rendering.md`, `modules/animation.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | A model builds headless (no scene) and yields the expected cube count and bounds; missing model asserts in tests |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0007 |
| **Enables** | ADR-0010 |
| **Blocks** | Voxel Rendering & Models epic |
| **Ordering Note** | Matches the owner's decision to build assets procedurally (art bible) |

## Context

### Problem Statement
Voxel Rendering & Models Core Rules 3 to 6 and 8 define scale, runtime shape scripts resolved by content id or unit kind, occupied bounding boxes, quarter-turn rotation, shared palette and variation from id. Format and path of settings are a GAP; model construction must work headless for tests.

### Constraints
- 0.1 m cubes; 16 cubes per tile; palette base 144 colours.
- Models are authored as code (project art decision); no Flow/3D AI assets in the model path.

### Requirements
- Models built without a window.

## Decision

1. **Registry:** `present/render/models/` holds one script per model with `static func build(seed: int) -> VoxelModel`; a registry maps content id (and unit kind) to its build function; a lookup of an unknown id asserts in test builds and returns the placeholder elsewhere.
2. **`VoxelModel`** is plain data: a cube grid (`PackedInt32Array` of palette indices with dimensions), occupied bounds, an anchor, and named parts (for units) with pivot points; no engine nodes.
3. **Shared blocks:** helper functions (box, wall, roof, log, rock) are reused; parts are built once and shared.
4. **Rotation:** quarter turns of the cube grid; width/depth swap for odd turns; footprint anchor at the north-west tile.
5. **Variation:** pure function of entity id and model seed (colour shifts, size jitter) - no saved presentation state.
6. **Animation:** units move named parts with code transforms (walk angle formula); no `AnimationPlayer` required in M1.
7. **Meshing:** the model's cube list is converted to an `ArrayMesh` by the renderer (ADR-0010); model scripts never touch `Mesh`, `Node`, `Material`.

### Key Interfaces
```gdscript
static func build(seed: int) -> VoxelModel
func model_for(content_id: StringName) -> VoxelModel
```

### Implementation Guidelines
- Must keep model scripts free of nodes so they run headless.
- Must derive all variation from id/seed only.
- Must not hardcode palette values; use palette indices.

## Alternatives Considered

### Alternative 1: Imported glTF models from AI image-to-3D
- **Description**: Textured meshes.
- **Pros**: Likeness to concept art.
- **Cons**: Rejected earlier by the owner for the Godot art pipeline; breaks palette and voxel rules.
- **Estimated Effort**: High.
- **Rejection Reason**: Project art direction.

### Alternative 2: Hand-authored `.vox` files
- **Description**: Voxel editor assets.
- **Pros**: Visual authoring.
- **Cons**: Tooling and external editors; harder to vary by seed.
- **Estimated Effort**: Medium.
- **Rejection Reason**: Code-first approach decided by the owner.

## Consequences

### Positive
- Headless-testable, seed-variable, diffable models.

### Negative
- Authoring in code takes more effort per model.

### Neutral
- The existing trial scripts become reference.

## Risks
- Visual quality below expectations (mitigation: art bible review and screenshots).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| voxel-rendering-models.md | Core Rule 3, 4: scale, shape scripts by content id | Decisions 1, 2 |
| voxel-rendering-models.md | Core Rules 5, 9: bounds, rotation, anchors | Decision 4 |
| voxel-rendering-models.md | Core Rules 6, 8: palette, variation from id | Decisions 2, 5 |
| voxel-rendering-models.md | Tuning Knobs: presentation settings file (via ADR-0007) | Settings loaded elsewhere |

## Performance Implications
- **CPU**: Models built once and cached.
- **Memory**: Cube grids are small.
- **Load Time**: Model build at start.
- **Network**: None.

## Migration Plan
Reuse ideas from `src/units` and `src/buildings` trial scripts; nothing is deleted without the owner.

**Rollback plan**: Superseding ADR.

## Validation Criteria
- Headless model build tests for every content id; screenshot review for look.

## Related
- ADR-0007, ADR-0010, `design/gdd/voxel-rendering-models.md`, `design/art/art-bible.md`
