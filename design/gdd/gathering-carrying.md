# Gathering & Carrying

> **Status**: Approved
> **Author**: user + Claude (autonomous mode)
> **Last Updated**: 2026-12-01
> **Last Verified**: 2026-12-01
> **Implements Pillar**: Pillar 2 (physical logistics: goods are gathered by a villager, carried on its back and put down at a store), Pillar 1 (by hand first: one order starts a loop that goes on by itself), Pillar 3 (slow progression: gathering is steady and visible work)

## Summary

Gathering & Carrying is the first working loop of the game and the owner of the job kind `gather`. A villager given a node walks next to it, works for a few ticks per unit, takes the unit into its hands one at a time, and when its load is full carries it to the nearest built store of its faction, puts it down, and walks back for more. When the node is used up, it looks for the nearest node of the same resource nearby; if there is none, it delivers any load it still carries and stops, and the player is told. The time per unit comes from the Content Database and the land (Terrain, Biomes & Modifiers), the goods move only through the three operations of Resources & Goods, and the walking, the job record and the idle rules belong to Pathfinding & Movement and Villager Jobs.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Villager Jobs, Resources & Goods, World & Map Generation, Terrain, Biomes & Modifiers, Content Database`

## Overview

The village's economy starts with hands. A `gather` order (Selection & Commands) names a resource node: a fir, a rock or a berry bush, each holding a finite number of units of wood, stone or food. The villager walks to a tile next to the node, then works: every `gather_ticks_per_unit` ticks (8 in the data, longer on high ground) one unit leaves the node and enters its load. A villager carries one kind at a time and up to `carry_capacity` units (5), so after five units it walks to the nearest built store (the Chief's Hut or a Stockpile in Milestone 1), puts down what fits under Storage & Stockpiles Core Rules 4–7, and returns to the same node. The loop runs by itself, as the delegation pillar asks, until the node is empty, the villager is given another order, or nothing is left to do.

This system owns the **loop and its phases** (go to the node, work, go to a store, put down, and finishing a last load), the choice of the next node when one runs out (the retarget radius), the choice of the store, and the gathering time. It does not own the goods (Resources & Goods: it calls `take_unit` and `deposit` and nothing else moves goods), the route-finding (Pathfinding & Movement), the job record, the idle rules and the route queue (Villager Jobs), the definition of a store (Storage & Stockpiles), or the node placement (World & Map Generation).

## Player Fantasy

You point a villager at a tree and a small, honest piece of work begins: it swings, a log comes loose, five logs pile up on its back, it trudges home, the counter at the top ticks up, and it turns and goes back to the same tree without being told. When the tree is gone it finds the next one, and when there are no more it brings home what it has, stops and waits for you. The village feels like it is being fed by the people in it.

## Detailed Design

### Core Rules

1. **The kind `gather`, its fields and its phases.** `gather` is a job kind of Villager Jobs (Table of kinds there) owned here. Its job record uses `target` (the resource node in phases 0 to 3, or the chosen built store building in phase 4), `goal = none`, `timer` (the ticks left for the unit being gathered), `resource` (a resource id from the Content Database, or `none` when unused — matching the `none` convention of `target` and `goal`; **adopted in Villager Jobs Core Rule 1** and Save/Load Core Rule 7 — set by this system right after `set_job` to the node's resource id and reset to `none` by `set_job` and `end_job`, so retargeting by the same resource works after the node is removed), and five phases:
   - **0 `to_node`**: walking to, or waiting for a route to, a tile next to the node;
   - **1 `working`**: the work phase: the villager is next to the node and gathers (Villager Jobs reads it for the `working` activity);
   - **2 `to_store`**: carrying a load to a store, or waiting for the route;
   - **3 `putting_down`**: a transient phase: the villager is next to a store and the deposit happens in the same tick (it is never present at a frame boundary; a saved `gather` job with `phase = 3` is invalid and refused by the Save/Load validation adopted in Villager Jobs Core Rule 1 and Save/Load Core Rule 7);
   - **4 `finishing`**: delivering a carried load to a store (`target` is that store building) after the node was gone and no replacement node was in range; after a `full` deposit the job ends with `target gone` with no new search; `partial` or `refused` ends with `no store`, retaining the remainder.

   The loop runs in the **gathering slot** of the tick, for every villager whose job kind is `gather`, in ascending id order, in the tick order `movement`, `jobs`, `gathering` (Simulation Core, Core Rule 3, with Villager Jobs' proposed `jobs` slot). Within a single gathering-slot call, **phase transitions run immediately in the same call until a phase must wait** (entering phase 1 sets `timer` and waits for the next tick; walking or waiting for a queued route waits; `end_job` leaves `gather`).

   **Clearing stale routes on transition:** whenever this owner changes `target` or `phase` in a way that needs a different route (a retarget or switch to phase 4 in Core Rule 9, `1 → 2` in Core Rule 5, `2 → 0` on empty load in Core Rule 7, `2 → 3 → 0` in Core Rule 10, or switching to a remaining store in phase 4(c)), it **first** clears the villager's movement route (`path` empty, `dest = none`, `result = none`) and any pending queued request (`route_goal = none`, `requested_at = none`), and **then** runs the new phase. Where a transition immediately queues a new route, Villager Jobs' `queue_route` clears any active movement route (`path`, `dest`, `result`) and replaces `route_goal` and `requested_at` (Villager Jobs, Core Rule 9); where no new route is queued (for example entering phase 1 already next to the node, or depositing immediately next to a store), or before running the new phase's empty-route checks, this owner clears those same five fields explicitly so the new phase never sees a stale route or pending queue request from the previous target or phase.

2. **Starting a gather order.** Selection & Commands submits `gather` `{units, node}` (Selection & Commands, Core Rules 11 to 13). Validation runs in the exact check order `target gone`, `not owner` (`unreachable` is not a check at the command: it arrives per villager when its own search ends):
   - **(a) `target gone`**: if the node does not exist or holds 0 units, **or** every listed unit in `units` is gone, reject the whole command with `"target gone"`, changing nothing.
   - **(b) `not owner`**: if **any** remaining listed unit belongs to another faction, reject the **whole** command with `"not owner"`, changing nothing (Simulation Core, Core Rule 4; Selection & Commands, Core Rule 12). Any individual gone unit among valid ones is skipped and the order proceeds for the others.
   - **(c) Per-unit acceptance and reachability (group form):** following Selection & Commands Core Rule 12's group rule (extended from `move` to `gather`, Open Questions), evaluate each remaining valid unit in list order:
     - If the villager is already on `(gather, node, none)` (a second order on the same node), it is an accepted no-op: job record, `resource`, timer and route are unchanged (Villager Jobs, Core Rule 3).
     - Otherwise, choose the starting phase: **phase 2** (`to_store`) if the villager's load is **full** (`load == carry_capacity`) **or** holds **another resource** than the node's (a carrier holds one kind at a time and cannot exceed `carry_capacity`, Resources & Goods, Core Rules 4 and 5); else **phase 0** (`to_node`).
     - When the starting phase is **2**, **no route is computed at the command**: call `set_job(villager, gather, node, none)` (four arguments, `goal = none`, Villager Jobs, Core Rule 3, which clears the movement record and resets `phase = 0`, `timer = 0`), then set `resource` to the node's resource id and `phase = 2`. The first route to the nearest built store is queued (or deposited immediately if next to a store) in the gathering slot (Core Rule 7).
     - When the starting phase is **0**, call `set_job(villager, gather, node, none)`, set `resource` to the node's resource id (`phase` stays `0`) and request the first route (to stand next to `node`) as a **command route** in step (b) of the tick (a search record served in the `jobs` slot of that tick, sharing the 400-expansion pool; Pathfinding & Movement, Core Rules 5, 10 and 13; Villager Jobs, Core Rules 3 and 9). If the first slice finishes it the path is set that tick; otherwise the villager stands still until the search ends; `unreachable` arrives when the search ends and ends the job with `end_job(villager, "unreachable")`.
     - Every valid unit is accepted at the command: there is no whole-command `"unreachable"` rejection. Each unit that needed a phase-0 first route has the job `gather` and its own pending command-route search; a unit whose search ends `"unreachable"` stops where it stands (`path` empty, `dest = none`, `result = "unreachable"`, emitting `"move stopped"` with `"unreachable"`) and ends its job with `end_job(villager, "unreachable")` (emitting `"villager idle"` with `"unreachable"`; a villager that was `assigned` before the command already lost its workplace place when `set_job` replaced its job, Villager Jobs, Core Rule 3), possibly ticks after the other units started walking.
   - **Pre-check (read-only):** before submitting, the pre-check (Simulation Core, Core Rule 4; Selection & Commands, Core Rule 13) runs checks (a) and (b) (`target gone`, `not owner`) only; it runs no route search and never answers `"unreachable"`, because route searches are time-sliced (Pathfinding & Movement Core Rule 13). `unreachable` arrives per villager when its own search ends (Selection & Commands Core Rule 12).

3. **Which resource a node gives.** A node's kind gives one resource (Content Database: fir gives wood, rock stone, berry bush food) and holds `amount` units, 1 or more, finite and never refilled in Milestone 1 (Resources & Goods, Core Rule 2).

4. **Phase 0, `to_node`.** In the gathering slot (including after a same-tick transition from phase 2 or phase 3), a villager in phase 0 does this, in order:
   - (a) if the node is **gone** (removed, or its amount is 0), it retargets or ends (Core Rule 9, continuing in the same gathering-slot call if retargeting enters another phase);
   - (b) if the villager's tile is **next to the node** (an orthogonal neighbour of the node's tile, the same tiles Pathfinding & Movement uses to stand next to a target) and its route is empty and it is not waiting for a route, the job enters phase 1 with `timer` = the ticks for one unit (Core Rule 6) and **queues no route**; the first work tick is the next tick (phase 1 does not decrement in the same call);
   - (c) otherwise, if it is not walking and not waiting for a route, it calls `queue_route(villager, target)` to stand next to the node (Villager Jobs, Core Rule 9) and waits;
   - (d) otherwise it keeps walking or waiting.

5. **Phase 1, `working`.** Each tick in the gathering slot, a villager in phase 1:
   - (a) if the node is gone it retargets or ends (Core Rule 9, continuing in the same call; a load it holds is not lost);
   - (b) otherwise `timer` goes down by 1;
   - (c) when `timer` reaches 0 the villager takes **one unit** from the node with `take_unit(villager, node)` (Resources & Goods, Core Rule 4: the node loses one unit and the load gains one; a node that reaches 0 is removed at the end of the tick, Simulation Core, Edge Cases and AC 24);
   - (d) if the load now equals `carry_capacity`, or the node is now empty (`amount == 0`), clear the movement route and any pending queued request (Core Rule 1, clearing stale routes), enter phase 2 and **run phase 2 immediately in the same gathering-slot call** (Core Rule 7); otherwise `timer` is set again to the ticks for one unit.

6. **Gathering time.** The ticks for one unit at a node are `gather_ticks(gather_ticks_per_unit, terrain_of(node_tile), band_of(node_tile))` (Terrain, Biomes & Modifiers, Formulas: `rate_to_ticks(base_ticks, rate_pct(gather_rate, terrain_id, band_id))`, a ceiling division, at least 1). With the Milestone 1 data `gather_ticks_per_unit` is 8 and only the altitude band changes the rate (lowland and hills 0, highland −10, mountain −25 points, Terrain), so a node on lowland or hills takes 8 ticks per unit, on highland 9 and on a mountain 11. The value is read **each time a unit starts**, from the node's tile; the load is `carry_capacity` units of 5, so a load takes 40, 45 or 55 ticks.

7. **Phase 2, `to_store`, and Phase 4, `finishing`.**
   - In **phase 2 (`to_store`)**, in the gathering slot (including after a same-tick transition from phase 1 or Core Rule 9):
     - (a) if its load is empty (it was put down elsewhere, or it never had one), clear the movement route and any pending queued request (Core Rule 1, clearing stale routes), enter phase 0 and **run phase 0 immediately in the same gathering-slot call** (Core Rule 4);
     - (b) if its route is empty and it is not waiting for a route, and it stands **next to a built store of its faction** (Core Rule 8), it enters phase 3 and **runs phase 3 immediately in the same gathering-slot call** so the deposit happens in this tick (Core Rule 10; a villager walking past another store while `path` is non-empty or while waiting for a route does not deposit mid-route);
     - (c) otherwise, if it is not walking and not waiting for a route, it chooses the nearest built store of its faction (Core Rule 8): if the faction has **no built store**, it calls `end_job(villager, "no store")` at once (keeping its load); otherwise it calls `queue_route(villager, store)` to stand next to that store;
     - (d) otherwise it keeps walking or waiting.
     - While in phase 2, the villager delivers its load without re-checking its `target` node; if the node was depleted while it walked (or when it took the last unit in phase 1), phase 3 transitions to phase 0 after the deposit and phase 0 resolves the gone node in that same tick (Villager Jobs, Core Rule 6; stale `target` ids are valid across save/load and resolved when noticed, Villager Jobs, Edge Cases).
   - In **phase 4 (`finishing`)**, entered only from Core Rule 9 when no replacement node was in range and the villager carried a load (`target` is the chosen built store building):
     - (a) if its load is empty, it calls `end_job(villager, "target gone")` at once;
     - (b) if its route is empty and it is not waiting for a route, and it stands next to a built store of its faction (Core Rule 8), it calls `deposit(villager)` (on `partial` or `refused`, `end_job(villager, "no store")` keeping the remainder; on `full`, `end_job(villager, "target gone")` with **no new search**; a villager walking past another store while `path` is non-empty or while waiting for a route does not deposit mid-route);
     - (c) if its `target` store building no longer exists (in a later milestone where buildings can be removed), if no built store exists it calls `end_job(villager, "no store")` at once; otherwise it clears the movement route and any pending queued request (Core Rule 1, clearing stale routes), chooses the nearest remaining built store of its faction, sets `target` to it, and calls `queue_route(villager, target)` (which also clears any active route, Villager Jobs, Core Rule 9);
     - (d) otherwise, if it is not walking and not waiting for a route, it calls `queue_route(villager, target)`;
     - (e) otherwise it keeps walking or waiting.
   - In phases 0, 2 and 4, a queued route to a node or a store is a stand-next-to request: under Pathfinding & Movement Core Rule 10, stand-next-to requests do not run the tile-target checks (b) and (c) and can be refused only with `"unreachable"` (never `"blocked"`). When such a queued route is refused in the `jobs` slot, Villager Jobs ends the job with `"unreachable"` (Villager Jobs, Core Rule 9; `"no store"` is used when no built store exists or a deposit returns `partial` or `refused`): the villager is idle **keeping its load** (Resources & Goods, Core Rule 5) and the player is told by the event `"villager idle"`.

8. **Choosing the store.** A **store** is a built building of the villager's faction that Storage & Stockpiles defines as one (the Content Database holds the `is_store` field of every building; Milestone 1: the Chief's Hut and the Stockpile; a building still under construction is not a store). The **nearest store** is the one whose footprint is nearest to the villager's tile (the smallest squared distance in tiles from the villager's tile to the nearest tile of the footprint; ties: the lowest building id). "Next to a store" means standing on an orthogonal neighbour of a tile of its footprint (the tiles Pathfinding & Movement uses to stand next to a building).

9. **Retargeting when a node is gone.** A node is **gone** when it no longer exists or holds 0 units. Using the resource id stored in `resource` (Core Rule 1), the villager chooses the **nearest live node (`amount >= 1`) of that same resource within `RETARGET_RADIUS` tiles** of its own tile (squared tile distance at most `RETARGET_RADIUS²`; ties: the lowest node id).
   - If a replacement node is in range: **first** clear the villager's movement route (`path` empty, `dest = none`, `result = none`) and any pending queued request (`route_goal = none`, `requested_at = none`) (Core Rule 1, clearing stale routes); then set `target` to that node (keeping `kind = gather` and `resource`), set `timer = 0`, set `phase` to `2` if the load is full or of another resource else `0`, and **run that phase immediately in the same gathering-slot call** (which enters phase 1 or deposits immediately if already adjacent, or calls `queue_route` to queue the new route).
   - If **no** node is in range:
     - if the villager carries nothing (`load == 0`), call `end_job(villager, "target gone")` at once;
     - if the villager carries a load (`load > 0`), check for a built store of its faction (Core Rule 8): if **no built store** exists, call `end_job(villager, "no store")` at once (keeping its load); otherwise **first** clear the villager's movement route (`path` empty, `dest = none`, `result = none`) and any pending queued request (`route_goal = none`, `requested_at = none`) (Core Rule 1, clearing stale routes), set `target` to the **nearest built store** (an existing building, so the job never keeps a gone target, Villager Jobs, Core Rule 6), set `phase = 4` (`finishing`), `timer = 0`, and **run phase 4 immediately in the same gathering-slot call** (which deposits if already next to a built store: `full` ends with `target gone`; `partial` or `refused` ends with `no store` keeping the remainder, or calls `queue_route(villager, target)` to queue the route to that store).

   The retarget radius is 12 tiles in the Milestone 1 data (`retarget_radius`, Content Database, Core Rule 2(e) and Milestone 1 data set).

10. **Putting the load down (ADOPTED).** In transient phase 3, call `deposit(villager)` in the arrival tick and branch on the single result defined by Storage & Stockpiles Core Rule 4. On `partial` or `refused`, call `end_job(villager, "no store")`, preserving the remainder. On `full` (including exact fit), clear stale route/request per Core Rule 1, enter phase 0 and run it immediately in the same gathering-slot call. Phase 4 uses the ending in Core Rule 7. Capacity, ceiling bounds and deposit events are owned by Storage Core Rules 4–7.

11. **Many gatherers, one node.** Any number of villagers may gather from the same node at the same time; they stand on free neighbouring tiles or share tiles (Pathfinding & Movement, Core Rule 2) and each takes a unit when its own timer ends, in ascending id order within the gathering slot: when the node reaches 0 in a tick, the villagers later in id order in that slot find it empty (Core Rule 9). Across slots, Simulation Core Core Rule 3 runs gathering before workplaces, regardless of carrier id. Milestone 1 has no limit of gatherers per node.

12. **Interruption.** A new order replaces the job at once (Villager Jobs, Core Rule 3): the phase, `resource` and timer are dropped, **the load is kept**, a unit that was half gathered is lost (no progress is stored in the node). A `gather` order on another node of the same resource keeps filling the same load (unless the load is already full, in which case Core Rule 2 starts in phase 2 to deposit first).

13. **Goods move only through Resources & Goods.** This system calls `take_unit` and `deposit` and never writes a stock, a load or a node amount itself; the conservation rule (Resources & Goods, Core Rule 3) holds by construction. A node removed at the end of its last tick is removed by Simulation Core's entity removal (Simulation Core, Edge Cases and AC 24).

14. **Same road for every faction.** A rival's villagers gather with the same rules from the same kind of nodes through the same commands (Simulation Core, Core Rule 8); a villager deposits only into its own faction's stores.

### States and Transitions

| Phase | Meaning | Enters when | Leaves when |
|---|---|---|---|
| 0 `to_node` | Walking to, or waiting for a route to, a tile next to the node | The order (load not full and same resource or empty), a retarget, a deposit (phase 3 → 0), or phase 2 with an empty load | Next to the node with route empty and not waiting (to 1, waits for next tick), node gone (retarget to 0, 2 or 4, or end with `target gone` / `no store`), route refused (`unreachable`) |
| 1 `working` | Next to the node, gathering a unit every few ticks | Arrived next to the node (phase 0 → 1) | Load full or node empty (to 2 in the same tick), node gone (retarget to 0, 2 or 4, or end with `target gone` / `no store`) |
| 2 `to_store` | Carrying a load to a store, or waiting for the route | Load full, node empty, or the order/retarget with a full load or another resource in hand | Next to a store with route empty and not waiting (to 3 in the same tick), empty load (to 0 in the same tick), no built store (`no store`), route refused (`unreachable`) |
| 3 `putting_down` | Next to a store; the deposit happens in this tick (transient) | Next to a store from phase 2 (route empty and not waiting) | `full` (to 0 in the same tick); `partial` or `refused` (`no store`, remainder retained) |
| 4 `finishing` | Delivering a carried load to a store (`target` = that store) after no replacement node was in range | Core Rule 9 with a load and no node in range (and a built store exists) | `full` next to a store with route empty and not waiting (`target gone`, no new search), empty load (`target gone`), `partial` / `refused` or no built store left (`no store`), route refused (`unreachable`) |

The job ends (to `idle`) with `target gone`, `unreachable` or `no store` (Villager Jobs, Core Rules 5 and 9; stand-next-to routes never return `blocked`), or is replaced by a new order.

### Interactions with Other Systems

| System | Direction | What is exchanged | Owner of the interface |
|---|---|---|---|
| Villager Jobs | both | The kind `gather` and its five phases (0 to 4); 4-argument `set_job(villager, kind, target, goal)`, `end_job`, `queue_route`; the `working` phase for the activity label; the route queue and its budget; **adopted in Villager Jobs Core Rule 1**: `resource` field in the job record (a Content Database resource id, or `none` when unused) | Villager Jobs (the framework), this document (the loop and the phases) |
| Resources & Goods | out | `take_unit(villager, node)` and `deposit(villager)`; reads the load, `carry_capacity`; the conservation rules | Resources & Goods |
| Pathfinding & Movement | out | Routes to stand next to a node or a building; the arrival (`result`) | Pathfinding & Movement |
| Terrain, Biomes & Modifiers | in | `gather_ticks` and `rate_pct` with the node tile's terrain and altitude band | Terrain, Biomes & Modifiers |
| World & Map Generation | in | The tile queries (`terrain_of`, `band_of`) at the node's tile; the nodes placed at the start | World & Map Generation |
| Content Database | in | Node kinds (the resource and the amount), `carry_capacity`, `gather_ticks_per_unit`, `retarget_radius`, the `is_store` field of buildings | Content Database |
| Storage & Stockpiles | in | Adopted stores, adjacency and deposit result/capacity contract (Core Rules 1–7) | Storage & Stockpiles |
| Selection & Commands | in | The `gather` command (`target gone`, `not owner`; `unreachable` arrives per villager when its search ends; group form; a pre-check that runs no search) | Selection & Commands (the command), this document (its validation and effect) |
| Voxel Rendering & Models | out | The load on the villager's back (Resources & Goods, Core Rule 9); **proposed extensions pending adoption**: the tool-specific `working` animation and the shrinking node model as `amount` falls (Voxel Rendering & Models Core Rule 10 currently drives walk vs standing from drawn horizontal speed only) | Voxel Rendering & Models |
| HUD & Era Panel | out | The stock counters change at the deposit tick; the job target of the selection panel | HUD & Era Panel |
| Simulation Core | both | The gathering slot in the `movement`, `jobs`, `gathering` tick order, end-of-tick entity removal (Edge Cases and AC 24), the events | Simulation Core |
| Save/Load | out | The job record (`phase`, `timer`, and `resource` adopted in Villager Jobs Core Rule 1) is saved with the state; **validation adopted in Villager Jobs Core Rule 1 and Save/Load Core Rule 7**: non-`none` `resource` is checked in Save/Load Core Rule 7 **step 4** (content reference check: must exist in the `resources` table), and **step 7** requires a `gather` job to have `resource != none`, `phase` in `{0, 1, 2, 4}` (phase `3` is transient and refused at a frame boundary), and accepts a built own-faction store building as `target` in phase `4` | Save/Load |

## Formulas

**Ticks for one unit:** `unit_ticks(node) = gather_ticks(gather_ticks_per_unit, terrain_of(node_tile), band_of(node_tile)) = max(1, (gather_ticks_per_unit × 100 + rate − 1) // rate)` with `rate = rate_pct(gather_rate, terrain, band)` between 10 and 300 (Terrain). With the Milestone 1 data and base 8: lowland and hills (rate 100) 8 ticks, highland (rate 90) `(800 + 89) // 90 = 9`, mountain (rate 75) `(800 + 74) // 75 = 11`.

**Ticks to fill a load:** `load_ticks = carry_capacity × unit_ticks` (the work time of a full load; Resources & Goods, Formulas): 40, 45 or 55 ticks with capacity 5.

**Retarget distance:** `d2(villager, node) = (vx − nx)² + (vz − nz)²` in tiles; a node is in range when `d2 ≤ RETARGET_RADIUS²` (144 with radius 12); the nearest has the smallest `d2`, ties the lowest id.

**The cycle of one load (informative):** let `D` be the **walking path length in tiles between the stand-next-to tile at the node and the stand-next-to tile at the store** (not the node-to-store distance), on flat grass at speed 27 (10 ticks per tile centre to centre, Pathfinding & Movement):
- When **`D > 0`**: `cycle_ticks = load_ticks + 2 × (10 × D) + 2 × QUEUE_TICKS`, where `QUEUE_TICKS = 1` (a queued route is served in the `jobs` slot of the next tick when the budget allows, Villager Jobs, Core Rule 9, and the first walking step runs in the `movement` slot of the tick after that). The `2 × QUEUE_TICKS` term applies **only when `D > 0`**. Example, `D = 10`: `40 + 200 + 2 = 242` ticks (24.2 s at 10 Hz) per 5 units, about 0.21 units per second per villager.
- When **`D = 0`** (the villager's stand tile is next to both the node and a built store): no route is queued, so `cycle_ticks = load_ticks = 40` ticks and the stock grows by 5 every 40 ticks.

**Variables**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `gather_ticks_per_unit` | int | 1 upward (8 in M1) | Content Database (villager tuning) | Base ticks to gather one unit |
| `carry_capacity` | int | 1 upward (5 in M1) | Content Database (villager tuning) | Units one villager carries |
| `rate` | int | 10 to 300 | Terrain (`rate_pct`) | Gathering rate in percent at the node's tile |
| `unit_ticks` | int | 1 upward | calculated | Ticks of work for one unit |
| `RETARGET_RADIUS` | int | 12 (recommended tuning range 4 to 32; Content Database accepts 0 or more at load, where 0 disables retargeting) | Content Database (villager tuning: `retarget_radius`) | Tiles in which to look for another node |
| `amount` | int | 0 upward | state of the node | Units left in a node |
| `phase` | int | 0 to 4 (`3` is transient; valid saved values at a frame boundary: `0, 1, 2, 4`) | job record | Current gather phase (`0` to `4`) |
| `timer` | int | 0 to `unit_ticks` | job record | Ticks left for the unit being gathered |
| `resource` | resource id or `none` | existing id in Content Database `resources` table, or `none` when unused | job record (adopted in Villager Jobs Core Rule 1) | Resource id of the node being gathered, preserved after node removal |

**Tick-by-tick timeline fixtures (verified for AC 1 and AC 3; starting in phase 1 with `timer = 8`, tick 1 is the first work tick):**
- **`D = 0`, 40-unit fir on lowland next to a built store:** ticks 1–40 gather 5 units (at ticks 8, 16, 24, 32, 40); in tick 40 (`gathering`), `take_unit` fills the load (5), falls through `1 → 2 → 3 → 0 → 1` in the same call: `deposit` adds +5 to stock (`load = 0`), phase 0 sees the villager is next to the fir, enters phase 1 with `timer = 8` and queues no route, so tick 41 is the first work tick of load 2. Deposits occur at ticks 40, 80, 120, 160, 200, 240, 280, 320 (period 40 ticks). At tick 320, the 40th unit empties the fir, `deposit` brings stock to +40, phase 0 sees the fir is gone with `load = 0` and retargets or calls `end_job("target gone")`, and the fir is removed at the end of tick 320.
- **`D = 10`, flat grass, speed 27 (10 ticks/tile):** ticks 1–40 gather 5 units; in tick 40 (`gathering`), `1 → 2` queues the route to the store; tick 41 (`jobs`) serves the 100-tick route; ticks 42–141 (`movement`) walk 10 tiles and arrive next to the store; in tick 141 (`gathering`), `2 → 3 → 0` deposits +5 (`stock = 5`, `load = 0`) and queues the route back to the node; tick 142 (`jobs`) serves the 100-tick route; ticks 143–242 (`movement`) walk 10 tiles and arrive next to the node; in tick 242 (`gathering`), phase 0 enters phase 1 with `timer = 8`, so tick 243 is the first work tick of load 2. Load 2 deposits at tick 383 (period `383 − 141 = 242` ticks).

**Other examples:** a villager at a mountain rock (rate 75) takes 11 ticks per unit, 55 per load. With 5 villagers at 40 ticks per load the lower bound of Resources & Goods for 840 units is 1,344 ticks (134.4 s); with real walking the time is longer.

## Edge Cases

- **If the node is empty or removed, or every listed unit is gone, when the order is applied**: rejected `"target gone"`, nothing changes (Core Rule 2; Selection & Commands, Core Rules 11 and 12).
- **If any remaining listed unit belongs to another faction when the order is applied**: the whole command is rejected `"not owner"`, nothing changes (Core Rule 2; Simulation Core, Core Rule 4).
- **If a group `gather` order has some reachable and some unreachable units**: every valid unit gets the job `gather` at the command (units starting in phase 2 or already on the same node need no search); each phase-0 unit has its own pending command-route search, the reachable ones walk when their searches finish, and each unreachable unit stops with `result = "unreachable"` and ends its job with `end_job("unreachable")` when its own search ends. The command is never rejected `"unreachable"` as a whole (Core Rule 2).
- **If the node is used up while the villager walks to it or waits in the route queue**: it retargets using `resource` in its next gathering slot, first clearing its old movement route (`path` empty, `dest = none`, `result = none`) and pending queued request (`route_goal = none`, `requested_at = none`) (Core Rule 1, clearing stale routes); if a replacement node is in range it routes to it (or enters phase 1 / deposits immediately if already adjacent); if no replacement node is in range and it carries a load, it sets `target` to the nearest built store and enters phase 4 (`finishing`), routing to that store (or depositing immediately if already next to one), and on `full` ends with `target gone` with no new search (`partial`/`refused` ends with `no store` keeping the remainder; or ends with `no store` at once if no built store exists, Core Rule 9).
- **If the node is used up by another gatherer earlier in the same gathering slot**: the villagers later in id order within that slot find it empty and retarget (Core Rule 11).
- **If a villager passes next to another built store while walking in phase 2 or phase 4**: it does not deposit mid-route because the adjacency checks of phases 2(b) and 4(b) apply only when `path` is empty and the villager is not waiting for a route (Core Rule 7).
- **If a building is placed on the villager's chosen stand-next-to destination tile while it walks in phase 0, 2 or 4**: Pathfinding & Movement Core Rule 9 stops the unit with `path` empty, `dest = none` and `result = "blocked"`; Villager Jobs Core Rule 2 step 1 reconciles only `move` jobs, so the `gathering` slot sees an empty route and calls `queue_route` again in phase 0(c), 2(c) or 4(d) to find another free neighbour (or Villager Jobs ends the job with `"unreachable"` if all neighbours are blocked).
- **If the villager's load is full or holds another resource than the node's when ordered**: the job starts in phase 2 with **no command route requested in step (b)**; the gathering slot routes it to the nearest built store (or deposits immediately if next to one) before it goes to the node (Core Rule 2); the load is never mixed (Resources & Goods, Core Rule 5).
- **If the faction has no built store**: `end_job(villager, "no store")` runs at once in the gathering slot, and the villager is idle keeping its load (Core Rules 7 and 9).
- **If every built store is walled off**: the queued stand-next-to route to the nearest store is refused by Pathfinding & Movement in the `jobs` slot with `"unreachable"` (stand-next-to requests never return `"blocked"`, Pathfinding & Movement, Core Rule 10), Villager Jobs ends the job with `"unreachable"` (Villager Jobs, Core Rule 9), and the villager is idle keeping its load (Core Rule 7; Resources & Goods, Core Rule 5).
- **If the nearest store is unreachable but another is reachable**: Milestone 1 sends the villager to the nearest store only, so the job ends; trying the next store needs a retry rule in Villager Jobs (Open Questions).
- **If the store is destroyed or removed while the villager walks to it**: the route fails or the arrival finds no store; in phase 2 or phase 4 it clears any stale route and chooses the nearest remaining built store at its next gathering slot; if no built store exists it ends the job with `no store` (Core Rule 7). (No building can be removed in Milestone 1.)
- **If the carrier stands next to a store when its load is full** (a store beside the node, `D = 0`): same-tick fall-through (`1 → 2 → 3 → 0 → 1`) deposits in the same tick and resumes work with no walking or queued route (cycle 40 ticks).
- **If the node holds fewer units than the capacity**: the load is the last units, phase 2 starts in that tick (running immediately), and the node is removed at the end of that tick; after a `full` deposit in phase 3, phase 0 retargets from the villager's tile at the store or ends with `target gone`; `partial` or `refused` instead ends `no store` retaining the remainder.
- **If a node is depleted**: the node is removed at the end of that tick (Simulation Core, Edge Cases) and that removal calls `bump_occupancy_version()` once (ADR-0003 Decision 7), so a pending route search restarts on the new occupancy (Pathfinding & Movement Core Rule 13).
- **If the node's tile has a modifier of the altitude band**: the gathering time of that node follows it (Core Rule 6); it is read when each unit starts, so a changed terrain is picked up at the next unit.
- **If a new order arrives while the villager is working**: the half-gathered unit is lost, the load is kept (Core Rule 12).
- **If the game is paused or loaded**: nothing advances; the saved phase (`0, 1, 2` or `4`; phase `3` is transient and invalid at a frame boundary), `resource` and timer resume exactly (Save/Load; Villager Jobs, Core Rule 12).
- **If many villagers need a route in one tick**: the queued routes are served within the budget of Villager Jobs (Core Rule 10 there); the commands' phase-0 first legs are command routes served in the same `jobs` slot ahead of automatic trips, inside the same 400-expansion pool.
- **If a rival's villager is next to my store**: it cannot deposit there (only its own faction's stores count, Core Rule 14).

## Dependencies

| System | Type | Notes |
|---|---|---|
| Villager Jobs | Hard | The job record (with `resource` content-id field adopted in Villager Jobs Core Rule 1), 4-argument `set_job`, `end_job`, `queue_route`, the route budget, the `working` phase. Its Table of kinds lists this system as the owner of `gather`; the schema is adopted in Villager Jobs Core Rule 1. |
| Resources & Goods | Hard | `take_unit`, `deposit`, the load rules and conservation; its document names Gathering & Carrying as the caller and requires the deposit in the gathering slot (in the `movement`, `jobs`, `gathering` order, the `jobs` slot touches no goods so the same-tick deposit constraint holds). |
| World & Map Generation | Hard | The tile queries at the node's tile; the nodes placed at the start. |
| Terrain, Biomes & Modifiers | Hard | `gather_ticks` and `rate_pct`; its document lists Gathering & Carrying as a hard dependent. |
| Content Database | Hard (data) | Node kinds, `carry_capacity`, `gather_ticks_per_unit`, `retarget_radius`, `is_store`. |
| Pathfinding & Movement | Hard | Routes to stand next to a node or a building. |
| Selection & Commands | Soft upstream | The `gather` command (`target gone`, `not owner`; `unreachable` per villager when its search ends; extending the per-unit unreachable rule of Core Rule 12 and the no-search pre-check of Core Rule 13 to `gather` is proposed). |
| Storage & Stockpiles | Soft | Adopted store/adjacency queries and Core Rules 4–7 capacity/result contract. |
| Simulation Core | Soft | The gathering slot, end-of-tick entity removal (Edge Cases and AC 24) and the events. |
| Save/Load | Soft | Saves and validates the job record (validation adopted in Villager Jobs Core Rule 1 and Save/Load Core Rule 7: non-`none` `resource` content-id check in Core Rule 7 step 4, and step-7 checks for `gather` `resource != none`, phase `3` refusal, and phase-4 store `target`). |
| Voxel Rendering & Models | Downstream (proposed extensions pending adoption) | Tool-specific `working` animation and shrinking node models as `amount` falls (Core Rule 10 currently drives walk vs standing from drawn horizontal speed only). |

The systems index lists Gathering & Carrying (row 9) as depending on World & Map Generation, Terrain, Biomes & Modifiers, Villager Jobs, Resources & Goods and Content Database; it also depends on Pathfinding & Movement, Storage & Stockpiles, Simulation Core and Selection & Commands (Open Questions).

## Tuning Knobs

| Knob | Default | Safe range | Affects |
|---|---|---|---|
| `gather_ticks_per_unit` | 8 | 2 to 30 | How fast the village is fed (Content Database; higher: slower economy). |
| `carry_capacity` | 5 | 1 to 20 | How many trips a node needs; fewer trips mean less walking (Content Database). |
| `RETARGET_RADIUS` | 12 tiles | 4 to 32 (recommended; Content Database accepts 0 or more at load, where 0 disables retargeting) | How far a villager looks for the next node (Content Database `retarget_radius`): low and villagers go idle often (at 0, `d2 ≤ 0` matches no live node because a villager cannot stand on an occupied node tile); high and they wander far from the store. |
| Band `gather_rate` mods | 0, 0, −10, −25 (lowland, hills, highland, mountain) | −50 to +50 | The gathering time on high ground (Terrain, Biomes & Modifiers, Tuning Knobs; terrain `gather_rate` mods are all 0 in Milestone 1). |

## Visual/Audio Requirements

- **Visual:** the load shows on the villager's back and grows with each unit (Resources & Goods, Core Rule 9); putting the load down shows the goods landing at the store and the counter ticking up. **Proposed extensions of Voxel Rendering & Models pending adoption** (its Core Rule 10 currently drives walk vs standing from drawn horizontal speed only and has no shrinking-node rule): the `working` animation shows the tool of the node's resource (an axe at a fir, a pick at a rock, hands at a berry bush), a unit leaving the node is visible as a small chip or fruit, and the node's model shrinks as its amount falls.
- **Audio:** a soft chop, hammer or rustle at each unit and a short thud at the deposit are Audio's decisions; no sound is owned here.

## Game Feel

Gathering is steady and readable: a unit every 0.8 seconds, a full load every 4 seconds and a visible walk home. The player sees the stock counter change in the tick the villager arrives (at most 100 ms after the arrival at 1x). Nothing is lost when the player changes the villager's mind: the load stays on its back. When a node runs out the villager does not stand dumb: it moves on, or it brings home its last load, stops and the player is told.

## UI Requirements

The HUD & Era Panel shows the job of the selected villager ("Gathering wood at fir 12", "Carrying 5 wood to the Chief's Hut") with the load it carries, and the counters of the stock. A "villager idle" message names the reason (no more nodes in range, no store reachable). Text at least 16 px at 1080 p (art bible).

## Cross-References

| This document says | Source | File |
|---|---|---|
| `take_unit` and `deposit` are the only operations; a carrier holds one kind; the deposit in the same tick; the lower bound of gathering time | Resources & Goods, Core Rules 3 to 5 and Formulas | `design/gdd/resources-goods.md` |
| `gather_ticks`, `rate_to_ticks`, `rate_pct`, Milestone 1 band modifiers and `−50 to +50` safe range | Terrain, Biomes & Modifiers, Formulas and Tuning Knobs | `design/gdd/terrain-biomes-modifiers.md` |
| The job record, 4-argument `set_job`, `end_job`, `queue_route`, the `jobs` slot, the route budget and the retarget obligation (`resource` is adopted in Villager Jobs Core Rule 1) | Villager Jobs, Core Rules 1 to 10 and Edge Cases | `design/gdd/villager-jobs.md` |
| The `gather` command, refusals in check order (`target gone`, `not owner`; `unreachable` per villager when its search ends), group form and no-search pre-check | Selection & Commands, Core Rules 11 to 13 | `design/gdd/selection-commands.md` |
| Adopted store queries, capacity and deposit result branches | Storage & Stockpiles Core Rules 1–7 | `design/gdd/storage-stockpiles.md` |
| Tick order, command validation, end-of-tick entity removal, per-tick profiling ceiling | Simulation Core, Core Rules 3, 4, 8, 11, Edge Cases, AC 21 and AC 24 | `design/gdd/simulation-core.md` |
| Routes to stand next to a node or a building; units may share a tile | Pathfinding & Movement, Core Rules 2, 5 and 10 | `design/gdd/pathfinding-movement.md` |
| Node kinds, `is_store`, `carry_capacity`, `gather_ticks_per_unit`, `retarget_radius` (12 tiles) | Content Database, Core Rule 2(e), Interactions and Milestone 1 data set | `design/gdd/content-database.md` |
| Walk vs standing animation follows drawn horizontal speed only (`working` animation and shrinking node model are proposed extensions) | Voxel Rendering & Models, Core Rule 10 | `design/gdd/voxel-rendering-models.md` |
| The prototype's gather loop, `task.resource`, store choice (note: prototype `work.ts` tries the 3 nearest stores, whereas Milestone 1 here intentionally tries only the nearest store) and retarget radius 12 | Prototype | `src/sim/systems/gathering.ts`, `src/sim/systems/work.ts`, `src/content/villager.ts` |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4) with a small fake map; **R** = review or profiling; **N** = provisional until the owner document of an interface or proposed extension adopts it (group-`gather` extension).

| # | Criterion | Type |
|---|---|---|
| 1 | GIVEN a villager next to a fir of 40 units on lowland and next to a built store (`D = 0`), starting in phase 1 with `timer = 8` (tick 1 is the first work tick), WHEN it gathers, THEN each unit takes 8 ticks; at tick 40 the 5th unit fills the load and same-tick fall-through (`1 → 2 → 3 → 0 → 1`) deposits in tick 40 (stock +5, load 0) and enters phase 1 with `timer = 8` and no queued route (first work tick of load 2 is tick 41); deposits occur at ticks 40, 80, 120, 160, 200, 240, 280 and 320; at tick 320 stock reaches +40, phase 0 ends the job with `target gone` (with no replacement in range), and the node is removed at the end of tick 320. | A |
| 2 | GIVEN the same fir on highland (rate 90) and on a mountain (rate 75), WHEN a unit is gathered, THEN it takes 9 and 11 ticks (a load 45 and 55). | A |
| 3 | GIVEN a villager next to a node and a store whose stand-next-to tile is `D = 10` flat grass walking tiles away (speed 27, 10 ticks/tile), starting in phase 1 with `timer = 8` (tick 1 is the first work tick), WHEN it gathers and carries, THEN ticks 1–40 work, tick 40 (`1 → 2`) queues the route to the store, tick 41 (`jobs`) serves the 100-tick route, ticks 42–141 walk, tick 141 (`2 → 3 → 0`) deposits +5 and queues the route back, tick 142 (`jobs`) serves the 100-tick route, ticks 143–242 walk, tick 242 enters phase 1 (`timer = 8`, first work tick of load 2 is tick 243), and load 2 deposits at tick 383 (period 242 ticks: 40 work, 2 × 100 walk, 2 queue ticks). | A |
| 4 | GIVEN a `gather` order for a wood node when (a) the villager carries 3 stone, OR (b) the villager carries 5 wood (full `carry_capacity`), WHEN the order is applied, THEN in both cases `set_job(villager, gather, node, none)` runs with `resource = wood` and starting phase `2`, **no command route to the node** is requested in step (b), the gathering slot routes the villager to the nearest built store (or deposits immediately if next to one) before it goes to the node, and the load is never mixed. | A |
| 5 | GIVEN a second gather order on the same node, WHEN it is applied, THEN the job record, `resource`, the timer and the route are unchanged. | A |
| 6 | GIVEN a fir removed while an empty-handed villager walks to it and another fir within 12 tiles, WHEN it retargets using `resource`, THEN it clears the old route, picks the nearest fir (ties lowest id) and goes on; GIVEN none in range and no load, THEN `end_job("target gone")` runs at once and `"villager idle"` is added; GIVEN none in range and a carried load (and a built store exists), THEN it clears the old route and any pending queued request, sets `target` to the nearest built store and `phase = 4` (`finishing`), queues the route to that store (or deposits immediately if already next to a built store), and after depositing next to a built store on `full` ends with `target gone` with no new search; on `partial` or `refused` ends with `no store` retaining the remainder (with no built store, `end_job("no store")` runs at once); GIVEN a normal phase-3 deposit after the node is gone, THEN phase 0 retargets from the villager's tile at the store (or ends with `target gone`). | A |
| 7 | GIVEN two villagers in the gathering slot at the same node with 1 unit left, WHEN the lower id takes it in a tick, THEN the other finds the node empty in the same tick and retargets or enters phase 4 / ends the job; the node is removed at the end of the tick. | A |
| 8 | GIVEN a villager needing to deposit with (a) no built store of its faction, OR (b) every built store walled off, WHEN the gathering slot and `jobs` slot run, THEN (a) `end_job("no store")` runs at once keeping its load, and (b) the queued route is refused and Villager Jobs ends the job with `unreachable`, keeping its load intact in the state. | A |
| 9 | GIVEN the nearest store and a farther one, WHEN the villager chooses a store, THEN it picks the one with the smallest squared distance from its tile to the footprint (ties the lowest building id); a store under construction is not a candidate. | A |
| 10 | GIVEN a new order while the villager works, WHEN the order is applied, THEN the half-gathered unit is lost, the load is kept and the timer is cleared. | A |
| 11 | GIVEN a node holding 3 units and capacity 5, WHEN the villager gathers it, THEN the load is 3, phase 2 starts in that tick (running immediately) and the node is removed at the end of the tick. | A |
| 12 | GIVEN the whole loop run for 1,000 ticks with 5 villagers, WHEN the conservation rule of Resources & Goods is checked every tick, THEN nodes + carried + stocks + spent + lost equals the start total for every resource. | A |
| 13 | GIVEN a game saved in the middle of the loop (phases 0, 1, 2 and 4, `resource`, timers, a queued route) and loaded, WHEN 100 more ticks run, THEN the state hash equals that of an uninterrupted game; and a save whose `gather` job has `phase = 3`, `resource = none`, or an unknown/wrong-table `resource` id is refused on load; phase 4 with an existing built own-faction store target is accepted, while a non-store or site target refuses, as does a building target in phases 0–2. | A |
| 14 | GIVEN a rival faction's villager next to my store, WHEN it finishes a load, THEN it cannot deposit there; it deposits only into its own faction's stores. | A (with a real rival store N) |
| 15 | GIVEN phase 3 and phase 4 carriers with load 5 and capacity 150, WHEN stock is 148, 150 or 145, THEN results are `partial`, `refused`, `full` respectively; partial/refused retain 3/5 and end `no store`; exact-fit full empties the load and phase 3 continues to 0 while phase 4 ends `target gone`. Repeat with free space constrained by the integer ceiling and verify conservation. | A |
| 16 | GIVEN 1,000 villagers gathering at nodes, WHEN 1,000 ticks are timed headless, THEN the mean and 99th-percentile cost of the gathering slot are recorded against Simulation Core's provisional 4 ms whole-tick ceiling (AC 21 there, matching Villager Jobs AC 17). | R |
| 17 | GIVEN a `gather` command, WHEN (a) the node is gone or all listed units are gone, THEN it is rejected `"target gone"`; WHEN (b) any remaining listed unit belongs to another faction, THEN the whole command is rejected `"not owner"`; WHEN (c) a group has both reachable and unreachable phase-0 units, THEN every valid unit gets the job and a pending command-route search, the reachable units walk when their searches finish, each unreachable unit ends its job with `end_job("unreachable")` when its own search ends, and the command is never rejected `"unreachable"` as a whole; and the read-only pre-check runs no route search. | A (group-`gather` extension is N) |
| 18 | GIVEN a villager in phase 0 whose target node is depleted (or reaches 0 units) with another node of the same `resource` within `RETARGET_RADIUS`, WHEN (a) the villager is walking to the dead node (non-empty `path`), OR (b) the villager is waiting in the route queue (`route_goal` and `requested_at` set), THEN in both cases the old movement route (`path` empty, `dest = none`, `result = none`) and pending queued request (`route_goal = none`, `requested_at = none`) are cleared before running the new phase, and a new route to the replacement node is queued (or phase 1 starts immediately if already next to it). | A |
| 19 | GIVEN a carrying villager in phase 2 or phase 4 walking along a non-empty `path` toward its chosen store, WHEN it passes next to another built store of its faction mid-route, THEN it does not deposit while walking (`path` non-empty) and deposits only after its route ends (`path` empty and not waiting for a route). | A |
| 20 | GIVEN `occupancy_version` v and a node whose last unit is taken in tick t, WHEN tick t ends, THEN the node is removed and `occupancy_version` is v + 1 (one bump per removed node), and a pending partly done search restarts from zero at its next service visit (Pathfinding & Movement AC 21). | A |

Coverage: 1-3 cover the gathering time, same-tick fall-through and cycle timelines; 4-5 and 17 cover the order, starting phases and command validation; 6-7 and 18 cover `resource`, retargeting, stale-route clearing, phase 4 and contention; 8-9 and 19 cover the store, mid-route pass-by and store refusals; 10-11 cover interruption and partial loads; 12-13 cover conservation, adopted resource/phase-dependent target validation and saving; 14-15 cover factions, capacity/ceiling results and phase-specific endings; 16 covers profiling cost.

## Open Questions

- **Storage contract (adopted).** Store queries, adjacency, capacity and result names follow Storage & Stockpiles Core Rules 1–7.
- **Job schema (adopted in Villager Jobs Core Rule 1).** Resource persistence/reset, gather node targets in phases 0–3, built own-faction store targets in phase 4 and refusal of saved transient phase 3 are adopted there; Save/Load Core Rule 7 steps 4/7 validate that schema. The stale removed-id exception remains unchanged.
- **Group-`gather` per-unit unreachable rule.** Extending Selection & Commands Core Rule 12's per-unit unreachable rule (each unit ends `unreachable` when its own sliced search ends) and Core Rule 13's no-search pre-check to `gather` is proposed for adoption (Owner: Selection & Commands, Villager Jobs).
- **Visual extensions (`working` animation and shrinking nodes).** Tool-specific `working` animation (axe, pick, hands) and shrinking node models as `amount` falls are proposed extensions of Voxel Rendering & Models (its Core Rule 10 currently drives walk vs standing from drawn horizontal speed only and has no shrinking-node rule) (Owner: Voxel Rendering & Models).
- **Trying another store (DEFERRED to playtesting, W-D3).** A reachable-store fallback is not decided; the nearest-store route refusal still ends the job.
- **Carry capacity and stealing.** Nothing steals goods in Milestone 1; carts and automation (Transport & Automation, later) will move goods in bulk with their own rules.
- **Limits per node.** No limit of gatherers per node in Milestone 1; a limit (a crowded node) could be a Pillar 5 readability matter and is for the playtest.
- **Gathering bonuses.** Tools, eras and buildings (a Gatherers' Camp) may change the gathering time or the radius; they belong to Workplaces & Assigned Workers and Era Progression and enter through the Content Database rates.
- **Systems index and registry.** Row 9 of `design/gdd/systems-index.md` should also list Pathfinding & Movement, Storage & Stockpiles, Simulation Core and Selection & Commands. The registry (`design/registry/entities.yaml`) needs no new entry, and `design/gdd/gathering-carrying.md` should be appended to `referenced_by` of `tick_hz`.
