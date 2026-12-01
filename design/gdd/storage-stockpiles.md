# Storage & Stockpiles

> **Status**: Approved
> **Author**: user + Claude (autonomous mode)
> **Last Updated**: 2026-12-01
> **Last Verified**: 2026-12-01
> **Implements Pillar**: Pillar 2 (physical logistics: goods live at a place, and a full store is a bottleneck the player can see and fix), Pillar 3 (slow progression: more storage is something the player builds and earns)

## Summary

Storage & Stockpiles says where the village's goods are kept. It defines which buildings are **stores**, what it means for a villager to stand **next to** one, how much a store can hold, and how a deposit behaves when the stock is full. In Milestone 1 the goods stay one number per kind per faction (the faction's stock), but each built store adds room to it: the Chief's Hut adds 150 units of each kind and every Stockpile adds 100 units of each kind, so the stock has a **capacity** that grows as the player builds stores. A deposit puts down as much as fits; a full store makes villagers stop with their load and the player is told. This system adds no state and has no tick slot of its own: capacity and free space are computed from the built stores, and the goods themselves stay in Resources & Goods.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Resources & Goods, Content Database`

## Overview

The concept document names "a full stockpile" as one of the bottlenecks the player should see and fix. This system makes it real without making it complicated. A **store** is a built building of a faction that the Content Database marks as a store; in Milestone 1 these are the Chief's Hut and the Stockpile. The faction's stock of each resource is capped by the sum of the **capacities** of its built stores (a capacity is a number of units for each kind: 150 for the Chief's Hut and 100 for the Stockpile in the starting data, a proposed Content Database field). Leaving the Stone Age requires holding 200 wood, 200 food and 100 stone in stock (plus 15 villagers and 2 Gatherers' Camps, Content Database). The Chief's Hut alone (150) cannot hold the 200 wood and 200 food required (stone's 100 fits), whereas adding one Stockpile raises the capacity to 250, so the first thing the player must build to progress is a Stockpile: a small, cheap, earned step (Pillar 3).

The rules around a deposit are simple. A villager that stands **next to** a built store puts its load into the stock (Resources & Goods, Core Rule 4); this system tells it how much room there is (`free_space`) and the deposit puts down `min(load, free_space)`. Whenever a deposit puts down less than the whole load (partial or refused), the villager keeps the remainder, the job ends with `no store`, and the player is warned by the event "storage full" (a proposed revision of Gathering & Carrying and Villager Jobs). The HUD shows each stock beside its capacity ("42 / 150") and warns when a kind is full; the drawing shows a stack at the store that rises as it fills.

## Player Fantasy

Your village has a heart and a barn, and you can see them fill. The pile of logs by the Chief's Hut grows until it is full, the carriers stand about with their loads, and you know exactly what to do: build another Stockpile. Storage is not a menu; it is a place you can walk up to and feel is too small.

## Detailed Design

### Core Rules

1. **What a store is.** A **store** is a **built** building (its construction is finished) of a faction whose Content Database entry has `is_store` true. A building under construction is not a store and adds no capacity. Milestone 1 has two: the Chief's Hut and the Stockpile (Content Database, building table). The set of stores of a faction is a query (`stores_of(faction)`, in building id order) computed from the state; it is not stored.

2. **"Next to a store".** A villager is **next to** a store when the tile that contains its position is an orthogonal neighbour of a tile of the store's footprint that is **inside the map, walkable and unoccupied** (the footprint comes from Construction and the Content Database; a tile of the footprint itself is occupied and cannot be stood on). These are exactly the tiles Pathfinding & Movement uses as goals when a villager is sent to stand next to a building (Pathfinding & Movement, Core Rules 2 and 5). The deposit is allowed from any such tile.

3. **One stock, a capacity from the stores.** In Milestone 1 the stock stays **one whole number per kind per faction** (Resources & Goods, Core Rule 2(c)); there are no per-store containers. The **capacity** of a faction for a kind is the sum of the `store_capacity` of all its built stores: `capacity(faction, k) = Σ store_capacity(s)` over the built stores `s`. A store's `store_capacity` is a number of units **of each kind** (one number for all kinds in Milestone 1: 150 for the Chief's Hut and 100 for the Stockpile). The query `capacity(faction, k)` is computed on demand from the buildings and is not part of the state.

