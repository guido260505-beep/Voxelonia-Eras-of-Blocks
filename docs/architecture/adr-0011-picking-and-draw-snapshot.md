# ADR-0011: Picking and the draw snapshot

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
Clicking, box selection and overlays must agree exactly with what is drawn, without engine physics. We decide on our own ray traversal over the ground columns and filled voxel cubes, driven by a per-frame immutable `DrawSnapshot` produced by the renderer and read by camera picking, selection and overlays. (Architecture document: ADR-A11.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Input |
| **Layer** | Core |
| **Knowledge Risk** | HIGH (Input device ids changed in 4.7; physics unused) |
| **References Consulted** | `docs/engine-reference/godot/modules/input.md`, `modules/physics.md` |
| **Post-Cutoff APIs Used** | None; avoid `event.device == 0` checks (4.7) |
| **Verification Required** | Pick tests with synthetic ground and camera; pick cost per click and per box frame |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 |
| **Enables** | ADR-0009, ADR-0013, Selection & Commands |
| **Blocks** | Camera & Input and Selection epics |
| **Ordering Note** | Independent of the meshing strategy of ADR-0010 (dependency removed at acceptance, 2026-12-02). Adopts the proposed snapshot contract of the Camera GDD |

## Context

### Problem Statement
Camera Rules 15 to 18 define `pick_ground_hit`, `pick_ground`, `pick_entities`, `pick_box` and the immutable draw snapshot (identity, interpolated pose, presentation height, bounds, posed filled-cube access). The renderer has not yet adopted producing it (GAP). Selection proposes a radius variant for click tolerance.

### Constraints
- No physics-engine or scene-node queries.
- Shared forward-depth interval `[0.1 x D, 600 m]` for rendering and picking.
- Ground-occluded hits rejected; ties by distance then id; box results in ascending id.

### Requirements
- Same visible surface used by picking, overlays and camera clearance.

## Decision

1. **`DrawSnapshot`** is built once per frame by `render` after poses are computed, as struct-of-arrays: `ids`, `kinds`, interpolated `pos`, `presentation_height`, occupied `bounds`, `rotation`, plus access to posed filled cubes via the model's cube list. It is immutable for the rest of the frame.
2. **Ground picking:** first-hit column traversal (DDA over tiles with cube-height tests), exactly as the Camera GDD formulas define, using `World.ground_height_at`.
3. **Entity picking:** broad phase on occupied bounds, then ray-vs-filled-cube tests in posed space; clip against the ray interval; reject hits behind nearer ground.
4. **Box pick:** project occupied-box centres, apply depth and ground-occlusion guards, return ids ascending.
5. **Tolerance:** `pick_entities(screen_pos, radius_px)` variant adopted here (the visibility-guarded fallback of Selection Rule 4); `CLICK_RADIUS_PX` scaled by `interface_scale`.
6. **No `PhysicsServer`/`RayCast3D`.** The camera is `Camera3D`; projection uses its own matrices.

### Key Interfaces
```gdscript
func pick_ground_hit(screen_pos: Vector2) -> Dictionary      # {tile, point, distance} or {}
func pick_ground(screen_pos: Vector2) -> Vector2i
func pick_entities(screen_pos: Vector2, radius_px: float = 0.0) -> Array
func pick_box(rect: Rect2) -> Array
```

### Implementation Guidelines
- Must read only the snapshot, never nodes, when picking.
- Must not mutate the snapshot.
- Must use the same near/far as the renderer.

## Alternatives Considered

### Alternative 1: Physics raycasts on collision shapes
- **Description**: Add collision bodies to every entity.
- **Pros**: Built in.
- **Cons**: Thousands of shapes, sync cost, does not match drawn voxel shapes, extra system.
- **Estimated Effort**: Lower.
- **Rejection Reason**: Not needed and mismatched to drawn cubes.

### Alternative 2: Colour-ID picking buffer
- **Description**: Render ids to a hidden buffer.
- **Pros**: Pixel-exact.
- **Cons**: GPU readback latency, box selection harder.
- **Estimated Effort**: Medium.
- **Rejection Reason**: Readback stalls and complexity.

## Consequences

### Positive
- Deterministic, testable with synthetic data; one visible-surface truth.

### Negative
- Custom geometry code.

### Neutral
- Snapshot cost per frame.

## Risks
- Per-frame snapshot build cost with 1,000 units (mitigation: struct-of-arrays, measure).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| camera-input.md | Core Rules 15 to 18: picking functions and snapshot | Decisions 1 to 4 |
| camera-input.md | Core Rule 8: shared depth interval | Decision 2, 6 |
| selection-commands.md | Core Rule 4: tolerance fallback | Decision 5 |
| selection-danger-overlays.md | Core Rule 13: same occlusion as `pick_box` | Snapshot shared |

## Performance Implications
- **CPU**: Picking only on input frames; snapshot every frame.
- **Memory**: Small arrays.
- **Load Time**: None.
- **Network**: None.

## Migration Plan
Owner GDDs adopt the snapshot and radius variant via `/propagate-design-change` (OQ-5).

**Rollback plan**: Revert to a simpler bounds-only pick if cube tests prove costly.

## Validation Criteria
- Synthetic tests for ground, entity and box picking; timing evidence.

## Related
- ADR-0009, ADR-0010, ADR-0013, `design/gdd/camera-input.md`
