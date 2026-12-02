# Construction

> **Status**: Approved
> **Author**: user + Claude (autonomous mode)
> **Last Updated**: 2026-12-02
> **Last Verified**: 2026-12-02
> **Implements Pillar**: Pillar 1 (direct control: the player places a building and sends builders), Pillar 2 (physical logistics: a building rises where villagers work, paid for in real goods), Pillar 3 (slow progression: every building is earned and takes visible time)

## Summary

Construction is how the village grows new buildings. It owns the placement rules (where a building may stand), the `place_building` command and its checks, the **construction site** (a building that exists but is not finished), the job kind `build` (builders walk next to the site and add progress), and the moment a building becomes **built**, when its effects start (housing, storage, workplaces). A building's cost is paid in full when it is placed, builders add one point of progress per tick each, and the building rises in the drawing in proportion to its progress. Nothing is refunded and nothing can be cancelled in Milestone 1.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Simulation Core, Villager Jobs, Resources & Goods, World & Map Generation, Terrain, Biomes & Modifiers, Pathfinding & Movement, Content Database`

## Overview

The player chooses a building from the build menu, a ghost follows the cursor, a click places it (Selection & Commands, placement mode), and the village pays its cost in wood and stone straight away (Resources & Goods, Core Rule 6). A **site** appears on the ground: the building exists, occupies its footprint, is drawn half-built and does nothing yet. Villagers sent to **build** walk next to it and each adds one point of progress per tick; a Hut needs 150 points (15 s of one builder, 5 s of three), a Stockpile 80, a Gatherers' Camp 200. When the progress reaches the build ticks, the building is **built**: it houses people, holds goods, or takes workers, according to its entry in the Content Database.

The placement rules keep the diorama readable and the logistics honest: a building stands only on buildable ground (grass, steppe, sand, earth; not rock, snow or water), on free tiles inside the map, on ground that is level enough (at most 2 cubes of tile-height difference under the footprint), with at least one free tile beside it where builders and carriers can stand. A building that does not fit says why.

This system owns the **rules and the records of buildings**; it does not own what a finished building does (Housing & Population Growth, Storage & Stockpiles, Workplaces & Assigned Workers), the goods (Resources & Goods), the routes (Pathfinding & Movement) or how it looks (Voxel Rendering & Models).

## Player Fantasy

You decide where the village grows. You pick a spot, the foundations appear, and your villagers walk over, hammer in hand, and a hut rises layer by layer in front of you. It cost real wood, it takes real time, and when the last layer lands the new roof is yours to fill.

## Detailed Design

### Core Rules

1. **Buildings are records of the state.** Every building, finished or not, is a record in the game state (Simulation Core, Core Rule 1): its id, its faction, its type (a Content Database id), its **anchor tile** (the north-west corner tile of its footprint), its **rotation** (0 to 3 quarter turns clockwise), its **progress** (build points done, an integer 0 or more; 0 to the type's `build_ticks` in normal play) and its **built** flag. The record is saved and hashed. Other systems add their own slices to it (workers: Workplaces & Assigned Workers). A building with `built` false is a **site**.

2. **The footprint.** The footprint of a building is a rectangle of tiles starting at the anchor: `w × h` tiles for rotation 0 and 2, and `h × w` for rotation 1 and 3, where `w × h` is the footprint in the Content Database (all footprints are square in Milestone 1: Chief's Hut 5×5, Hut 4×4, Stockpile and Gatherers' Camp 2×2). Every footprint tile is **occupied** while the building exists (site or built): villagers cannot enter it (Pathfinding & Movement, Core Rule 2).

3. **The cursor tile and the anchor.** The `place_building` command carries the **cursor tile** the player chose (Selection & Commands, Core Rule 15). The anchor is `cursor − ((fw − 1) // 2, (fh − 1) // 2)` with `fw × fh` the rotated footprint: the cursor tile is the centre tile of an odd footprint and the **north-west (upper-left)** tile of the central 2×2 of an even one. So a 5×5 Chief's Hut with its centre on tile (64, 64) has the anchor (62, 62) and the tiles 62 to 66 in x and z (World & Map Generation, Open Questions: the start tile is the hut's centre).

4. **Placement rules (the checks).** Before the placement rules run, a direct `place_building` command with an unknown `faction`, an unknown `building_type` in Content Database, or a `rotation` outside the integers `0..3` is rejected whole with `"invalid command"` (changing nothing, world hash unchanged). Otherwise, a building of type `T` with rotation `r` and cursor tile `c` can be placed by faction `f` when, in this order, the first rule that fails gives the reason shown to the player: (a) **buildable by the player**: the type's Content Database entry says the player may build it (the Chief's Hut is placed only at the start): reason "cannot be built"; (b) **unlocked**: Construction reads the faction's current era from the faction record in game state (a proposed state field written by Era Progression) and asks the **Content Database** whether `T` is unlocked in that era or an earlier one (Content Database, Core Rule 5 and Interactions: a one-way query resolving the systems-index cycle; Milestone 1: all four buildings unlock in `stone`): reason "not unlocked yet"; (c) **inside the map**: every footprint tile satisfies `in_bounds`: "outside the map"; (d) **buildable ground**: every footprint tile satisfies `is_buildable` (World & Map Generation: grass, steppe, sand and earth; not rock, snow, shallow or deep water): "the ground cannot be built on"; (e) **free**: no footprint tile is occupied by a building (site or built) or holds a **live resource node** in the game state (Simulation Core, Core Rules 1 and 12; depleted and removed nodes no longer occupy their tile): "the tiles are occupied"; (f) **level enough**: the difference between the highest and the lowest `height(tile)` over the footprint is at most `PLACE_MAX_SLOPE_CUBES` (2): "the ground is too steep"; (g) **access**: at least one tile orthogonally adjacent to the footprint is inside the map, walkable and unoccupied (so builders and carriers can stand beside it): "no room beside it"; **affordable (before check h)**: the faction can pay the cost (`can_afford`, Resources & Goods, Core Rule 7): "not enough [good]" with the shortfall; (h) **Chief’s Hut birth-ring access**: apply the adopted rule below, only after all the earlier checks, including affordability, pass.