4. **Free space and the deposit.** `free_space(faction, k) = max(0, min(capacity(faction, k), 2,147,483,647) − stock(faction, k))`, so `free_space` and any deposit stay bounded by Resources & Goods' integer ceiling (`2,147,483,647 − stock(faction, k)`) even if a modded capacity sum is larger. When a carrier deposits (Resources & Goods, Core Rule 4, `deposit(carrier)`), the amount put down is `put_down = min(load, free_space(faction, kind))`: it moves from the load into the stock; the carrier keeps `load − put_down`. A deposit that puts down `put_down > 0` (full or partial) emits Resources & Goods' `goods deposited (faction, kind, amount)` event with `amount = put_down` (not `load`); a deposit that puts down 0 is **refused**: nothing changes and no `goods deposited` event is emitted. This changes the operation of Resources & Goods, which today puts down the whole load and says there is no capacity in Milestone 1 (its Core Rule 13): it is a **proposed revision** of that document (Open Questions); until it is adopted, this document is the rule for capacity.

5. **A full store stops the loop.** When a deposit puts down **less than the whole load** (a partial deposit where the remainder stays on the carrier, or a refused deposit where `put_down = 0`), this document proposes that Gathering & Carrying ends the job with `no store` — including from phase 4 (`finishing`), where a partial or refused deposit ends with `no store` instead of `target gone` — and that Villager Jobs extends the `no store` reason to cover storage full. Today, approved Gathering & Carrying (Core Rules 7 and 10) assumes `deposit` moves the whole load and fails only at the integer ceiling, and approved Villager Jobs (Core Rule 5) defines `no store` only for no reachable store, no built store, or the integer ceiling: both changes are **proposed revisions** (Open Questions). On ending with `no store`, the villager is idle next to the store with the remainder on its back and the event "villager idle" is added (Villager Jobs, Core Rule 5). The load is never lost (Resources & Goods, Core Rule 5). An exact-fit deposit (`put_down = load`, bringing the stock to capacity with no remainder) completes normally and is **not** a capacity ending: it does **not** end the job with `no store`, and the job then continues exactly as Gathering & Carrying specifies for the phase the carrier is in (phase 3 goes on to phase 0 in the same tick and may still end with `target gone` if the target node is depleted and no replacement is in range; phase 4 `finishing` ends with `target gone` after the deposit, Gathering & Carrying Core Rules 7 and 10). The player can free room (spend goods) or build another store and give the villager a new order.

6. **The event "storage full".** When a deposit is refused or partial because of the capacity, or when a deposit brings a stock to its capacity exactly, this system adds the event **"storage full"** with the faction and the kind to the events of the frame (a proposed addition to Simulation Core's event list, Core Rule 11 there), so the interface can warn once per occurrence and the audio can react. **"storage full" is emitted at most once per deposit**, even when a partial deposit also fills the stock to its capacity exactly. The event carries no state.

7. **Capacity grows when a store is completed.** The tick in which a Stockpile (or any store) is completed (Construction), it counts as built from the end of that tick: the next deposit sees the larger capacity. Spending goods (buildings, births) lowers the stock and so frees room at once. A stock never exceeds its capacity by a deposit.

8. **Order of deposits within a tick.** Villagers deposit in the gathering slot in id order (Gathering & Carrying, Core Rule 1); free space is shared **first come, first served** in that order: two carriers with 5 units each and 6 units of room put down 5 and 1.

9. **Over capacity.** A stock can be above the capacity only if a store is removed, a load is added by a rule other than a deposit, or a content update lowers `store_capacity` below a saved stock (Save/Load does not refuse such a save; Edge Cases); Milestone 1 has no building removal. If a stock is above the capacity, it is a valid over-capacity state: the stock is kept (goods are never destroyed by capacity), `free_space` is 0 until the stock is back under the capacity, and no deposit is accepted.

10. **The stack at the store.** The goods are drawn where they are (Resources & Goods, Core Rule 9): Milestone 1 draws the faction's stock of each kind as **one stack at one store, the first built store in id order** (the rule of Resources & Goods, now owned here). When `capacity = 0` (the faction has no built store), `stack_level(k) = 0` and no stack is drawn. When `capacity ≥ 1`, `stack_level(k) = 0` when `stock = 0` and otherwise `min(STACK_LEVELS, max(1, ceil(stock × STACK_LEVELS / capacity)))` with `STACK_LEVELS` = 8 (Formulas); at 8 the stack is full. The drawing is Voxel Rendering & Models' (a proposed contract); this system provides the values.

11. **Stores are the same for every faction.** A rival's stores, capacity and deposits follow the same rules (Simulation Core, Core Rule 8); a carrier deposits only into its own faction's stock (Resources & Goods, Core Rule 8).

12. **The design numbers are data.** `is_store` and `store_capacity` are fields of the building table in the Content Database (the field `store_capacity` is a proposed addition: Open Questions). Milestone 1 values: Chief's Hut 150, Stockpile 100, every other building 0 and not a store. Era requirements are thresholds on the stock (`need_stock` in Content Database: 200 wood, 200 food and 100 stone for the Stone Age, plus 15 villagers and 2 Gatherers' Camps); the capacity must allow them: the largest Stone Age stock requirement is 200 (wood and food), more than the 150 of the Chief's Hut alone (stone's 100 fits), so one Stockpile (a total of 250) is needed to leave the Stone Age. These numbers are starting values for the balance check.

