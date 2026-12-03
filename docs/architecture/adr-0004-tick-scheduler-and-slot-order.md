# ADR-0004: Tick scheduler and slot order

## Status

Proposed — Needs Revision (2026-12-03): the World & Map Generation revision (infinite chunked world, tall mountains, edit overlay) makes parts of this ADR stale; see docs/architecture/change-impact-2026-12-03-world-map-generation.md. Rewrite in design-change plan step 4b, then `/architecture-decision accept`. Previously Accepted 2026-12-02.

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
Several systems change state every tick and the order decides who wins contested goods and what is visible when. We decide on one tick procedure (increment, apply commands, then six ordered slots, then tick-end lifecycle) declared in a single data list, including the `jobs` slot that Villager Jobs requires (Simulation Core Rule 3 lists it since the 2026-12-02 amendment). (Architecture document: ADR-A04.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW (plain GDScript; no engine API) |
| **References Consulted** | `docs/engine-reference/godot/VERSION.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Replay test: equal hashes with the six-slot order across frame batching and save/load |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0002 |
| **Enables** | ADR-0005, ADR-0015 later |
| **Blocks** | Every slot-owning epic (movement, jobs, gathering, construction, workplaces, population) |
| **Ordering Note** | Does not depend on the storage layout of ADR-0003 (dependency removed at acceptance, 2026-12-02). The amendment of `simulation-core.md` Core Rule 3 is done (it lists `jobs`) |

## Context

### Problem Statement
Simulation Core Rule 3 lists five slots after command application: movement, gathering, construction, workplaces, population (provisional). Villager Jobs Rule 2 proposes a `jobs` slot right after `movement` to reconcile move results and serve queued automatic routes. Gathering, Storage, Workplaces and Construction GDDs depend on the order for contested goods and for "active at completion" rules.

### Constraints
- A tick is atomic; pause and speed change only at frame boundaries.
- Lower id wins only within one slot (cross-slot order is the slot order).
- Completed stores and housing are effective immediately in the `construction` slot.

### Requirements
- One declared place for the order; easy to add slots later (Combat, Rival AI, Production).

## Decision

One tick, in this order:
```
(a) tick += 1
(b) apply queued commands with tick <= now, in issue order        [ADR-0005]
(c) slots, in order:  movement, jobs, gathering, construction, workplaces, population
(d) tick end: remove entities marked for removal; depleted nodes removed by the core
```
- The slot order is a constant array `TICK_SLOTS` in one file (`sim/core/slots.gd`); each system registers a `run(sim)` callable for its slot; nobody calls another system's slot.
- New slots may only be appended after `population`, or inserted by an ADR amendment that lists every contested-goods and visibility rule affected.
- Frame events are appended inside slots in tick order.
- **Game start and replacement order (outside ticks):** content is loaded and validated; `build_map(seed)` runs synchronously and outside any tick; then the state is built (`new_game(seed)`, or the staged import on a load, ADR-0012 Decision 5 step 6); then Time Controls starts paused with the `player` reason and a zero accumulator. The map arrays are immutable, rebuilt from the seed, and never saved or hashed (architecture.md, Data Flow 4).

### Key Interfaces
```gdscript
const TICK_SLOTS: Array[StringName] = [&"movement", &"jobs", &"gathering", &"construction", &"workplaces", &"population"]
func tick() -> void   # runs (a) to (d); atomic
```

### Implementation Guidelines
- Must not introduce a seventh slot without amending this ADR.
- Must process units in ascending id inside a slot.
- Must keep ownership: each slot is run only by its owning module.

## Alternatives Considered

### Alternative 1: Keep the five slots; run job service inside `movement`
- **Description**: Route service folded into movement.
- **Pros**: No GDD amendment.
- **Cons**: Contradicts Villager Jobs Rule 2 and its route-budget design; mixes owners.
- **Estimated Effort**: Same.
- **Rejection Reason**: Contradicts an approved GDD.

### Alternative 2: Event-driven, no fixed order
- **Description**: Systems react to events.
- **Pros**: Decoupled.
- **Cons**: Non-deterministic order, hard to hash.
- **Estimated Effort**: Higher.
- **Rejection Reason**: Violates determinism.

## Consequences

### Positive
- One source of order; the GDD contested-goods rules become testable.

### Negative
- Adding a system means an ADR amendment.

### Neutral
- Requires updating Simulation Core Rule 3.

## Risks
- GDD not updated (mitigation: OQ-2 tracked; `/propagate-design-change`).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| simulation-core.md | Core Rules 2, 3: fixed order, commands then slots | Tick procedure |
| villager-jobs.md | Rule 2: `jobs` slot after `movement` | Slot list includes `jobs` |
| construction.md | Rule 8: store/housing active at completion in the `construction` slot | Order construction before workplaces and population |
| storage-stockpiles.md | Rule 8: lower id within a slot | Slot rule |
| workplaces-workers.md | Rule 6: `workplaces` after `construction`, before `population` | Slot order |
| housing-population.md | Rule 2: last slot | `population` last |

## Performance Implications
- **CPU**: One pass over each slot per tick; budgeted in ADR-A17.
- **Memory**: None.
- **Load Time**: None.
- **Network**: Same order everywhere, lockstep-friendly.

## Migration Plan
Amend `simulation-core.md` Rule 3 (list six slots) via `/propagate-design-change`.

**Rollback plan**: Revert to five slots and fold route service into `movement`.

## Validation Criteria
- Replay hash test per slot; contested-goods fixtures between `gathering` and `workplaces`.

## Related
- ADR-0005, `design/gdd/simulation-core.md`, `design/gdd/villager-jobs.md`
