# ADR-0008: Frame driver and time scaling

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
Real frames (variable) must become fixed 10 Hz simulation ticks at 1x, 2x and 3x speed without losing determinism. We decide on one `frame_driver` autoload that runs Time Controls in `_process` (never `_physics_process`), with an integer micro-tick accumulator, at most 8 ticks per frame, and a fixed per-frame order from input to HUD. (Architecture document: ADR-A08.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW (`Node._process`, `Time.get_ticks_usec()`) |
| **References Consulted** | `docs/engine-reference/godot/VERSION.md`, `deprecated-apis.md` (does not list the clock calls; `Time.get_ticks_usec()` is standard API, `OS.get_ticks_msec()` is not used) |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | A fake-clock test of the GDD fixtures (60 frames give 10/20/30 ticks at 1x/2x/3x); behaviour when the window loses focus or the frame takes longer than 100 ms |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0004 |
| **Enables** | Rendering interpolation (`alpha`), HUD, Camera |
| **Blocks** | Time Controls epic; the main loop |
| **Ordering Note** | None |

## Context

### Problem Statement
Time Controls Core Rule 5 defines the frame update: input, `clear_events`, scheduled ticks, presentation values. Speed and pause live outside simulation state and hashes. The Godot physics step must not drive the simulation.

### Constraints
- `MAX_TICKS_PER_FRAME` default 8; excess backlog time is discarded, never merged or skipped ticks.
- A tick is atomic; pause and speed change at frame boundaries.
- Camera and selection keep working in real time while paused.

### Requirements
- Same ticks at the same simulation tick regardless of frame timing.

## Decision

1. **One autoload** `frame/frame_driver.gd` (extends `Node`) owns the `Sim`, the `TimeControls` instance and the references to presentation modules. It is the only node in the loop; `present/` modules expose `update(dt)` methods called by it, so the order is explicit and not dependent on scene-tree order.
2. **Per-frame order (in `_process(delta)`):**
   1. read the time/pause/speed actions;
   2. `sim.clear_events()`;
   3. compute scheduled ticks with the integer accumulator (microseconds, rounded, nonnegative) capped at `MAX_TICKS_PER_FRAME`;
   4. run `sim.tick()` that many times;
   5. compute `alpha` and the presentation speed multiplier (0 while paused);
   6. update, in order: camera, render, draw snapshot, selection and picking, overlays, HUD.
3. **No `_physics_process`** and no use of physics ticks for simulation.
4. **Clock:** `Time.get_ticks_usec()`; tests inject a fake clock into `TimeControls`.
5. **Pause reasons** are a set with reference-counted `menu` tokens; new and loaded games start paused with the `player` reason and a zero accumulator.
6. **Autoloads limited** to `frame_driver` and `settings`.

### Key Interfaces
```gdscript
class_name TimeControls extends RefCounted
func advance(frame_dt_usec: int, speed: int, paused: bool) -> int   # returns ticks to run (<= MAX_TICKS_PER_FRAME)
var alpha: float                   # presentation only
var presentation_speed: float      # 0 while paused
```

### Implementation Guidelines
- Must never accumulate elapsed time on the frame that resumes from pause (`paused_since_last_frame` flag, GDD rule).
- Must never pass the real `delta` as simulation time; only the microsecond accumulator decides ticks.
- Must call presentation modules in the fixed order above.

## Alternatives Considered

### Alternative 1: Drive ticks from `_physics_process` at 10 Hz
- **Description**: Set the physics tick rate to 10.
- **Pros**: Built in.
- **Cons**: Couples simulation to physics settings, harder speed scaling, GDD forbids it.
- **Estimated Effort**: Low.
- **Rejection Reason**: Contradicts Time Controls Rule 5.

### Alternative 2: A thread for the simulation
- **Description**: Simulation on a worker, snapshots to the main thread.
- **Pros**: Frees the main thread.
- **Cons**: Large complexity, synchronization risk, not needed yet.
- **Estimated Effort**: High.
- **Rejection Reason**: Premature; revisit if the budget fails (ADR-A17).

## Consequences

### Positive
- Explicit, testable ordering; works with fake clocks.

### Negative
- All presentation modules are driven by one object (less editor-style composition).

### Neutral
- Two autoloads only.

## Risks
- A long frame hitch drops simulation time (by design; documented).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| time-controls.md | Core Rules 1 to 9: speed/pause outside state, frame update, accumulator, `MAX_TICKS_PER_FRAME` 8, no physics step | Decisions 1 to 6 |
| simulation-core.md | Core Rule 11: `clear_events` once per frame | Step 2 |
| voxel-rendering-models.md | Core Rule 9: interpolation with `alpha`; presentation speed 0 while paused | Step 5 |
| camera-input.md | Core Rule 9: camera continues while paused, real time capped by `MAX_DT` | Step 6 |

## Performance Implications
- **CPU**: At 3x and 60 fps a frame runs 0 or 1 tick (30 ticks per second); up to 8 ticks run in one frame only after a stall; the tick budget must allow that catch-up frame (8 x 4 + 8 = 40 ms, ADR-0017).
- **Memory**: None.
- **Load Time**: None.
- **Network**: Lockstep-friendly.

## Migration Plan
New code only.

**Rollback plan**: Superseding ADR.

## Validation Criteria
- GDD acceptance fixtures with a fake clock; hash equality across frame batching.
- A sliced route search gives the same result under any frame batching (the pool is counted in expansions per tick, not per frame; ADR-0015).

## Related
- ADR-0001, ADR-0004, `design/gdd/time-controls.md`
