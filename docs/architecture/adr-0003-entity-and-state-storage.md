# ADR-0003: Entity and state storage

## Status

Proposed — Needs Revision (2026-12-03): the World & Map Generation revision (infinite chunked world, tall mountains, edit overlay) makes parts of this ADR stale; see docs/architecture/change-impact-2026-12-03-world-map-generation.md. Rewrite in design-change plan step 4b, then `/architecture-decision accept`. Previously Accepted 2026-12-02.

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); Accepted by the owner on 2026-12-02; measurement gate passed (spike 2026-12-02).

## Summary
The simulation must hold 1,000 villagers, nodes, buildings and factions as plain, id-ordered, hashable data and still tick in about 4 ms. We decide that every entity kind is a table of records addressed by a monotonically increasing integer id, stored as typed `RefCounted` record classes in id-ordered arrays with an id-to-index lookup, and that the record layout is the chosen layout (the 2026-12-02 spike showed it meets the budget); struct-of-arrays stays an optional later upgrade behind the same query interface. The ADR also fixes where the sliced-search state (pending search records and `occupancy_version`) and the movement records live and in which order everything is exported. (Architecture document: ADR-A03.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | HIGH (GDScript packed arrays, typed arrays) |
| **References Consulted** | `docs/engine-reference/godot/breaking-changes.md`, `current-best-practices.md`, `deprecated-apis.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Done in the 2026-12-02 spike (movement only, toy loop; see Spike Results): 1,000 villagers, mean and p99 tick cost of `RefCounted` records vs packed arrays. Still to measure in production stories: the full tick with jobs, gathering, occupancy, removals, export and hash. Budgets are checked on the Recommended tier (ADR-0017 Hardware Tiers) |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0002 |
| **Enables** | ADR-0006 (hash stream order), ADR-0012 (state shape), ADR-0015 (search record accessors), Simulation Core, Villager Jobs and Pathfinding stories |
| **Blocks** | Simulation Core, Villager Jobs, Pathfinding epics |
| **Ordering Note** | Accepted 2026-12-02 after the spike numbers existed |

## Context

### Problem Statement
Simulation Core Rule 1 says one state, one owner, plain data, with entity ids that only grow (never reused). Several GDDs add per-entity fields (job record with 8 fields, path, building anchor and progress, `birth_timer`, worker lists). A layout must be chosen that is hashable, saveable, id-ordered and fast enough.

### Constraints
- Ids monotonic and never reused (Simulation Core AC 18, 24).
- New entities start updating next tick; removals happen at tick end.
- `prev_pos` is derived, not saved or hashed.

### Requirements
- Fast iteration in ascending id; O(1) id lookup; stable save/hash order.

## Decision

1. **Interface first.** Callers use accessors (`villager(id)`, `for_each_villager()`, field getters/setters through the module that owns them); nobody indexes the storage directly. The interface is the contract and the storage is a detail.
2. **Default layout:** per entity kind, one `Array[Record]` (typed record classes extending `RefCounted`) kept in ascending id order (ids are appended in creation order, so order is natural) and one `Dictionary` id → index, rebuilt after removals at tick end (removals are batched there by rule).
3. **Layout decided by the spike (2026-12-02): record classes meet the budget** (1,000 villagers: 0.96 ms mean, 1.90 ms p99 against 4 ms; struct-of-arrays 0.59 / 0.92 ms), so records are the layout and struct-of-arrays is **optional**. It is an allowed later upgrade, to be taken only if a later measurement of the full tick fails the budget, behind the same accessors: the villager table becomes struct-of-arrays (`PackedInt32Array` per hot field: `x`, `z`, `prev_x`, `prev_z`, `speed`, `job_kind`, `job_phase`, `timer`, etc.) indexed by dense slot; ids map to slots. Writes to packed arrays happen per element in module code; no invariant is kept in a property setter (4.7).
4. Factions, buildings, nodes: record classes (counts are small: tens to hundreds).
5. Content ids are `StringName` at module boundaries; interned small ints inside hot tables only if the spike shows `StringName` comparison to be a cost (ADR-0007 owns the id representation).
6. **Export order for save and hash (fixed here; ADR-0006 and ADR-0012 mirror it).** Every table is exported as its row count followed by its rows, in this order:
   1. **Scalar header** (integers): `seed`, `tick`, `rng_state`, `next_id`, `occupancy_version` (in this order; `occupancy_version` sits right after `next_id`).
   2. **Factions** by id.
   3. **Nodes** by id.
   4. **Buildings** by id.
   5. **Villagers** by id. The movement record is the last part of each villager row: `dest` (tile index, or -1 for none), then `path` (its length, then its tile indices in order), then `result` (0 none, 1 arrived, 2 blocked, 3 unreachable). The job record fields (including `route_goal` and `requested_at`) come before it, in the order of the job record definition.
   6. **Pending search records**, ascending by villager id, one per villager at most, each exactly `(villager, route_goal, class, requested_at, expansions_done, started_version)` as six integers in that order. `route_goal` is coded as a single integer: a tile is its `tile_index` (`z * MAP_SIZE + x`), an entity id is `MAP_SIZE * MAP_SIZE + entity_id`, and none is -1 (so the three cases never collide).
   7. **Command queue** by tick then arrival.
   Absent tile, tick or entity values (`none`) are -1 everywhere in this export. **Never exported, saved or hashed:** the search heap, the `g`, parent and open-flag scratch arrays and their generation stamps (ADR-0015 pool slots), because a loaded game rebuilds them by replaying `expansions_done` expansions; also `prev_pos`, events and map arrays.
7. **Occupancy version.** `occupancy_version` is a non-negative integer owned by Simulation Core's state. It is read through `occupancy_version()` and raised only through `bump_occupancy_version()`, which adds exactly 1. The module that changes tile walkability or occupancy (placing or removing a building, depleting a node) calls it once per such change (one placement is one change, whatever its footprint). Nobody else writes it. It is saved and hashed.
8. **Search records.** A `SearchRecord` is a `RefCounted` record class of six integer fields (Decision 6, item 6) kept in one table in ascending villager id with a villager-to-index dictionary, like the other tables. It is not an entity: it takes no entity id and does not touch `next_id`. Records are created, replaced (a new request for the same villager replaces its record) and removed only through the accessors below; removal and cancellation follow the tick-end rule only for entities, a record is removed at once when its search ends or is cancelled, and its scratch slot is freed at the same time (ADR-0015 Decision 5d).

### Key Interfaces
```gdscript
func create_villager(faction: int, tile: Vector2i) -> int      # deferred visibility to the next tick
func remove_entity(id: int) -> void                            # marks; removal applied at tick end
func villager_ids() -> PackedInt32Array                        # ascending
func has_entity(id: int) -> bool
func occupancy_version() -> int
func bump_occupancy_version() -> void                          # +1 exactly; occupancy owner only
func search_record(villager: int) -> SearchRecord              # null when none
func search_record_ids() -> PackedInt32Array                   # villager ids, ascending
func put_search_record(rec: SearchRecord) -> void              # replaces any record of that villager
func remove_search_record(villager: int) -> void
```

### Implementation Guidelines
- Must never keep a record reference across a tick end (removal may invalidate indexes).
- Must never reuse an id; `next_id` is saved and hashed.
- Must never write `occupancy_version` or a search record except through the accessors; must never put the heap or scratch arrays into a record or into the state.
- Must not store derived values that the GDDs say are derived (activity, `population`, `housing`, `stack_level`, `prev_pos`).

## Alternatives Considered

### Alternative 1: Dictionary of Dictionaries (id → fields)
- **Description**: Easiest to write and serialize.
- **Pros**: Flexible.
- **Cons**: Slow, untyped, easy to typo fields, large memory per entity.
- **Estimated Effort**: Lowest now.
- **Rejection Reason**: Too slow for 1,000 villagers and error-prone.

### Alternative 2: Godot nodes as entities
- **Description**: Each villager is a Node with script.
- **Pros**: Editor visibility.
- **Cons**: Breaks ADR-0001, ordering and hashing.
- **Estimated Effort**: Low now, high later.
- **Rejection Reason**: Violates ADR-0001.

## Consequences

### Positive
- Id-ordered iteration and stable save/hash without sorting; accessor interface hides a later layout change.

### Negative
- Accessor discipline; two possible layouts to test.

### Neutral
- The decision is partly deferred to a measurement.

## Risks
- Records too slow (mitigation: the struct-of-arrays upgrade behind the same accessors).
- Dense-slot upgrade complicates removal (mitigation: tick-end batch compaction by rule).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| simulation-core.md | Rule 1, 7, AC 18, 24: single plain state; ids never reused; new entities next tick; removals at tick end | Decision 2, key interfaces |
| villager-jobs.md | Rule 1: job record fields saved and hashed | Records or arrays carry the eight fields |
| pathfinding-movement.md | Core Rules 6 and 13: movement records, pending search records and `occupancy_version` saved and hashed | Decisions 6 to 8 |
| construction.md | Rule 1: building record fields | Building record class |
| resources-goods.md | Rules 1, 2: quantities as integers in nodes, loads, faction stock | Integer fields in records |
| simulation-core.md | AC for 1,000 villagers within 4 ms | Spike gate and the upgrade path |

## Performance Implications
- **CPU**: Core question; budget 4 ms/tick at 1,000 villagers (provisional).
- **Memory**: Records of ~1,000 villagers are small either way.
- **Load Time**: None.
- **Network**: None.

## Migration Plan
New code only. Spike before accepting the layout part.

**Rollback plan**: Swap the storage behind the accessors.

## Validation Criteria
- Spike results recorded in `production/qa/evidence/` and in this ADR before acceptance.
- Replay hash equal for both layouts if both are built (only needed if struct-of-arrays is built).
- Export test: a fixed state with pending records of two classes (one partly done) exports tables in the Decision 6 order, search records ascending by villager id.

## Related
- ADR-0001, ADR-0002, ADR-0006, ADR-0007
- `design/gdd/simulation-core.md`, `villager-jobs.md`

## Spike Results (2026-12-02)

Measured: 1,000 villagers tick in 0.96 ms mean / 1.90 ms p99 with record classes (SoA: 0.59 / 0.92). The record layout meets the 4 ms budget; the struct-of-arrays upgrade is not required.

The spike loop is a toy movement loop (8 fields, straight-line steps), so the numbers are a lower bound for the full tick; the margin of about 4 times under the mean budget makes the layout decision safe. Decision 3 records the outcome: records meet the budget, struct-of-arrays is optional.

Evidence: `production/qa/evidence/perf-spike-m1-2026-12-02.md`. Measured on the owner laptop (Intel Core i5-1235U, integrated UHD graphics): a stress check below the Minimum tier, not a reference machine. Budgets are checked on the Recommended tier (see ADR-0017 Hardware Tiers). Accepted by the owner on 2026-12-02.
