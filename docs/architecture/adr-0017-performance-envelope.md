# ADR-0017: Performance envelope

## Status
Proposed

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); owner approval pending. **Needs the owner to name the reference machine (OQ-3).**

## Summary
Several GDDs state provisional budgets that do not yet form one frame budget (4 ms tick, 5 ms search, 50 ms save snapshot, 1 ms overlays, 60 fps with 1,000 units). We decide on one envelope for a named reference machine: 16.6 ms per frame, of which simulation ticks, presentation, overlays and HUD get declared shares, with measured gates recorded by `/perf-profile`. (Architecture document: ADR-A17.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | MEDIUM |
| **References Consulted** | `docs/engine-reference/godot/modules/rendering.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | The spike measures every line below on the reference machine |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0003, ADR-0008, ADR-0010, ADR-0015 |
| **Enables** | Gate checks, `/perf-profile` baselines |
| **Blocks** | Performance acceptance of Pre-Production |
| **Ordering Note** | Numbers are provisional until the reference machine is named |

## Context

### Problem Statement
Budgets in the GDDs: Simulation Core 4 ms mean and p99 per tick at 1,000 villagers; Pathfinding search 5 ms p99, 16,384 expansions; Save snapshot 50 ms p99; Overlays `OVERLAY_MS` 1 ms; Rendering 60 fps with 1,000 on-screen units. At 3x speed up to 8 ticks can run in one frame. The 4 ms tick figure and the 16.6 ms frame are not reconciled.

### Constraints
- Reference hardware is unnamed (OQ-3).
- At most 8 ticks per frame (ADR-0008).

### Requirements
- A written envelope that every system's profiling story checks.

## Decision

Provisional envelope (per rendered frame, 60 fps target = 16.6 ms):

| Part | Budget | Note |
|---|---|---|
| Simulation ticks at 1x (1 tick/frame in the common case; 0 or 1 at 10 Hz) | 4 ms mean per tick | Includes route service and the A* share |
| Simulation at 3x (up to 3 ticks per frame typical, cap 8) | 3 ticks x 4 ms = 12 ms worst typical; the cap discards backlog | If the 3x worst case misses, the game slows rather than stutters (GDD rule) |
| A* single search | 5 ms p99, inside the tick budget (a long search consumes part of the tick budget) | Not additive |
| Presentation (render update, snapshot, picking, camera) | 6 ms | Measured with 1,000 units |
| Overlays | 1 ms | Provisional `OVERLAY_MS` |
| HUD | 1 ms | New figure, to be measured |
| Save snapshot (export + hash) | 50 ms p99, on the main thread, between ticks | Once per save; autosave schedule avoids busy frames |

Rules:
1. The sum at 1x must stay under 16.6 ms; at 3x the simulation share may use up to the remainder, never beyond `MAX_TICKS_PER_FRAME`.
2. Each system's profiling story records mean and p99 on the reference machine; failing a budget opens a performance bug and a decision (optimize, relax, or native extension) recorded in an ADR amendment.
3. Until the machine is named, results are recorded with the machine description and are advisory.

### Key Interfaces
None (process decision).

### Implementation Guidelines
- Must run `/perf-profile` for each hot path before its story closes.
- Must record machine, build mode and numbers in `production/qa/evidence/`.

## Alternatives Considered

### Alternative 1: Per-system budgets only (as in the GDDs)
- **Description**: Leave each GDD figure alone.
- **Pros**: No new document.
- **Cons**: They do not sum; failures are ambiguous.
- **Estimated Effort**: None.
- **Rejection Reason**: Cannot be gate-checked.

### Alternative 2: Fixed 30 fps target
- **Description**: Halve the frame budget pressure.
- **Pros**: Easier.
- **Cons**: Contradicts the 60 fps target of the GDDs.
- **Estimated Effort**: None.
- **Rejection Reason**: Not requested.

## Consequences

### Positive
- One testable envelope; clear escalation path.

### Negative
- Numbers are provisional.

### Neutral
- Presentation and HUD shares are new figures.

## Risks
- GDScript misses the tick budget (mitigation: ADR-0003 gate; options recorded).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| simulation-core.md | 4 ms mean and p99 tick at 1,000 villagers | Envelope row 1 |
| pathfinding-movement.md | 16,384 expansions, 5 ms p99; reconcile with 4 ms | Envelope row 3 |
| save-load.md | `SAVE_SNAPSHOT_MS` 50 ms p99 | Last row |
| selection-danger-overlays.md | `OVERLAY_MS` 1 ms | Overlay row |
| voxel-rendering-models.md | 60 fps with 1,000 on-screen units | Presentation row and gate |

## Performance Implications
This ADR is the performance decision.

## Migration Plan
Run the Pre-Production spike; amend this ADR with measured numbers and the machine.

**Rollback plan**: Amend budgets with evidence.

## Validation Criteria
- All rows measured and recorded on the named machine.

## Related
- ADR-0003, ADR-0008, ADR-0010, ADR-0015, `docs/architecture/architecture.md` (OQ-1, OQ-3)
