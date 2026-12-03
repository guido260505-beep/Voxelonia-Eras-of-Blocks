# ADR-0017: Performance envelope

## Status

Proposed — Needs Revision (2026-12-03): the World & Map Generation revision (infinite chunked world, tall mountains, edit overlay) makes parts of this ADR stale; see docs/architecture/change-impact-2026-12-03-world-map-generation.md. Rewrite in design-change plan step 4b, then `/architecture-decision accept`. Previously Accepted 2026-12-02.

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02. **Hardware tiers set by the owner on 2026-12-02 (OQ-3 answered): see Hardware Tiers below.**

## Summary
Several GDDs state provisional budgets that do not yet form one frame budget (4 ms tick, 1.5 ms per-tick search service, 50 ms save snapshot, 1 ms overlays, 60 fps with 1,000 units). We decide on one envelope checked on the Recommended hardware tier (the Minimum tier must reach 30 fps; the owner laptop is only a stress check): 16.6 ms per frame, of which simulation ticks, presentation, overlays and HUD get declared shares, with measured gates recorded by `/perf-profile`. (Architecture document: ADR-A17.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | MEDIUM |
| **References Consulted** | `docs/engine-reference/godot/modules/rendering.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | The 2026-12-02 spike measured only the simulation tick and the rendering rows, on the owner laptop (a stress check below the Minimum tier). Not yet measured: save snapshot, overlays, HUD, the integrated frame, the 3x case, memory. Each row is checked on the Recommended tier when its story closes |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0003, ADR-0008, ADR-0010, ADR-0015 |
| **Enables** | Gate checks, `/perf-profile` baselines |
| **Blocks** | Performance acceptance of Pre-Production |
| **Ordering Note** | Numbers are provisional until each row is measured on the Recommended tier |

## Context

### Problem Statement
Budgets in the GDDs: Simulation Core 4 ms mean and p99 per tick at 1,000 villagers; Pathfinding 16,384 expansions per search and a per-tick service of 400 expansions (the old 5 ms single-search ceiling is gone); Save snapshot 50 ms p99; Overlays `OVERLAY_MS` 1 ms; Rendering 60 fps with 1,000 on-screen units. At 3x a frame runs 0 or 1 tick at 60 fps (30 ticks per second); up to 8 ticks can run in one frame only after a stall (ADR-0008). The 4 ms tick figure and the 16.6 ms frame are not reconciled.

### Constraints
- Hardware tiers are set (see Hardware Tiers); the owner's laptop is only a stress check, not a supported tier.
- At most 8 ticks per frame (ADR-0008).

### Requirements
- A written envelope that every system's profiling story checks.

## Decision

Provisional envelope (per rendered frame, 60 fps target = 16.6 ms):

| Part | Budget | Note |
|---|---|---|
| Simulation at 1x: 10 ticks per second, so 1/6 tick per frame at 60 fps (a frame runs 0 or 1 tick) | 4 ms per tick (the Simulation Core gate is the p99; the mean is lower) | Includes route service and the A* share. Pass line at 1x: worst frame = 1 tick + 8 ms = 12 ms, at most 16.6 ms; mean frame 10/60 x 4 + 8 = 8.7 ms |
| Simulation at 3x: 30 ticks per second, so 1/2 tick per frame at 60 fps (a frame runs 0 or 1 tick) and 1 tick per frame at 30 fps | same 4 ms per tick | Pass line at 3x is the same as at 1x: worst normal frame = 1 tick + 8 ms = 12 ms, at most 16.6 ms (mean 30/60 x 4 + 8 = 10 ms). At the 30 fps Minimum tier a 3x frame carries 1 tick = 12 ms, at most 33.3 ms |
| Catch-up after a stall (a hitch longer than one tick interval; at 3x one tick is 33.3 ms, so a 100 ms hitch owes 3 ticks) | at most `MAX_TICKS_PER_FRAME` = 8 ticks: 8 x 4 + 8 = 40 ms for that one frame | Not held to 16.6 ms; the next frame must return to the normal pass line. Backlog beyond 8 ticks is discarded and the game slows (it never stutters twice): 8 ticks per frame sustain 30 ticks per second down to 30 / 8 = 3.75 fps (ADR-0008, Time Controls Rule 6) |
| Route search service (ADR-0015, sliced) | 400 expansions per tick, about 1.5 ms (3.85 microseconds per expansion measured on the stress machine), inside the tick budget at the default pool | Not additive; a long search is spread over ticks, never one stall. The 3.85 microseconds is a mean over about 1,300 expansions; the spike's worst case (65.7 ms for 14,377 expansions) is 4.57 microseconds each, so the 400-pool costs 1.5 to 1.8 ms. Raising the pool to its safe maximum of 2,000 would cost about 2,000 x 3.85 = 7.7 ms per tick, above the 4 ms tick row, so the pool may only be raised together with a revised tick row |
| Presentation (render update, snapshot, picking, camera) | 6 ms | A budget share, not a measurement: the spike measured units plus ground only (3.85 to 6.82 ms with MultiMesh, 12.05 to 14.70 ms node per part on the stress machine), without snapshot or picking |
| Overlays | 1 ms | Provisional `OVERLAY_MS` |
| HUD | 1 ms | New figure, to be measured |
| Save snapshot (export + hash) | 50 ms p99, on the main thread, between ticks | Once per save; autosave schedule avoids busy frames |

Rules:
1. Ticks run at 10 Hz times the speed (1x: 10 per second, 3x: 30 per second), so at 60 fps a frame runs 0 or 1 tick at 1x and at 3x. The worst normal frame is 1 tick + presentation + overlays + HUD = 4 + 6 + 1 + 1 = 12 ms and must stay at most 16.6 ms at 1x and at 3x alike. A frame with more than 1 tick is a catch-up frame after a hitch; it may exceed 16.6 ms up to 8 x 4 + 8 = 40 ms, is bounded by `MAX_TICKS_PER_FRAME` (8), and the following frame must be back on the normal line. The 'slows rather than stutters' rule applies to the backlog beyond 8 ticks only.
2. Each system's profiling story records mean and p99 on the Recommended tier (and, as a stress check, on the Minimum tier or the owner laptop); failing a budget opens a performance bug and a decision (optimize, relax, or native extension) recorded in an ADR amendment.
3. Results are recorded with the machine description. Budgets are checked on the Recommended tier; the Minimum tier must reach 30 fps. The owner laptop numbers are a harsher stress case (it is below Minimum); a miss there is not by itself a failure. That a fit there implies a fit on the Recommended tier is sound for the GPU but not sourced for single-thread CPU speed, so the Recommended-tier numbers must come from a real machine of that class (or the owner reporting one) before Pre-Production exit; until then every row is provisional.

### Key Interfaces
None (process decision).

### Implementation Guidelines
- Must run `/perf-profile` for each hot path before its story closes.
- Must record machine, build mode and numbers in `production/qa/evidence/`.
- Search throughput (open): the demand from 1,000 gathering villagers (about 10,000 expansions per second with 300-expansion trips every 30 s) exceeds the supply of 4,000 per second at 1x, so queues can grow; the first gather-loop profile and an owner statement on acceptable wait times decide whether the pool is raised (with a revised tick row) or trips share destinations.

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
| pathfinding-movement.md | 16,384 expansion cap; per-tick search service 400 expansions (about 1.5 ms), replacing the 5 ms single-search ceiling | Envelope row 4 |
| save-load.md | `SAVE_SNAPSHOT_MS` 50 ms p99 | Last row |
| selection-danger-overlays.md | `OVERLAY_MS` 1 ms | Overlay row |
| voxel-rendering-models.md | 60 fps with 1,000 on-screen units | Presentation row and gate |

## Performance Implications
This ADR is the performance decision.

## Migration Plan
Run the Pre-Production spike; amend this ADR with measured numbers and the machine.

**Rollback plan**: Amend budgets with evidence.

## Validation Criteria
- All rows measured and recorded with the machine named, each checked on the Recommended tier.

## Related
- ADR-0003, ADR-0008, ADR-0010, ADR-0015, `docs/architecture/architecture.md` (OQ-1, OQ-3)

## Spike Results (2026-12-02)

Simulation (0.96 ms, toy loop) and rendering (3.85 to 14.70 ms by mode and resolution, 8-box units) fit the 16.6 ms frame on the owner laptop, a stress machine below the Minimum tier; they are lower bounds. The search share is the sliced service of ADR-0015: 400 x 3.85 microseconds = 1.54 ms mean, so 0.96 + 1.54 = 2.5 ms mean and 1.90 + 1.54 = 3.4 ms p99, both under the 4 ms tick row. Not measured by the spike: save snapshot, overlays, HUD, the integrated frame, the 3x case and memory.

Evidence: `production/qa/evidence/perf-spike-m1-2026-12-02.md`. Measured on the owner laptop (Intel Core i5-1235U, integrated UHD graphics): a stress check below the Minimum tier, not a reference machine. Budgets are checked on the Recommended tier (see ADR-0017 Hardware Tiers). The earlier proposal to name the laptop the reference machine is withdrawn. Accepted by the owner on 2026-12-02.

## Hardware Tiers (owner decision, 2026-12-02)

Reference: Cities: Skylines 2 asks for GTX 970 / i7-6700K / 8 GB (minimum) and RX 6800 XT / i5-12600K / 16 GB (recommended). The owner wants Voxelonia to sit just below it, conservatively, because the engine (Godot, open source) is slower and the code will not be fully optimised at first. If the game turns out lighter, the tiers are lowered later.

| Tier | CPU | GPU | RAM | Target |
|---|---|---|---|---|
| Minimum | i5-7500 / Ryzen 5 1600 | GTX 970 / RX 470 | 8 GB | 30 fps, full map, 1,000 villagers |
| Recommended | i5-11400 / Ryzen 5 5600 | RTX 3060 / RX 6600 XT | 16 GB | 60 fps, full map, 1,000 villagers |

The owner's laptop (i5-1235U, integrated UHD) is below Minimum. It stays a stress check: the game should at least start there, and players must be told it is unsupported. Spike numbers measured on it are a worst case, not the budget base. The A* finding (ADR-0015) needs time-sliced searches on every tier, since a 65 ms search is a visible stutter on any machine.
