# Workplaces & Assigned Workers

> **Status**: Approved
> **Author**: user + Claude (autonomous mode)
> **Last Updated**: 2026-12-02
> **Last Verified**: 2026-12-02
> **Implements Pillar**: Pillar 1 (direct control, then delegation: after doing it by hand the player hands a job to a building and its workers keep it going), Pillar 2 (physical logistics: workers walk, gather and carry like any villager), Pillar 3 (slow progression: automation is earned with buildings and workers)

## Summary

Workplaces & Assigned Workers is the first step from doing things by hand to delegating them. A **workplace** is a finished building that offers worker places (in Milestone 1 the Gatherers' Camp: 4 places, a work radius of 10 tiles). The player **assigns** villagers to it; from then on each assigned worker looks for the nearest resource node inside the camp's radius, gathers it, carries the load to the nearest store, and starts over on its own, for as long as it stays assigned. The system owns the job kind `assigned`, the list of workers of each workplace, the commands `assign` and `unassign`, and the rule that picks the node. The gathering itself (work time, loads, deposits) is the loop of Gathering & Carrying.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Villager Jobs, Construction, Resources & Goods, Content Database`

## Overview

At the start of the game the player gathers by hand (Pillar 1: by hand first). Building a Gatherers' Camp (40 wood and 10 stone, 20 s of work) opens the next step: a place where up to four villagers can be **assigned**. An assigned worker does not need further orders. It chooses the nearest node with goods left among those within 10 tiles of the camp, walks beside it, gathers a load, carries it to the nearest store, deposits it and chooses again; when nothing is in range it waits a moment and looks again. The player's work is to place the camp well (near trees, rocks and berry bushes), to staff it, and to build stores near it.

This system is deliberately small: it adds a **standing assignment** on top of the gather loop. An assignment is a record in the workplace (the list of its workers) and a job of the kind `assigned` on the villager; the worker's day is Gathering & Carrying's loop with the node chosen by the camp's radius. Any new order to the villager ends the assignment, so the player can always take a worker back by hand.

## Player Fantasy

You build a camp in the middle of a forest, send four villagers to it with one right click, and they simply go to work: chopping, hauling, coming back, again and again, without you. You watch the stock grow while your own hands are free for the next thing. When the trees run out, they wait patiently for you to move the camp.

## Detailed Design

### Core Rules

1. **What a workplace is.** A **workplace** is a **built** building of a faction whose Content Database entry offers worker places: `max_workers` of 1 or more and a `work_radius` in tiles (Milestone 1: only the Gatherers' Camp, 4 workers and radius 10; the Chief's Hut, the Hut and the Stockpile have none). A site (a building under construction) is not a workplace and has no places; the order on a site is `build` (Selection & Commands, Core Rule 8).

2. **The workers list.** Every workplace record carries a **workers list**: the ids of the villagers assigned to it, in the order they were assigned (a slice of the building record in the state, saved and hashed; Construction, Core Rule 1). In normal play the list holds at most `max_workers` ids. Each id is a unique villager of the same faction whose job is `assigned` with `target` = this building; a villager is assigned to at most one workplace. If a value-only content update lowers `max_workers` (while keeping `max_workers ≥ 1`) below a saved workplace's `|workers|`, the save loads with the content-changed warning (Content Database, Core Rule 9) and `free = 0` until enough workers leave; structural mismatches (a non-workplace with `max_workers == 0` carrying workers, a villager not assigned to this building, an id of another faction, or a duplicate id) refuse the load (Save/Load job-schema validation adopted in Villager Jobs Core Rule 1 (workers-list validation remains proposed)).

3. **The commands.**
   - **(a) `assign {units, building}`** (Selection & Commands catalog, Core Rules 11 and 12) is checked in this exact order:
     1. **`target gone`**: if `building` does not exist, is not built (`built` is false), or has no worker places (`max_workers == 0`), **or** every listed unit in `units` is gone, reject the whole command with `"target gone"`, changing nothing.
     2. **`not owner`**: if the building or **any** remaining listed unit belongs to another faction, reject the **whole** command with `"not owner"`, changing nothing. Any individual gone unit among valid ones is skipped and the command proceeds for the remaining valid units in list order (Selection & Commands, Core Rule 12).
     3. **Free places and mixed lists**: let `free = max(0, max_workers − |workers|)`. The whole command is rejected **`no free place`** (changing nothing) **only when** no remaining valid unit is already assigned to this building **and** `free == 0` (so no unit is an already-assigned no-op and none could take a new place). Otherwise the command is accepted and the remaining valid units are processed in list order: any unit **already assigned to this building** is an accepted **no-op** (it keeps its place, phase, `goal` and route unchanged, and takes no new place; Villager Jobs, Core Rule 3); each other valid unit takes a new place while `free > 0` (Rule 4, decrementing `free` by 1); any remaining valid units that do not fit when `free == 0` are **skipped** (they keep their previous job and, if assigned to another workplace, keep their place there). If `count > 0` valid units were skipped, the event **`"workers skipped"` `(faction, building, count)`** is added to the frame events (a proposed addition to Simulation Core, Core Rule 11; carrying `faction` lets the HUD filter out rival AI events without querying state, matching Selection & Commands Core Rule 14).
   - **(b) `unassign {units}`** (Selection & Commands catalog, Core Rules 11 and 12) is checked in this exact order:
     1. **`target gone`**: if **every** listed unit in `units` is gone, reject the whole command with `"target gone"`, changing nothing.
     2. **`not owner`**: if **any** remaining listed unit belongs to another faction, reject the **whole** command with `"not owner"`, changing nothing.
     3. Any individual gone unit among valid ones is **skipped** and the command proceeds for the remaining valid units in list order (Selection & Commands, Core Rule 12): every remaining valid unit whose job is `assigned` releases its workplace place and ends its job with `end_job(villager, "finished")` (Villager Jobs, Core Rules 3 and 5, keeping its load and emitting `"villager idle"` with `"finished"`); any remaining valid unit whose job is not `assigned` is left as it is (an accepted no-op, emitting no event).

   Both commands follow the read-only pre-check and the second check at apply time (Simulation Core, Core Rule 4); a rejection changes nothing and leaves the world hash unchanged.

4. **Assigning a villager.** An accepted new unit gets `set_job(villager, assigned, building, none)` (Villager Jobs, Core Rule 3): its previous job is dropped (a previous place in another workplace is released, **the load is kept**), its id is **appended** to the building's workers list, and its `phase` and `timer` are `0` (`seeking`, `goal = none`). The unit does **not** walk to the building first and no synchronous route is computed at the command: it starts working where it stands in the next workplaces slot (the camp is a place of work, not a place to go to; adopted in Villager Jobs Core Rule 1 and Core Rule 9).

5. **Releasing a place.** A place is released whenever the villager leaves this `assigned` job: on any new order (`set_job` for another job or another workplace, Villager Jobs Core Rule 3), on `unassign` (`end_job("finished")`), on a refused route (`end_job("unreachable")`), on having no built store or a `partial` or `refused` deposit result at a full store or integer ceiling (`end_job("no store")`), or if the workplace no longer exists (`end_job("target gone")`, no building is removed in Milestone 1). In every case the villager's id is removed from the workers list in that same step, `free` is recomputed (`max(0, max_workers − |workers|)`), and the villager keeps its carried load.

6. **The job kind `assigned`, its phases and the bridge to Gathering & Carrying.** `assigned` is a job kind of Villager Jobs (its Table of kinds) owned here, with `target` = the workplace building and five phases:
   - **0 `seeking`**: no node chosen (`goal = none`); delivers a full load straight to phase 3, or counts down the retry timer and looks for a node (Rules 7, 8 and 10);
   - **1 `to_node`**: walking to, or waiting for a route to, a tile next to the chosen node (tile stored in `goal`);
   - **2 `working`**: the work phase (Villager Jobs reads it for the `working` activity): next to the chosen node, gathering a unit every `unit_ticks`;
   - **3 `to_store`**: carrying a load to the nearest built store, or waiting for the route;
   - **4 `putting_down`** (transient): next to a built store; the deposit runs to completion inside the workplaces slot and **never exists at a frame boundary** (matching Gathering & Carrying Core Rule 1 for its transient phase 3; valid saved phases are **`0, 1, 2, 3`**, and a saved `assigned` job with `phase = 4` is refused by the Save/Load job-schema validation adopted in Villager Jobs Core Rule 1 (workers-list validation remains proposed)).

   The loop runs in the **workplaces slot** of the tick (after `construction`, before `population`), for every villager whose job is `assigned`, in ascending id order within this slot only. Gathering runs earlier regardless of carrier id (Simulation Core Core Rule 3); newly completed stores are already active here from their completion in construction (Construction Core Rule 8; Storage Core Rule 7). Within a single workplaces-slot call, **phase transitions run immediately in the same call until a phase must wait** (entering phase 2 sets `timer = unit_ticks` and waits for the next tick; walking, waiting for a queued route, or waiting with `timer > 0` in phase 0 waits; `end_job` leaves `assigned`).

   **Clearing stale routes on transition:** whenever this owner changes `phase` or `goal` in Rules 7, 8, 9 or 10 (entering phase 3 on full or partial load, choosing a node in Rule 8, reacting to a gone node in Rule 9, leaving phase 3 on empty load, or returning to phase 0 after a deposit), it **first** clears the villager's movement route (`path` empty, `dest = none`, `result = none`) and any pending queued request (`route_goal = none`, `requested_at = none`), sets `goal = none` whenever entering phase 0, 3 or 4 (preserving the chosen node tile on phase 1 → 2), and **then** runs the new phase in the same call (matching Gathering & Carrying Core Rule 1 and Villager Jobs `queue_route`).

   **Reusing Gathering & Carrying:** phases 1 to 4 follow **Gathering & Carrying, Core Rules 4 to 8 and 10** (walk beside the node, gather every `unit_ticks`, carry a load to the nearest built store, put it down in the tick of arrival), with the exact mapping and differences below. The chosen node's **tile** is kept in the `goal` field of the job record (adopted in Villager Jobs Core Rule 1; present only in phases 1 and 2; one live node per tile, so the tile uniquely identifies the live node). Whenever phase 1 calls `queue_route`, it looks up the **chosen node's entity id** at tile `goal` and calls **`queue_route(villager, node_id)`** (a stand-next-to goal, Pathfinding & Movement Core Rule 5) — **never** the tile `goal` (which is occupied by the node and would be refused `"blocked"`) and **never** `target` (the workplace building).

   **Phase mapping to Gathering & Carrying:**

   | Workplaces phase | Gathering & Carrying phase | Exact differences |
   |---|---|---|
   | `0 seeking` | *(none — unique to Workplaces)* | Checks `load == carry_capacity` first (straight to phase 3 before searching); otherwise counts down `timer` and runs Rule 8 / Rule 10. `goal` is `none`. |
   | `1 to_node` | `0 to_node` (Core Rule 4) | `target` is the workplace; `goal` holds the chosen node's tile and `queue_route` is called with the live node's entity id (`node_id`) looked up at `goal`, never the tile or building. If the node is gone, follows Rule 9 instead of G&C's `RETARGET_RADIUS` / `finishing`. |
   | `2 working` | `1 working` (Core Rules 5–6) | Work phase (activity `working`). If the node is gone, follows Rule 9 instead of G&C's `RETARGET_RADIUS` / `finishing`. |
   | `3 to_store` | `2 to_store` (Core Rules 7–8) | On empty load (`load == 0`), clears stale route/request and `goal = none`, and returns to **phase 0 (`seeking`)**, not phase 1 (`to_node`). No `finishing` phase exists here. |
   | `4 putting_down` (transient) | `3 putting_down` (Core Rule 10, transient) | On result `full` (including exact fit, Storage Core Rule 4), clears stale route/request and `goal = none`, sets `timer = 0`, and returns to **phase 0 (`seeking`)** in the same call to choose again. On result `partial` or `refused` (Storage Core Rule 4), calls `end_job("no store")` and releases the place (Storage & Stockpiles, Core Rule 5). |

7. **Phase 0 (`seeking`) and the retry timer.** In phase 0:
   - **(a) Full load first:** if the worker's carried load equals `carry_capacity` (`load == carry_capacity`), it does **not** choose any node — it clears the movement route and pending request (Rule 6), keeps `goal = none`, sets `timer = 0`, enters **phase 3 (`to_store`)**, and runs phase 3 immediately in the same workplaces-slot call (depositing in the same tick if next to a built store, else queuing the route to the nearest built store or ending with `no store` if none exists; matching Gathering & Carrying Core Rule 2 and `src/sim/systems/camps.ts`).
   - **(b) Retry timer:** otherwise (`load < carry_capacity`), if `timer > 0`, `timer` counts down by 1 and the worker waits; when `timer` is 0, the worker looks for a node (Rule 8). A newly assigned worker starts with `timer = 0`, so it acts at once in the next workplaces slot.

8. **Choosing the node.** Called from phase 0 only when `load < carry_capacity`. The worker chooses, among the nodes that **exist and still hold at least 1 unit**, those within the camp's radius, and from them the one nearest to the worker's own tile (the squared distance in tiles; ties: the lowest node id), with this filter: if the worker carries a load (`0 < load < carry_capacity`), only nodes of **the same resource** are eligible. A node is **within the camp's radius** when its tile is at most `work_radius` tiles from the **centre of the camp's footprint**, computed in integers: with the anchor `(ax, az)` and the rotated footprint `fw × fh`, the centre in half-tiles is `(2·ax + fw − 1, 2·az + fh − 1)`, the node's tile `(nx, nz)` in half-tiles is `(2·nx, 2·nz)`, and the node is in range when `dx² + dz² ≤ 4 · work_radius²` with `dx`, `dz` the differences in half-tiles. When a node is chosen:
   - first clear the movement route (`path` empty, `dest = none`, `result = none`) and pending request (`route_goal = none`, `requested_at = none`) (Rule 6);
   - write the chosen node's tile into `goal`, set `phase = 1`, and run phase 1 immediately in the same workplaces-slot call:
     - if the worker already stands on an orthogonal neighbour of the chosen node's tile (next to the node, with an empty route), enter **phase 2 (`working`)** at once with `timer = unit_ticks` (Gathering & Carrying, Core Rule 4(b)) and **queue no route** (the first work tick is the next tick);
     - otherwise, look up the chosen node's entity id (`node_id`) at tile `goal` and call **`queue_route(villager, node_id)`** (Villager Jobs, Core Rule 9; stand-next-to goal, Pathfinding & Movement Core Rule 5).

9. **When the node is gone, empty-load `to_store`, and after a deposit.**
   - **Node gone (phase 1 or 2):** when the chosen node at `goal` is gone (used up or removed) while the worker is in phase 1 or 2, it does **not** end its job: it first clears the movement route (`path`, `dest`, `result`) and pending request (`route_goal`, `requested_at`), sets `goal = none` and `timer = 0`, and: if it carries a load (`load > 0`), it enters **phase 3 (`to_store`)** and runs phase 3 immediately in the same call; if it carries no load (`load == 0`), it enters **phase 0 (`seeking`)** and runs phase 0 immediately in the same call.
   - **Phase 3 with an empty load:** if a worker in phase 3 (`to_store`) has `load == 0`, it clears the movement route and pending request, sets `goal = none` and `timer = 0`, enters **phase 0 (`seeking`)** (not phase 1), and runs phase 0 immediately in the same call.
   - **After a full deposit (phase 4):** after `deposit(villager)` returns `full` (including exact fit; the load is now 0), the worker clears the movement route and pending request, sets `goal = none` and `timer = 0`, enters **phase 0 (`seeking`)**, and runs phase 0 immediately in the same call to choose again (the nearest node may be the same one). A worker never ends its job solely because a node is gone.

10. **When nothing is in range and job-ending paths.**
    - **Nothing in range:** when Rule 8 finds no eligible node: if the worker carries a partial load (`0 < load < carry_capacity`), it clears the movement route and pending request, sets `goal = none` and `timer = 0`, enters **phase 3 (`to_store`)**, and runs phase 3 immediately in the same call (carrying the load to the nearest built store and putting it down, after which a `full` result returns to phase 0 with `load = 0` (`partial` or `refused` ends `no store` retaining the remainder) so the filter no longer applies and it looks for any node); if the worker carries nothing (`load == 0`), it keeps `goal = none` and waits with `timer = WAIT_TICKS` (20 ticks, 2 s) in phase 0.
    - **Job-ending paths (every path calls `end_job`, releases the place per Rule 5, and leaves the villager idle keeping its load or remainder):**
      - *No built store:* in phase 3 (`to_store`), if the faction has no built store, `end_job(villager, "no store")` runs at once (Gathering & Carrying, Core Rule 7(c)).
      - *Full store or integer ceiling:* in phase 4 (`putting_down`), if `deposit(villager)` returns `partial` or `refused` under Storage & Stockpiles Core Rules 4–5, `end_job(villager, "no store")` runs.
      - *Unreachable node or unreachable store:* if a queued stand-next-to route to the chosen node (phase 1) or to the nearest built store (phase 3) is refused with `"unreachable"` in the `jobs` slot (stand-next-to routes never return `"blocked"`, Pathfinding & Movement Core Rule 10), Villager Jobs Core Rule 9 calls `end_job(villager, "unreachable")`. Ending the job on an unreachable node is a deliberate difference from prototype `src/sim/systems/camps.ts` (which retries after `RETRY_TICKS`).
      - *Workplace gone:* if the workplace no longer exists, `end_job(villager, "target gone")` runs (Rule 5).

11. **The work is the same work.** The gathering time of a unit (`unit_ticks` from Terrain and the Content Database), the load of 5, the deposit and the capacity of the stores are exactly those of Gathering & Carrying and Storage & Stockpiles; assigned workers get no bonus or malus in Milestone 1. Goods move only through `take_unit` and `deposit` (Resources & Goods, Core Rule 4).

12. **Many workers.** Up to `max_workers` workers may serve one workplace and several workplaces may overlap in range; they share nodes (Gathering & Carrying, Core Rule 11). Within the workplaces slot of each tick they act in ascending id order; gathering has already run, regardless of worker id (Simulation Core Core Rule 3).

13. **Era requirement.** Leaving the Stone Age needs 2 Gatherers' Camps (Content Database): Era Progression counts built workplaces of a type; this system adds nothing to that count.

14. **Same road for every faction.** A rival's workplaces, assignments and workers follow the same rules (Simulation Core, Core Rule 8).

### States and Transitions

| State of a worker | Meaning | Enters when | Leaves when |
|---|---|---|---|
| Seeking (phase 0) | Checking for a full load, waiting on `WAIT_TICKS`, or looking for a node (`goal = none`) | Assigned; a node is gone with no load; phase 3 with empty load; after a full deposit (phase 4) | Full load (to phase 3, same tick); a node is chosen (to phase 1, or straight to phase 2 if already adjacent); no eligible node in range with a partial load (to phase 3, same tick) |
| Working loop (phases 1 to 4) | The Gathering & Carrying loop on the chosen node or store (`1 to_node`, `2 working`, `3 to_store`, transient `4 putting_down`) | A node is chosen (phase 1 or 2), or a full/partial load is carried to a store (phase 3) | Node gone with no load, phase 3 with empty load, or full deposit done (back to phase 0); any job-ending path below |
| Released | The job changed or ended; workplace place removed in the same step | A new order (`set_job`), `unassign` (`finished`), refused route to node or store (`unreachable`), no built store or partial/refused deposit (`no store`), workplace gone (`target gone`) | — |

| State of a workplace | Meaning |
|---|---|
| Open | `free` is above 0 |
| Full | `free` is 0: an `assign` with no listed valid unit already assigned to this building is rejected `no free place` (a list containing at least one unit already assigned to this building is accepted as a no-op for those units, skipping any new units with `"workers skipped"`) |

### Interactions with Other Systems

| System | Direction | What is exchanged | Owner of the interface |
|---|---|---|---|
| Villager Jobs | both | The job kind `assigned`, `set_job`, `end_job`, `queue_route`; the release of a place when the job changes or ends; the use of `goal` for the node tile (adopted in Villager Jobs Core Rule 1) | Villager Jobs (the framework), this document (the loop) |
| Gathering & Carrying | out | The gather loop and its phases (Core Rules 4 to 8 and 10), reused for the chosen node; `take_unit` and `deposit` through it | Gathering & Carrying |
| Construction | in | Which buildings are built; the building record that carries the workers list; the anchor and rotation for the centre | Construction (the record), this document (the workers slice) |
| Selection & Commands | in | The commands `assign` and `unassign` and their refusals `target gone`, `not owner`, `no free place` | Selection & Commands (the commands), this document (the checks and effect) |
| Content Database | in | `max_workers`, `work_radius` of each building (Gatherers' Camp 4 and 10) | Content Database |
| Resources & Goods, Storage & Stockpiles | in | The goods operations (`take_unit`, `deposit`), store capacity, and partial/refused deposit endings (`no store`) | Those systems |
| Pathfinding & Movement, Terrain, Biomes & Modifiers | in (indirect) | Stand-next-to routes (`node_id`, `store_id`) through Villager Jobs; `unit_ticks` through Gathering & Carrying | Those systems |
| World & Map Generation, Simulation Core | in | The live nodes come from the state (Simulation Core, Core Rule 1); tile queries from World; proposed `"workers skipped"` `(faction, building, count)` event | Simulation Core, World & Map Generation |
| Era Progression | out | The count of built workplaces (a requirement) | Era Progression (*not yet designed*) |
| HUD & Era Panel | out | `workers / max_workers`, the number of seeking and working workers, `"workers skipped"` `(faction, building, count)` (*proposed contract*) | HUD & Era Panel |
| Save/Load | out | The workers lists and `assigned` job records, saved and validated (proposed validation: job schema adopted in Villager Jobs Core Rule 1: valid saved phases `0..3`, phase `4` refused, per-phase `goal` invariant; proposed structural workers-list checks; value-only `max_workers` decrease loads with warning) | Save/Load |

## Formulas

**Free places:** `free(w) = max(0, max_workers(type(w)) − |workers(w)|)` (never negative; `0` if a value-only content update lowered `max_workers` below a saved `|workers|`).

**In range:** with the centre in half-tiles `C = (2·ax + fw − 1, 2·az + fh − 1)` and the node tile in half-tiles `N = (2·nx, 2·nz)`: `in_range = (N.x − C.x)² + (N.z − C.z)² ≤ 4 · work_radius²`.

**Nearest node to the worker:** the eligible node with the smallest `(vx − nx)² + (vz − nz)²` (tiles), ties the lowest node id.

**The cycle:** a worker's cycle is the cycle of Gathering & Carrying (`load_ticks + walking + 2 queue ticks` when `D > 0`, or `load_ticks = 40` ticks on lowland when `D = 0`) plus, after each deposit, a same-tick return to phase 0 that chooses a node at once (no extra wait when a node is in range). With nothing in range and an empty load it waits `WAIT_TICKS` between looks.

**Variables**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `max_workers` | int | 0 upward (4 for the Camp) | Content Database (building table) | Places of a workplace |
| `work_radius` | int | 1 upward (10 for the Camp) | Content Database (building table) | Tiles around the camp's centre |
| `WAIT_TICKS` | int | 20 (5 to 100) | constant (tuning) | Ticks between looks when no node is in range |
| `workers(w)` | list of ids | 0 to `max_workers` in normal play (may exceed `max_workers` after a value-only content update) | building record (state) | Assigned villagers, in order of assignment |
| `phase` | int | `0` to `4` (`4` is transient; valid saved values at a frame boundary: `0, 1, 2, 3`) | job record | The phases of Rule 6 |
| `goal` | tile or `none` | chosen node tile inside the map in phases `1` and `2` (a tile whose node was just depleted remains valid); `none` in phases `0`, `3` and `4` | job record (adopted in Villager Jobs Core Rule 1) | Chosen node tile |

**Examples:**
- A Gatherers' Camp (2×2) at anchor (20, 20): the centre in half-tiles is (41, 41). A node at tile (27, 24) is at half-tile (54, 48): `13² + 7² = 218 ≤ 400`, in range (6.5 and 3.5 tiles away); a node at tile (31, 24): `21² + 7² = 490 > 400`, out of range.
- A camp with 0 workers and 6 units selected: the first 4 in list order are assigned, 2 are skipped and `"workers skipped"` `(faction, building, 2)` is added.
- A worker carrying 5 wood (full load) assigned to a camp with a fir in range: in phase 0 it skips choosing any node, enters phase 3 (`to_store`), deposits immediately if next to a built store or queues a route to the nearest built store, and chooses a node only after depositing.
- A worker carrying 3 wood with only a rock and a berry bush in range: it carries the wood to the store first, puts it down, then chooses the nearest node of any kind.

## Edge Cases

- **If a camp is full**: an `assign` whose valid units include none already assigned to this camp is rejected `no free place` and nothing changes; if the list includes at least one unit already assigned to this camp, the command is accepted (already-assigned units are a no-op, and any other listed units that do not fit are skipped keeping their previous jobs with `"workers skipped"` `(faction, building, count)`). With some free places, already-assigned units keep their places without consuming a free place, the first `free` new units in list order are assigned, and any remaining new units are skipped with `"workers skipped"`.
- **If the worker is given any other order**: its place is released at once and it follows the new order, keeping its load.
- **If the same units are assigned again to the same camp**: accepted no-op; they keep their places, phases, `goal` and routes unchanged, even when the camp is full (Rule 3(a); Villager Jobs, Core Rule 3).
- **If `unassign` has invalid or mixed units**: if every listed unit is gone, rejected `"target gone"` (nothing changes); if any remaining listed unit belongs to another faction, the whole command is rejected `"not owner"` (nothing changes); individual gone units among valid ones are skipped; own assigned workers release their places and end with `end_job("finished")` keeping their loads; own villagers that are not assigned are left unchanged with no event (Rule 3(b)).
- **If a worker is reassigned to another camp**: it takes a place there only if one is free (checked before the change); then the old place is released and the new one taken in the same step.
- **If a worker carrying a full load (`load == carry_capacity`) is assigned to a camp**: phase 0 sends it straight to phase 3 (`to_store`) before choosing any node (depositing immediately if next to a built store, else queuing a route to the nearest store), so `take_unit` is never called at capacity (Rule 7(a)).
- **If a worker already stands next to the chosen node when Rule 8 picks it**: with its route cleared, phase 1 enters phase 2 (`working`) immediately with `timer = unit_ticks` and queues no route (Rule 8; Gathering & Carrying, Core Rule 4(b)).
- **If no node is in range**: with a partial load the worker delivers it first (phase 3) and then looks for any node; with no load it waits `WAIT_TICKS` in phase 0 with `goal = none` and looks again; nothing is lost; the HUD can show "no resources in range" (Rule 10).
- **If a node is used up while the worker walks or works**: it clears any stale movement route and pending queued request, sets `goal = none`, finishes the load logic of Rule 9 (phase 3 if carrying, else phase 0), and chooses again.
- **If a worker in phase 3 (`to_store`) has an empty load**: it clears any stale route and pending request, sets `goal = none`, and returns to phase 0 (`seeking`), not phase 1 (Rule 9).
- **If a chosen node or the nearest store is unreachable**: the queued stand-next-to route is refused `"unreachable"` in the `jobs` slot, Villager Jobs ends the job with `"unreachable"`, the place is released, and the villager is idle keeping its load (Rule 10).
- **If there is no built store, or a deposit is partial or refused (store full or integer ceiling)**: `end_job(villager, "no store")` runs, the place is released, and the villager is idle keeping its load or remainder (Rule 10; Storage & Stockpiles, Core Rule 5).
- **If the workplace is removed** (in a later milestone): every assigned worker ends with `end_job("target gone")` and its assignment is dropped (Rule 5).
- **If the workplace is not built yet** (a site): `assign` is rejected `target gone` (the order for a site is `build`).
- **If the faction has several camps in range of the same nodes**: workers of different camps share nodes (Gathering & Carrying, Core Rule 11).
- **If the game is paused or loaded**: nothing advances; the saved workers lists, phases (`0, 1, 2, 3`; transient phase `4` is invalid and refused on load), `goal` and timers resume; a worker waiting in phase 0 keeps its timer.
- **If a content update lowers `max_workers` (while `max_workers ≥ 1`) below a saved `|workers|`**: the save loads with the content-changed warning (Content Database, Core Rule 9) and `free = 0`; existing workers keep working and no new villager can be assigned until places open (Rule 2).
- **If a camp's footprint would change by a content update**: only value changes apply; the centre is computed from the current footprint (Construction, Core Rule 15 refuses a footprint that no longer fits).

## Dependencies

| System | Type | Notes |
|---|---|---|
| Villager Jobs | Hard | The job kind `assigned` (its Table of kinds lists this system as the owner), `set_job`, `end_job`, `queue_route` and the place release rule. |
| Construction | Hard | Which buildings are built and the building record that holds the workers list. Its document lists Workplaces & Assigned Workers as a reader of `built`. |
| Gathering & Carrying | Hard | The gather loop (Core Rules 4 to 8 and 10) reused for the chosen node. |
| Resources & Goods | Hard | `take_unit` and `deposit` through the loop. |
| Content Database | Hard (data) | `max_workers`, `work_radius`. |
| Storage & Stockpiles | Soft | The stores workers deliver to, their capacity, and partial/refused deposit endings (`no store`). |
| Selection & Commands | Soft upstream | `assign`, `unassign` and the right-click rule on a workplace. |
| Simulation Core, World & Map Generation | Soft | The state (live nodes, building records), the workplaces slot, proposed `"workers skipped"` event, and tile queries. |
| Save/Load | Soft | Saves and validates the workers lists and `assigned` job records (proposed validation in Core Rules 2 and 6). |
| Pathfinding & Movement, Terrain, Biomes & Modifiers | Soft (indirect) | Stand-next-to routes (`node_id`, `store_id`) through Villager Jobs; `unit_ticks` through Gathering & Carrying. |
| Era Progression, HUD & Era Panel | Downstream (not yet designed) | The count of workplaces and the display. |

The systems index lists Workplaces & Assigned Workers (row 13) as depending on Villager Jobs, Construction, Resources & Goods and Content Database; it also depends on Gathering & Carrying (the loop), Storage & Stockpiles, Simulation Core and Save/Load, see Open Questions.

## Tuning Knobs

| Knob | Default | Safe range | Affects |
|---|---|---|---|
| `max_workers` of the Gatherers' Camp | 4 | 1 to 12 | How much one camp can automate (Content Database). |
| `work_radius` of the Gatherers' Camp | 10 tiles | 4 to 30 | How far from the camp workers go: large radii let one camp serve a whole forest but lengthen carries (Content Database). |
| `WAIT_TICKS` | 20 (2 s) | 5 to 100 | How often a worker with nothing to do looks again (low: more checks; high: slower to notice a new node). |

## Visual/Audio Requirements

- **Visual:** the selected camp shows its work radius as a faint ring on the ground and its workers as small markers; a worker looks like any villager gathering (the tool of the node's resource); a workplace with a free place has a small visible mark in the selection panel. A worker waiting with nothing in range stands idle beside the camp's side.
- **Audio:** the sounds are Gathering & Carrying's; a soft cue when a place is filled is Audio's decision.

## Game Feel

Assigning is one right click for any number of villagers and the result is immediate: the workers start working in the next tick, with no walk to the camp first. After that the player is free. The radius ring makes the choice of the camp's place a readable decision, and a camp that has used up its forest announces it with a quiet hint, not an alarm.

## UI Requirements

The selection panel of a workplace shows `workers / max_workers`, the list of workers, the radius ring and, per worker, a short state (gathering wood, carrying, waiting: no resources in range). A right click with villagers on a workplace with free places assigns them; one on a full workplace shows "no free place". The HUD shows the hint for skipped workers ("2 villagers did not fit"). Text at least 16 px at 1080 p (art bible).

## Cross-References

| This document says | Source | File |
|---|---|---|
| The Gatherers' Camp: 4 workers, radius 10 tiles, 40 wood and 10 stone, 200 build ticks; 2 camps to leave the Stone Age | Content Database, Milestone 1 data set | `design/gdd/content-database.md` |
| Assigned target/goal schema adopted in Villager Jobs Core Rule 1; place release and repeated assign no-op; no synchronous assign route, first non-adjacent node route queued in workplaces | Villager Jobs, Core Rules 1, 3, 5 and 9; this document Core Rules 4 and 8 | `design/gdd/villager-jobs.md` |
| The gather loop, its phases, stale-route clearing, store choice and rules; units may share a node; transient `putting_down` refused on load | Gathering & Carrying, Core Rules 1, 2, 4 to 8, 10 and 11 | `design/gdd/gathering-carrying.md` |
| Adopted `full`/`partial`/`refused` deposit results, caller endings and construction-slot capacity activation | Storage & Stockpiles, Core Rules 4–7 | `design/gdd/storage-stockpiles.md` |
| Stand-next-to goals (entity id, never tile; never `"blocked"`) | Pathfinding & Movement, Core Rules 5 and 10 | `design/gdd/pathfinding-movement.md` |
| `assign` and `unassign` and their refusals (`target gone`, `not owner`, `no free place`), skipping gone units, right-click rule on a workplace, `faction` on rejection events | Selection & Commands, Core Rules 8, 11, 12 and 14 | `design/gdd/selection-commands.md` |
| The building record and the `built` flag | Construction, Core Rules 1, 8 and 15 | `design/gdd/construction.md` |
| State validation on load and content-update warning | Save/Load, Core Rule 7 steps 4 and 7 | `design/gdd/save-load.md` |
| The prototype's assigned workers, full-load check, radius rule and retry (note: ending on an unreachable node here deliberately differs from `camps.ts` line 85 retrying after `RETRY_TICKS`) | Prototype | `src/sim/systems/camps.ts`, `src/sim/systems/commands.ts` |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4) with a small fake game; **R** = review or screenshot; **N** = provisional until an owner document of an interface exists.

| # | Criterion | Type |
|---|---|---|
| 1 | GIVEN a built Gatherers' Camp and 6 selected villagers, WHEN `assign` is applied, THEN the first 4 in list order are assigned (jobs `assigned`, phase 0, `goal = none`, appended to the workers list in that order), the other 2 keep their jobs, and the event `"workers skipped"` `(faction, building, 2)` is added; GIVEN the camp now full and another new villager, THEN `assign` is rejected `no free place` and nothing changes; GIVEN the camp full and a mixed list of one villager already assigned to this camp and one new villager, THEN the command is accepted: the already-assigned villager is unchanged (no-op), the new villager keeps its previous job, and `"workers skipped"` `(faction, building, 1)` is added. | A (`"workers skipped"` is N) |
| 2 | GIVEN a camp under construction, a camp of another faction and a Hut, WHEN `assign` is applied to each, THEN `target gone` (the site and the Hut), `not owner` for the whole command (the other faction), and the world hash is unchanged. | A |
| 3 | GIVEN `unassign` with a list whose units are all gone, WHEN applied, THEN it is rejected `"target gone"` and the world hash is unchanged; GIVEN `unassign` with a list containing a unit of another faction alongside own assigned workers, THEN the whole command is rejected `"not owner"` and the world hash is unchanged; GIVEN `unassign` with one gone unit, one own assigned worker carrying a load and one own non-assigned villager, THEN it is accepted: the gone unit is skipped, the assigned worker releases its place and ends with `end_job("finished")` keeping its load, and the non-assigned villager is unchanged with no event. | A |
| 4 | GIVEN an assigned worker and any other order (`move`, `gather`, `build`, `assign` to another camp, `unassign`), WHEN it is applied, THEN the place is released at once, the load is kept, and the free places rise by one; GIVEN `assign` to a full camp from another camp, THEN it is rejected `no free place` and nothing changes (the old place is kept); GIVEN a repeated `assign` of an already-assigned worker to the same camp (even when full), THEN it is an accepted no-op (place, phase, `goal` and route unchanged, no `"workers skipped"` event). | A |
| 5 | GIVEN a camp at anchor (20, 20) (2×2, radius 10) and nodes at tiles (27, 24) and (31, 24), WHEN a worker looks for a node, THEN only (27, 24) is in range (`218 ≤ 400` against `490 > 400`); GIVEN equal distances, THEN the lowest node id is chosen. | A |
| 6 | GIVEN a worker assigned while carrying a full load (5 wood) and a fir in range, WHEN phase 0 runs, THEN it goes straight to phase 3 (`to_store`) before choosing any node (never calling `take_unit`), depositing in the same tick if next to a built store or queuing a route to the nearest built store; GIVEN a worker carrying 3 wood, a rock and a bush in range and no tree, WHEN phase 0 runs, THEN it carries the 3 wood to the nearest store first and after a `full` deposit chooses the nearest node of any kind. | A |
| 7 | GIVEN a worker walking in phase 1 or working in phase 2 at a node that is used up, WHEN the node is gone, THEN its movement route and pending queued request are cleared, `goal` is set to `none`, and the worker does not end its job: with a load it enters phase 3 (`to_store`) first, then after a `full` deposit returns to phase 0 with `timer = 0` and chooses again; with no load it enters phase 0 immediately; with no node in range it waits 20 ticks and looks again; GIVEN a worker in phase 3 with an empty load, THEN it clears its route and `goal` and returns to phase 0 (`seeking`), not phase 1. | A |
| 8 | GIVEN a newly assigned worker with a load below capacity, WHEN the next workplaces slot runs, THEN it looks at once (`timer = 0`) and is not walked to the camp first: with a node in range and not adjacent, it enters phase 1 and calls `queue_route(villager, node_id)` with the chosen **node's entity id** (stand-next-to, never the tile or the building); if it already stands orthogonally adjacent to the chosen node with an empty route, it enters phase 2 (`working`) at once with `timer = unit_ticks` and queues **no** route. | A |
| 9 | GIVEN a camp with 4 workers, 4 firs (40 units each) on lowland grass, each worker standing next to a fir and a built store (`D = 0`, storage capacity ≥ 250), starting in phase 2 with `timer = 8` (tick 1 is the first work tick), WHEN 320 ticks run, THEN each worker completes 8 loads (40 ticks/load), wood stock grows by exactly `+160` (all 4 firs depleted at tick 320), and the conservation rule of Resources & Goods holds every tick. | A |
| 10 | GIVEN an assigned worker whose queued stand-next-to route to its chosen node (phase 1) or to the nearest store (phase 3) is refused `"unreachable"`, WHEN the `jobs` slot runs, THEN `end_job("unreachable")` runs, its place is released, and it is idle keeping its load; GIVEN no built store or a partial/refused deposit at a full store, THEN `end_job("no store")` runs, its place is released, and it is idle keeping its load or remainder; GIVEN its workplace removed, THEN `end_job("target gone")` runs and its assignment is dropped. GIVEN result `full`, including exact fit, THEN the place is kept and phase 0 resumes in the same call. | A |
| 11 | GIVEN a saved game with workers in phases `0, 1, 2` and `3` (with valid `goal` per phase and timers), WHEN it is loaded and 100 ticks run, THEN the state hash equals that of an uninterrupted game; GIVEN a saved `assigned` job with transient `phase = 4`, a `phase` outside `0..3`, `goal != none` in phase `0` or `3`, `goal = none` in phase `1` or `2`, or a workers list with a villager not assigned to that building, an id of another faction, a duplicate id, or workers on a non-workplace (`max_workers == 0`), THEN the load is refused (Save/Load job-schema validation adopted in Villager Jobs Core Rule 1 (workers-list validation remains proposed)); GIVEN a value-only content update lowering `max_workers` (≥ 1) below saved `|workers|`, THEN the save loads with the content-changed warning and `free = 0`. | A (workers-list validation remains N; job-schema validation is adopted) |
| 12 | GIVEN two games with the same commands at 1x and 3x, WHEN both reach the same tick, THEN their state hashes are equal. | A |
| 13 | GIVEN a screenshot of a camp with 4 workers at their trees and the radius ring shown, WHEN it is retained in `production/qa/evidence/`, THEN the ring, the workers and the panel are readable. | R (panel is N) |

Coverage: 1-4 cover `assign`, `unassign`, validation refusals and place release; 5-6 cover node choice, radius, full-load and partial-load filters; 7-8 cover phase transitions, node-gone recovery, stale-route clearing, node-id routing and immediate adjacency; 9-10 cover production, conservation and adopted deposit-result job-ending/release paths; 11-12 cover saving, adopted per-phase goal/resource schema validation, proposed workers-list validation, content updates and determinism; 13 covers the look.

## Open Questions

- **Villager Jobs alignment (resolved).** Core Rules 4/8 routing and the phase-dependent goal are adopted in Villager Jobs Core Rules 1 and 9.
- **The `goal` field (adopted in Villager Jobs Core Rule 1).** The chosen node tile is retained in phases 1/2 and cleared to none in all other phases.
- **Resource preference per workplace.** The Camp takes any resource; later buildings (a woodcutter, a quarry) may want one resource; a field of the building table would say so (Owner: Content Database).
- **Workplaces that make goods.** Mines and crafting (Production & Recipes, Vertical Slice) will give workplaces recipes and inputs; this system is only the assignment part.
- **A worker that is far away.** Workers start where they stand and walk to the nodes; a long first walk is accepted; a "go to the camp" rule is not needed.
- **Many workplaces.** The radius overlap and the nodes shared between camps may need a rule against two camps stripping one forest; a playtest question.
- **Proposed contracts.** The workers list in the building record and its validation (Construction, Save/Load); the event `"workers skipped"` `(faction, building, count)` (Simulation Core); the HUD panel; the Era Progression count of workplaces.
- **Systems index and registry.** Row 13 should also list Gathering & Carrying, Storage & Stockpiles, Simulation Core and Save/Load. No new registry entry is needed now, but `design/gdd/workplaces-workers.md` should be appended to `referenced_by` of `tick_hz` in `design/registry/entities.yaml` upon approval (20 ticks = 2 s, 200 build ticks = 20 s at 10 Hz).

- **Keeping a camp assignment while storage-blocked (W-D2): DEFERRED to playtesting.** No new blocked-assignment state is decided; current partial/refused deposits end the job and release the place.
- **Reachable-store fallback (W-D3): DEFERRED to playtesting.** Trying another reachable store after the nearest fails is not decided; current route-refusal ending remains.
