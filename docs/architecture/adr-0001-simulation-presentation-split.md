# ADR-0001: Simulation / presentation split

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode, recommended option); owner approval pending (`/architecture-decision accept ADR-0001`).

## Summary
The game must be a deterministic, testable, saveable simulation that also draws a voxel world at 60 fps. We decide that all game state and rules live in scene-free `sim/` code (`RefCounted`, typed arrays), all drawing and input live in `present/` code with nodes, and one autoload `frame_driver` is the only bridge. (Architecture document: ADR-A01.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | HIGH (GDScript 4.5 to 4.7 changes) |
| **References Consulted** | `docs/engine-reference/godot/VERSION.md`, `breaking-changes.md`, `deprecated-apis.md`, `current-best-practices.md` |
| **Post-Cutoff APIs Used** | `@abstract` (4.5, optional, for module interfaces); typed returns on overrides (4.7: explicit `return` required) |
| **Verification Required** | A headless run of the simulation with no scene tree (`godot --headless -s`) completes 10,000 ticks; the dependency test finds no forbidden reference in `sim/` |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | None |
| **Enables** | ADR-0002, ADR-0003, ADR-0004, ADR-0005, ADR-0008 |
| **Blocks** | Every implementation epic |
| **Ordering Note** | Write and accept first |

## Context

### Problem Statement
Simulation Core Rules 6 and 9 require plain data, no engine physics, no real clock and read-only queries. Rendering, picking, overlays and HUD need Godot nodes. Without a hard line, scene nodes creep into rules and tests need a window.

### Current State
The web prototype mixes both. The Godot project has only trial scripts (units, hut) that build models.

### Constraints
- Same seed plus same commands must give the same game (Simulation Core Rule 1, 8).
- 1,000 villagers at 10 Hz inside a 4 ms tick (provisional).
- Co-op and rival AI must be able to use the simulation without a UI.

### Requirements
- Run, test and hash the simulation headless.
- Presentation reads state only through queries and frame events (Simulation Core Rules 10, 11).

## Decision

Two source trees under `godot/src/`:
- `sim/` (side S): scene-free code. Classes extend `RefCounted` (or nothing). It may not reference `Node`, `SceneTree`, `Viewport`, `Input`, `Time`, `OS`, `randf*`, `RandomNumberGenerator`, `PhysicsServer*`, `NavigationServer*`, or anything under `present/`.
- `present/` (side P): nodes, meshes, input, HUD. It may read `sim/` only through the query and event interfaces and never writes simulation state; commands go through `sim.submit()`.
- `frame/frame_driver.gd`: the single autoload. It owns the `Sim` instance, runs Time Controls, calls `clear_events()` and `tick()`, then lets `present/` update (ADR-0008).
- A dependency test (gdUnit4) scans `sim/**/*.gd` for forbidden identifiers and for `preload`/`load` paths into `present/`; a hit fails CI.

### Architecture Diagram
```
 present/ (nodes)  --reads queries/events-->  sim/ (RefCounted, no nodes)
        |                                          ^
        | commands via Sim.submit()                |
        +------------ frame_driver (autoload) -----+
```

### Key Interfaces
`Sim.submit(cmd)`, `Sim.tick()`, `Sim.clear_events()`, `Sim.frame_events`, read-only query functions per module (architecture document, "API Boundaries").

### Implementation Guidelines
- Sim code must never hold a reference to a node and must never emit a Godot `signal` as simulation truth.
- Presentation must never cache simulation data across ticks as authority; it derives from queries each frame.
- Anything a test needs from `present/` is injected through an interface, not found through the scene tree.
- Typed GDScript everywhere in `sim/` (`var x: int`, typed arrays); typed override returns must contain an explicit `return` (4.7).

## Alternatives Considered

### Alternative 1: Game logic on nodes (the common Godot style)
- **Description**: Villagers and buildings are scenes with scripts holding their own state.
- **Pros**: Fast to start, editor-friendly.
- **Cons**: Update order depends on the scene tree, hard to hash and save, needs a window to test, not deterministic across frame batching.
- **Estimated Effort**: Lower now, much higher later.
- **Rejection Reason**: Breaks determinism, save and co-op requirements.

### Alternative 2: Simulation in a GDExtension (C++/Rust) from day one
- **Description**: Native module for state and rules.
- **Pros**: Speed.
- **Cons**: Second toolchain, binary builds, slows the solo author, performance need not yet proven.
- **Estimated Effort**: Much higher.
- **Rejection Reason**: Premature; the split keeps this option open because the interface is plain data and function calls (see Risks).

## Consequences

### Positive
- Headless tests and replay; the same code serves the rival AI and later co-op.
- Presentation can be rewritten without touching rules.

### Negative
- More plumbing: queries and events instead of direct node access.
- No use of the editor for game-state authoring.

### Neutral
- Scenes remain for presentation (HUD, camera, meshes).

## Risks
- GDScript speed for the hot paths (mitigation: ADR-0003 spike, ADR-A17 envelope; native extension stays possible).
- Engineers sneak nodes into `sim/` (mitigation: the dependency test).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| simulation-core.md | Rules 1, 6, 9: one state, plain data, no scene nodes, no real clocks | The `sim/` tree and its forbidden-identifier test |
| simulation-core.md | Rules 10, 11: presentation reads, never writes | `present/` only reads queries and frame events |
| voxel-rendering-models.md | Core Rule 1: rendering after ticks, read-only, no randomness, headless model construction | Model building lives in `present/render` with no simulation dependency |
| selection-danger-overlays.md | Core Rules 1, 2: stateless overlays, no saved state | Overlays are `present/` only |
| hud-era-panel.md | Core Rule 1: HUD never steps the simulation or changes state | Same boundary; commands only |

## Performance Implications
- **CPU**: Neutral; query indirection is function calls, not node traversals.
- **Memory**: Neutral.
- **Load Time**: None.
- **Network**: None (keeps co-op possible).

## Migration Plan
New code only. The existing trial scripts in `godot/src/units` and `godot/src/buildings` stay as reference and are not moved or deleted without the owner.

**Rollback plan**: None needed; relaxing a rule means a superseding ADR.

## Validation Criteria
- 10,000 headless ticks with no scene tree.
- Dependency test green in CI.
- Hash equality tests of every slot (ADR-0016 later) pass without a window.

## Related
- `docs/architecture/architecture.md` (principles 1 and 4; ADR-A01)
- `design/gdd/simulation-core.md`