**Check 4(h), adopted birth-ring protection.** Evaluate the candidate footprint as occupied, together with all existing sites and built footprints, before spending goods or creating the site. For every faction's lowest-id built Chief's Hut (the birth source in Housing & Population Core Rules 3–4), retain at least one free birth-ring tile reachable by a 4-neighbour path from outside. The ring is exactly Housing Core Rule 4's orthogonally adjacent tiles; free means in bounds, walkable and without a building/site or live resource node, using Pathfinding occupancy (units do not block). A path uses the same free tiles. Outside means a free walkable tile whose minimum Manhattan distance to any Chief's Hut footprint tile is more than 2 tiles. A free ring tile enclosed by footprints therefore does not count. Refuse when no ring tile has such a path: **"it would block the Chief's Hut"**. This protects all factions' birth sources, including when a rival places nearby.

Use a multi-source flood fill from the free ring tiles, visited once in deterministic north/west/east/south order, stopping on reaching an outside tile. Cost is O(ring size + visited tiles), with at most **1,024 visited tiles per protected Hut**; no global route search. Only distances 1 and 2 from the footprint can be explored before success (for the 5×5 Chief's Hut at most 48 such tiles), so the bound is sufficient; exhaust the frontier to prove refusal. If future footprints could exceed that bound, refuse conservatively when the budget is exhausted rather than accept without a witness. This check is read-only and identical in pre-check and command application.

5. **`place_building` and its refusals.** The command `{building_type, tile, rotation}` (Selection & Commands catalog) is checked by the read-only **pre-check** `can_place(f, T, c, r)` (Rule 4; adopted by Selection & Commands Core Rule 15, which supplies the player faction from its own state) and again when applied at its tick (Simulation Core, Core Rule 4); a failure rejects the command whole with the reason, nothing changes and the world hash is unchanged. When it passes, in the same step: the cost is **spent** (`spend`, all or nothing, Resources & Goods), and a new building record is created with a new id, the faction, the type, the anchor, the rotation, `progress` 0 and `built` false; the event "entity created" is added (Simulation Core, Core Rule 11). Two placements in the same tick are applied in queue order; the second may be refused because the first now occupies its tiles or took the goods.

6. **The job kind `build`.** `build` is a job kind of Villager Jobs (its Table of kinds) owned here, with `target` = the site and two phases: **0 `to_site`** (walking to, or waiting for a route to, a tile beside the site) and **1 `building`** (a work phase: the villager is beside the site and adds progress). The command `build {units, site}` (Selection & Commands) is validated at apply time in this order:
   - if `faction` does not exist, reject the whole command `"invalid command"` (changing nothing);
   - (a) **`target gone`**: if every listed unit is gone, or `site` does not exist, is not a building entity, or is already `built`, reject the whole command `"target gone"` (changing nothing);
   - (b) **`not owner`**: if any remaining listed unit belongs to another faction (Selection & Commands, Core Rule 12), or `site` belongs to a different faction than the command's `faction` (Simulation Core, Core Rule 4: the building it orders), reject the whole command `"not owner"` (changing nothing); any individual gone unit among valid ones is skipped;
   - (c) **repeated-order no-op and group `build` per-unit `unreachable` (a proposed refinement of Selection & Commands Core Rules 12 and 13 for non-`move` commands, Open Questions)**: for each remaining valid villager in list order, if its current job is already `(build, site, none)`, the order is an accepted **no-op** — `set_job` does not restart the job and Construction **skips** the route request so an in-progress path, pending search or phase is never reset (Villager Jobs, Core Rule 3). For each other valid villager, Construction calls `set_job(villager, build, site, none)` and requests the first route to a tile orthogonally adjacent to the site's footprint as a **command route** in step (b) (a search record served in the `jobs` slot of that tick; Pathfinding & Movement, Core Rules 5 and 13; Villager Jobs, Core Rule 9); an empty route when already beside the site is set at once. Whether a villager can reach the site is not known at the command: each unreachable valid villager ends its job with `end_job(villager, "unreachable")` (emitting `"villager idle"` with reason `"unreachable"`; a place in a workplace was already released by `set_job`) when its own search ends, while the other villagers proceed; the command is never rejected `"unreachable"` as a whole.

   The **pre-check** of a group `build` (proposed refinement of Selection & Commands Core Rule 13) runs checks (a) and (b) only and no route search; it never answers `"unreachable"`, because route searches are time-sliced (Pathfinding & Movement Core Rule 13). The `build` loop runs in the **construction slot** of the tick (after gathering), for every villager whose job is `build`, in ascending id order.

7. **The loop.** In the construction slot a builder: (a) if the site is gone or already built, ends the job with `finished` when it is built, or `target gone` when it no longer exists; (b) in phase 0, if it is beside the site and its route is empty it enters phase 1 (it adds progress from the next tick), otherwise it queues a route to a tile beside the site when it is not walking or waiting (Villager Jobs, `queue_route`); (c) in phase 1 it adds **`build_progress_per_tick`** to the site's `progress` (1 in the Content Database villager tuning): builders add up, each in ascending id order. A builder adds progress only while it stands beside the site with an empty route; a route refused by Pathfinding & Movement ends the job with `unreachable` (Villager Jobs, Core Rule 9).

8. **Completion.** At the start of the construction slot, before the builder loop, any site whose `progress` is already at or above its type's `build_ticks` (for example after a content update lowered `build_ticks`, Rule 15) is completed in ascending building id order: `progress` is set to `build_ticks`, `built` becomes true, and the event **"building completed"** (building id, type, faction) is added; all builders of that site then find it built in that same slot (Rule 7(a)) and end with `finished`. During the builder loop, when a builder's addition brings a site's `progress` to or above `build_ticks`, `progress` is set to `build_ticks`, `built` becomes true **at that moment, in the construction slot**, the event **"building completed"** (building id, type, faction) is added, and **the builder that added the completing point calls `end_job(builder, "finished")` in that same call and tick** (Villager Jobs, Core Rule 6). Every builder of that site later in id order in the same slot finds it built (Rule 7(a)) and ends its job with `finished` in that same slot; builders of that site already processed earlier in that slot end theirs in the next tick's construction slot (they find it built). From that moment the building has its effects: housing (Housing & Population Growth), storage and its capacity (Storage & Stockpiles, Core Rule 7), worker places (Workplaces & Assigned Workers). Only built buildings have effects; a site has none.

9. **Cost is paid up front and never refunded.** The cost is spent at placement (Resources & Goods, Core Rule 6) and nothing is returned in Milestone 1. There is no cancel and no demolish (Resources & Goods, Edge Cases): a site waits as long as it must for builders.

10. **Sites do not build themselves.** A site with no builder makes no progress. Starting builders is the player's order (`build`) by hand first (Pillar 1). As a convenience, **this document proposes** to Selection & Commands that its placement flow may optionally submit a `build` command for the villagers it keeps selected after a successful `place_building` (a proposed extension of Selection & Commands, Open Questions; not currently in Selection & Commands).

11. **The Chief's Hut.** The Chief's Hut is placed by the game at the start (Simulation Core, States and Transitions, Created), already **built** with `progress` = its build ticks (1) and the anchor of Rule 3 for the start tile; the player cannot build another (Rule 4(a)).

12. **A building on a slope.** The slope limit of Rule 4(f) (`PLACE_MAX_SLOPE_CUBES = 2` cubes, 0.2 m) bounds only the **tile heights** under the footprint (`height(tile)`). Because ground column heights at the footprint perimeter are bilinearly interpolated with neighbouring tiles outside the footprint (which may differ by up to `MAX_TILE_STEP = 3` cubes per orthogonal step, World & Map Generation), column heights under the footprint can differ by more than 2 cubes (up to 8 cubes on a valid 2-cube slope). Voxel Rendering & Models (Core Rule 17) rests the bottom of the building model at the **highest ground column under its footprint** so no ground cube pokes through the floor; how a foundation or skirt hides any perimeter gap is an open question owned by Voxel Rendering & Models (a proposed extension, Open Questions). Construction does **not** level the ground in Milestone 1 (the map is immutable).

13. **Occupancy and routes.** A site or a building occupies its tiles from the tick it is placed; villagers whose route crosses the footprint replan in the movement step (Pathfinding & Movement, Core Rule 7 step 0 and Core Rule 9); a villager standing on a footprint tile when the building is placed may still leave it onto a free adjacent tile (its start tile is exempt). Placing is refused when it would leave no tile beside it (Rule 4(g)); the Chief’s Hut birth ring is additionally protected by Rule 4(h). Sealing other places remains deferred (Open Questions). Every placement and every removal of a building changes occupancy, so Construction calls `bump_occupancy_version()` once per such change (one placement is one change, whatever its footprint; ADR-0003 Decision 7), because a pending route search restarts when `occupancy_version` changes (Pathfinding & Movement Core Rule 13); a refused placement changes nothing.

14. **Same road for every faction.** A rival places and builds with the same commands, rules and costs (Simulation Core, Core Rule 8).

15. **Saving, loading and content updates (proposed Save/Load validation).** Building records are validated by Save/Load (Core Rule 7 steps 4 and 7 there) on **structural invariants only**: the `type` id exists in the Content Database `buildings` table (step 4, on every load); `rotation` is an integer `0..3`; `anchor` is inside the map; every footprint tile computed with the **current** Content Database footprint and `rotation` is inside the map and satisfies `is_buildable(tile)`; no two buildings have overlapping footprints under their current Content Database footprints; `progress` is an integer `0` or more; and `built` is a boolean flag. If any structural invariant fails — including a footprint that extends outside the map, lands on non-buildable ground, or overlaps another building because a content update changed a footprint — the load is refused naming the offending building. **Value-only content updates** (changing `build_ticks` or `cost` while keeping all ids) **never** refuse a save (Content Database, Core Rule 9; Save/Load, Core Rule 7 step 4 and Edge Cases): the **`built` flag is authoritative**. Specifically: if a content update raises `build_ticks` above a saved built building's `progress` (`built` true, `progress < build_ticks`), the save loads with the content-changed warning and the building stays built; if a content update lowers `build_ticks` below a saved built building's `progress` (`built` true, `progress > build_ticks`), the save loads with the warning and the building stays built; if a content update lowers `build_ticks` to or below a saved site's `progress` (`built` false, `progress >= build_ticks`), the save loads with the warning and the site is completed at the start of the next tick's construction slot (Rule 8).

### States and Transitions

| State | Meaning | Enters when | Leaves when |
|---|---|---|---|
| Site | A building record with `built` false | `place_building` is applied | `progress` reaches or exceeds `build_ticks` (Rule 8) |
| Built | `built` true: its effects are active | Completion (Rule 8), or the start for the Chief's Hut | Never in Milestone 1 (no demolition) |

A builder's states are the phases of the job `build` (Rule 6).

### Interactions with Other Systems

| System | Direction | What is exchanged | Owner of the interface |
|---|---|---|---|
| Simulation Core | both | The building records in the state; live resource node tiles (for placement occupancy); the faction's current era in the faction record (proposed field written by Era Progression); the command path; the events "entity created" and "building completed"; the construction slot | Simulation Core, this document (the building records) |
| Selection & Commands | in | The commands `place_building` and `build`; the pre-check `can_place(f, T, c, r)` (adopted faction-aware signature); the placement mode and the ghost; proposed group-`build` refinement of Core Rules 12–13 and proposed post-placement builders convenience | Selection & Commands (the commands), this document (the checks and effect) |
| Villager Jobs | both | The job kind `build`, `set_job`, `end_job`, `queue_route` | Villager Jobs (the framework), this document (the loop) |
| Resources & Goods | out | `can_afford` and `spend` at placement | Resources & Goods |
| World & Map Generation | in | `in_bounds`, `is_buildable`, `height` | World & Map Generation |
| Terrain, Biomes & Modifiers | in | Which terrain is buildable (through World's `is_buildable`); the reserved stat `build_rate` is not used in Milestone 1 | Terrain, Biomes & Modifiers |
| Content Database | in | The building table (footprint, cost, build ticks, buildable by the player, unlock era), the one-way query of buildings unlocked in an era (Content Database Core Rule 5), and `build_progress_per_tick` | Content Database |
| Pathfinding & Movement | out | The occupied footprint tiles; builders stand on the tiles beside a site | Pathfinding & Movement |
| Storage & Stockpiles, Housing & Population Growth, Workplaces & Assigned Workers | out | The `built` flag and the event "building completed": a store counts, housing counts, worker places open (*not all documents exist: proposed contracts*) | Those systems |
| Era Progression | out | Strictly downstream: reads built building counts per type (era requirements) and the event "building completed" (*not yet designed: proposed contract*); Era Progression writes the faction's current era in state while Construction queries Content Database one-way for unlocks | This document (the records and counts), Era Progression (era transition) |
| Voxel Rendering & Models | out | The anchor, rotation, `progress`, `built` and `build_ticks` of each building to draw the model rising layer by layer; how a foundation or skirt hides any slope gap is a proposed extension owned there | Voxel Rendering & Models (the drawing), this document (the data) |
| Save/Load | out | The building records, saved and validated on structural invariants without contradicting content-update rules (Rule 15, proposed extension of Save/Load Core Rule 7 step 7) | Save/Load |

## Formulas

**Rotated footprint:** `(fw, fh) = (w, h)` for rotation 0 and 2, `(h, w)` for 1 and 3. **Anchor:** `anchor = cursor − ((fw − 1) // 2, (fh − 1) // 2)`. **Footprint tiles:** `{(ax + i, az + j) : 0 ≤ i < fw, 0 ≤ j < fh}`.

**Slope check:** `max(height(t)) − min(height(t)) ≤ PLACE_MAX_SLOPE_CUBES` over the footprint tiles `t` (tile heights in cubes, World & Map Generation).

**Group `build` pre-check:** the representative-unit route search was removed (sliced searches cannot be answered at once); the pre-check runs checks (a) and (b) only.

**Progress and build time:** each tick `progress += build_progress_per_tick` for every builder in phase 1 beside the site; the site is built when `progress ≥ build_ticks`. With `n` builders already in phase 1 beside it all the time, the work takes `ceil(build_ticks / (n × build_progress_per_tick))` ticks, not counting the walk or the arrival tick in phase 0: a Hut (150) takes 150, 75, 50 ticks with 1, 2, 3 builders; a Stockpile (80) takes 80 and 40; a Gatherers' Camp (200) takes 200 and 100.

**Drawn fraction:** `1` if `built` is true, else `min(progress, build_ticks) / build_ticks` (0 to 1) for the layers of the model (Voxel Rendering & Models, Core Rule 13).

**Variables**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `w`, `h` | int | 1 upward | Content Database (building table) | Footprint of the type |
| `build_ticks` | int | 1 upward | Content Database | Points to finish the type |
| `build_progress_per_tick` | int | 1 upward (1 in M1) | Content Database (villager tuning) | Points one builder adds per tick |
| `progress` | int | 0 upward (0 to `build_ticks` in normal play) | building record | Points done |
| `PLACE_MAX_SLOPE_CUBES` | int | 2 (0 to 9) | constant (tuning) | Largest tile-height difference under a footprint |
| `rotation` | int | 0 to 3 | building record | Quarter turns clockwise |
| `anchor` | tile | inside the map | building record | North-west corner of the footprint |

**Examples:**
- A Hut (4×4) with the cursor on tile (10, 10) at rotation 0: the anchor is (9, 9) and the tiles are x and z from 9 to 12 (the cursor (10, 10) is the north-west tile of the central 2×2 `{10, 11} × {10, 11}`); a Stockpile (2×2) with the cursor on (10, 10): anchor (10, 10), tiles 10 to 11.
- A footprint whose tile heights are 12, 13, 13, 14: the difference is 2, allowed; with a 15: 3, refused "the ground is too steep".
- Three builders already in phase 1 on a Hut: 50 ticks of work (5 s); the stock has paid 30 wood at placement.

## Edge Cases

- **If a direct command carries an invalid payload** (unknown `faction`, unknown `building_type`, or `rotation` outside `0..3` on `place_building`; unknown `faction` on `build`): rejected whole with `"invalid command"`, nothing changes; a `build` command whose `site` id refers to a non-building entity (or a missing entity) is rejected `"target gone"`.
- **If the goods are spent between the pre-check and the apply** (another order took the wood): the command is rejected at apply with "not enough [good]"; nothing changes (Simulation Core, Core Rule 4).
- **If two placements in one tick overlap**: the first in queue order wins; the second is rejected "the tiles are occupied".
- **If a villager stands on a footprint tile when the building is placed**: it keeps standing and may leave onto any adjacent walkable free tile through its start-tile exemption (Pathfinding & Movement, Core Rule 5); routes crossing the footprint replan.
- **If a unit is completely walled in by the new building** (every adjacent tile is occupied or not walkable, leaving no route out): the start-tile exemption cannot move it into an occupied neighbour, so the unit stays where it is and any route request out is refused `unreachable`; placing is not refused for walling off units or places (Rule 13, Open Questions).
- **If the site's surrounding tiles all become occupied after placement** (other buildings): builders cannot reach it; their route is refused `unreachable` and the job ends; the site waits.
- **If a builder is given another order**: its job is replaced; the progress already added stays in the site; nothing is lost (progress is the site's).
- **If a builder is given a repeated `build` order on the same site**: accepted as a no-op; Construction skips the route request so an in-progress path, pending search or phase is never reset (Rule 6; Villager Jobs, Core Rule 3).
- **If the last builders finish together**: the builder that adds the completing point completes the building and calls `end_job("finished")` in that same call and tick; builders later in id order in the same slot end `finished` in that slot; builders already processed earlier in that slot end `finished` in the next tick's construction slot; `progress` never exceeds `build_ticks`.
- **If a content update changes `build_ticks` or `cost` for a saved game**: the save loads with the content-changed warning (never refused, Rule 15); if `build_ticks` was lowered to or below a site's `progress`, the site completes at the start of the next tick's construction slot even with no builder (Rule 8); if `build_ticks` was raised above a built building's `progress`, the building stays built (`built` flag authoritative). If a content update changes a building's footprint so that a saved building now extends outside the map, lands on non-buildable ground, or overlaps another building, the load is refused naming that building.
- **If a site is placed next to the map edge**: the footprint must be fully inside the map (Rule 4(c)); the access tile must be inside the map too.
- **If the game is paused or loaded**: nothing advances; the saved sites and progress resume exactly (Save/Load).
- **If the placement is on a live node tile or a building**: refused "the tiles are occupied" (a depleted and removed node no longer occupies its tile).
- **If a faction places while not in the building's era**: refused "not unlocked yet" (Rule 4(b)).
- **If the Chief's Hut is asked for by command**: refused "cannot be built" (Rule 4(a)).

## Dependencies

| System | Type | Notes |
|---|---|---|
| Simulation Core | Hard | The building records, live resource node tiles (occupancy), faction's current era (proposed field), command path, events and the construction slot. |
| Villager Jobs | Hard | The job kind `build`, `set_job`, `end_job`, `queue_route`. Its Table of kinds lists this system as the owner of `build` (a proposed contract until this document is approved). |
| Resources & Goods | Hard | `can_afford`, `spend`; its document names Construction as the caller. |
| World & Map Generation | Hard | `in_bounds`, `is_buildable`, `height`; its document says Construction adds the conditions on top of `is_buildable`. |
| Terrain, Biomes & Modifiers | Hard | Which ground is buildable (through World); the reserved stat `build_rate`. |
| Content Database | Hard (data) | The building table, `build_progress_per_tick`, and the one-way query of buildings unlocked in an era (resolving the systems-index Construction ↔ Era Progression cycle). |
| Storage & Stockpiles | Downstream | A store counts only when built (this system sets `built`). |
| Selection & Commands | Soft upstream | `place_building`, `build`, `can_place`, the placement mode. |
| Pathfinding & Movement | Soft | Occupancy of the footprints; stand-next-to routes for builders. |
| Housing & Population Growth | Both (shared read-only rule) | Housing reads `built` and the event "building completed"; Construction Rule 4(h) reads Housing's birth ring definition (Housing Core Rules 3 to 4). The ring geometry is a shared read-only rule, not a runtime call, so there is no callback cycle. |
| Workplaces & Assigned Workers, Era Progression | Downstream | Strictly downstream: they read `built`, built counts and the event "building completed". Era Progression writes the faction's current era in state, while Construction queries Content Database one-way for unlocks. |
| Voxel Rendering & Models | Soft downstream | The records for drawing. |

The systems index lists Construction (row 10) as depending on Villager Jobs, Storage & Stockpiles, Resources & Goods, World & Map Generation, Terrain, Biomes & Modifiers and Content Database. That row needs three updates (Open Questions): remove **Storage & Stockpiles** from upstream `Depends On` (it is downstream: a store only reads `built`), and add **Simulation Core** (the records, live node occupancy and the slot) and **Pathfinding & Movement** (occupancy and routes).

## Tuning Knobs

| Knob | Default | Safe range | Affects |
|---|---|---|---|
| `PLACE_MAX_SLOPE_CUBES` | 2 | 0 to 9 | How level the tile heights under a building must be: 0 only flat ground, higher allows hillsides. Never changes the build time. |
| `build_progress_per_tick` | 1 | 1 to 4 | How fast one builder works (Content Database). |
| `build_ticks` of each type | 1 (Chief's Hut), 150, 80, 200 | 1 to 1,000 | How long a building takes (Content Database). |
| Building costs | 30 wood, 20 wood, 40 wood and 10 stone | 0 upward | The price of growth (Content Database). |

## Visual/Audio Requirements

- **Visual:** a site is drawn as the finished model built up from the ground layer by layer in proportion to `progress / build_ticks` (Voxel Rendering & Models, Core Rule 13), with a clear difference from a finished building (a scaffold look is its decision); the placement ghost and its valid or invalid mark are Selection & Danger Overlays'. Builders show the hammer animation (the `working` activity).
- **Audio:** a hammer sound while building and a short completion sound at "building completed" are Audio's decisions.

## Game Feel

Placing is immediate and costs at once, so the player sees the goods leave. A Hut rises in 15 s of one builder's work; adding builders visibly speeds it up (a clear, satisfying lever). The completion has a clear moment (the last layer, a sound, the new roof active at that tick). A refusal always says why, at the cursor.

## UI Requirements

The build menu (HUD & Era Panel) lists the buildings of the era with their cost; items the faction cannot afford are greyed with the missing goods ("10 stone short"); the ghost and a reason line show validity; the selection panel of a site shows its progress as a bar and the number of builders. Text at least 16 px at 1080 p; validity never by colour alone (art bible).

## Cross-References

Rule 4(h) consumes the birth-ring definition of Housing & Population Core Rules 3–4 (`design/gdd/housing-population.md`); that document retains ownership of newborn placement.

| This document says | Source | File |
|---|---|---|
| State records, live resource nodes created from `initial_nodes`, command validation (`not owner`), events (`entity created`, `building completed`), tick order and faction symmetry | Simulation Core, Core Rules 1, 3, 4, 8, 11 and 12 | `design/gdd/simulation-core.md` |
| The building table: footprints, costs, build ticks, `build_progress_per_tick` 1, the Chief's Hut not buildable by the player, and the one-way query of buildings unlocked in an era | Content Database, Core Rules 2(e), 5 and 9, Interactions, Milestone 1 data set | `design/gdd/content-database.md` |
| The cost is spent at placement, not refunded; `can_afford`, `spend` | Resources & Goods, Core Rules 6 and 7 | `design/gdd/resources-goods.md` |
| `is_buildable`, `in_bounds`, `height`; Construction adds the conditions | World & Map Generation, Core Rules 4 and 16 and Interactions | `design/gdd/world-map-generation.md` |
| `place_building` and `build`, the placement mode, `can_place` | Selection & Commands, Core Rules 11, 12, 13 and 15 | `design/gdd/selection-commands.md` |
| The job kind `build`, `set_job`, `end_job`, `queue_route`, repeated-order no-op | Villager Jobs, Core Rules 3, 6 and 9 | `design/gdd/villager-jobs.md` |
| A store counts only when built | Storage & Stockpiles, Core Rule 1 | `design/gdd/storage-stockpiles.md` |
| The model rises layer by layer; the model rests at the highest column; the anchor is the north-west corner; rotation 0 to 3 | Voxel Rendering & Models, Core Rules 5, 13 and 17 | `design/gdd/voxel-rendering-models.md` |
| Occupied tiles and stand-next-to goals | Pathfinding & Movement, Core Rules 2 and 5 | `design/gdd/pathfinding-movement.md` |
| Save/Load structural checks and content-update policy (value-only edits load with a warning) | Save/Load, Core Rule 7 steps 4 and 7 and Edge Cases | `design/gdd/save-load.md` |
| The prototype's placement, builders and progress | Prototype | `src/sim/systems/construction.ts`, `src/sim/systems/commands.ts` |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4) with a small fake map; **R** = review or screenshot; **N** = provisional until an owner document of an interface exists.

| # | Criterion | Type |
|---|---|---|
| 1 | GIVEN a Hut (4×4) at rotation 0 and cursor (10, 10), WHEN the anchor and the footprint are computed, THEN the anchor is (9, 9) and the tiles are x and z 9 to 12; a Stockpile (2×2) with cursor (10, 10) has anchor (10, 10) and tiles 10 to 11; a Chief's Hut (5×5) with cursor (64, 64) has anchor (62, 62); for rotations 1 and 3 a non-square footprint swaps its sides. | A |
| 2 | GIVEN a placement that fails each rule in turn ((a) not buildable by the player, (b) not unlocked, (c) outside the map, (d) rock, snow, shallow and deep water, (e) a live node and a building under a footprint tile, (f) heights 12, 13, 13, 15, (g) every tile beside the footprint occupied, affordability: too little wood, (h) loss of the last externally reachable birth-ring tile), WHEN `can_place` runs, THEN each gives its own reason in the order of Rule 4, and a footprint with heights 12, 13, 13, 14 passes (f); a direct `place_building` with an unknown `faction`, unknown `building_type`, or `rotation` outside `0..3` is rejected `"invalid command"`. | A ((b) is N) |
| 3 | GIVEN a valid `place_building` with 50 wood and a Hut (30 wood), WHEN it is applied, THEN the stock is 20 wood, a new record exists with `progress` 0 and `built` false and the right anchor, rotation and faction, and the event "entity created" is added; GIVEN 20 wood, THEN it is rejected "not enough wood" with the shortfall and the stock and world hash are unchanged. | A |
| 4 | GIVEN two placements for the same tiles in one tick, WHEN applied in queue order, THEN the second is rejected "the tiles are occupied" and only the first spent its cost. | A |
| 5 | GIVEN a Hut site (`build_ticks` 150, `progress` 0) and one builder **already in phase 1** (`building`) beside it at tick 1, WHEN 150 ticks pass, THEN `progress` is 150, `built` is true in tick 150's construction slot, the event "building completed" is added once, the builder's job ends with `finished` in that same tick and `progress` never exceeds 150; with 3 builders already in phase 1 beside it, the building completes on tick 50 (the completing builder and any builder later in id order end `finished` on tick 50; any builder already processed earlier in id order ends `finished` on tick 51). GIVEN a second fixture with one builder in **phase 0** (`to_site`) beside the site with an empty route at tick 1, WHEN tick 1 runs, THEN it enters phase 1 with `progress` still 0; WHEN 150 more ticks pass (151 ticks total), THEN `progress` is 150 and the building completes on tick 151. | A |
| 6 | GIVEN a builder away from the site, WHEN it is ordered to build, THEN it walks beside the site (the route is a command route requested in step (b) and served in the `jobs` slot of that tick, Pathfinding & Movement Core Rule 13), enters phase 1 on arrival and adds no progress while walking or waiting for a route. | A |
| 7 | GIVEN a builder given another order mid-build, WHEN the new job replaces it, THEN the progress already added stays in the site and nothing is lost. | A |
| 8 | GIVEN a site whose every beside tile becomes occupied, WHEN a builder's route is refused, THEN the job ends with `unreachable` and the site waits with its progress. | A |
| 9 | GIVEN a `build` order on a site that is already built, does not exist, or refers to a non-building entity, WHEN it is applied, THEN it is rejected `"target gone"`; GIVEN units of another faction OR a site of another faction, THEN the whole command is rejected `"not owner"`; GIVEN a group `build` where one valid villager can reach the site and another cannot, THEN both get `build` and a pending command-route search, the reachable villager walks when its search finishes and the unreachable villager ends with `end_job("unreachable")` when its own search ends, and the command is never rejected `"unreachable"` as a whole; GIVEN a repeated `build` order on the same site for a villager already building it, THEN it is an accepted no-op and its route request is skipped (in-progress path, pending search and phase unchanged). | A |
| 10 | GIVEN a villager standing on a footprint tile when the building is placed, WHEN it is ordered to move, THEN it leaves (start tile exempt) and routes crossing the footprint replan. | A |
| 11 | GIVEN a Stockpile that is completed, WHEN the tick ends, THEN the faction's capacity has grown (Storage & Stockpiles, AC 1); GIVEN a Hut, THEN its housing counts from that tick. | A (the effects are N) |
| 12 | GIVEN the Chief's Hut at the start, WHEN a new game is created, THEN it is built, `progress` is 1, the anchor follows Rule 3 for the start tile, and a command to place a Chief's Hut is refused "cannot be built". | A |
| 13 | GIVEN a saved game with sites and builders in the middle of work and loaded, WHEN 200 more ticks run, THEN the state hash equals that of an uninterrupted game; GIVEN a building record failing a structural invariant (unknown `type` id, `rotation` outside `0..3`, negative `progress`, `anchor` or any current-content footprint tile outside the map or non-buildable, or two overlapping footprints), THEN the load is refused naming the building (proposed Save/Load validation); GIVEN a value-only content update that lowers `build_ticks` to or below a saved site's `progress`, THEN the save loads with the content-changed warning and the site completes in the next tick's construction slot; GIVEN a value-only content update that raises `build_ticks` above a saved built building's `progress`, THEN the save loads with the warning and the building stays built (`built` flag authoritative). | A (the validation is N) |
| 14 | GIVEN a rival faction's placement and build commands, WHEN each faction does the same thing, THEN both have the same effect on their own faction (Simulation Core, AC 8). | A |
| 15 | GIVEN a screenshot of a Hut at 0 %, 50 % and 100 % progress, WHEN it is retained in `production/qa/evidence/`, THEN 0 layers, about half and all the layers are visible (Voxel Rendering & Models, AC 16). | R |
| 16 | GIVEN a 5×5 Chief's Hut at relative NW anchor (0,0), flat free walkable land, ample stock, and twelve 2×2 Stockpile anchors (-1,-2), (1,-2), (3,-2), (5,-1), (5,1), (5,3), (0,5), (2,5), (4,5), (-2,0), (-2,2), (-2,4), WHEN placed in that order, THEN the placement that would close the last externally reachable birth-ring tile is refused by 4(h) with "it would block the Chief's Hut", no spend or state change. A free but enclosed ring tile also fails 4(h). Earlier failures retain priority and skip the flood fill. | A |
| 17 | GIVEN the same flat-land fixture with the last Stockpile omitted, WHEN the preceding placements run, THEN each passes 4(h): at least one free ring tile has a 4-neighbour path to outside. The flood fill respects its 1,024-tile bound and does not treat units as blockers. | A |
| 18 | GIVEN `occupancy_version` v, WHEN a valid `place_building` of a footprint of any size is applied, THEN it is v + 1 (one change); WHEN a building is removed, THEN it rises by 1 again; GIVEN a refused placement, THEN it is unchanged and the world hash is unchanged. | A |

Coverage: 16–17 cover adopted birth-ring protection, closed/enclosed and open access, check order and bounded cost. 1-2 cover the footprint and the placement rules; 3-4 cover the command and its cost; 5-8 cover builders, progress and completion; 9-10 cover refusals, group `build` and occupancy; 11-12 cover effects and the start; 13 covers saving, structural validation and content updates; 14-15 cover factions and the look.

## Open Questions

- **Sealing places.** Chief’s Hut birth-ring protection is adopted in Rule 4(h). Protecting other buildings, villagers or general village connectivity remains deferred to playtesting.
- **Cancel and demolish.** None in Milestone 1; refunds belong with them (Resources & Goods, Open Questions).
- **Builders sent after placing (proposed by this document to Selection & Commands).** Selection & Commands does not currently propose this; this document proposes as a convenience that after a successful `place_building`, Selection & Commands may optionally submit a `build` command for the villagers it kept selected (Owner: Selection & Commands).
- **Levelling the ground and slope foundations.** Milestone 1 limits the tile-height slope and does not level (Rule 12); levelling or terraces are a later design with a mutable map. Because perimeter column heights are interpolated with tiles outside the footprint and can differ by up to 8 cubes on a valid 2-cube slope, how a foundation or skirt hides any perimeter gap beneath a model resting at the highest footprint column is a **proposed extension owned by Voxel Rendering & Models**.
- **Faction current-era state field.** Construction reads the faction's current era from the faction record in game state (a proposed state field owned by Simulation Core and written by Era Progression) and queries Content Database one-way for whether a building type is unlocked in that era or an earlier one (Owner: Simulation Core, Era Progression).
- **Selection & Commands refinements (proposed by this document).** The faction-aware placement pre-check is adopted in Core Rule 5 and Selection & Commands. The group-`build` per-unit unreachable rule (`end_job("unreachable")` when each villager's own search ends) and the no-search pre-check of Core Rule 6 refine Selection & Commands Core Rules 12 and 13 for non-`move` commands (Owner: Selection & Commands).
- **Proposed contracts.** The effects of a built building in Housing & Population Growth, Storage & Stockpiles and Workplaces & Assigned Workers; the structural validation of building records in Save/Load (Core Rule 15); the exact payload fields (`building id, type, faction`) of the existing Simulation Core Core Rule 11 events `"entity created"` and `"building completed"`; the drawing of a rising site in Voxel Rendering & Models.
- **Systems index and registry.** Row 10 of `design/gdd/systems-index.md` should add Simulation Core and Pathfinding & Movement to `Depends On` and remove Storage & Stockpiles (which is downstream). No new registry entry is needed, but `design/gdd/construction.md` should be appended to `referenced_by` of `tick_hz` and `cube_size_m` in `design/registry/entities.yaml`.
