# ADR-0006: State hash and `hash32`

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); owner approval pending.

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
| **Verification Required** | Unit test: GDScript 64-bit signed `int` multiplication wraps modulo 2^64 so the FNV-1a multiply gives the published test vectors; if it does not, use two 32-bit halves |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0002 |
| **Enables** | ADR-0012 (save integrity), replay tests |
| **Blocks** | Simulation Core hash stories, Save/Load stories |
| **Ordering Note** | Uses only the export order, not the storage layout of ADR-0003 (dependency removed at acceptance, 2026-12-02). Algorithm is fixed by this ADR; the exact canonical stream is defined in code and pinned by golden tests |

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

1. **State hash:** FNV-1a 64-bit (offset basis 0xcbf29ce484222325, prime 0x100000001b3) over a canonical stream: each integer field written as 8 bytes little-endian in the export order (header fields, factions by id, nodes by id, buildings by id, villagers by id, queue by tick then arrival; this order is fixed here and does not depend on the storage layout chosen by ADR-0003) (header, factions, nodes, buildings, villagers, queue). Strings are hashed as UTF-8 bytes preceded by their length. The result is a signed 64-bit `int`; tests print it as unsigned hex.
2. **World hash:** the same stream without `tick` and the command queue.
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

## Related
- ADR-0002, ADR-0003, ADR-0007, ADR-0012 (planned)
- `design/gdd/simulation-core.md`