13. **No tick slot and no state.** Storage & Stockpiles has **no slot of its own in Simulation Core's tick order** (Simulation Core, Core Rule 3) and **adds no simulation state** (no saved or hashed fields). It runs only through read-only queries (`stores_of`, `capacity`, `free_space`, `stack_level`, `fill_percent`, "next to") and the capacity check inside `deposit`, which Gathering & Carrying calls in the `gathering` slot.

### States and Transitions

There are no states of its own: a store is "built" or "not built" (Construction), and the capacity and free space are functions of the built stores and the stock. A kind of a faction is **below capacity**, **full** (stock equals capacity) or, only by exception, **over capacity** (Core Rule 9).

### Interactions with Other Systems

| System | Direction | What is exchanged | Owner of the interface |
|---|---|---|---|
| Resources & Goods | both | `deposit` uses `free_space`, puts down `min(load, free_space)`, emits `goods deposited` with `amount = put_down` when `put_down > 0` and emits none when refused (a proposed revision of its Core Rules 4 and 13, States and Transitions, and AC 23); `stock(faction, k)` is read; the stock stays one number per kind | Resources & Goods (the operations), this document (the capacity) |
| Gathering & Carrying | out | `stores_of`, "next to a store", and the **proposed revision** that a partial or refused deposit ends the job with `no store` (including in phase 4 `finishing`, instead of `target gone`; proposed revision of Gathering & Carrying Core Rules 7 and 10) | Gathering & Carrying (the loop), this document (the stores) |
| Villager Jobs | out | `end_job(villager, "no store")` and `"villager idle"`; **proposed revision** of Villager Jobs Core Rule 5 so the `no store` reason covers storage full (partial or refused deposit) | Villager Jobs |
| Content Database | in | `is_store`, `store_capacity` (proposed), footprints, Stone Age `need_stock` thresholds | Content Database |
| Construction | in | When a store is finished (it counts from the end of that tick) and its footprint; Construction decides where a Stockpile may be placed | Construction (*not yet designed: proposed contract*) |
| Pathfinding & Movement | in | The stand-next-to goals of a building (orthogonal neighbours inside the map, walkable and unoccupied) | Pathfinding & Movement |
| Era Progression | in | Reads the stock against the requirements; the capacity must allow them (a balance check) | Era Progression (*not yet designed*) |
| Housing & Population Growth, Construction | in | Spend goods (`spend`), which frees room | Resources & Goods |
| Voxel Rendering & Models | out | The stack level of each kind and the store it is drawn at (*proposed contract*) | Voxel Rendering & Models |
| HUD & Era Panel | out | `stock / capacity`, `fill_percent` per kind and the "storage full" warning (*proposed contract*) | HUD & Era Panel |
| Simulation Core | both | The event "storage full" (*proposed addition* to Core Rule 11); faction symmetry; no tick slot and no new state | Simulation Core |
| Save/Load | out | Nothing is saved here; the stock is saved by Resources & Goods and the capacity is derived from the loaded buildings; Save/Load validates only that stocks are 0 or more and within the integer ceiling (`2,147,483,647`, Save/Load Core Rule 7 step 7) and does not refuse a loaded stock above the capacity | Save/Load |

## Formulas

**Capacity of a kind:** `capacity(f, k) = Σ_{s in built stores of f} store_capacity(s)` (units). Milestone 1: Chief's Hut 150 + 100 per Stockpile built: 150 with the Hut only, 250 with one Stockpile, 350 with two.

