# Pathfinding & Movement

> **Status**: Approved
> **Author**: user + Claude (autonomous mode)
> **Last Updated**: 2026-12-01
> **Last Verified**: 2026-12-01
> **Implements Pillar**: Pillar 1 (direct control, then delegation: a villager walks where it is told, alone), Pillar 2 (physical logistics: goods move at walking speed over real ground), Pillar 5 (a believable diorama: calm, readable walking)

## Summary

Pathfinding & Movement decides how a unit gets from where it stands to where it was sent, and moves it there one tick at a time. A unit finds the cheapest route over the tile grid (steps up, down, left and right; shallow water, sand, snow and slopes cost more time than grass), then walks the route from tile centre to tile centre at the speed Terrain gives it. It owns the movement slot of the tick, the units' movement records (`dest`, `path`, `result` — a slice of state) and the reasons a move is refused ("not walkable", "blocked", "unreachable"). Units never block each other; buildings and live resource nodes do.

> **Quick reference** — Layer: `Core` · Priority: `MVP` · Key deps: `Simulation Core, World & Map Generation, Terrain, Biomes & Modifiers`

## Overview

Every villager that is sent somewhere (by the player, by a job, later by a rival's AI) needs a route and a way to follow it. Pathfinding & Movement gives both and nothing else: it does not decide where units go (Selection & Commands, Villager Jobs and the later systems do), it does not draw them (Voxel Rendering & Models) and it does not know what a unit is carrying or doing on arrival.

The world is a grid of 128 × 128 tiles (Milestone 1). A route is a list of neighbouring tiles; the cost of each step is the percentage Terrain gives for entering that tile from the one before (`move_cost_pct_from`), so the cheapest route is also (very nearly) the quickest. Grass is 100, sand is slower, shallow water slower still, a climb costs 15 more per cube and a descent 5 less. The unit then walks from the centre of one tile to the centre of the next in integer sub-tile steps (256 per tile), at `effective_speed` for the step it is making.

The player feels this as calm, predictable walking: a villager picks the sensible way round a lake, wades through a ford when that is shorter, climbs a hill when it must, never gets stuck on another villager, and always arrives the same way for the same orders (determinism, so a saved game and a co-op partner agree).

## Player Fantasy

You point and the tribe moves like a small, sensible group of people: they take the shortcut through the shallows rather than the long walk round, they slow down on a steep hill and hurry down the other side. When you wall them in with a building they stop and tell you; they never jam in a doorway of their own friends. It is a diorama of walking people, not a puzzle about traffic.

## Detailed Design

### Core Rules

1. **The grid and its neighbours.** Routes run over tiles and move to the 4 orthogonal neighbours only (north z−1, west x−1, east x+1, south z+1). There are no diagonal steps in Milestone 1. This matches the connectivity World & Map Generation guarantees (its reachability and prune rules use up, down, left, right), so "every walkable tile is connected" means the same thing here.

2. **What a unit may enter.** A tile can be entered when `is_walkable(tile)` is true (World & Map Generation: in the map, not deep water, band walkable, so never a peak) **and** the tile is not occupied. A tile is **occupied** when a building or a live resource node stands on it. Live resource nodes are game state owned by Simulation Core (created once from `initial_nodes` at game creation, then depleted and removed during play; Simulation Core, Core Rules 1 and 12), and buildings are game state too (Construction owns which tiles a building covers). Occupancy is read directly from that game state at the moment of the check, **never** from World & Map Generation after game creation. **Units never occupy a tile and never block another unit**: any number of units may be on the same tile and may pass through each other. A unit's own start tile is always allowed (see Edge Cases).

3. **Cheapest route.** A route is found by A* over the tile graph (a search that always expands the tile with the lowest estimated total cost first). The cost of a step from tile A into tile B is `step_cost(A, B) = move_cost_pct_from(terrain_of(B), height(B) − height(A))` (Terrain, Core Rule 12; 50 to 400, 100 is normal). The cost of a route is the sum of its step costs. The search returns a cheapest route (the one with the lowest sum) and, among equal ones, the one the tie-break rules of Core Rule 4 pick. Because the time to cross a tile is inversely proportional to the speed and the speed is `speed × 100 // cost`, the cheapest route is also the quickest one, except for the effect of integer rounding and of the speed limits 1 and 255 (see Formulas).

4. **Deterministic tie-breaks.** The search uses no random number and no unordered collection. Neighbours are always examined in the order **north, west, east, south**. The open list is ordered by `(f, h, tile_index)` where `f = g + h`, `h` is the heuristic (Formulas) and `tile_index = z × MAP_SIZE + x`, lowest first; a tile's best known cost and parent are replaced only when a **strictly lower** cost is found (the first route found wins a tie). The same map, occupancy, start and goal always give the same route, on every machine.

5. **Goals.** A route request names either a **tile** (go to the centre of that tile) or a **target to stand next to** (a building or a resource node: go to the cheapest free tile among the 4 neighbours of the target's tiles that can be entered). A request to stand next to a target is a search with several goal tiles; the first goal the search reaches is chosen, so the cheapest wins and a tie is broken by Core Rule 4. If the chosen goal tile is the unit's own tile (including a stand-next-to request when the unit already stands on a free neighbour of the target), the own-tile goal rule applies (Core Rules 6, 10, 11 and Edge Cases). A request with a target tile that is not walkable or is occupied is refused (Core Rule 10).

6. **The movement record is state.** Each unit has a **movement record**, a slice of state owned by this system:
   - `dest`: the goal tile, or `none`.
   - `path`: the list of tiles whose centres the unit still has to reach, in order. The route returned by A* excludes the unit's start tile; however, when the chosen goal tile **is** the unit's own tile and the unit does not stand exactly on its centre, `path = [own tile]` (one element) so the unit walks to the centre and arrives. When the unit already stands exactly on the centre of its own goal tile (or on the centre of a free neighbour for a stand-next-to request), `path` is empty and arrival is recorded immediately (Core Rules 10 and 11).
   - `result`: one of `none`, `arrived`, `blocked`, `unreachable`. Set to `none` when the unit is created and cleared to `none` whenever a new route with a non-empty `path` is set; set to `arrived` on arrival (including immediate own-tile arrival at the centre) and to `blocked` or `unreachable` when the unit stops (Core Rule 9).

   The whole record (`dest`, `path`, `result`) is plain data (tile indices and enum value), is saved and is part of the state hash (Simulation Core, Core Rule 7). **Simulation consumers** (Villager Jobs, Gathering & Carrying, Transport & Automation, Combat, Rival Village AI) read `result` from the movement record and **never** read the per-frame events buffer. A unit with an empty `path` is idle.

7. **Walking.** In the movement slot (Simulation Core, Core Rule 3), this system **never reads the per-frame events buffer** (Simulation Core, Core Rule 11: cleared per frame, not saved, not hashed; and `construction` runs after `movement` in tick order). Occupancy is whatever the game state holds at the start of the movement slot. For each unit in id order with a non-empty `path`:
   0. **Blocked check (every tick).** Let `A = tile_of(position)` (floor division). Every tick, before the step is computed—whether or not the unit is about to cross the tile border—check `path[0]` **only** (never later tiles in `path`): if `path[0] != A` and (`not is_walkable(path[0])` or `path[0]` is occupied), replan once to `dest` from `A` (with `A` exempt from the occupancy check; Core Rule 9). If a new route exists, replace `path` with it (keeping `result = none`) and continue to step 1 in the same tick; otherwise stop the unit (clear `path` and `dest`, set `result` to `"blocked"` or `"unreachable"` per Core Rule 9, append `"move stopped"` to the frame events) and skip steps 1 to 5 for this unit.
   1. Let `B` be the **next tile**: the first tile of `path` that is not `A` (if there is none—for example when `path = [A]` for an own-tile goal or after crossing into the last tile—the unit has no next tile).
   2. The step cost is `step_cost(A, B)` when there is a next tile, and **100** when there is none (Simulation Core, Core Rule 13).
   3. `step = effective_speed(speed, cost)` sub-tile units (1 to 255, so less than a tile), where `speed` is the unit's speed provided by Simulation Core from the Content Database.
   4. The unit walks towards the **centre** of `path[0]`: first along x until its x equals the centre's x, then along z, using at most `step` units in total; it never moves past the centre. Movement left over after the centre is reached is **discarded** (the unit does not carry it into the next tile).
   5. When the unit stands exactly on the centre of `path[0]`, that tile is removed from `path`. When `path` becomes empty, `dest` is cleared, `result` is set to `"arrived"`, and the event `"arrived"` is added to the events of the frame (Core Rule 11).

   Position and `prev_pos` follow Simulation Core, Core Rule 10 (the core copies `curr_pos` into `prev_pos` at the start of the movement step).

8. **x first, then z.** Because routes use the 4 orthogonal neighbours only, `path[0]` always shares either x or z with the unit's current tile (or is the current tile itself). Moving along x before z therefore keeps the unit inside `{current tile, path[0]}` even when it starts off-centre (for example after being stopped halfway or created at a building door), so it never enters a tile it has not been routed into. A unit that is not on a tile centre starts a new route by walking x first, then z, to the centre of `path[0]`.

9. **Blocked while walking.** Every tick, in step 0 of the movement slot (whether or not the unit is about to cross the tile border), if `path[0]` is not the unit's own tile and `path[0]` is not walkable or is occupied, the unit asks for a **new route** to `dest` from its current tile (with its own tile exempt), once, in the same tick, and continues walking it if one exists. Only `path[0]` is checked, never later tiles in `path`. If `dest` itself is now occupied (or not walkable, in a future version with dynamic terrain), the unit **stops** where it is (`path` and `dest` cleared, `result` set to `"blocked"`). If `dest` is still walkable and unoccupied but no route exists, the unit **stops** (`path` and `dest` cleared, `result` set to `"unreachable"`). In both stop cases an event `"move stopped"` with that reason (`"blocked"` or `"unreachable"`) is added to the events of the frame (Simulation Core, Core Rule 11) for **presentation and audio only**; simulation systems read `result` from the movement record, never from the events buffer. A stopped unit stays idle until it is given a new order.

10. **Move commands.** Selection & Commands owns the `move` command type; this system supplies its validation and its effect. When a `move` command is applied (and in the read-only pre-check, which gives the same answer, Simulation Core Core Rule 4) the checks run in this order, and the first failure rejects the command with its reason and changes nothing: (a) the ordered unit no longer exists: **"target gone"** (Simulation Core, Edge Cases), or does not belong to the command's faction: **"not owner"** (Simulation Core, Core Rule 4); (b) for a tile target, the target tile is outside the map or `is_walkable` is false: **"not walkable"**; (c) for a tile target, the target tile is occupied: **"blocked"**; (d) no route exists from the unit's tile to the target: **"unreachable"**. For a **stand next to** request (Core Rule 5), checks (b) and (c) do not apply to the target's own tile (which is occupied by the building or node); instead, the goal set is the walkable, unoccupied orthogonal neighbours of the target's tiles, and if that set is empty or none is reachable the request fails with **"unreachable"**. On success:
    - If the chosen goal tile is another tile: `dest` and `path` (non-empty) are set, `result` is cleared to `none`, and the unit starts walking in the next movement slot.
    - If the chosen goal tile is the unit's own tile and the unit is not on its centre: `dest = own tile`, `path = [own tile]`, `result` is cleared to `none`, and the unit walks to the centre in the next movement slot.
    - If the unit already stands exactly on the centre of the chosen goal tile (including a stand-next-to request whose chosen free neighbour is the unit's own tile and the unit is already on its centre): `path` is empty, `dest` is cleared, the command succeeds at once, `result` is set to `"arrived"` in that same tick, and the event `"arrived"` is added for presentation and audio.

    The same checks, reasons and own-tile rules apply to a route requested by another simulation system (Villager Jobs, Combat, a rival's AI), which receives the rejection reason as a return value instead of a command-rejected event.

11. **Arrival.** A unit arrives either (a) in the movement slot when its `path` becomes empty after reaching the centre of its last tile (Core Rule 7 step 5), or (b) immediately in the tick a valid move command or route request is applied when the chosen goal tile is the unit's own tile and the unit already stands on its centre (Core Rule 10). In both cases `path` is empty, `dest` is cleared, `result` in the movement record is set to `"arrived"`, and an event `"arrived"` with the unit's id and tile is added to the events of the frame. The event is for **presentation and audio only**; simulation systems (such as Villager Jobs) read `result` from the movement record, never from the per-frame events buffer. A unit with an empty `path` never moves.

12. **Same road for every faction.** Routes and movement are the same for the player and any rival (Simulation Core, Core Rule 8). Terrain and occupancy are the only things that change a route.

### States and Transitions

| State | Meaning | Enters when | Leaves when |
|---|---|---|---|
| Idle | Empty `path`, `dest = none`; `result` holds `none` (created), `arrived` (after arrival) or `blocked`/`unreachable` (after stopping) | Created (`result = none`), arrived (`result = arrived`), stopped (`result = blocked` or `unreachable`), or immediate own-tile arrival at centre (`result = arrived`, stays Idle) | A move or route request sets a non-empty `path` (`result` cleared to `none`) |
| Walking | Non-empty `path`, `dest` set, `result = none` | A route with a non-empty `path` is set | Arrives (to Idle, `result = arrived`), is stopped (to Idle, `result = blocked` or `unreachable`), or gets a new route (stays Walking with `result = none`, or goes to Idle with `result = arrived` if already on the centre of the new goal) |

There is no "waiting" state: a unit is never held back by other units (Core Rule 2). A new valid order replaces the old route at once (no queue of orders in Milestone 1; Selection & Commands may add one later).

### Interactions with Other Systems

| System | Direction | What is exchanged | Owner of the interface |
|---|---|---|---|
| Simulation Core | in / out | The movement slot of the tick; units' positions, unit `speed` (1 to 255, read by Simulation Core from the Content Database), and the state container (including live resource-node and building occupancy); stores the movement records (`dest`, `path`, `result`) as this system's slice of state; command validation path; write-only frame events (`arrived`, `move stopped`, for presentation and audio only—movement never reads the events buffer) | Simulation Core (slot, state container, speed delivery, events, command path), this document (the movement records) |
| World & Map Generation | in | `is_walkable(tile)`, `in_bounds(tile)`, `terrain_of(tile)`, `height(tile)` for every route (map is immutable in Milestone 1; live resource-node occupancy is never read from here after game creation) | World & Map Generation |
| Terrain, Biomes & Modifiers | in | The pure functions `move_cost_pct_from` and `effective_speed`; the cost-limit tuning knobs `MIN_COST_PCT` and `MAX_COST_PCT` (stored in Content Database table (k), exposed through Terrain; `MIN_COST_PCT` is used for the heuristic) | Terrain, Biomes & Modifiers |
| Content Database | none (indirect only) | No direct read: unit `speed` reaches the movement step through Simulation Core, and `MIN_COST_PCT` / `MAX_COST_PCT` reach this system through Terrain, Biomes & Modifiers (matching Content Database, Interactions: "Nothing directly") | Content Database (data), Simulation Core and Terrain (access) |
| Construction | in | Which tiles a building covers (occupancy, read directly from the game state at the start of the movement slot; no event dependency) | Construction (the footprint), this document (the use) |
| Selection & Commands | in | The `move` command, the target tile, the group of units | Selection & Commands (the command), this document (validation and effect) |
| Villager Jobs, Gathering & Carrying, Transport & Automation, Combat, Rival Village AI | in | Route requests (to a tile or to stand next to a target); read the movement record (`path`, `dest`, `result`), never the per-frame events buffer | This document |
| Voxel Rendering & Models | out | The units' positions and previous positions (Core Rule 10 of the core); the walking direction is derived from the two positions, so no facing is stored; presentation and audio may read `"arrived"` and `"move stopped"` from Simulation Core's frame events | Simulation Core, Voxel Rendering & Models |

## Formulas

**Step cost** (owned by Terrain, restated): `step_cost(A, B) = move_cost_pct_from(terrain_of(B), height(B) − height(A))`, an integer from `MIN_COST_PCT` to `MAX_COST_PCT` (50 to 400 with the Milestone 1 data), for a step from tile A into the neighbouring tile B.

**Route cost:** `route_cost = Σ step_cost(tile[i-1], tile[i])` over the route's steps (the unit's start tile is tile[0]). It is an integer; its unit is "percent of one normal tile", so crossing 3 grass tiles costs 300.

**Heuristic (the lowest possible cost still to pay):** `h(t) = MIN_COST_PCT × min over goals g of (|t.x − g.x| + |t.z − g.z|)`. It never overestimates (every step costs at least `MIN_COST_PCT` and each step reduces the Manhattan distance by at most 1), and it is consistent, so A* with it returns a cheapest route. With the Milestone 1 data `MIN_COST_PCT` is 50 (the lowest cost a step can have, reached only by the clamp; the lowest cost reachable on the real data is 75, so the search expands more tiles than strictly needed; this is accepted for correctness and is tuned later, Open Questions).

**Walking step (restated from Simulation Core):** `step = clamp(speed × 100 // cost, 1, 255)` where `cost = step_cost(A, B)` with `A = tile_of(position)` and `B` = the first tile of the path that is not `A`, or `100` when there is none.

**Variables**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `speed` | int | 1 to 255 | Simulation Core (reads unit speed from Content Database) | Base speed in sub-tile units per tick |
| `cost` | int | `MIN_COST_PCT` to `MAX_COST_PCT` | calculated (Terrain) | Step cost percent |
| `step` | int | 1 to 255 | calculated | Sub-tile units walked in one tick |
| `MIN_COST_PCT` | int | at least 1 (50 in M1, safe range 25 to 100) | Terrain, Biomes & Modifiers (tuning knob in Content Database table (k)) | Heuristic unit |
| `tile_index` | int | 0 to MAP_SIZE² − 1 | calculated | `z × MAP_SIZE + x`, the last tie-break |
| `SUB` | int | 256 | Simulation Core | Sub-tile units per tile |

**Time to cross a tile (informative).** On flat ground of one terrain, centre to centre, a unit of speed `s` and step cost `c` (not the last tile) needs `ceil(256 / (s × 100 // c))` ticks, because the leftover movement at a centre is discarded: speed 27 on grass is 10 ticks per tile, so 3 tiles take 30 ticks, not 29. Slopes change the cost only for the steps taken while the unit is still in the tile it leaves (before the crossing of the tile border), see Edge Cases.

**Examples (verified by `production/pathfinding-ref/ref.py`, speed 27):**
- One tile east on flat grass: route cost 100, 10 ticks. Three tiles east: cost 300, 30 ticks.
- One tile east, the entered tile 3 cubes higher: step cost 145, so `step = 18` while the unit is still in the tile it leaves (positions 384 to 528 over 8 ticks), then 100 (`step = 27`) once it is inside the higher tile (positions 555 to 640 over 5 ticks): 13 ticks in all.
- One tile east, the entered tile 3 cubes lower: cost 85, `step = 31` for 5 ticks, then 27 for 4 ticks: 9 ticks.
- Step costs with the Milestone 1 data: grass up 3 = 145, grass down 3 = 85, snow up 3 = 215, flat earth = 90, earth down 3 = 75, shallow water flat = 140, rock up 3 = 175, flat sand = 125.
- A diagonal goal 3 east and 3 south on flat grass (start (1,1), goal (4,4)): route cost 600; with the north, west, east, south order and the `(f, h, tile_index)` tie-break the route goes east first: (2,1), (3,1), (4,1), (4,2), (4,3), (4,4).
- A river of shallow water along x = 3 with a single crossing at z = 2 (the other tiles of the column deep water) from (0,0) to (6,0): the cheapest route is 9 grass steps plus 1 shallow step (140): cost 1040, through (3,2).
- Own-tile goal from off-centre: starting at offset `(10, 200)` of tile `(1,1)` with goal `(1,1)`: `path = [(1,1)]`, cost 100 ("no next tile"), `step = 27` every tick, 8 ticks to reach centre `(384, 384)` and arrive.

## Edge Cases

- **If the target is the unit's own tile** (or a stand-next-to request whose chosen free neighbour is the unit's own tile): if the unit is not already on the centre of that tile, `path = [own tile]` (one element), `dest = own tile`, `result = none`; the unit walks to the centre at cost 100 (the "no next tile" rule, Core Rule 7) and arrives. If the unit already stands exactly on the centre of that tile, `path` is empty, `dest` is cleared, the command succeeds at once, `result` is set to `"arrived"` in that same tick, and the `"arrived"` event is added for presentation and audio (Core Rules 10 and 11).
- **If a unit starts off-centre** (a unit stopped halfway, or just created at a building door): it walks x first, then z, to the centre of the first tile of the new route without leaving `{current tile, path[0]}` (Core Rule 8); the cost of those steps is computed from the tile it is in (Core Rule 7). A unit that starts at x offset 10, z offset 200 of tile (1,1) and goes to the tile east takes 17 ticks (14 along x, then z); ordered to its own tile (1,1), it takes 8 ticks at cost 100.
- **If the start tile is occupied** (a building was placed on it under the unit): the start tile is exempt, so the unit can still leave. Construction decides whether to refuse placing a building where a unit stands; if it does not, this system still works.
- **If every route is cut** (buildings and nodes wall off the target): the command is rejected `"unreachable"` and nothing changes; a unit already walking stops in step 0 with `result = "unreachable"` in its movement record and the event `"move stopped: unreachable"` for presentation and audio (Core Rule 9).
- **If the target of "stand next to" is surrounded by occupied or non-walkable tiles** (a node in a sealed pocket): `"unreachable"`. World & Map Generation's prune removes such nodes at the start; later buildings can create them.
- **If two units are given the same target tile**: both walk there and stand on the same tile. Milestone 1 lets units share a tile (Core Rule 2) and does not spread them in the simulation, so they overlap when drawn; an optional deterministic drawing offset from the unit id is a presentation choice (Open Questions, Crowds on one tile).
- **If a step is up or down by more than 3 cubes**: the cost clamp handles it (Terrain: a cliff costs the maximum). World & Map Generation keeps neighbouring tiles within 3 cubes, so this does not happen in Milestone 1.
- **If the map is entirely connected but a unit sits on a tile that was walkable and became non-walkable**: not possible in Milestone 1 (the map is immutable); a later terrain change must handle units standing there (Open Questions).
- **If the unit's speed is 0 or 256 and above**: refused at load by the Content Database; this system assumes 1 to 255.
- **If a path is very long**: its length is at most the number of walkable tiles (16,384 for the 128 × 128 map); no limit is applied. The search expands at most one entry per tile, so a request costs at most 16,384 expansions.
- **If a request arrives while the game is paused**: commands are queued and applied on the first tick after the resume (Simulation Core, Core Rule 5); the pre-check works while paused and has the same answer.
- **If an order is given to a unit that has just arrived this tick**: it is applied normally in command step (b) of the next tick; its previous path is already empty, and the new order clears `result` to `none` (or sets `result = "arrived"` if already on the centre of the new goal).
- **If a new order is given to a unit mid-route**: the old route is replaced at once; the unit finishes nothing of it and walks to the centre of the first tile of the new route from where it stands (or arrives immediately if already on the centre of the new goal).

## Dependencies

| System | Type | Notes |
|---|---|---|
| Simulation Core | Hard | The movement slot, the state container (including live resource-node and building occupancy), unit `speed` (read from Content Database by Simulation Core), write-only frame events (`arrived`, `move stopped` for presentation/audio; movement never reads the events buffer), and the command validation path (Simulation Core Core Rules 1, 3, 4, 10, 11, 12, 13). The movement records (`dest`, `path`, `result`) are saved and hashed with the state. |
| World & Map Generation | Hard | `is_walkable`, `in_bounds`, `terrain_of`, `height`; the map is immutable in Milestone 1 (live resource nodes are state in Simulation Core, never read from World & Map Generation after game creation). |
| Terrain, Biomes & Modifiers | Hard | Pure integer functions `move_cost_pct_from` and `effective_speed`, plus the cost-limit tuning knobs `MIN_COST_PCT` and `MAX_COST_PCT` (stored in Content Database table (k), exposed through Terrain). |
| Content Database | None (indirect) | This system has no direct dependency on the Content Database (matching Content Database, Interactions: "Nothing directly"). Unit `speed` comes through Simulation Core, and `MIN_COST_PCT` / `MAX_COST_PCT` come through Terrain, Biomes & Modifiers. |
| Construction | Soft | Occupancy of building tiles, read directly from the game state (no event dependency). Until it exists, only resource nodes occupy tiles. |
| Selection & Commands, Villager Jobs, Gathering & Carrying, Transport & Automation, Combat, Rival Village AI | Downstream (they depend on this) | They request routes and read the movement record (`result`: `arrived`, `blocked`, `unreachable`); they never read the per-frame events buffer. |
| Voxel Rendering & Models, Camera & Input | Soft downstream | Read positions only (plus frame events for presentation/audio). |

The systems index lists this system (row 3) as depending on Simulation Core, World & Map Generation and Terrain, Biomes & Modifiers. This matches the design: this system has no direct dependency on the Content Database, so no index change is needed.

## Tuning Knobs

This system owns **no gameplay tuning knobs**. All movement speeds, terrain modifiers and cost limits live in the Content Database and Terrain, Biomes & Modifiers.

| Knob / Ceiling | Default | Safe range | Owner / Notes |
|---|---|---|---|
| `MIN_COST_PCT` (read-only) | 50 | 25 to 100 | Owned by Terrain, Biomes & Modifiers (Content Database table (k)); read here only as the A* heuristic unit |
| Per-search time ceiling (p99, AC 15) | 5 ms (provisional) | TBD by `/perf-profile` | Technical ceiling only, not a gameplay knob; exceeds Simulation Core's provisional 4 ms whole-tick ceiling (AC 21 there), so both are reconciled together during `/perf-profile` |

## Visual/Audio Requirements

- **Visual:** units walk centre to centre with straight, axis-aligned legs and turn only at tile centres. The route looks angular (stair-stepped), which fits the voxel look; smoothing is a later decision (Open Questions). A unit's facing is the direction of its last movement (derived from its two positions) and is held when it stops. Units standing on the same tile overlap in Milestone 1 (this system does not spread them in the simulation); an optional deterministic drawing offset from the unit id is a presentation decision (Open Questions, Crowds on one tile).
- **Audio:** footsteps vary by the terrain being entered (grass, sand, snow, rock, splash in shallow water) from the position or the frame events (`"arrived"`, `"move stopped"`); no sound is owned here.

## Game Feel

Walking is slow and calm (Pillar 3). A villager on flat grass crosses a tile in 1.0 s (speed 27) and a 128-tile map edge to edge in about 2.1 minutes of game time at 1x (127 steps at 1.0 s each), so distance matters: the shape of the ground (a ford, a hill) must be readable and worth planning. Reaction is at most one tick (100 ms at 1x) after the command, with no pause for route search (a route is found in the same tick the command is applied). Slopes visibly slow a unit going up (a unit of speed 27 climbs at 18 units per tick and descends at 31); this is the main game-feel signal of height.

## UI Requirements

Selection & Commands shows the rejection reasons ("not walkable", "blocked", "unreachable") at once from the pre-check. A path preview line and a destination marker are the interface's decision (Selection & Danger Overlays); this system only provides a read-only `route_query(unit, target)` that returns `{reachable, cost, length}` and the route tiles, without changing state.

## Cross-References

| This document says | Source | File |
|---|---|---|
| `step_cost = move_cost_pct_from(...)`, `effective_speed` (clamp 1 to 255), cost 100 with no next tile | Simulation Core Core Rule 13 and Formulas; Terrain Core Rule 12 | `design/gdd/simulation-core.md`, `design/gdd/terrain-biomes-modifiers.md` |
| Live resource nodes are game state created once from `initial_nodes`; events buffer is per-frame, not saved and not hashed | Simulation Core Core Rules 1, 11 and 12 | `design/gdd/simulation-core.md` |
| `is_walkable`, `in_bounds`, `terrain_of`, `height` are the tile queries; routes use up, down, left, right | World & Map Generation Interactions and Core Rule 9 | `design/gdd/world-map-generation.md` |
| Steps between neighbouring tiles are at most 3 cubes | World & Map Generation (step limiter) | `design/gdd/world-map-generation.md` |
| `MIN_COST_PCT` 50, `MAX_COST_PCT` 400 (exposed through Terrain), unit speed 1 to 255 (exposed through Simulation Core); no direct Content Database read | Content Database Interactions (line 53), tables (k) and unit data | `design/gdd/content-database.md` |
| `tile_of`, `tile_centre`, SUB 256, `prev_pos` | Simulation Core Formulas and Core Rule 10 | `design/gdd/simulation-core.md` |
| Stacked units overlap in Milestone 1 (follow-up rewording for Voxel Rendering & Models Edge Cases) | Voxel Rendering & Models Edge Cases | `design/gdd/voxel-rendering-models.md` |
| Reference model with every example | This document | `production/pathfinding-ref/ref.py` |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4), **R** = review or profiling. The numbers below are produced by `production/pathfinding-ref/ref.py` (speed 27, `MIN_COST_PCT` 50, the Milestone 1 terrain modifiers).

| # | Criterion | Type |
|---|---|---|
| 1 | GIVEN a flat grass map and a unit at the centre of (1,1), WHEN it is sent to (2,1) and to (4,1), THEN the route costs 100 and 300, the unit arrives after 10 and 30 ticks at the centre of the target tile, `dest` is cleared, `result` in the movement record is `"arrived"`, and the event `"arrived"` is in the events of the arrival tick; GIVEN a unit off-centre at `(10, 200)` in (1,1) sent to (1,1), THEN `path = [(1,1)]`, it walks at cost 100 (`step = 27`) and arrives in 8 ticks with `result = "arrived"`; GIVEN a unit already at the exact centre of (1,1) sent to (1,1) (or at the centre of (2,2) with a stand-next-to request for a building on (3,2)), THEN `path` is empty, `dest` is cleared, the command succeeds at once and `result = "arrived"` (and the `"arrived"` event) is recorded in that same tick. | A |
| 2 | GIVEN the same map and a goal at (4,4) from (1,1), WHEN the route is found, THEN it is (2,1), (3,1), (4,1), (4,2), (4,3), (4,4), cost 600 (the tie-break of Core Rule 4), and the same on 100 repeated runs. | A |
| 3 | GIVEN the entered tile 3 cubes higher (one tile east), WHEN a speed 27 unit walks it, THEN the route cost is 145 and it takes 13 ticks, with steps 18 for 8 ticks then 27; GIVEN the tile 3 cubes lower, THEN cost 85 and 9 ticks with steps 31 for 5 ticks then 27. | A |
| 4 | GIVEN a 7 × 5 map with a river of shallow water along x = 3 whose other tiles are deep water except z = 2, WHEN a unit goes from (0,0) to (6,0), THEN the route goes through (3,2) and costs 1040. | A |
| 5 | GIVEN a building on (3,2) and a request to stand next to it from (0,2), WHEN the route is found, THEN it is (1,2), (2,2) with cost 200, and the destination is the cheapest free neighbour. | A |
| 6 | GIVEN a wall of occupied tiles across the map (x = 3, all rows), WHEN a move to (6,2) is applied or pre-checked, THEN it is rejected `"unreachable"` and the world hash is unchanged; GIVEN a target outside the map or on deep water or a peak THEN `"not walkable"`; GIVEN a target on a tile with a building or live resource node THEN `"blocked"`; the order of the checks is `target gone`, `not owner`, `not walkable`, `blocked`, `unreachable`. | A |
| 7 | GIVEN a unit walking a route and a building placed on `path[0]` (where `path[0]` is not the unit's current tile), WHEN the next movement slot runs (even if the unit is not yet at the tile border), THEN in step 0 it replans once to `dest` in the same tick and continues walking; GIVEN a building placed only on `path[1]` or a later tile, THEN it does not replan until that tile becomes `path[0]`; GIVEN `dest` itself is now occupied, THEN it stops, `path` and `dest` are cleared, `result` is `"blocked"`, and `"move stopped"` with reason `"blocked"` is added; GIVEN `dest` is free but no route exists, THEN it stops, `path` and `dest` are cleared, `result` is `"unreachable"`, and `"move stopped"` with reason `"unreachable"` is added. | A |
| 8 | GIVEN two units sent to the same tile, WHEN they walk, THEN both arrive on it and neither is ever delayed by the other (their arrival ticks equal what each would take alone). | A |
| 9 | GIVEN a unit at x offset 10, z offset 200 of tile (1,1) sent to (2,1) on flat grass, WHEN it walks, THEN it arrives after 17 ticks (x first, then z) and never enters any tile outside `{(1,1), (2,1)}`. | A |
| 10 | GIVEN the same seed and the same commands run twice (across a save and load in the middle, and across 1x vs 3x frame batching with buildings placed mid-run), WHEN the state hashes are compared at every tick of a 1,000-tick run on a map with hills, a river and buildings, THEN they are equal at every tick (the movement records `dest`, `path`, `result` are part of the state and movement never reads the per-frame events buffer). | A |
| 11 | GIVEN the order of neighbour examination, the open-list order and the replace-only-if-strictly-lower rule, WHEN two equal-cost routes exist, THEN the route chosen is the one of Core Rule 4 on every machine (the example of criterion 2 is one such case). | A |
| 12 | GIVEN any map, WHEN a route is found, THEN its cost equals the lowest route cost found by an independent exhaustive search (Dijkstra) on at least 100 random small maps (fixed seeds), so the heuristic never loses optimality. | A |
| 13 | GIVEN a unit at the centre of a tile and a step into another, WHEN a tick runs, THEN the position changes by exactly `effective_speed(speed, cost)` units (capped at the distance to the centre), never a whole tile, and the leftover is discarded. | A |
| 14 | GIVEN a start tile that has become occupied, WHEN a move is applied, THEN the unit can still leave it. | A |
| 15 | GIVEN a game on the 128 × 128 map and 1,000 units, WHEN 100 route searches are run in one tick across the map, THEN the 99th-percentile search takes at most 5 ms on the reference hardware (provisional ceiling—exceeds Simulation Core AC 21's provisional 4 ms whole-tick ceiling, both to be reconciled by `/perf-profile`) and a search never expands more than 16,384 tiles. | R |
| 16 | GIVEN the `route_query` call, WHEN it runs, THEN it changes no state and draws no random number (the world hash before and after is equal). | A |
| 17 | GIVEN a villager of speed 27 and the movement step, WHEN one tick runs for a step up 3 cubes on grass, down 3 cubes on grass, up 3 cubes on snow, flat earth, down 3 cubes on earth and a unit with no next tile, THEN the position advances by 18, 31, 12, 30, 36 and 27 sub-tile units; GIVEN speed 200 at cost 50, THEN it advances 255 (clamped, never 256 or more); GIVEN speed 1 at cost 400, THEN it advances 1. (Closes Simulation Core AC 34.) | A |
| 18 | GIVEN a map with a river, its ford, hills and peaks, WHEN routes are planned and villagers are ordered across the ford and over hills for 2,000 ticks, THEN no planned path contains a non-walkable tile, after every tick `is_walkable(tile_of(position))` is true for every unit, and no unit moves 256 or more sub-tile units in one tick. (Closes Simulation Core AC 39 and Terrain, Biomes & Modifiers AC 22b.) | A |

Coverage: 1-3 cover walking, own-tile goals, `result` and slope speed, 2 and 11 cover the tie-break, 4 and 5 cover goals and ground cost, 6 covers command refusals, 7 covers step 0 blocked replanning and stop reasons, 8 covers no unit blocking, 9 covers off-centre starts, 10 covers determinism, saving and event-buffer independence, 12 covers optimality, 13-14 cover the movement step and the start tile, 15 covers cost, 16 covers purity, 17-18 close the Simulation Core (AC 34, AC 39) and Terrain (AC 22b) type-N handoffs.

## Open Questions

- **Diagonal steps and smoother routes.** Milestone 1 uses 4 neighbours only (angular routes). Diagonal moves or a smoothing pass would look better but change the cost model and the reachability proofs of World & Map Generation. Decide at the prototype (Owner: the design review of Voxel Rendering & Models and this document).
- **Heuristic tightness.** `MIN_COST_PCT` 50 is correct but below the lowest cost reachable on real data (75); a tighter heuristic would expand fewer tiles. Decide after profiling (criterion 15).
- **Search cost at scale.** One search per order is fine for 1,000 units that move rarely; many units sent to the same place (a village moving) or later transport lines may need a shared flow field or a per-tick search budget. Decide after profiling; not needed for Milestone 1.
- **Crowds on one tile.** Milestone 1 lets units share a tile (Core Rule 2) and does not spread them in the simulation. Voxel Rendering & Models (Edge Cases) currently says keeping stacked units apart is a Pathfinding & Movement matter; at its next revision it should reword that Edge Case to say "Milestone 1: units may overlap; a drawing offset is optional and deterministic from the unit id". Whether Construction may place a building on a tile where units stand is also open (Owners: Voxel Rendering & Models, Construction).
- **Group orders.** A group sent to one tile all stand on it; spreading them (a formation or the nearest free tiles) is Selection & Commands' decision.
- **Terrain that changes.** The map is immutable in Milestone 1; if terrain can change later, units standing on a tile that becomes non-walkable need a rule (Owner: Terrain, Biomes & Modifiers).
- **Order queues and patrols.** One order at a time in Milestone 1 (Owner: Selection & Commands).
- **Simulation Core open question closed here.** The final place of the "not walkable" rejection and of what happens for a walkable but unreachable target is Core Rule 10 (reasons `"not walkable"`, `"blocked"`, `"unreachable"` in that order); the Simulation Core Open Questions line should be updated at its next revision.
