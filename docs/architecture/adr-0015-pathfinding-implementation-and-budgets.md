# ADR-0015: Pathfinding implementation and budgets

## Status

Proposed — Needs Revision (2026-12-03): the World & Map Generation revision (infinite chunked world, tall mountains, edit overlay) makes parts of this ADR stale; see docs/architecture/change-impact-2026-12-03-world-map-generation.md. Rewrite in design-change plan step 4b, then `/architecture-decision accept`. Previously Accepted 2026-12-02.

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02; the sliced-search amendment and Decision 5d were confirmed by the owner on 2026-12-02.

## Summary
Pathfinding must be exact, deterministic and affordable for 1,000 villagers. We decide on a custom tile-array A* with a binary heap ordered by `(f, h, tile_index)`, a hard expansion cap of 16,384 per search, **time-sliced searches served from one per-tick pool of 400 expansions (about 1.5 ms in GDScript, measured on the owner laptop as a stress check) with at most 4 partly done searches at a time**, and no use of `NavigationServer`. (Architecture document: ADR-A15.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Navigation |
| **Layer** | Core |
| **Knowledge Risk** | MEDIUM (Navigation not used) |
| **References Consulted** | `docs/engine-reference/godot/modules/navigation.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Per-tick route service cost (400 expansions) at 1,000 villagers, checked on the Recommended tier (ADR-0017 Hardware Tiers); the first gather-loop profile (queue length, wait times, restart count per finished search); heap behaviour with ties; load-time replay cost with 4 partly done records. The old "p99 search time" no longer applies |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0002, ADR-0003, ADR-0004 |
| **Enables** | Villager Jobs, Gathering, Construction movement |
| **Blocks** | Pathfinding & Movement epic |
| **Ordering Note** | Uses the accessor interfaces, record shape and export order of ADR-0003, not its storage layout (the dependency was removed at acceptance and restored on 2026-12-02 for the search record and `occupancy_version` accessors). Amended 2026-12-02 after the spike: the 5 ms single-search figure and the 20,000-expansion route budget are replaced by the sliced search below (400 expansions per tick, PROVISIONAL until measured on the Recommended tier (ADR-0017, Accepted)); the algorithm, the 16,384 cap and the ordering rules do not depend on that outcome |

## Context

### Problem Statement
Pathfinding Rules 1 to 11 define 4-neighbour A* over map walkability plus live occupancy, tile-centre and multi-goal stand-next-to goals, ordered expansion (north, west, east, south), `(f, h, tile_index)` tie-breaking, one synchronous replan on a blocked step, and results saved per unit. Villager Jobs adds `queue_route`. The first drafts had a 20,000-expansion route budget, a synchronous replan and a 5 ms single-search ceiling; the spike showed that about 1,300 expansions cost about 5 ms in GDScript, so those figures were replaced by the sliced service of Decisions 5 to 5d. Every request (command, replan, automatic trip) is now a suspendable search record.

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
5. **Sliced service (replaces the old 20,000 budget and the rule that a started search always finishes):** every route request, whether a command route, a blocked-path replan or a queued automatic trip, becomes a *search record* that can be suspended after any expansion. Once per tick, in the `jobs` slot, a single service spends at most `ROUTE_BUDGET_EXPANSIONS` = 400 expansions (provisional; safe range 100 to 2,000), counted in expansions and never in milliseconds so that the result is deterministic. Records are served in order of class (blocked-path replan, then command, then queued automatic trip), then `(requested_at, villager_id)`; an unfinished search keeps its place and continues next tick from the saved heap and arrays. The final path is identical to an unsliced search.
5a. **While a search is pending** the unit keeps its current tile and does not move (a replan leaves it standing on the blocked step). A command route that finishes in the first slice sets the path in the same tick; the unit starts walking the next tick. `unreachable` and `blocked` refusals arrive when the search ends, not at the command.
5b. **Saving and occupancy changes:** an integer `occupancy_version` (part of the saved state and the hash; its place in the export order and the hash stream is fixed by ADR-0003 Decision 6 and ADR-0006 Decision 1) is incremented by 1 whenever any tile walkability or occupancy changes. Each search record stores `started_version`; at its next service visit a partly done search whose `started_version` differs from `occupancy_version` is restarted from zero, in every run. A pending search is saved as `(villager, route_goal, class, requested_at, expansions_done, started_version)` (a table ordered by villager id, exported after the villager table); on load, with the version unchanged, the first `expansions_done` expansions are replayed on identical occupancy, so the state hash equals that of an uninterrupted game. A long search can restart when the village changes; watch for starvation in profiling.
5c. **Worst case:** a 16,384-expansion search takes about 41 ticks (4.1 s at 1x) to answer `unreachable`. If this proves too slow in play, add a cheap connected-component check before searching (open question, not decided here).
5d. **Bounded partial searches.** `MAX_PARTIAL_SEARCHES` = 4 (provisional, safe range 1 to 16) is the most search records that may be partly done (`expansions_done > 0`) at the same time. A pool of that many scratch slots is allocated once at start. Rules:
    - A record takes a free slot when it makes its first expansion, and holds it while it is partly done. The service **skips starting** a record with `expansions_done == 0` while the pool is full (it keeps its place in the order) and spends the budget on the partly done records in service order. If budget remains after a pass and records were skipped, the pass repeats from the front until the budget is spent or a pass makes no progress.
    - A slot is freed when its record ends (found, `blocked`, `unreachable`, dropped) or is cancelled (`set_job`, `end_job`).
    - When `occupancy_version` changes and a partly done record restarts (5b), it **keeps its slot**; the slot's arrays are cleared by a new generation.
    - A higher class may be served first (class order), so a partly done lower-class record can wait several ticks; it is never discarded for that, it resumes from its saved heap and arrays.
    - A state loaded from a save that holds more than `MAX_PARTIAL_SEARCHES` records with `expansions_done > 0` is refused (ADR-0012 Decision 5). Slot identity is not state: it is not saved or hashed and does not change any result.
    - Bounds this gives: at most 4 sets of arrays in memory (each slot: `g`, parent, open-flag and generation-stamp arrays of 16,384 four-byte entries = 4 x 64 KB = 256 KB, plus a heap of 4 x 16,384 = 65,536 eight-byte entries = 512 KB, so 768 KB per slot and 3 MB for 4); load-time replay of at most 4 x 16,383 expansions, about 4 x 63 ms = 252 ms at 3.85 microseconds per expansion, or about 300 ms at the 4.57 microseconds of the spike's worst case (65.7 ms for 14,377 expansions), a one-off cost at load, never per frame.
6. **Scratch arrays belong to the pool slots of Decision 5d.** They are allocated once at start (never per search, never per record) and cleared by a per-slot generation counter, not by refilling. A search record does not own arrays; it holds a slot index while it is partly done.
7. **No NavigationServer or `AStarGrid2D`** (its tie-breaking and costs would not match the GDD).

### Key Interfaces
```gdscript
func request_route(villager: int, route_goal: int, class_id: int) -> void   # creates or replaces the search record; route_goal coded as in ADR-0003 Decision 6
func queue_route(villager: int, route_goal: int) -> void                   # Jobs: class 3 (automatic trip); also clears the movement route
func serve_routes(sim) -> void                                             # the single service, once per tick in the `jobs` slot; at most ROUTE_BUDGET_EXPANSIONS
func cancel_route(villager: int) -> void                                   # drops the record and frees its slot
```

### Implementation Guidelines
- Must produce identical paths for identical inputs on any machine.
- Must not allocate arrays per search.
- Must replan at most once per blocked step.
- A search must be resumable: all its state (heap, `g`, parent, open flags, generation) lives in the arrays of its pool slot (Decision 5d), not in locals; only the six-integer record is saved.
- Must keep at most `MAX_PARTIAL_SEARCHES` records partly done; must never allocate slot arrays per search.
- Steady-state risk to profile: 400 expansions per tick is 4,000 per second at 1x; 1,000 villagers with 300-expansion trips every 30 s would need about 10,000 per second, so the budget may need raising or trips to share destinations (tuning, measured by the first gather-loop profile).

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
| pathfinding-movement.md | Core Rules 1 to 5, 13; Tuning: 16,384 expansion cap and the 400-expansion tick pool (GDD amended; the 5 ms ceiling is gone) | Decisions 1 to 5c |
| pathfinding-movement.md | Bound on partly done searches (`MAX_PARTIAL_SEARCHES`, Decision 5d): adopted by the GDDs | Decisions 5d, 6 |
| villager-jobs.md | Core Rules 9, 10: queued routes, ordering, the 400 budget (GDD amended) | Decision 5 |
| terrain-biomes-modifiers.md | Core Rules 10 to 12: step costs | Cost function |
| storage-stockpiles.md | Core Rule 2: stand-next-to goals | Decision 3 |

## Performance Implications
- **CPU**: A* is the heaviest recurring cost; capped.
- **Memory**: 4 scratch slots sized to the map, about 3 MB in all (Decision 5d).
- **Load Time**: Replay of partly done searches on load: at most 4 x 16,383 expansions, about 4 x 63 ms = 252 ms once (Decision 5d); none during play.
- **Network**: None.

## Migration Plan
New code.

**Rollback plan**: Replace the search internals; interface unchanged.

## Validation Criteria
- Route golden tests, tie tests, timing on the reference map.
- A sliced search returns the same path as an unsliced one, and the same result under any frame batching (ticks are independent of frames; the pool is counted in expansions).
- Class order test: a replan is served before a command and a command before an automatic trip, then by `(requested_at, villager_id)`.
- Mid-search save and load: a state saved with a partly done record, loaded and run for 100 ticks, hashes equal to the uninterrupted run at every tick (GDD pathfinding AC 21, save-load AC 18).
- Restart test: a building placed or a node depleted after a search has begun restarts it at its next service visit, in the uninterrupted and the loaded game alike.
- Partial-search bound test: with more than 4 searches waiting, never more than 4 records have `expansions_done > 0`; a record skipped for a full pool starts when a slot frees; a restart keeps the slot.
- Starvation measurement: the 1,000-villager gather-loop fixture records the number of restarts per finished search; the acceptable maximum is set by the owner after the first profile (no number is decided here).

## Related
- ADR-0003, ADR-0004, ADR-0017, `design/gdd/pathfinding-movement.md`

## Spike Results (2026-12-02)

Measured: about 1,300 expansions cost about 5 ms in GDScript; a worst-case 14,377-expansion search took 65.7 ms. The old budgets (one search up to 16,384 expansions, 20,000 per tick) were not achievable in GDScript. Owner decision 2026-12-02: sliced search (Decision 5 to 5c), 400 expansions per tick; the 16,384 per-search cap stays. The bound of 4 partly done searches (Decision 5d) answers the architecture review of the same day. GDDs amended and independently reviewed (production/gemini/runs/sliced-search-review-r1 to r3, APPROVED in round 3).

Evidence: `production/qa/evidence/perf-spike-m1-2026-12-02.md`. Measured on the owner laptop (Intel Core i5-1235U, integrated UHD graphics): a stress check below the Minimum tier, not a reference machine. Budgets are checked on the Recommended tier (see ADR-0017 Hardware Tiers). This ADR was Accepted before the spike; the amendment above was approved by the owner in chat on 2026-12-02. Decision 5d (MAX_PARTIAL_SEARCHES = 4) and the rewrite of Decision 6 were confirmed by the owner in chat on 2026-12-02.
