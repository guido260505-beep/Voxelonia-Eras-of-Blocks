# ADR-0002: Determinism rules

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
Same seed and same commands must give identical state on every machine and every frame batching. We decide on integer-only state, one saved `mulberry32` generator with explicit 32-bit masking, ascending-id iteration, and explicit ordering for every dictionary walk, enforced by lint-style tests. (Architecture document: ADR-A02.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | HIGH (GDScript) |
| **References Consulted** | `docs/engine-reference/godot/breaking-changes.md`, `current-best-practices.md` |
| **Post-Cutoff APIs Used** | None; relevant 4.7 change: writing one element of a packed array no longer calls the property setter |
| **Verification Required** | GDScript `int` is 64-bit signed: confirm 32-bit masking, `>>` on masked values, multiplication overflow behaviour and floor division on negatives with a unit test that pins values (Content Database/World pinned `hash32` values) |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 |
| **Enables** | ADR-0003, ADR-0004, ADR-0006 |
| **Blocks** | Every simulation epic |
| **Ordering Note** | Accept before the first simulation story |

## Context

### Problem Statement
Simulation Core Rule 6 and World Rule 2 require integer arithmetic, seeded randomness and stable iteration, but GDScript offers `float` by default, `Dictionary` iteration by insertion order, `randi()` global state, and 64-bit ints.

### Constraints
- State quantities are integers; positions are sub-tile units, 256 per tile.
- `mulberry32` modulo 2^32 and `hash32` are specified by the GDDs.
- Floor division and positive modulo are specified for negatives (World: `floor_div`, `posmod`).

### Requirements
- Reproducible across save/load, speed change and frame batching.
- Presentation may use floats (interpolation, camera) but never feeds them back into state.

## Decision

1. **No floats in state or in anything that feeds state.** Types in `sim/` are `int`, `bool`, `StringName`, `Vector2i`, and typed arrays of them. Floats are allowed in `present/` only.
2. **One random source:** the generator state stored in `Sim` (`mulberry32`, every operation masked with `& 0xFFFFFFFF`). Queries never draw. No `randi`, `randf`, `RandomNumberGenerator`, `shuffle`, `pick_random` in `sim/`.
3. **Iteration order:** entities are processed in ascending id; any `Dictionary` that is walked to produce state or events is iterated over `keys()` sorted explicitly (insertion order is not relied upon). Arrays of records are kept in ascending id order.
4. **Division and modulo:** only through the shared helpers `floor_div(a, b)` and `posmod(a, b)` (the GDScript `/` and `%` on negatives differ from the GDD definition and are forbidden in `sim/` for signed operands).
5. **Packed arrays:** state in packed arrays is written by element or by whole-array assignment; no invariant may live in a setter (4.7 change).
6. **Time and environment:** no `Time`, `OS`, `DisplayServer` in `sim/` (ADR-0001 test). Build constants (generator version) come from code, not the environment.
7. **A lint test** greps `sim/` for `randi|randf|RandomNumberGenerator|shuffle|pick_random|Time\.|OS\.| / | % ` patterns on signed values where practical, plus review of the shared helper use.

### Key Interfaces
```gdscript
static func floor_div(a: int, b: int) -> int
static func posmod(a: int, b: int) -> int
func rng_next() -> int      # mulberry32 step, returns 0..2^32-1, advances the saved generator state
func hash32(x: int, y: int, z: int, seed: int) -> int   # World GDD definition
```

### Implementation Guidelines
- Must mask after every multiplication/addition in `mulberry32` and `hash32`.
- Must never iterate a Dictionary directly in a slot; use sorted keys or arrays.
- Must never convert float to int in `sim/` (no `int(f)`, `floori`). One boundary exception: the content loader and the save loader convert numbers parsed from JSON to `int` once, through the checked integer cast of ADR-0007, which refuses any non-integral value; nothing else in `sim/` may do it.
- Must pin `hash32` and a short `rng_next` sequence as golden values in unit tests.

## Alternatives Considered

### Alternative 1: Fixed-point math objects
- **Description**: A fixed-point type with operator-like methods.
- **Pros**: Fractions available.
- **Cons**: Slower in GDScript, no operator overloading, the GDDs already chose integer sub-tile units.
- **Estimated Effort**: Higher.
- **Rejection Reason**: Not needed by any approved GDD.

### Alternative 2: Engine `RandomNumberGenerator` with saved seed and state
- **Description**: Use Godot's PCG with `seed`/`state`.
- **Pros**: Less code.
- **Cons**: Algorithm may change across engine versions; the GDDs specify `mulberry32`.
- **Estimated Effort**: Lower.
- **Rejection Reason**: Breaks reproducibility across engine upgrades.

## Consequences

### Positive
- Saves, replays, co-op desync checks and cross-machine tests stay valid.

### Negative
- Verbose arithmetic helpers; discipline cost on every story.

### Neutral
- Presentation floats are unconstrained.

## Risks
- A float sneaks into a position update (mitigation: type rules plus the golden hash replay test).
- 64-bit integer overflow in masked multiplication (mitigation: the golden values).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| simulation-core.md | Core Rule 6, Formulas: integers, 256 sub-tile units, ascending ids, saved `mulberry32` with explicit 32-bit masking | Rules 1 to 4 |
| world-map-generation.md | Core Rule 2: `hash32`, integer noise, `floor_div`, `posmod` | Rule 4 and the key interfaces |
| housing-population.md | Core Rule 10: no random numbers in births | Rule 2 |
| terrain-biomes-modifiers.md | Core Rule 2: whole-number math, floor or ceiling division | Rule 4 |
| storage-stockpiles.md | Core Rule 8: contention ordered by ascending carrier id within a slot | Rule 3 |

## Performance Implications
- **CPU**: Small overhead from masking and helpers (measure in ADR-A17).
- **Memory**: None.
- **Load Time**: None.
- **Network**: Enables lockstep co-op later.

## Migration Plan
New code only.

**Rollback plan**: A superseding ADR if integer discipline proves unworkable.

## Validation Criteria
- Golden values for `hash32` and a 1,000-step `mulberry32` stream.
- Same-hash replay across frame batching, speeds and save/load.

## Related
- ADR-0001, ADR-0003, ADR-0006
- `design/gdd/simulation-core.md`, `design/gdd/world-map-generation.md`
