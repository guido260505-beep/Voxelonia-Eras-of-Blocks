# ADR-0006: State hash and `hash32`

## Status

Proposed — Needs Revision (2026-12-03): the World & Map Generation revision (infinite chunked world, tall mountains, edit overlay) makes parts of this ADR stale; see docs/architecture/change-impact-2026-12-03-world-map-generation.md. Rewrite in design-change plan step 4b, then `/architecture-decision accept`. Previously Accepted 2026-12-02.

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
Simulation Core requires a state hash of at least 64 bits (tests, save integrity, later co-op) and World & Map Generation requires a 32-bit coordinate hash. We choose FNV-1a 64-bit over a canonical integer stream for state hashes, a defined world-hash subset, and the World GDD's `hash32` kept exactly as specified. (Architecture document: ADR-A06.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | MEDIUM (GDScript integer overflow behaviour must be verified on 4.7.2) |
| **References Consulted** | `docs/engine-reference/godot/breaking-changes.md`, `current-best-practices.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Unit test: GDScript 64-bit signed `int` multiplication wraps modulo 2^64 so the FNV-1a multiply gives the published test vectors; if it does not, use two 32-bit halves. Also test the constants: write the offset basis as the signed value -3750763034362895579 (the same bits as 0xcbf29ce484222325) unless a test shows that the hex literal parses to it |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0002, ADR-0003 |
| **Enables** | ADR-0012 (save integrity), replay tests |
| **Blocks** | Simulation Core hash stories, Save/Load stories |
| **Ordering Note** | Uses only the export order of ADR-0003 Decision 6, not its storage layout (the dependency was removed at acceptance and restored on 2026-12-02 because Decision 1 now names the ADR-0003 export order). Algorithm is fixed by this ADR; the exact canonical stream is defined in code and pinned by golden tests |

## Context

### Problem Statement
Simulation Core Core Rule 7 and Formulas leave the algorithm to an ADR ("at least 64 bits"). Content Database `content_version` also needs a deterministic digest (GAP). World keeps its own `hash32`.

### Constraints
- Equal states give equal hashes, independent of save format or machine.
- A "world hash" excludes the tick counter and command queue.
- `prev_pos`, events and map arrays are never hashed.

### Requirements
- Fast enough for per-tick tests (1,000 villagers) and a single save-time hash (50 ms p99 for export plus hash).

## Decision

1. **State hash:** FNV-1a 64-bit (offset basis 0xcbf29ce484222325, prime 0x100000001b3) over a canonical stream: each integer written as 8 bytes little-endian (two's complement), strings as UTF-8 bytes preceded by their length (an 8-byte integer). The stream is the export order fixed by ADR-0003 Decision 6, independent of the storage layout, and is exactly this, in this order:
   1. the five scalar header integers `seed`, `tick`, `rng_state`, `next_id`, `occupancy_version`;
   2. factions: the row count, then each row by ascending id;
   3. nodes: the row count, then each row by ascending id;
   4. buildings: the row count, then each row by ascending id;
   5. villagers: the row count, then each row by ascending id; each row ends with its movement record: `dest` (tile index, -1 for none), the `path` length, the path tile indices in order, then `result` (0 none, 1 arrived, 2 blocked, 3 unreachable);
   6. pending search records: the row count, then each record by ascending villager id as six integers `(villager, route_goal, class, requested_at, expansions_done, started_version)`; `route_goal` is a tile as its `tile_index`, an entity as `MAP_SIZE * MAP_SIZE + entity_id`, none as -1;
   7. command queue: the entry count, then each entry by tick then arrival.
   **Row field order** inside factions, nodes, buildings and the job part of a villager row is the order of the owner GDD record table (the job record: `kind, target, goal, resource, phase, timer, route_goal, requested_at` per villager-jobs.md Core Rule 1; the other tables: the field list of their owner GDD, in the order printed there). Each record class declares it once in a `FIELDS` constant, and the writer and the save export both read that constant. A golden file pins it.
   Absent values (`none`) are -1. The search heap, scratch arrays and generation stamps are not hashed (a loaded game rebuilds them by replay). The result is a signed 64-bit `int`; tests print it as unsigned hex.
2. **World hash:** the same stream without `tick` (item 1) and without the command queue (item 7, including its count). The `occupancy_version` and the pending search records are part of the world hash.
3. **`hash32(x, y, z, seed)`:** exactly as World & Map Generation defines it (32-bit masked); pinned by golden values.
4. **`content_version`:** FNV-1a 64 over the canonical ordered JSON-normalized content tables (ADR-0007), computed at load.
5. FNV-1a is not cryptographic and does not need to be: it detects accidental divergence, not tampering. Save integrity is accidental-corruption detection only.

### Key Interfaces
```gdscript
func hash() -> int
func world_hash() -> int
func content_version() -> int   # on the Content Database
```

### Implementation Guidelines
- Must hash only fields the GDDs mark as saved and hashed.
- Must write counts before every table and path so two states with different row boundaries cannot give the same stream.
- Must never hash floating point, `prev_pos`, events, map arrays, speed or pause state.
- Must use the same canonical writer for hashing and for save export field order.

## Alternatives Considered

### Alternative 1: Hash the saved JSON text
- **Description**: Digest of the serialized string.
- **Pros**: Trivial.
- **Cons**: Depends on key order and number formatting; slow; couples hash to file format.
- **Estimated Effort**: Lowest.
- **Rejection Reason**: Fragile and slow.

### Alternative 2: Engine `HashingContext` (SHA-256)
- **Description**: Godot's `HashingContext` over a `PackedByteArray`.
- **Pros**: Strong, native speed.
- **Cons**: Needs byte-array building per tick for tests; overkill; 256-bit result.
- **Estimated Effort**: Medium.
- **Rejection Reason**: Not needed; can be revisited if co-op needs tamper detection.

## Consequences

### Positive
- Deterministic, cheap, format-independent hash; golden values detect any divergence.

### Negative
- Custom code and golden tests to maintain.

### Neutral
- 64 bits meets the GDD minimum.

## Risks
- Integer overflow behaviour differences (mitigation: verification test; two-halves fallback).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| simulation-core.md | Core Rule 7, Formulas: full hash and world hash, at least 64 bits | Decisions 1, 2 |
| world-map-generation.md | Core Rule 2, AC: pinned `hash32` values, golden map hashes | Decision 3 |
| content-database.md | Core Rule 9: deterministic `content_version` | Decision 4 |
| save-load.md | Core Rules 1, 7: integrity check by hash | Decision 1, 5 |
| pathfinding-movement.md | Core Rules 6 and 13: movement records, pending search records and `occupancy_version` hashed | Decision 1 items 1, 5, 6 |

## Performance Implications
- **CPU**: Linear in state size; target inside the 50 ms save snapshot budget with the export.
- **Memory**: Small.
- **Load Time**: Hash of content tables at startup (milliseconds).
- **Network**: Small value for desync checks.

## Migration Plan
New code only.

**Rollback plan**: Superseding ADR changes the algorithm; golden values are regenerated and saves carry the hash version.

## Validation Criteria
- FNV-1a test vectors; equal hash across save/reload; golden world hashes.
- Golden state hash of a fixed state that has at least two pending search records of different classes (one with `expansions_done > 0`), a villager with a non-empty `path` and one with `result = unreachable`: the test pins the 64-bit value, and a second test shows that changing any one of the six record integers, `occupancy_version`, or swapping two records changes the hash while changing the `tick` changes the state hash but not the world hash.

## Related
- ADR-0002, ADR-0003, ADR-0007, ADR-0012
- `design/gdd/simulation-core.md`
