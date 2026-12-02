# ADR-0003: Entity and state storage

## Status
Proposed

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); owner approval pending. **Contains a measurement gate**: the storage layout is confirmed or replaced after the Pre-Production spike.

## Summary
The simulation must hold 1,000 villagers, nodes, buildings and factions as plain, id-ordered, hashable data and still tick in about 4 ms. We decide that every entity kind is a table of records addressed by a monotonically increasing integer id, stored as typed `RefCounted` record classes in id-ordered arrays with an id-to-index lookup, and that the hot villager table may be switched to struct-of-arrays if the spike requires it, without changing the query interface. (Architecture document: ADR-A03.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | HIGH (GDScript packed arrays, typed arrays) |
| **References Consulted** | `docs/engine-reference/godot/breaking-changes.md`, `current-best-practices.md`, `deprecated-apis.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Spike: 1,000 villagers, movement + jobs + gathering slots, mean and p99 tick cost on the reference machine (OQ-1, OQ-3); GDScript cost of `RefCounted` records vs packed arrays |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0002 |
| **Enables** | ADR-0004, ADR-0005, ADR-0006 |
| **Blocks** | Simulation Core, Villager Jobs, Pathfinding epics |
| **Ordering Note** | Accept after the spike numbers exist; the interface part can be accepted earlier |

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
3. **Allowed upgrade (only if the spike fails the budget):** the villager table becomes struct-of-arrays (`PackedInt32Array` per hot field: `x`, `z`, `prev_x`, `prev_z`, `speed`, `job_kind`, `job_phase`, `timer`, etc.) indexed by dense slot; ids map to slots. Writes to packed arrays happen per element in module code; no invariant is kept in a property setter (4.7).
4. Factions, buildings, nodes: record classes (counts are small: tens to hundreds).
5. Content ids are `StringName` at module boundaries; interned small ints inside hot tables only if the spike shows `StringName` comparison to be a cost (ADR-0007 owns the id representation).
6. Export order for save and hash is: header fields, factions by id, nodes by id, buildings by id, villagers by id, queue by tick then arrival.

### Key Interfaces
```gdscript
func create_villager(faction: int, tile: Vector2i) -> int      # deferred visibility to the next tick
func remove_entity(id: int) -> void                            # marks; removal applied at tick end
func villager_ids() -> PackedInt32Array                        # ascending
func has_entity(id: int) -> bool
```

### Implementation Guidelines
- Must never keep a record reference across a tick end (removal may invalidate indexes).
- Must never reuse an id; `next_entity_id` is saved and hashed.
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
- Replay hash equal for both layouts if both are built.

## Related
- ADR-0001, ADR-0002, ADR-0006, ADR-0007
- `design/gdd/simulation-core.md`, `villager-jobs.md`