**Free space:** `free_space(f, k) = max(0, min(capacity(f, k), 2,147,483,647) − stock(f, k))` (bounded by Resources & Goods' integer ceiling minus the stock even if a capacity sum is larger).

**Deposit:** `put_down = min(load, free_space(f, kind))`; the stock becomes `stock + put_down`, the load `load − put_down`. A refusal is `put_down = 0` while `load > 0`. When `put_down > 0`, `goods deposited` is emitted with `amount = put_down`; when `put_down = 0`, no `goods deposited` event is emitted.

**Stack level:**
- when `capacity = 0` (no built store) or `stock = 0`: `stack_level = 0` (no stack is drawn when `capacity = 0`);
- when `capacity ≥ 1` and `stock > 0`: `stack_level = min(STACK_LEVELS, max(1, (stock × STACK_LEVELS + capacity − 1) // capacity))` (the ceiling of the fill); `STACK_LEVELS` = 8.

**Fill percent** for the HUD:
- when `capacity = 0`: `fill_percent = 0` if `stock = 0`, else `100`;
- when `capacity ≥ 1`: `fill_percent = stock × 100 // capacity` (in the over-capacity exception where `stock > capacity ≥ 1`, `fill_percent` is uncapped and exceeds 100 %, while `stack_level` clamps at `STACK_LEVELS`).

**Variables**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `store_capacity` | int | 0 upward (150 for the Chief's Hut, 100 for the Stockpile) | Content Database (building table, proposed field) | Units of each kind a built store adds to its faction's capacity |
| `capacity(f, k)` | int | 0 upward | calculated | Room for a kind in a faction |
| `free_space(f, k)` | int | 0 to `min(capacity, 2,147,483,647)` | calculated | Room still free (bounded by Resources & Goods' integer ceiling minus stock) |
| `stock(f, k)` | int | 0 upward (0 to `capacity` in normal play; above `capacity` only by exception: Core Rule 9; up to `2,147,483,647` in Resources & Goods) | Resources & Goods | Units of the kind in the stock |
| `load` | int | 1 to carry capacity | Resources & Goods | Units on the carrier |
| `put_down` | int | 0 to `load` | calculated | Units that the deposit moves |
| `STACK_LEVELS` | int | 8 (4 to 16) | constant (tuning) | Steps of the stack's height |
| `stack_level` | int | 0 to `STACK_LEVELS` | calculated | Height step of the drawn stack (`0` when `capacity = 0` or `stock = 0`) |
| `fill_percent` | int | 0 upward (`0` or `100` when `capacity = 0`; may exceed `100` when `stock > capacity ≥ 1`) | calculated | Fill percentage for the HUD |

**Examples:**
- The Hut only (capacity 150), stock 148, a carrier with 5: `free_space` 2, `put_down` 2, the stock is 150 (full), the carrier keeps 3, `goods deposited` is emitted with `amount = 2`, the event "storage full" is added once, and its job ends with `no store` (proposed revision of Gathering & Carrying and Villager Jobs).
- The Hut only (capacity 150), stock 145, a phase-3 carrier with 5 and a live target node (exact fit): `free_space` 5, `put_down` 5, the stock is 150 (full), the carrier is empty (`load = 0`), `goods deposited` is emitted with `amount = 5`, the event "storage full" is added once, and the deposit completes normally without ending with `no store` (phase 3 continues to phase 0 in the same tick; in phase 4 `finishing`, the deposit completes normally and the job ends with `target gone` as in Gathering & Carrying).
- Two carriers with 5 units each, stock 144, capacity 150 (6 free): in id order they put down 5 (stock 149, load 0) and 1 (stock 150, load 4; the second carrier's job ends with `no store` and "storage full" is added once).
- A stock of 42 of 150: `fill_percent = 42 × 100 // 150 = 28 %`, `stack_level = ceil(42 × 8 / 150) = ceil(2.24) = 3`; stock 150: fill 100 %, level 8; stock 20: level 2; stock 19: level 2 (`ceil(152 / 150) = 2`); stock 18: level 1 (`ceil(144 / 150) = 1`); stock 1: level 1; stock 0: level 0.
- Capacity 0 (no built store): `stack_level = 0` for any stock (no stack is drawn); `fill_percent = 0 %` when `stock = 0` and `100 %` when `stock > 0`.
- To leave the Stone Age a faction needs 200 wood, 200 food and 100 stone in stock (plus 15 villagers and 2 Gatherers' Camps): with the Hut only (150) it cannot reach the 200 wood or 200 food thresholds (stone's 100 fits); with the Hut and one Stockpile (250) it can: wood and food may rise to 200 and beyond up to 250.

## Edge Cases

- **If a deposit would exceed the capacity**: it puts down what fits (`min(load, free_space)`) and the carrier keeps the rest (Core Rule 4); whenever a deposit puts down **less than the whole load** (partial or refused), the job ends with `no store` (proposed revision of Gathering & Carrying Core Rules 7 and 10, including phase 4 `finishing` ending with `no store` instead of `target gone`, and Villager Jobs Core Rule 5), the villager is idle with its remainder and the event "storage full" is added once (Core Rules 5 and 6). A partial deposit emits `goods deposited` with `amount = put_down`; a refused deposit emits no `goods deposited` event. If a deposit fits exactly (`put_down = load`, bringing the stock to capacity with no remainder), `"storage full"` is added once and the deposit completes normally (it is **not** a capacity ending and does not end the job with `no store`): the job continues exactly as Gathering & Carrying specifies for the carrier's phase (phase 3 goes on to phase 0 in the same tick and may still end with `target gone` if the node is depleted and no replacement is in range; phase 4 `finishing` ends with `target gone` after the deposit).
- **If a Stockpile is completed while villagers wait with loads**: they keep their `no store` idle state; the player sends them again (no automatic restart in Milestone 1; Villager Jobs, Open Questions: *"Automatic jobs for idle villagers"*).
- **If several carriers arrive in one tick and the room is shared**: the first in id order takes the room, the others get what is left or are refused (Core Rule 8).
- **If the stock is spent below the capacity while carriers wait**: the room is free at once; carriers still idle are not restarted automatically.
- **If there is no built store**: no deposit is possible (`capacity` 0), `stack_level` is 0 (no stack is drawn), `fill_percent` is 0 % when `stock = 0` and 100 % when `stock > 0`, and the job ends with `no store` (Gathering & Carrying). In Milestone 1 the Chief's Hut is built at the start.
- **If a store is under construction**: it adds no capacity and no villager can deposit there (Core Rule 1).
- **If a rival's store is next to my villager**: it is not a store of my faction; it is not used (Core Rule 11).
- **If a stock is above the capacity** (for example if a store is removed or a content update lowers `store_capacity` below a saved stock): `free_space` is 0, the stock is kept, no deposit is accepted, `stack_level` clamps at `STACK_LEVELS` (when `capacity ≥ 1`), and `fill_percent` exceeds 100 % (Core Rule 9).
- **If the capacity is 0 for a faction while its stock is not**: the same as above; `stack_level` is 0 (no stack is drawn), `fill_percent` is 100 %, the HUD shows "stock / 0" and the "storage full" event is added at the first refused deposit.
- **If the game is saved and loaded**: the stock is restored and the capacity is derived from the loaded buildings; Save/Load validates only that stocks are 0 or more and within the integer ceiling (`2,147,483,647`, Save/Load Core Rule 7 step 7) and does **not** refuse a loaded stock above the capacity (for example after a content update lowers `store_capacity`), which enters the valid over-capacity state of Core Rule 9.
- **If a building footprint touches the map edge**: only the tiles inside the map, walkable and unoccupied count as "next to" (Core Rule 2; Pathfinding & Movement, Core Rules 2 and 5).

## Dependencies

| System | Type | Notes |
|---|---|---|
| Resources & Goods | Hard | The stock, the load, the `deposit` operation and `goods deposited`; its Core Rule 13 says there is no capacity in Milestone 1 and invites this system to add one; the revision of `deposit`, States and Transitions, and AC 23 is a proposed contract. |
| Content Database | Hard (data) | `is_store`, footprints, Stone Age `need_stock` thresholds; `store_capacity` is a proposed field of the building table. The index row lists it as upstream. |
| Simulation Core | Hard | The event `"storage full"` (proposed addition to Core Rule 11), faction symmetry (Core Rule 8) and determinism; this system has no tick slot and adds no state. |
| Gathering & Carrying | Downstream | Uses the stores and "next to" (its document names this system for the store definition); ending the job with `no store` on partial or refused deposits (including in phase 4 `finishing`, instead of `target gone`) is a **proposed revision** of Gathering & Carrying Core Rules 7 and 10. |
| Villager Jobs | Downstream | `end_job("no store")` and `"villager idle"`; extending the `no store` reason to cover storage full is a **proposed revision** of Villager Jobs Core Rule 5. |
| Save/Load | Soft | Nothing is saved here; capacity is derived from loaded buildings; Save/Load validates only that stocks are 0 or more and within the integer ceiling (`2,147,483,647`, Core Rule 7 step 7) and does not refuse a stock above capacity. |
| Construction | Soft upstream (not yet designed) | When a store is finished and its footprint; the Stockpile's placement. |
| Pathfinding & Movement | Soft | The stand-next-to tiles of a building (orthogonal neighbours inside the map, walkable and unoccupied). |
| Era Progression, Housing & Population Growth | Downstream (not yet designed) | Read or spend the stock; the capacity must allow the era requirements. |
| Voxel Rendering & Models, HUD & Era Panel | Downstream | The stack and the counters (proposed contracts). |

The systems index lists Storage & Stockpiles (row 11) as depending on Resources & Goods and Content Database; it also depends on Simulation Core, Construction (when a store is finished) and Pathfinding & Movement (the stand-next-to tiles), see Open Questions.

## Tuning Knobs

| Knob | Default | Safe range | Affects |
|---|---|---|---|
| `store_capacity` of the Chief's Hut | 150 | 100 to 400 | How much the village can keep before it must build a Stockpile (the start of the economy). |
| `store_capacity` of the Stockpile | 100 | 50 to 300 | How big a step each Stockpile is; the Stone Age stock requirement (200 wood and 200 food) sets the lower bound for progression: Hut plus the Stockpiles the player is willing to build must reach 200. |
| `STACK_LEVELS` | 8 | 4 to 16 | How finely the stack height shows the fill. |

## Visual/Audio Requirements

- **Visual:** the stack of each kind rises in `STACK_LEVELS` steps at the first built store; at the top level the stack looks heaped and the HUD flags the kind; carriers that wait with a load next to a full store are visible and read as "no room". The Stockpile is a small, clearly readable building with an open pile.
- **Audio:** a soft, distinct cue for "storage full" (Audio's decision); the deposit sound is the Gathering & Carrying thud.

## Game Feel

The bottleneck must be readable at a glance: a heaped stack, a counter at "150 / 150" and villagers standing with their loads next to it. The fix is quick and cheap (a Stockpile costs 20 wood and 8 seconds to build), so a full store feels like a small puzzle, not a punishment. Nothing is ever lost: loads stay on the carriers.

## UI Requirements

The HUD & Era Panel shows each stock as "current / capacity" (for example "42 / 150"), a warning mark and a short message when a kind is full ("Wood storage full: build a Stockpile"), and the capacity gained by the building in the build menu ("+100 of each"). Text at least 16 px at 1080 p; the warning does not rely on colour alone (art bible).

## Cross-References

| This document says | Source | File |
|---|---|---|
| The stock is one number per kind per faction; goods in three places; no capacity in Milestone 1 (Core Rule 13, to be revised); `deposit` next to a built store; `goods deposited` event | Resources & Goods, Core Rules 2, 4, 11, 13, States and Transitions, AC 23 and Open Questions | `design/gdd/resources-goods.md` |
| The Chief's Hut and the Stockpile are stores; footprints 5×5 and 2×2; the Stockpile costs 20 wood and takes 80 build ticks; the Stone Age exit requirements `need_stock` 200 wood, 200 food, 100 stone (plus 15 villagers and 2 Gatherers' Camps; the 350/120/350 figures are net totals to gather over the age, not stock thresholds) | Content Database, building table and Formulas (era requirements and Milestone 1 data set) | `design/gdd/content-database.md` |
| The nearest store and same-tick deposit; today its Core Rules 7 and 10 assume a full deposit and fail only at the integer ceiling (partial/refused deposits ending with `no store`, including in phase 4 `finishing` instead of `target gone`, are a proposed revision here) | Gathering & Carrying, Core Rules 7, 8, 10 | `design/gdd/gathering-carrying.md` |
| `end_job("no store")` and `"villager idle"` (extending `no store` to cover storage full is a proposed revision here) | Villager Jobs, Core Rule 5 | `design/gdd/villager-jobs.md` |
| Stand-next-to goals of a building (orthogonal neighbours inside the map, walkable and unoccupied) | Pathfinding & Movement, Core Rules 2 and 5 | `design/gdd/pathfinding-movement.md` |
| Tick order (no slot here), faction symmetry, per-frame events (`"storage full"` is a proposed addition) | Simulation Core, Core Rules 3, 8 and 11 | `design/gdd/simulation-core.md` |
| Stocks validated as 0 to `2,147,483,647`; capacity is derived and not saved; content version changes load with a warning | Save/Load, Core Rule 7 steps 4 and 7 | `design/gdd/save-load.md` |
| The stack is drawn at one store only, the first built in id order | Resources & Goods, Core Rule 9 | `design/gdd/resources-goods.md` |
| Players see and fix bottlenecks such as a full stockpile or a long carry | Game concept | `design/gdd/game-concept.md` |
| The prototype's stores (Chief's Hut, Stockpile) and the nearest-store choice | Prototype | `src/content/buildings.ts`, `src/sim/queries.ts` |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4) with a small fake game; **R** = review or screenshot; **N** = provisional until an owner document of an interface adopts it (Resources & Goods deposit revision, Gathering & Carrying and Villager Jobs `no store` revisions, Simulation Core `"storage full"` event, Construction completion, Content Database `store_capacity` field).

| # | Criterion | Type |
|---|---|---|
| 1 | GIVEN a faction with only the Chief's Hut (built) and one Stockpile under construction, WHEN `stores_of` and `capacity(f, k)` are asked, THEN only the Hut is a store and the capacity is 150 for every kind; WHEN the Stockpile is finished, THEN from the end of that tick the capacity is 250. | A (the completion event and `store_capacity` field are N) |
| 2 | GIVEN capacity 150 and stock 148, WHEN a carrier with 5 wood deposits, THEN `put_down` is 2, the stock is 150, the carrier keeps 3, `goods deposited` is emitted with `amount = 2`, the event "storage full" is added once, and the carrier's job ends with `no store` (including from Gathering & Carrying phase 4 `finishing`, instead of `target gone`). | A (the deposit, Gathering & Carrying, Villager Jobs and "storage full" revisions are N) |
| 3 | GIVEN capacity 150 and stock 150, WHEN a carrier deposits, THEN the deposit is refused (nothing changes), no `goods deposited` event is emitted, the carrier keeps its whole load, the event "storage full" is added once, and the job ends with `no store` (including from Gathering & Carrying phase 4 `finishing`, instead of `target gone`). | A (N as above) |
| 4 | GIVEN capacity 150 and stock 145, WHEN a Gathering & Carrying phase-3 carrier with 5 wood and a live target node deposits, THEN `put_down` is 5, the stock is 150, the carrier is empty (`load = 0`), `goods deposited` is emitted with `amount = 5`, the event `"storage full"` is added once, and the deposit completes normally without ending with `no store` (the job continues in phase 0 in the same tick); GIVEN the same capacity 150 and stock 145, WHEN a phase-4 (`finishing`) carrier with 5 wood deposits, THEN `put_down` is 5, the stock is 150, `load = 0`, `goods deposited` is emitted with `amount = 5`, `"storage full"` is added once, and the job ends with `target gone` (not `no store`) as in Gathering & Carrying Core Rule 7. | A (the deposit and "storage full" revisions are N) |
| 5 | GIVEN stock 144 and capacity 150 and two carriers with 5 units each, WHEN they deposit in the same tick in id order, THEN they put down 5 and 1, the second keeps 4, its job ends with `no store`, and "storage full" is added once. | A (N as in 2) |
| 6 | GIVEN a stock of 42 of capacity 150, WHEN the stack level and fill percent are computed, THEN the level is 3 and the fill percent is 28 %; for stocks 0, 1, 18, 19, 20, 42 and 150 the levels are 0, 1, 1, 2, 2, 3 and 8. | A |
| 7 | GIVEN capacity 0 (no built store), WHEN `stack_level` and `fill_percent` are computed for `stock = 0` and `stock = 42`, THEN `stack_level` is 0 in both cases (no stack is drawn) and `fill_percent` is 0 % for `stock = 0` and 100 % for `stock = 42`, with no division by zero. | A |
| 8 | GIVEN the Stone Age stock requirements of 200 wood, 200 food and 100 stone (Content Database), WHEN the capacity of a faction with only the Chief's Hut (150) is read, THEN it is below 200 for wood and food (while 100 stone fits); with the Hut and one Stockpile (250) it is at least 200 for wood and food and at least 100 for stone (a balance check of the starting data). | A |
| 9 | GIVEN a villager on each tile around a built store's footprint, on a diagonal tile and on a tile of the footprint, WHEN "next to a store" is asked, THEN it is true exactly for the orthogonal neighbours outside the footprint that are inside the map, walkable and unoccupied; a store of another faction is never a store of this one. | A |
| 10 | GIVEN goods spent (a building cost) while carriers wait, WHEN the stock falls, THEN `free_space` rises at once and a later deposit puts down more. | A |
| 11 | GIVEN a loaded state whose stock of a kind is 0 or more and within the integer ceiling `2,147,483,647`, including a stock above the capacity derived from its buildings (for example after a content update lowers `store_capacity`), WHEN it is loaded, THEN the load succeeds (Save/Load validates only that stocks are 0 to `2,147,483,647`), `free_space` is 0, and further deposits of that kind are refused until the stock falls below the capacity (Core Rule 9). | A |
| 12 | GIVEN a stock above the capacity forced by a test (a store removed), WHEN a deposit is made, THEN `free_space` is 0, the deposit is refused and the stock is unchanged. | A |
| 13 | GIVEN the conservation rule of Resources & Goods, WHEN a deposit is partial or refused, THEN nodes + carried + stocks + spent + lost is unchanged for every kind. | A |
| 14 | GIVEN two games with the same commands run at 1x and 3x, WHEN both reach the same tick, THEN their state hashes are equal (the capacity is derived and adds no state). | A |
| 15 | GIVEN a screenshot of a store with stocks at levels 0, 2 and 8, WHEN it is retained in `production/qa/evidence/`, THEN the stack height reads as empty, partly full and heaped, and the HUD shows "stock / capacity" and the warning. | R |

Coverage: 1 covers stores and capacity; 2-5 cover partial, refused, exact-fit and shared deposits; 6-7 cover the stack level, fill percent and capacity 0; 8 covers the balance link to the Stone Age stock requirements; 9 covers "next to"; 10-13 cover spending, loading over-capacity stocks, over capacity and conservation; 14 covers determinism; 15 covers the look.

## Open Questions

- **Revision of Resources & Goods.** This document proposes that `deposit` puts down `min(load, free_space)`, emits `goods deposited` with `amount = put_down` when `put_down > 0` and emits none when refused, and replaces Core Rule 13 (no capacity in Milestone 1) with the capacity of this document. `Resources & Goods` States and Transitions (`Full` and `Loading` always transitioning to `Empty` on `deposit`) and its AC 23 (*"the carrier is empty"*) also assume a full deposit and need the same follow-up (Owner: Resources & Goods).
- **Revision of Gathering & Carrying and Villager Jobs.** Today approved Gathering & Carrying (Core Rules 7 and 10) assumes `deposit` moves the whole load and fails only at the integer ceiling, and phase 4 (`finishing`) ends with `target gone` after the deposit; approved Villager Jobs (Core Rule 5) defines `no store` without storage full. This document proposes that any deposit putting down less than the whole load (partial or refused) ends the job with `no store` — including from phase 4 (`finishing`), instead of `target gone` — and that Villager Jobs extends the `no store` reason to cover storage full (Owners: Gathering & Carrying Core Rules 7 and 10, Villager Jobs Core Rule 5).
- **A Content Database field.** `store_capacity` (units of each kind a built store adds) is a proposed addition to the building table, with the values 150 for the Chief's Hut and 100 for the Stockpile (Owner: Content Database). The values are starting numbers for the balance check, chosen so that the Hut alone (150) cannot hold the 200 wood and 200 food needed to leave the Stone Age, while one Stockpile (250) can. Proposed Content Database load validation for `store_capacity`: a whole number from `0` to the integer ceiling `2,147,483,647`, and whether `is_store = true` requires `store_capacity ≥ 1` (Owner: Content Database). Even if a capacity sum across built stores is larger, `free_space` and `deposit` stay bounded by Resources & Goods' integer ceiling (`2,147,483,647 − stock`).
- **The event "storage full".** A proposed addition to the events of Simulation Core (Core Rule 11), with the faction and the kind, emitted at most once per deposit (Owner: Simulation Core).
- **Per-store containers.** A stock per store (goods physically at each store, carriers choosing a store with room, a store that fills while another is empty) is a richer version of Pillar 2; it needs a change of the operations and of Gathering & Carrying's store choice and is left to a later milestone.
- **Restarting waiting carriers.** Villagers stopped by a full store stay idle until given an order; an automatic restart when room appears belongs to the job system (Villager Jobs, Open Questions on automatic jobs).
- **Capacity per kind.** One number per building for all kinds; separate capacities (a granary for food) are a later extension.
- **Construction.** Where a Stockpile may be placed and when it counts as built belong to Construction (not yet designed).
- **Simulation Core Dependencies alignment.** `design/gdd/simulation-core.md` Dependencies still lists `Storage` among the ordered systems that change their slice of state, whereas Core Rule 13 here declares no tick slot and no state; align that row at Simulation Core's next revision (Owner: Simulation Core).
- **Systems index and registry.** Row 11 should also list Simulation Core, Construction and Pathfinding & Movement. No new registry entry is needed now, but `design/gdd/storage-stockpiles.md` should be appended to `referenced_by` of `tick_hz` in `design/registry/entities.yaml` (Game Feel converts 80 build ticks to 8 seconds at 10 Hz).
