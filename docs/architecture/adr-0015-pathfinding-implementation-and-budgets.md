# ADR-0015: Pathfinding implementation and budgets

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); owner approval pending.

## Summary
Pathfinding must be exact, deterministic and affordable for 1,000 villagers. We decide on a custom tile-array A* with a binary heap ordered by `(f, h, tile_index)`, a hard expansion cap of 16,384 per search, a per-tick automatic-route budget of 20,000 expansions in the `jobs` slot, and no use of `NavigationServer`. (Architecture document: ADR-A15.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Navigation |
| **Layer** | Core |
| **Knowledge Risk** | MEDIUM (Navigation not used) |
| **References Consulted** | `docs/engine-reference/godot/modules/navigation.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | p99 search time and per-tick route service cost at 1,000 villagers on the reference machine (OQ-1, OQ-3); heap behaviour with ties |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0002, ADR-0004 |
| **Enables** | Villager Jobs, Gathering, Construction movement |
| **Blocks** | Pathfinding & Movement epic |
| **Ordering Note** | Uses accessor interfaces, not the layout of ADR-0003 (dependency removed at acceptance, 2026-12-02). The 5 ms search p99 and the 20,000-expansion route budget are PROVISIONAL until ADR-0017 (Proposed) reconciles them with the 4 ms whole-tick figure; the algorithm, caps and ordering rules here do not depend on that outcome |

## Context

### Problem Statement
Pathfinding Rules 1 to 11 define 4-neighbour A* over map walkability plus live occupancy, tile-centre and multi-goal stand-next-to goals, ordered expansion (north, west, east, south), `(f, h, tile_index)` tie-breaking, one synchronous replan on a blocked step, and results saved per unit. Villager Jobs adds `queue_route` with `ROUTE_BUDGET_EXPANSIONS` 20,000 and at most 36,383 M1 expansions in a service tick. Search budgets and tick budget do not agree yet.

### Constraints
- Units never block one another; buildings and nodes do.
- Same result for every run (deterministic heap).
- Search cap 16,384 expansions on the M1 map.

### Requirements
- Sub-frame cost on average; worst case bounded by the budget.

## Decision

1. **Algorithm:** A* on integer arrays (`PackedInt32Array` for `g`, parent, open flag); Manhattan heuristic; entering cost from `move_cost_pct_from`; expansion order N, W, E, S; parent replacement only on strictly lower cost.
2. **Open list:** a binary heap with key tuple compared as `(f, h, tile_index)` packed into one integer for speed; deterministic.
3. **Multi-goal** (stand-next-to) by seeding a goal set; own-tile and off-centre cases as the GDD rules.
4. **Caps:** a single search expands at most 16,384 tiles; exceeding it returns `unreachable`.
5. **Service budget:** `queue_route` requests are served in the `jobs` slot ordered by `(requested_at, villager_id)` until `ROUTE_BUDGET_EXPANSIONS` (20,000) is used; a started search always finishes.
6. **Scratch arrays** are allocated once and cleared by a generation counter, not per search.
7. **No NavigationServer or `AStarGrid2D`** (its tie-breaking and costs would not match the GDD).

### Key Interfaces
```gdscript
func find_route(start: Vector2i, goals: Array[Vector2i], mode: StringName) -> Dictionary   # {path, expansions} or {unreachable}
func queue_route(villager: int, route_goal: Vector2i) -> void    # Jobs
```

### Implementation Guidelines
- Must produce identical paths for identical inputs on any machine.
- Must not allocate arrays per search.
- Must replan at most once per blocked step.

## Alternatives Considered

### Alternative 1: `AStarGrid2D`
- **Description**: Godot's built-in grid A*.
- **Pros**: Native speed.
- **Cons**: Tie-breaking and cost rules not guaranteed to match, weights as floats.
- **Estimated Effort**: Low.
- **Rejection Reason**: Determinism and exact GDD rules.

### Alternative 2: Flow fields / hierarchical pathfinding
- **Description**: Shared fields or clusters.
- **Pros**: Faster for many units.
- **Cons**: Large design change not in the GDDs.
- **Estimated Effort**: High.
- **Rejection Reason**: Only if measurements demand it.

## Consequences

### Positive
- Exact, deterministic, budgeted.

### Negative
- Custom code and heap tuning.

### Neutral
- Search and route service inside the tick envelope.

## Risks
- GDScript too slow at the cap (mitigation: per-tick budget and the ADR-0017 envelope; later native option).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| pathfinding-movement.md | Core Rules 1 to 5; Tuning: 16,384 expansion cap, p99 5 ms | Decisions 1 to 4 |
| villager-jobs.md | Core Rules 9, 10: queued routes, 20,000 budget, ordering | Decision 5 |
| terrain-biomes-modifiers.md | Core Rules 10 to 12: step costs | Cost function |
| storage-stockpiles.md | Core Rule 2: stand-next-to goals | Decision 3 |

## Performance Implications
- **CPU**: A* is the heaviest recurring cost; capped.
- **Memory**: Scratch arrays sized to the map.
- **Load Time**: None.
- **Network**: None.

## Migration Plan
New code.

**Rollback plan**: Replace the search internals; interface unchanged.

## Validation Criteria
- Route golden tests, tie tests, timing on the reference map.

## Related
- ADR-0003, ADR-0004, ADR-0017, `design/gdd/pathfinding-movement.md`
