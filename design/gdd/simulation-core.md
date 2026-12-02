# Simulation Core

> **Status**: Approved
> **Author**: project owner + Claude
> **Last Updated**: 2026-12-02 (sliced-search state, command latency and AC 26 amended; reviews APPROVED 2026-11-29 and 2026-11-30)
> **Last Verified**: 2026-11-29
> **Implements Pillar**: Direct control, then delegation; Physical logistics; Slow progression

## Summary

Simulation Core is the deterministic engine that advances the game world in fixed steps of 10 per second. It holds the whole game state and changes it only through timestamped commands, so a village keeps working when the player looks away and the same seed and commands always give the same game. It exists so that saving, automated tests, rival AI and, later, co-op can all rely on one trustworthy source of truth.

> **Quick reference** — Layer: `Foundation` · Priority: `MVP` · Key deps: `None`

## Overview

Simulation Core is the deterministic engine that advances the game world. It owns the whole game state (the map's occupants, villagers, buildings, goods, queued commands, the random-number generator and the tick counter), advances it in fixed steps of 10 ticks per second, and changes it only by applying timestamped commands taken from a queue. Every other system reads or changes the world through it. It knows nothing about scenes, nodes, rendering or input devices, so the same seed and the same commands always produce the same game. Its state can be serialised and hashed, which is what makes saving, loading, automated tests and, later, co-op possible. The player never uses it directly: what they feel is a village that keeps working when they look away, and rules that behave the same way every time.

## Player Fantasy

You are the unseen guiding hand of a small tribe, and you never see the Simulation Core: you feel what it guarantees. You give an order and the villager sets off at once, the same way every time. You look at another corner of the map, and when you come back the village has done exactly what its rules say, no more and no less. Because the same actions always give the same results, you can plan, and later hand the work to carts and belts, trusting them to behave. It serves the pillars "Direct control, then delegation" and "Physical logistics".

## Detailed Design

### Core Rules

1. **One state, one owner.** The Simulation Core owns the complete game state: seed, tick counter, random-number generator state, next entity id, factions (with their stocks), villagers, resource nodes, buildings, the command queue, the pending route-search records and the occupancy version (Pathfinding & Movement Core Rule 13). Other systems own the *logic* that changes their slice of that state; none keeps game state anywhere else. **The map is not state** (Core Rule 12): the terrain, biome and altitude tables and the per-tile arrays belong to World & Map Generation, are rebuilt from the seed and are neither saved nor hashed; the only map-derived state is the resource nodes, created once from `initial_nodes` when a game is created.
2. **Fixed time step.** One tick is 1/10 s of game time. At 1x the game runs 10 ticks per real second, at 2x 20 and at 3x 30; paused is 0. A tick has the same result at every speed. The game speed is a setting of Time Controls, not part of the simulation state.
3. **Tick order.** Each tick: (a) the tick counter increases; (b) every queued command whose tick is less than or equal to the current tick is applied, in the order issued; (c) the systems run in one fixed, declared order. The order for Milestone 1 is movement, jobs, gathering, construction, workplaces, population (the `jobs` slot is owned by Villager Jobs, Core Rule 2: it reconciles move results and runs the single time-sliced route-search service for blocked-path replans, command routes and queued automatic routes; adopted by ADR-0004); the movement slot moves each unit by its effective speed (Core Rule 13). This list is provisional: every gameplay GDD states its own slot in it (see Open Questions for the MVP systems not named yet), later systems are appended by design, and the list lives in one place.
4. **Commands are the only way in.** Anything from outside (the player, a rival AI, later another player) changes the world with a command: `{tick, faction, type, payload}`. A command that cannot be applied (the target is gone, the goods are missing) changes nothing and is rejected with a reason. Validation happens in two places with the same rules: (a) at submit time, a read-only **pre-check** query (Core Rule 9) returns the reason at once, even while paused, so the interface can tell the player why without waiting; (b) when the command is applied at its tick it is validated again, because the world may have changed, and a rejection is reported as a "command rejected" entry with its reason in the events of that tick (Core Rule 11). A command is also rejected, with the reason "not owner", when the villager or building it orders belongs to a different faction than the command's `faction` (resource nodes and other neutral targets have no owner); the pre-check gives the same reason. Submitting never changes state and never returns a result from a later tick.
5. **Orders while paused.** Commands are accepted while paused and queued with the current tick; they are applied on the first tick after the game resumes.
6. **Determinism rules.** The simulation uses integer arithmetic only (positions in sub-tile units, 256 per tile), no floating point in state, no real-time clock, no engine physics, no scene nodes, and no unordered iteration: entity collections stay in id order and ids only grow. All randomness comes from one seeded generator whose state is part of the game state. The same rules bind everything the simulation reads: map data and the terrain functions are integer-only and draw no random number from this generator (Core Rule 12).
7. **Serialisable and hashable.** The whole state is plain data. It can be written out and read back unchanged, and reduced to a hash; equal states give equal hashes. The hash is used for tests, save integrity and, later, co-op desync checks. A second, narrower **world hash** covers the same state *except* the tick counter and the command queue (it still covers the generator state). It exists so a test can show that a rejected command changed nothing: run two identical games, give one of them the command that will be rejected, step both to the same tick, and their world hashes must be equal (the systems run the same way in both, so only the command could make them differ). Comparing one game's hash before and after a tick would not work, because the systems change the world every tick; and the full hash always differs, because applying a command moves the tick counter and shortens the queue.
8. **Same road for every faction.** The player and every rival use the same command path; there is no privileged entry point.
9. **Read-only queries.** Other systems and the interface read the world through queries that never change state and never draw random numbers. This includes the tile queries of the map (World & Map Generation, Core Rule 12 here) and the pure terrain functions (Terrain, Biomes & Modifiers).
10. **Smooth drawing.** For each moving entity the state exposes its position at the previous tick and at the current tick, so rendering can interpolate between them at 60 fps. Rendering never writes to the simulation. `prev_pos` is **derived, not saved and not hashed**: the core copies `curr_pos` into it at the start of each tick's movement step, and after a load, a new game or an entity's creation `prev_pos = curr_pos`. So the first frame after a load shows no sliding, and the state hash and the save contain `curr_pos` only.
11. **Events of the frame.** The core keeps a read-only list of the notable events (a command applied or rejected, an entity created or removed, a building completed, a villager born). Each event carries the number of the tick it happened in. The list is a **per-frame buffer**: Time Controls clears it once, at the start of each frame (the core offers a `clear_events` call), then runs the ticks due; every tick appends its events, so after a frame that ran 3 ticks the list holds the events of all 3, in tick order. Stepping a tick never clears the list. After the frame, every consumer (audio, effects, notifications) reads the whole list once and does not clear it; a paused frame runs no ticks, so its list is empty. The list is not saved and is not part of the state hash. Consumers read it instead of polling the state.
12. **The map and the terrain data are not state.** The map is a pure function of the seed, the generation parameters and the generator version (World & Map Generation, Core Rules 1 and 12). When a game is created or loaded the core asks World & Map Generation to build it (`build_map(seed)`; one synchronous step, no ticks), then reads the tile queries `terrain_of`, `biome_of`, `band_of`, `is_walkable`, `is_buildable`, `in_bounds` and `height`, plus `start_tile` and `initial_nodes`, all read-only (Core Rule 9). The terrain, biome and altitude-band tables (Content Database, rules of Terrain, Biomes & Modifiers), the per-tile arrays and the map itself are **not part of the state, are not saved and are not in the state hash or the world hash**: they are a function of seed + content + generator version, immutable in Milestone 1. The **only map-derived state** is the resource nodes: the core creates one node entity per entry of `initial_nodes`, in list order (so ids grow in that order), once, when the game is created; after that they are ordinary state. The size of the map (`MAP_SIZE`, a parameter of World & Map Generation, 128 in Milestone 1) matters to the simulation only through the bounds of positions and tiles (Formulas). A tile query on a tile outside the map is a programming error, except `in_bounds` and `is_walkable`, which answer false. A move command whose target tile is outside the map or not walkable (`is_walkable` false: deep water, a peak) is rejected like any other invalid command (Core Rule 4: at submit time by the pre-check and again when applied) with the reason "not walkable" (provisional: Selection & Commands and Pathfinding & Movement own the command and the route).
13. **Movement and speed.** In its slot (Core Rule 3) the movement step moves each moving unit by `effective_speed(speed, cost)` sub-tile units per tick, where `speed` is the unit's speed in the Content Database (1 to 255) and `cost` is the step cost percentage from Terrain, Biomes & Modifiers: `move_cost_pct_from(terrain_of(B), height(B) − height(A))` for a unit in tile A heading for the next tile B of its path (the terrain of the tile being entered plus the slope), or **100** when the unit has no next tile (last tile of the path, or a target inside the tile it is in). The function clamps the result to 1 to 255, and since a tile is `SUB` = 256 sub-tile units, a unit never moves a whole tile in one tick and so never skips a tile; this matches the load validation of speed in the Content Database (0 and 256 or more are refused). Everything is integer arithmetic (Core Rule 6). The cost depends **only on the map and on the unit's path** (its current tile, by floor division of its position, and its next tile), never on a stored value, so the movement adds **no state and no hashed field**: a unit's speed in any tick is a pure function of its position, its path and the map (and so the same seed and the same commands give the same positions, also on a hilly map). The speed changes at the tick in which the position crosses into the next tile; the drawn motion still follows Core Rule 10, and `prev_pos` is copied from `curr_pos` at the start of the movement step exactly as before. A step into a non-walkable tile is never taken (Pathfinding & Movement never plans one); a path is the slice of state of Pathfinding & Movement, which decides how it is stored and hashed, not this GDD. The detailed movement slot (path following, arrival, blocking by occupancy) belongs to Pathfinding & Movement; this GDD states only the contract and its determinism consequences.

### States and Transitions

| State | Meaning | Enters from | Leaves to |
|---|---|---|---|
| No game | Nothing created yet | start | Created, Loaded |
| Created | State built from a seed at tick 0: the map is built from the seed first (Core Rule 12; if World & Map Generation refuses the seed, no game is created and the previous state is kept), then the player's faction, Chief's Hut, villagers and nodes (from `initial_nodes`). Transient: it never ticks | any state (No game, Running, Paused: "New game" mid-session replaces the current state) | Paused (always: a new game starts paused) |
| Loaded | State replaced by one read from a save, at its saved tick; the map is rebuilt from the saved seed and generator version (a save made with a different generator version is refused, see Edge Cases). Transient: it never ticks | any state (No game, Running, Paused) | Paused (always) |
| Paused | No ticks; commands still accepted and queued | Created, Loaded, Running | Running |
| Running | Time Controls call "step one tick" 10, 20 or 30 times per second | Paused | Paused |

Loading or creating a game while Running stops the ticks first; if a load is refused the previous state is kept and the game returns to Paused; if there was no previous state (No game) it stays No game (see Edge Cases).

### Interactions with Other Systems

| System | Direction | What flows | Owner of the interface |
|---|---|---|---|
| Content Database | in | Read-only data: costs, rates, building and era definitions | Content Database |
| World & Map Generation | in | The map is a function of the seed and the generator version, built when a game is created or loaded and not stored in the state: `build_map(seed)`, the tile queries (`terrain_of`, `biome_of`, `band_of`, `is_walkable`, `is_buildable`, `in_bounds`, `height`), `start_tile` and `initial_nodes`; the core reads it read-only and creates the nodes from `initial_nodes` (Core Rule 12) | World & Map Generation |
| Terrain, Biomes & Modifiers | in | Effective speed and walkability: the pure `move_cost_pct_from` and `effective_speed` for the movement step, and the walkable flags of terrain and altitude band (reached through World & Map Generation's `is_walkable`). Soft, read-only, one way; no state and no hashed field (Core Rule 13) | Terrain, Biomes & Modifiers (the numbers), Simulation Core (the step contract) |
| Time Controls | in | Calls "step one tick" and decides how many per frame; owns the game speed | Simulation Core (step), Time Controls (speed) |
| Selection & Commands | in | Submits commands | Simulation Core |
| Rival Village AI | in | Submits commands as its faction | Simulation Core |
| Save/Load | both | Reads the state out as plain data and puts one back in | Save/Load |
| Gameplay and Economy systems | in | Register as ordered systems that change their slice of state each tick | Simulation Core (order), each system (logic) |
| Voxel Rendering, HUD, Overlays, Audio | out | Read-only queries, previous/current positions for interpolation, and the events of the frame | Simulation Core |
| Co-op Networking (later) | both | The shared command stream; state hashes to detect desync | Co-op Networking |

> Implementation boundary: how the core is built in Godot (a plain class without nodes, an Autoload, and so on) becomes an ADR, not part of this GDD.

## Formulas

The **tile-to-sub-tile** formulas are defined as:

`tile_centre(tile) = tile × SUB + SUB / 2` and `tile_of(pos) = floor(pos / SUB)`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| tile | int | 0 to MAP_SIZE − 1 (0 to 127 in M1) | calculated | Tile coordinate on one axis |
| pos | int | 0 to MAP_SIZE × SUB − 1 (0 to 32,767 in M1) | calculated | Position on one axis, in sub-tile units |
| SUB | int | 256 | constant | Sub-tile units per tile (fixed by the design spec) |
| MAP_SIZE | int | 96 to 256, 128 in M1 | map parameter (a Tuning Knob of World & Map Generation, data; not yet registered) | Tiles along one side of the square map. The formulas are the same for every size; only the bounds change |

**Output Range:** `tile_centre` is 128 to 32,640 in M1 (MAP_SIZE 128; for another size it is 128 to MAP_SIZE × 256 − 128). `tile_of` must use floor division: a plain truncating integer division gives the wrong tile for negative values. Negative positions and positions of MAP_SIZE × SUB or more are never valid: they are programming errors, caught by assertions in test builds.
**Example:** tile 5 → centre 5 × 256 + 128 = 1,408; position 1,300 → tile floor(1300 / 256) = 5.

The **movement per tick** is not defined here; it is the pure function of Terrain, Biomes & Modifiers (Core Rule 12 there), restated so the contract is in one place:

`step = effective_speed(speed, cost) = clamp(speed × 100 // cost, 1, 255)` sub-tile units per tick, with `cost = move_cost_pct_from(terrain_of(B), height(B) − height(A))` for the step from tile A into tile B, or `cost = 100` when the unit has no next tile.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| speed | int | 1 to 255 | data file (Content Database, villager speed) | Base speed in sub-tile units per tick |
| cost | int | 50 to 400 (lowest reachable with the M1 data: 75) | calculated (Terrain, Biomes & Modifiers) | Step cost in percent: 100 is no change, 145 is 45 % slower |
| step | int | 1 to 255 | calculated | Sub-tile units moved in one tick |

**Output Range:** 1 to 255, so always less than SUB (256): a unit never skips a tile. Integers only, floor division. **Example (speed 27, the Terrain GDD's cases):** up 3 cubes on grass gives 18, down 3 cubes on grass 31, up 3 cubes on snow 12, a flat step on earth `2700 // 90 = 30`, down 3 cubes on earth (cost 75) 36, no next tile (cost 100) 27; speed 200 at cost 50 gives 255 (clamped) and speed 1 at cost 400 gives 1.

The **game time** formula is defined as:

`game_seconds = tick / TICK_HZ`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| tick | int | 0 upward | calculated | Ticks since the game started |
| TICK_HZ | int | 10 | constant | Simulation ticks per second at 1x (fixed by the design spec) |

**Output Range:** 0 upward; 36,000 ticks = 1 hour of game time. Real time depends on the speed: at 3x one game hour takes 20 real minutes.
**Example:** tick 1,250 → 125 s of game time.

The **random generator** (mulberry32, all arithmetic modulo 2^32) is defined as:

`state ← (state + 0x6D2B79F5) mod 2^32`
`t ← imul(state xor (state >> 15), state or 1)`
`t ← t xor ((t + imul(t xor (t >> 7), t or 61)) mod 2^32)`
`output ← t xor (t >> 14)` (32-bit unsigned)
`next_int(max) = (output × max) >> 32`

The starting state is `(seed xor 0x9E3779B9) mod 2^32`. `imul` is the low 32 bits of the product.

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| seed | int | 0 to 2^32 − 1 | data file (new game) / save file | The game's seed |
| state | int | 0 to 2^32 − 1 | calculated | Generator state, kept in the game state |
| output | int | 0 to 2^32 − 1 | calculated | One 32-bit random value |
| max | int | 1 to 2^31 − 1 | calculated | Exclusive upper bound for `next_int` |

**Output Range:** `next_int(max)` is 0 to max − 1, integer only (no floating point in state). Every step must be masked to 32 bits, because GDScript integers are 64-bit. A call with `max ≤ 0` is a programming error caught by a test, not a gameplay case. The Godot generator reproduces the web prototype's sequence exactly (decided by the project owner).
**Example (seed 1):** starting state 2,654,435,768. First call: state 191,034,285, output 814,657,751, `next_int(6)` = 1. Second: output 1,364,887,502, `next_int(6)` = 1. Third: output 3,363,306,467, `next_int(6)` = 4. These values are a parity test against the web prototype.

The **render interpolation** formula is defined as:

`drawn_pos = prev_pos + (curr_pos − prev_pos) × alpha`

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| prev_pos | int | valid position | calculated | Entity position at the previous tick |
| curr_pos | int | valid position | calculated | Entity position at the current tick |
| alpha | float | 0 to < 1 | calculated | Fraction of the current tick already elapsed (computed by Time Controls from its tick accumulator; rendering only reads it) |

**Output Range:** between prev_pos and curr_pos. Floating point is allowed here because it only draws and never writes to the state. While paused, alpha stays frozen. A new or teleported entity has `prev_pos = curr_pos` so it does not slide across the map.
**Example:** prev 1,408, curr 1,536, alpha 0.25 → 1,440.

> Not defined here: the hash algorithm (an ADR will choose it; it needs at least 64 bits) and the per-frame tick accumulator (owned by Time Controls).

## Edge Cases

- **If two commands carry the same tick**: they are applied in the order they were queued. The queue is ordered by tick, then by arrival.
- **If a command is stamped with a tick that has already passed**: it is applied on the next tick, never dropped or back-dated. In single-player this never happens, because commands are stamped with the current tick. Co-op will decide its own lateness rule.
- **If a command targets an entity that no longer exists**: it is rejected, nothing changes in the world (the world hash is unchanged), and a "command rejected" event with the reason "target gone" is added to that tick's events. The pre-check gives the same reason at submit time.
- **If a command needs more goods than the faction holds**: it is rejected whole with the reason "not enough [good]" (event and pre-check, as above); it is never applied partly and the world hash is unchanged.
- **If the computer is too slow to run the ticks due in one frame**: Time Controls caps the ticks per frame. The game then runs slower than real time. Ticks are never skipped or merged, so results never change, and the events of every tick run in that frame are kept (Core Rule 11).
- **If the game is paused**: zero ticks run, the queue keeps accepting commands, and nothing in the world moves.
- **If the speed changes**: it takes effect from the next frame; there are no partial ticks.
- **If two systems draw random numbers in the same tick**: they draw in the declared system order, so the sequence is the same every run. Adding or reordering a system changes every later random result, which makes old saves load correctly but continue differently.
- **If an entity is created during a tick**: it gets the next id, is placed in id order, has `prev_pos = curr_pos`, and is first updated on the next tick, so the result does not depend on which system created it.
- **If an entity is removed during a tick**: it is removed at the end of that tick, after all systems have run. Ids are never reused. Removing a resource node or a building changes occupancy, so the removal calls `bump_occupancy_version()` once per removed node or building (ADR-0003 Decision 7), because a pending route search restarts when `occupancy_version` changes (Pathfinding & Movement Core Rule 13).
- **If a save has an unknown or newer version**: the load is refused with a clear message and the current game is kept; the core never guesses.
- **If a loaded state is invalid** (ids out of order, a negative position or stock, a stored hash that does not match): the load is refused and the current game is kept.
- **If any load is refused** (unknown version, invalid state, hash mismatch, changed map generator): the previous state is kept, a clear message is shown, and the game is **Paused** at the previous state's tick, even if it was Running when the load started. If there was no previous state (the state was No game), it stays No game and no tick can run.
- **If a command orders a villager or building of another faction**: it is rejected with the reason "not owner", nothing changes in the world (the world hash is unchanged) and the pre-check gives the same reason.
- **If the map generator changed since a save was made** (a different generator version, which also covers a change of the terrain, biome or band data): the save cannot be restored, because the map is rebuilt from the seed and the nodes in the save would no longer match the terrain, so the load is refused (World & Map Generation, Core Rule 12). World & Map Generation provides the generator version and the rule; Save/Load stores the version and decides the check (this GDD invents no Save/Load rule).
- **If World & Map Generation refuses a seed when a game is created** (an invalid parameter or an unmet minimum): no game is created, a message names the reason, and the previous state is kept and Paused, or the state stays No game, exactly as for a refused load.
- **If a move command targets a tile outside the map or a non-walkable tile** (deep water, a peak): it is rejected with the reason "not walkable", nothing changes in the world (the world hash is unchanged) and the pre-check gives the same reason (Core Rule 12). What happens when the target is walkable but no route exists belongs to Pathfinding & Movement.
- **If a unit has no next tile** (last tile of its path, or its target is inside its own tile): its step uses cost 100, so its speed is the plain Content Database speed; it covers at most half a tile and needs no memory of the previous step (Core Rule 13).
- **If the ground under a unit is steep or slow**: the unit just moves fewer sub-tile units per tick (never 0: the minimum is 1), so it always arrives and never skips a tile (Core Rule 13).
- **If a faction has no villagers**: the simulation keeps ticking; whether that ends the game is a decision for another system.
- **If the tick counter or an id grows very large**: nothing to handle, since both are 64-bit and 2^63 ticks is far beyond any play session.

## Dependencies

**Upstream (the core needs them)**

| System | Type | Interface |
|---|---|---|
| None | n/a | The core itself (state, tick, commands, random generator) depends on no other system. |
| World & Map Generation | Soft, one-way (read-only) | The map, rebuilt from the seed and the generator version when a game is created or loaded: start tile and initial nodes to build the first state, and the tile queries (walkability, terrain, height) while commands are validated and units move. The core never writes to it and never stores it (Core Rule 12). |
| Terrain, Biomes & Modifiers | Soft, one-way (read-only) | The pure functions `move_cost_pct_from` and `effective_speed` for the movement step, and the walkable flags behind `is_walkable` (Core Rule 13). No state, no hashed field. |
| Content Database | Soft, one-way (read-only) | Read-only data: starting stock when creating a game, and costs and rates when commands are validated and the registered systems run, all through the same queries. The core never writes to it. |

**Downstream (they need the core)**

| System | Type | Interface |
|---|---|---|
| Time Controls | Hard | Calls "step one tick"; owns the game speed. |
| Selection & Commands | Hard | Submits commands. |
| Rival Village AI | Hard | Submits commands as its faction. |
| Save/Load | Hard | Reads the state out as plain data and puts one back in. |
| Resources & Goods | Hard | Its stocks, loads and node amounts live in the state container and it adds to the events; it uses no random numbers and holds no state of its own (its Core Rules; it has no slot in the tick order). |
| Pathfinding & Movement | Hard | Owns the movement slot (Core Rule 13): uses the tick, the state container and, if it needs one, the seeded generator; reads the map (`is_walkable`, `terrain_of`, `height`) and the terrain functions, and stores units' paths as its slice of state. |
| World & Map Generation | Soft | Follows the core's conventions (tile grid, sub-tile units, floor division, no floating point in state) and needs only the shared seed; it builds the map with its own `hash32` and takes no number from the core's generator (its Core Rules 1 and 2). It is also a soft upstream dependency (see above); the two directions form no cycle because the core only reads the map and the map only follows conventions: it reads nothing of the core's state. |
| Terrain, Biomes & Modifiers | Soft | Follows the core's integer-only rules (Core Rules 6 and 9); its pure functions take ids and numbers and read no state. Also a soft upstream dependency (see above); no cycle, for the same reason. |
| Villager Jobs, Gathering & Carrying, Construction, Storage, Housing & Population, Workplaces, Era Progression, Production, Transport, Combat, Trade | Hard (through the ordered system list) | Register as ordered systems that change their slice of state. |
| Voxel Rendering, HUD, Overlays | Soft | Read-only queries and previous/current positions. |
| Co-op Networking | Hard | Shared command stream and state hashes. |

Resolved inconsistency: the systems index (row 1) says the core depends on nothing, while a game is built from a seed, a map and content data and units move by terrain. The core proper (state, tick, commands, random generator) depends on nothing. Creating or loading a game, validating a move and the movement step read the map, the terrain functions and the content data in one direction, so there is no cycle with World & Map Generation or Terrain, Biomes & Modifiers (which follow the core's conventions and read none of its state). The index row is left as it is; the Terrain GDD lists the core as a Soft dependency, and this GDD lists Terrain as Soft too.

## Tuning Knobs

The core is deliberately almost knob-free: gameplay numbers (costs, rates, eras) live in the Content Database.

| Knob | Default | Safe range | Affects | Owner |
|---|---|---|---|---|
| Tick cost ceiling (p99, AC 21) | 4 ms | 2 to 6 ms | How much of a 60 fps frame stays free (about 12 ms at 4 ms); above 6 ms a 3x game risks dropping frames | Simulation Core (provisional, revisit with `/perf-profile`) |
| Developer overlay hash refresh | 1 s | 1 to 10 s | Debug-only cost of computing the state hash | Simulation Core |
| Maximum ticks per frame | not set here | set by Time Controls | How far a slow PC falls behind real time before the game runs slower than real time | Time Controls |

**Fixed on purpose, not knobs:** `TICK_HZ` (10) and `SUB` (256). Changing them breaks saves and the parity with the web prototype.

**Not a knob of the core:** `MAP_SIZE` is a map parameter owned by World & Map Generation (Tuning Knobs there: default 128, safe range 96 to 256; Milestone 1 fixes 128). The simulation state does not depend on it except through the array and position bounds (Formulas): no rule of the core changes with the size, and positions stay far below the 64-bit integer limit (256 × 256 = 65,536 sub-tile units at most per axis). A different size gives a different map for the same seed, so it counts as a change of the map a seed gives (World & Map Generation, Core Rule 12). Speed per ground, altitude and slope is data owned by Terrain, Biomes & Modifiers and the Content Database, not a knob here.

## Visual/Audio Requirements

The core produces no pictures or sound of its own. It must let other systems react to events without polling the whole state: it keeps a read-only **list of the notable events of the frame** (a command applied or rejected, an entity created or removed, a building completed, a villager born), as defined in Core Rule 11: it holds the events of every tick run in that frame, is not saved and is not part of the state hash. Rendering, audio and notifications read it once per frame. No art bible principle applies directly; Principle 1 (one grain) is unaffected because the core knows nothing about cubes.

## Game Feel

The core sets the latency floor of the game's responsiveness: a command given while the game is running is applied on the next tick, so the wait is at most 1 tick: 100 ms at 1x, about 33 ms at 3x. The reaction shows one tick later: a route that finishes in the first slice of the search service is set in the `jobs` slot of the command's tick and the first step is taken in the next tick (Pathfinding & Movement Core Rule 13), so the drawn motion between the previous and the current position (Core Rule 10) follows the new order from the second tick (at most 2 ticks: 200 ms at 1x, about 67 ms at 3x), plus at most one 60 fps frame (about 17 ms); a longer search keeps the villager standing for the extra ticks (provisional).

Interpolation also means the drawing lags the simulation by one tick of movement: a villager is drawn blending from where it was one tick ago towards where it is now. This does not delay the start of a reaction, but any system that turns a screen position into a world position (such as mouse picking) must allow for it; those systems specify how in their own GDDs.

Motion must look smooth at 60 fps despite the 10 Hz simulation, through the interpolation rule (Core Rule 10): no visible stepping.

## UI Requirements

None: the core has no screen of its own. HUD and overlays read its state through queries. In debug builds only, a small developer overlay shows the tick number, the state hash and the number of queued commands. The state hash is computed on demand (tests, saves, desync checks), never as part of every tick; the overlay refreshes it at most once per second. It is a development tool, not a player-facing screen, so it needs no UX spec.

## Cross-References

- Every downstream GDD (see Dependencies) must list Simulation Core as an upstream dependency when it is written. Checked in this revision: Content Database, Resources & Goods, World & Map Generation, Terrain, Biomes & Modifiers and Voxel Rendering & Models list it; the others do not exist yet, so those links stay one-directional until then.
- `design/gdd/systems-index.md`: Simulation Core is system 1, Foundation layer, design order 1.
- `design/gdd/terrain-biomes-modifiers.md`: owns `move_cost_pct_from`, `effective_speed` and the walkable flags (Core Rules 4, 10 to 12 and 16, Interactions, AC 7, 8 and 24); Core Rule 13 here states the contract.
- `design/gdd/world-map-generation.md`: owns the map and the tile queries (Core Rules 1, 12, 15 and 16, Interactions); Core Rule 12 here states how the core uses them.
- `docs/superpowers/specs/2026-11-28-voxelonia-game-design.md`: "Technical shape" is the source of the tick rate, sub-tile units and determinism rules.
- Web prototype reference: `src/sim/` (`step.ts`, `rng.ts`, `types.ts`, `state.ts`).

## Acceptance Criteria

Type: **A** = automated test (gdUnit4), **R** = review or profiling, **N** = provisional: written now, but it can only run once Pathfinding & Movement exists (it needs the movement step); until then it is a requirement on that GDD, which takes the criterion over when it is written.

| # | GIVEN / WHEN / THEN | Type |
|---|---|---|
| 1 | GIVEN a new game from seed S, WHEN the state is written out, THEN it holds seed, tick, generator state, next id, factions, villagers (current positions only, no previous positions), nodes, buildings, queue, the pending route-search records and the occupancy version, and reading it back gives an equal state. | A |
| 2 | GIVEN seed S and a fixed command list, WHEN 100 ticks run in one batch, one by one, or as 10 batches of 10, THEN the final state hash is identical (same result at every speed). | A |
| 3 | GIVEN a command due at tick 5 that moves a villager, WHEN tick 5 runs, THEN the command is applied before any system runs, and the systems run in the order of the declared list (Core Rule 3), shown by each registered test system recording its name when it runs. | A |
| 4 | GIVEN two identical games A and B from the same seed, a faction with 0 wood in both, and only B holding a build command needing 10 wood due at the next tick, WHEN both run that one tick, THEN their world hashes (state without tick counter and queue) are equal, B's events hold a "command rejected" entry with the reason "not enough wood" and A's events hold none. | A |
| 5 | GIVEN a paused game at tick 20, WHEN a command is queued and then one tick runs, THEN the tick counter was 20 until that tick and the command is applied on tick 21, not before. | A |
| 6 | GIVEN two games with the same seed and command list, WHEN both run 1,000 ticks, THEN their state hashes are equal at every 100th tick. | A |
| 7 | GIVEN any state, WHEN it is written out and read back, THEN it is equal and has the same hash; GIVEN a base state and variants that each differ from it in exactly one field (tick, generator state, one villager position, one stock, one queued command), THEN every variant's hash differs from the base and from every other variant. | A |
| 8 | GIVEN a player faction and a rival faction, WHEN each submits the same valid command, THEN both go through the same path and have the same effect on their own faction. | A |
| 9 | GIVEN a state, WHEN 1,000 read-only queries run, THEN the state hash and the generator state are unchanged. | A |
| 10 | GIVEN a villager moving from position 1,408 to 1,536 in one tick, WHEN the state is read, THEN previous position is 1,408 and current position is 1,536. | A |
| 11 | GIVEN the tile formulas, WHEN tile 0, tile 127, position 255 and position 256 are converted, THEN the results are centre 128, centre 32,640, tile 0 and tile 1; WHEN a negative position, position 32,768 (MAP_SIZE × SUB in M1) or a tile outside 0 to 127 is converted in a test build, THEN each reports a programming error (assertion) instead of returning a value. | A |
| 12 | GIVEN the time formula, WHEN tick 0 and tick 36,000 are converted, THEN the results are 0 s and 3,600 s. | A |
| 13 | GIVEN seed 1, WHEN `next_int(6)` is called three times, THEN the results are 1, 1, 4, the raw outputs are 814,657,751, 1,364,887,502 and 3,363,306,467, and the state after the first call is 191,034,285. `next_int(1)` always returns 0; GIVEN seeds 1, 2^31 and 2^32 − 1, WHEN each generates its first 1,000 raw outputs, THEN they equal the outputs the web prototype's `rng.ts` gives for the same seeds (stored as a fixture file generated from the prototype), which exercises the 32-bit masking in GDScript's 64-bit integers. | A |
| 14 | GIVEN previous 1,408 and current 1,536, WHEN alpha is 0, 0.25 and 0.999, THEN the drawn position is 1,408, 1,440 and below 1,536; a new entity is drawn at its current position at any alpha. | A |
| 15 | GIVEN two commands with the same tick that change the same villager, WHEN the tick runs, THEN they are applied in queue order and the second one wins. | A |
| 16 | GIVEN a Running game and a save with an unknown version, WHEN it is loaded, THEN the load is refused with a message, the current game's hash is unchanged and the game is Paused; GIVEN no game exists and a save with an unknown version, WHEN it is loaded, THEN the load is refused with a message and the state is still No game. | A |
| 17 | GIVEN a state whose ids are out of order, WHEN it is loaded, THEN the load is refused, the current game is kept and the game is Paused. | A |
| 18 | GIVEN an entity created during tick 10, WHEN tick 10 finishes, THEN it has not been updated; its first update is on tick 11. | A |
| 19 | GIVEN Time Controls driven by a fake clock (no real time), WHEN one second passes at 3x as 60 frames of 1/60 s, THEN exactly 30 ticks ran and the state hash equals that of a 1x game run for the same 30 ticks. This criterion moves to the Time Controls GDD when it is written. | A |
| 20 | GIVEN a game saved at tick 500 and loaded, WHEN 100 more ticks run, THEN its hash equals that of an uninterrupted game at tick 600 (the hash covers current positions only, so the missing previous positions do not matter). | A |
| 21 | GIVEN a game with the Milestone 1 content, and 1,000 villagers, WHEN 1,000 ticks are timed headless, THEN the 99th-percentile cost of one tick is at most 4 ms (provisional ceiling, so that a 3x game keeps about 12 ms of each 60 fps frame free, checked on the Recommended tier of ADR-0017 Hardware Tiers; the owner laptop is only a stress check below Minimum) and the mean and p99 are written to the profiling report; the ceiling is revisited with `/perf-profile` once real numbers exist. | R |
| 22 | GIVEN no game exists, WHEN a new game is created, THEN it is Paused at tick 0 and no tick runs until Time Controls steps one; GIVEN a Running game, WHEN a save is loaded, THEN the game is Paused at the saved tick. | A |
| 23 | GIVEN a cleared events buffer and one tick in which a command is applied, a command is rejected and an entity is created, WHEN that tick ends, THEN the events list holds exactly those three entries, each carrying that tick's number; WHEN the buffer is cleared and the next tick runs with none of them, THEN the list is empty; reading the list leaves the state hash unchanged and the written-out state contains no events. | A |
| 24 | GIVEN an entity removed during tick 10, WHEN tick 10 runs, THEN it is still present while the systems run and gone when the tick ends; WHEN a new entity is created later, THEN its id is greater than every earlier id, including the removed one. | A |
| 25 | GIVEN three saves, one with a negative position, one with a negative stock and one whose stored hash (kept in the save file's container next to the version and the state, owned by Save/Load; the core only computes the hash of the state) does not match, WHEN each is loaded, THEN each load is refused, the current game's hash is unchanged and the game is Paused. | A |
| 26 | GIVEN a Running game at 1x with an idle villager and a free search pool, WHEN a move command whose route needs at most 400 expansions is submitted right after tick T, THEN it is applied in tick T+1, its path is set in the `jobs` slot of tick T+1 (first slice of the search service), and in tick T+2 the villager's current position differs from its previous position; a route needing more expansions keeps the villager standing for the extra ticks (Pathfinding & Movement AC 20). | A |
| 27 | GIVEN a Running or Paused game at tick 300, WHEN a new game is created, THEN the game is Paused at tick 0 with the new seed's state and the old state is gone. | A |
| 28 | GIVEN a command whose target villager has been removed, WHEN its tick runs in one game and an identical game without that command runs the same tick, THEN the two world hashes are equal and a "command rejected" event with the reason "target gone" is in the first game's events for that tick. | A |
| 29 | GIVEN a command that needs 10 wood and a faction with 0 wood, WHEN the pre-check runs (also while paused), THEN it returns "not enough wood" and the state hash and generator state are unchanged. | A |
| 30 | GIVEN a game saved at tick 500, WHEN it is loaded, THEN for every moving entity previous position = current position, and drawing at any alpha gives the current position. | A |
| 31 | GIVEN `next_int(0)` or `next_int(-1)`, WHEN called in a test build, THEN it reports a programming error (assertion) instead of returning a value. | A |
| 32 | GIVEN three ticks run in one frame (buffer cleared at the frame start), with a command rejected in the first, an entity created in the second and a command applied in the third, WHEN the frame ends, THEN the events list holds all three entries in tick order, each with its own tick number, and reading it twice gives the same list; WHEN the next frame starts, the buffer is cleared and no tick runs (paused), THEN the list is empty. | A |
| 33 | GIVEN a player faction and a rival faction each owning a villager, WHEN the rival submits a move command for the player's villager and its tick runs (and the pre-check is run for the same command), THEN the command is rejected with the reason "not owner", and the world hash equals that of an identical game without the command; a command on a resource node with no owner is not rejected for ownership. | A |
| 34 | GIVEN a villager of speed 27 and the movement step, WHEN one tick runs for a step up 3 cubes on grass, down 3 cubes on grass, up 3 cubes on snow, a flat step on earth, down 3 cubes on earth and a unit with no next tile, THEN the position advances by 18, 31, 12, 30, 36 and 27 sub-tile units (Terrain, Biomes & Modifiers AC 7 and 24); GIVEN speed 200 at cost 50, THEN it advances 255 (clamped) and never 256 or more, so no tile is skipped, and speed 1 at cost 400 advances 1. | N |
| 35 | GIVEN a game from seed S, WHEN the state is written out and hashed, THEN it contains no terrain, biome, band, height or other per-tile map array (only the fields of AC 1, including the pending route-search records and the occupancy version, with the nodes created from `initial_nodes`); GIVEN the same state paired with the map of a different seed (the map object swapped, no state field touched), THEN the state hash and the world hash are unchanged; and no event or written-out field holds a speed or a step cost. | A |
| 36 | GIVEN a seed whose map has slopes on the route (a fixture seed with a height difference of at least 1 between neighbouring tiles of the path, fixed when the test is written) and the same move commands, WHEN two games run 1,000 ticks, one in a single batch and one tick by tick, THEN the positions of all units and the state hashes are equal at every 100th tick. | N |
| 37 | GIVEN a game on a hilly seed saved at tick 500 and loaded (the map rebuilt from the saved seed and generator version), WHEN the loaded game is hashed, THEN its state hash equals the hash taken before the save; the rebuilt map answers `terrain_of`, `band_of`, `height` and `is_walkable` as the first map did for every tile (compared as a hash of the map arrays, computed outside the state); and after 100 more ticks its hash equals that of an uninterrupted game at tick 600. | A |
| 38 | GIVEN a map with deep water, a peak tile and the map edge, WHEN a move command targets a deep-water tile, a peak tile and a tile outside the map, and its tick runs (and the pre-check is run for the same command), THEN each is rejected with the reason "not walkable" and the world hash equals that of an identical game without the command; a move to a walkable tile is not rejected for this reason. | A |
| 39 | GIVEN a map with a river, its ford and peaks, WHEN villagers are ordered across the ford and over hills for 2,000 ticks, THEN after every tick the tile of every unit (floor of its position) is walkable (`is_walkable`), and no unit moves 256 or more sub-tile units in one tick. | N |
| 40 | GIVEN a save made with generator version V and a build whose generator version is not V, WHEN it is loaded, THEN the load is refused with a message, the current game's hash is unchanged and the game is Paused (or still No game if there was none). The check itself is Save/Load's (provisional until its GDD decides; World & Map Generation, Core Rule 12). | A |
| 41 | GIVEN a game with `occupancy_version` v, WHEN a resource node or a building is removed at the end of a tick, THEN `occupancy_version` is v + 1 for each such removal (v + 2 for two) and is part of the state hash; WHEN a tick removes nothing that changes occupancy, THEN it is unchanged. | A |

Coverage: criteria 1-10 cover core rules 1-10 and 23 and 32 cover rule 11, 11-14 cover the four formulas, 15-18 and 24-25 cover edge cases that could ship broken, 19-20 check interaction with Time Controls and Save/Load, 22 and 27 cover States and Transitions, 26 covers the Game Feel latency, 28-29 and 33 cover command rejection (Core Rule 4), 30 covers the derived previous position (Core Rule 10) and 31 the `max` precondition of the generator. 34 and 36 cover Core Rule 13 (movement by effective speed and its determinism), 35 and 37 cover Core Rule 12 (the map and terrain data are not state), 38 covers the move-command rejection of Core Rule 12 and 39 the guarantee of Core Rule 13 that movement never enters a non-walkable tile; 40 covers the generator-version edge case. Criteria 34, 36 and 39 are type N until Pathfinding & Movement exists. "No other system keeps game state outside the core" is not testable on its own; it is checked in `/architecture-review`.


## Open Questions

- Where do Villager Jobs, Storage & Stockpiles, Era Progression and Resources & Goods run in the tick order? The Milestone 1 list names six slots (ADR-0004), while the systems index has more MVP systems; Villager Jobs owns the `jobs` slot, Storage & Stockpiles, Era Progression and Resources & Goods have no slot of their own (Resources & Goods runs through its callers, Storage through deposit checks, Era Progression through commands). Each GDD must state its slot. (Owner: each of those GDDs.)
- Is there a limit on how many commands can be queued while paused? Without one, a stuck key could queue thousands of orders. (Owner: Selection & Commands GDD.)
- When a desync is detected in co-op, what happens? (Decided with the Co-op Networking GDD.)
- Which hash algorithm is used for the state hash (at least 64 bits)? (To be decided in an ADR.)
- How is the core built in Godot: a plain class without nodes, an Autoload, or another shape? (To be decided in an ADR.)
- Where is the "not walkable" rejection (Core Rule 12) finally specified, and what happens when the target is walkable but unreachable? (Owner: Selection & Commands and Pathfinding & Movement GDDs; the reason text is provisional.)
- Does a load check that every unit stands on a walkable tile, and where is the generator version stored and compared? (Owner: Save/Load GDD; Edge Cases and AC 40 are provisional until then.)
- Is `MAP_SIZE` stored in the save, or is a size change part of the generator version? (Owner: World & Map Generation and Save/Load; the core only needs the bounds.)
- Still open from the review log (not touched by this revision): Core Rule 4 "submitting never changes state" versus the command queue being state; "in the order issued" (Core Rule 3) versus "ordered by tick, then by arrival" (Edge Cases); AC 19 fake-clock step exactness; AC 21 reference hardware; the undefined "teleported entity" in the interpolation formula; the events buffer on new game and load; precedence among rejection reasons ("not owner", "target gone", "not enough [good]", "not walkable") and unknown faction, type or payload; which component runs which load check (container version and hash: Save/Load; state validity: core); the events of Resources & Goods (*goods deposited*, *goods spent*, *node depleted*) not yet in Core Rule 11's list; `MAP_SIZE` not yet in `entities.yaml`; the prototype's `tick + 1` stamp versus "current tick". (Owner: the next Simulation Core revision.)
