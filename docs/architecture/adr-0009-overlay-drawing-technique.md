# ADR-0009: Overlay drawing technique

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
Selection rings, building outlines, order markers, placement ghosts and danger outlines must draw in the 3D world without per-unit cost growth and with explicit stroke widths. We decide on batched passes: one `MultiMesh` (or one rebuilt `ArrayMesh`) per overlay kind in a dedicated overlay layer, opaque strokes with shape cues, no `CanvasItem` lines for world-anchored shapes. (Architecture document: ADR-A09.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Rendering |
| **Layer** | Presentation |
| **Knowledge Risk** | HIGH (4.7 `CanvasItem` lines lose their antialiasing feather) |
| **References Consulted** | `docs/engine-reference/godot/modules/rendering.md`, `breaking-changes.md` |
| **Post-Cutoff APIs Used** | None required; 4.7 note: `CanvasItem` line drawing is thinner |
| **Verification Required** | 1,000 selected units overlay inside `OVERLAY_MS` 1 ms (provisional); contrast checks (WCAG 3:1) on lit scenes; retained screenshots |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0011 |
| **Enables** | Selection & Danger Overlays epic |
| **Blocks** | Overlays epic |
| **Ordering Note** | Needs the draw snapshot (ADR-0011) |

## Context

### Problem Statement
Selection & Danger Overlays are stateless, derived each frame from selection, draw snapshot, events and owner queries (Core Rules 1, 2). Rules 3 and 4 require presentation heights, depth/viewport clipping and minimum stroke and ring sizes scaled by interface scale. `MARKERS_MAX` is 32 shared real-time slots.

### Constraints
- No saved or hashed state; separate passes, not baked model colours.
- Opaque strokes for contrast; shape cues in addition to colour.
- Reduce-motion variant for the danger pulse (at most 1 Hz).

### Requirements
- Cost must not grow per selected unit (batched passes, `OVERLAY_MS` 1 ms provisional).

## Decision

1. Overlays are built each frame into **batched meshes** in an overlay layer above the world: rings and outlines as thick-line quad strips in one `ArrayMesh` (rebuilt only when the inputs change), markers and ghosts from a fixed pool of 32, danger outlines as a separate batched surface.
2. Strokes are quads with an explicit pixel-derived width (not engine line primitives), so thickness is deterministic across versions.
3. Depth: overlays are drawn with depth test against the ground and units (ground-hidden entities follow the Overlay GDD rules); a second pass draws the always-visible chevron/icon.
4. `Control`/`CanvasItem` drawing is used only for screen-space elements (the HUD), not for world-anchored shapes.
5. Marker pool: 32 slots, oldest-creation eviction.

### Key Interfaces
```gdscript
func draw_overlays(snapshot: DrawSnapshot, selection: SelectionView, feedback: FeedbackView, events: Array[Dictionary]) -> void
```

### Implementation Guidelines
- Must never write simulation state.
- Must keep one draw call per pass kind regardless of selected-unit count.
- Must set stroke widths explicitly and scale minimum sizes by `interface_scale`.

## Alternatives Considered

### Alternative 1: `ImmediateMesh` per unit ring
- **Description**: One immediate-mode shape per selected entity.
- **Pros**: Simple.
- **Cons**: Cost grows per unit; rebuilt every frame.
- **Estimated Effort**: Low.
- **Rejection Reason**: Fails the 1,000-selected budget.

### Alternative 2: `CanvasItem` lines projected from 3D
- **Description**: Draw in a 2D layer after projecting.
- **Pros**: Easy lines.
- **Cons**: 4.7 thinner lines, no depth test, projection code in GDScript per frame.
- **Estimated Effort**: Low.
- **Rejection Reason**: Contrast and depth rules are hard to meet.

## Consequences

### Positive
- Predictable cost and thickness.

### Negative
- Custom stroke-mesh code.

### Neutral
- Danger feed contract remains proposed (OQ-5).

## Risks
- Z-fighting or depth artifacts at silhouette edges (mitigation: slight offset and screenshot evidence).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| selection-danger-overlays.md | Core Rules 1, 2, 3, 4: stateless passes, presentation heights, clipping, scaled minimums | Decisions 1 to 3 |
| selection-danger-overlays.md | Core Rule 5, 6: marker pool of 32 | Decision 5 |
| selection-danger-overlays.md | Core Rule 12, Tuning: batched, `OVERLAY_MS` 1 ms | Decision 1 |
| selection-danger-overlays.md | Core Rule 14: opaque strokes, 3:1 contrast, shape cues | Decisions 2, 3 |

## Performance Implications
- **CPU**: Under 1 ms for 1,000 selected (target, provisional).
- **Memory**: Small pooled meshes.
- **Load Time**: None.
- **Network**: None.

## Migration Plan
New code.

**Rollback plan**: Switch the stroke builder to another batching without changing the interface.

## Validation Criteria
- Measured gate (the spike did not measure overlays): rebuilding the ring strip with 1,000 selected moving units must cost at most `OVERLAY_MS` 1 ms on the Recommended tier; if it does not, switch the rings to an instanced ring (MultiMesh) as ADR-0010 did for units.
- Overlay timing test with 1,000 selected units; contrast and screenshot evidence.

## Related
- ADR-0001, ADR-0011, `design/gdd/selection-danger-overlays.md`
