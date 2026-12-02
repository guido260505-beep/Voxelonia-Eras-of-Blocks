# ADR-0005: Command queue and frame events

## Status
Accepted

## Date
2026-12-02

## Last Verified
2026-12-02

## Decision Makers
Claude (author, autonomous mode); accepted by the owner on 2026-12-02.

## Summary
All outside changes (player, rival AI, later network) must enter one way, and presentation must learn what happened without breaking determinism. We decide on a timestamped command queue with a read-only pre-check plus apply-time validation, and a per-frame, tick-stamped event buffer that is not saved or hashed; Godot signals never carry simulation truth. (Architecture document: ADR-A05.)

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Godot 4.7.2 |
| **Domain** | Core |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW |
| **References Consulted** | `docs/engine-reference/godot/VERSION.md` |
| **Post-Cutoff APIs Used** | None |
| **Verification Required** | Tests: rejected command leaves the world hash unchanged; pre-check and apply give the same reason; events cleared once per frame |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001, ADR-0002, ADR-0004 |
| **Enables** | HUD, overlays, audio, rival AI, co-op |
| **Blocks** | Selection & Commands, HUD epics |
| **Ordering Note** | Event names and payloads become one schema table owned by `sim/core` |

## Context

### Problem Statement
Simulation Core Rules 4, 5, 8, 11 define the command path and the event list; GDDs add event names and payloads (many marked proposed). Presentation consumers need one reliable mechanism, and the queue needs a ceiling (Selection & Commands has none, OQ-7).

### Constraints
- Command shape `{tick, faction, type, payload}`; same road for every faction.
- Two validations (submit and apply) with identical rules; rejection changes nothing.
- Events are tick-stamped, appended across all ticks of a frame, cleared once per frame before ticks, excluded from saves and hashes.

### Requirements
- A rejected command never changes the world hash.
- Commands apply in order of tick then arrival.

## Decision

1. **Queue:** an ordered array in `Sim` (saved and hashed). `submit(cmd)` runs the read-only pre-check; on success it enqueues; the returned dictionary is `{ok, reason}`. Submitting never changes any state except the queue.
2. **Apply:** in tick step (b) each due command is validated again by its **effect owner** (commands module dispatches by `type`) and either applied or rejected with a `command rejected` event carrying a reason string from the GDD catalog.
3. **Catalog:** `move`, `gather`, `place_building`, `build`, `assign`, `unassign`, `advance_era` (adopted by this ADR as a catalog entry; its owner GDD amendment is tracked as OQ-5). Payload schemas are the GDD ones.
4. **Ceiling:** at most 4,096 queued commands; beyond it `submit` refuses with reason `queue full` (value is a tuning constant, not a GDD number; flagged for the owner in OQ-7).
5. **Events:** a typed append-only buffer `frame_events: Array[Dictionary]`, each with `tick`, `type`, and payload keys; the schema table lives in `sim/core/events.gd` and is the single list; tests fail if a system appends an unregistered type. `clear_events()` is called by the frame driver once per frame before ticks.
6. **No Godot signals for simulation facts.** Presentation widgets may use signals among themselves.
7. Rival AI and later network peers call the same `submit`.

### Key Interfaces
```gdscript
func submit(cmd: Dictionary) -> Dictionary      # {ok: bool, reason: StringName}
func clear_events() -> void
var frame_events: Array[Dictionary]             # read-only for consumers
```

### Implementation Guidelines
- Must not give any module a direct setter for state that a command owns.
- Must register every event type and every rejection reason in the schema table; the HUD message catalog test uses it.
- Must never read `frame_events` as authority (it is cleared each frame and not saved).

## Alternatives Considered

### Alternative 1: Direct method calls from the UI
- **Description**: UI calls `build()` on the simulation.
- **Pros**: Simple.
- **Cons**: No replay, no AI parity, no network path.
- **Estimated Effort**: Lowest.
- **Rejection Reason**: Violates Simulation Core Rule 4.

### Alternative 2: Godot signals for events
- **Description**: Emit signals for each event.
- **Pros**: Idiomatic.
- **Cons**: Order depends on connections; not hashable; fragile across ticks in one frame.
- **Estimated Effort**: Similar.
- **Rejection Reason**: Breaks determinism and testability.

## Consequences

### Positive
- Replay, rival AI parity, co-op readiness; one HUD feed.

### Negative
- Event schema must be maintained centrally.

### Neutral
- Queue ceiling is a new constant.

## Risks
- Event payload drift between systems (mitigation: the schema table and test).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| simulation-core.md | Rules 4, 5, 8, 11: commands only way in, two validations, same road, event list | Decisions 1 to 7 |
| selection-commands.md | Rule 11, 14: catalog and feedback routing | Catalog, events, reason strings |
| era-progression.md | Rule 5: `advance_era` through the normal path | Catalog entry |
| hud-era-panel.md | Rule 1, 11: events read once per frame; message catalog | Event schema table |
| pathfinding-movement.md | Rule 10: immediate refusal order `target gone`, `not owner`, `not walkable`, `blocked`; `unreachable` is not a command rejection, it arrives as the movement record `result` when the sliced search ends (ADR-0015) | Reason strings registered |

## Performance Implications
- **CPU**: Negligible; queue length is small.
- **Memory**: Small.
- **Load Time**: None.
- **Network**: The command stream is the future co-op payload.

## Migration Plan
New code only. GDD amendments for `advance_era` and event payload additions through `/propagate-design-change`.

**Rollback plan**: Superseding ADR.

## Validation Criteria
- Hash-unchanged-on-rejection tests; unregistered event test; HUD catalog coverage test.

## Related
- ADR-0004, `design/gdd/simulation-core.md`, `selection-commands.md`
