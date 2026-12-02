# Resources & Goods

> **Status**: Approved
> **Author**: project owner + Claude
> **Last Updated**: 2026-11-30
> **Last Verified**: 2026-11-30
> **Implements Pillar**: Physical logistics; Slow progression

## Summary

Resources & Goods defines what a good is and where it can be: a whole number of units of a resource kind, held in a resource node, carried by one villager, or kept in a faction's stock. It fixes the few operations that move goods (take a unit from a node, deposit a load, spend a cost) and the rule that nothing else creates or destroys goods, so every other system can trust the numbers. It exists so that the economy is physical and honest: the player sees wood carried to a store, and what they build costs exactly what the build menu says.

> **Quick reference** — Layer: `Core` · Priority: `MVP` · Key deps: `Simulation Core, Content Database`

## Overview

Resources & Goods is the rulebook for goods in the game. A good is a whole number of units of one resource kind (wood, stone and food in Milestone 1, from the Content Database), and it can be in exactly three places: in a resource node, in the hands of one villager, or in a faction's stock. Four rules keep the economy honest: goods change place only through three operations (a villager takes one unit from a node, deposits what fits at a store, and a faction spends a cost); nothing is created after the game starts and nothing is destroyed except by spending (later, with a removed carrier: lost goods); a spend is all or nothing, so a stock never goes below zero; and every faction, the player's or a rival's, follows the same rules. Other systems own when goods move (gathering, building, births); this one owns how they move and what is true afterwards. The player never opens it, but feels it: wood is visibly carried to the store, a building costs what the build menu shows, and a "not enough" message is never a surprise.

## Detailed Design

### Core Rules

1. **A good is a whole number of units of one resource kind.** The kinds come from the Content Database's resources table (wood, stone, food in Milestone 1) and are referred to by id. There are no fractional goods and, in Milestone 1, no conversion from one kind to another (Production & Recipes adds that later).
2. **Goods can be in three places only.** (a) In a *resource node*, as its remaining `amount` (a finite source, never refilled in Milestone 1). (b) *Carried* by one villager, as a load of a single kind from 0 up to the carry capacity. (c) In a *faction's stock*, as one whole number per kind, 0 or more. Storage & Stockpiles may later split (c) into per-building containers; the operations below do not change when it does.
3. **Conservation.** Goods are created only when a game is created (the start setup's stock and the nodes' amounts) and destroyed only by a spend (building costs, births) or, in a future version, together with a removed carrier (counted as `lost`, always 0 in Milestone 1). So for every kind, the units in nodes, plus those carried, plus those in stocks, plus those spent, plus those lost, are constant for the whole game (see Formulas).
4. **Three operations move goods, and nothing else does.** All are whole numbers and run inside a tick.
   - `take_unit(carrier, node)`: moves 1 unit from the node to the carrier. Allowed when the node has at least 1 unit and the carrier is empty or already holds that kind with less than the carry capacity. When it happens is decided by Gathering & Carrying (a unit every `gather_ticks_per_unit` ticks of work, Content Database). A node that reaches 0 is removed at the end of that tick (Simulation Core, entity removal).
   - `deposit(carrier)`: when next to a built store of its own faction, moves `min(load, free_space(faction, kind))` into that faction's stock; the rest stays in the load. Returns the single result `full`, `partial` or `refused` defined by Storage & Stockpiles Core Rule 4 (ADOPTED); caller endings follow its Core Rule 5. Only a positive amount emits `goods deposited`, with the amount actually put down.
   - `spend(faction, cost)`: removes a cost (a number of units of each kind) from the faction's stock, all or nothing.
5. **A carrier holds one kind at a time.** To gather a different kind it must first deposit its load. If no store can be reached it keeps the load and stops (idle). A load is never lost when the villager's task changes, and a new gather order for the same kind keeps filling the same load.
6. **Costs are paid in full, up front.** A building's cost is spent at the moment its placement command is applied, before any work, and is not refunded in Milestone 1. A birth spends its food cost when the birth happens. Era requirements are thresholds on the stock, as the Content Database defines them (`stock[g] ≥ need_stock[g]`). Whether leaving an era also spends that stock is decided by Era Progression (Content Database, Formulas and Open Questions; see Open Questions here); if it does, it must use `spend`, so the same all-or-nothing and conservation rules apply.
7. **Affordability is checked twice, as for every command.** A read-only pre-check at submit time and a second check when the command is applied (Simulation Core, Core Rule 4). The pre-check returns the **shortfall per kind** computed at submit time (for example `{stone: 10}`; empty when the cost is affordable). A command the faction cannot pay for is rejected whole, at submit time and when applied. The "command rejected" event for a goods failure carries the **shortfall per kind computed at apply time** (for example `{stone: 10}`), and its reason text is "not enough [good]", naming the first kind of that shortfall in the order the Content Database declares the kinds. The stock may change between submit and apply, so the shortfall at apply time can differ from the one at submit time (even a command that passed the pre-check can be rejected). Two commands in one tick are applied in queue order, so the second can be rejected for what the first spent.
8. **Stocks belong to factions, and the rules are the same for all.** A carrier deposits into its own faction's stock. The player and every rival use the same operations (Simulation Core, Core Rule 8).
9. **The numbers are the authority; the pictures follow them.** A load shown on a villager is that villager's carried load; the stack shown at a store is drawn from the faction's stock, with no state of its own (Voxel Rendering & Models, Core Rule 2). The stock is per faction, but a stack is drawn at a store: Storage & Stockpiles Core Rule 10 owns the store choice and stack level, so goods are drawn once.
10. **Queries are read-only.** Stock of a faction per kind; the load a carrier holds; the amount left in a node; whether a cost is affordable; the total of a kind across nodes, carriers and stocks. Queries never change state and never draw random numbers (Simulation Core, Core Rule 9).
11. **Events.** The system adds to the events of the frame (Simulation Core, Core Rule 11): *goods deposited* (faction, kind, amount), *goods spent* (faction, cost, why: a building or a birth) and *node depleted*. A rejected spend uses the existing "command rejected" event, with the apply-time shortfall per kind as its payload (Core Rule 7). This is a provisional addition to Simulation Core's list of events.
12. **No slot in the tick order.** The system changes nothing by itself: the systems that move goods call its operations from where they run. Births are paid inside the population slot, manual gathering (`take_unit`, `deposit`) inside the gathering slot, assigned workers inside the workplaces slot, and placement costs while the command is applied (Simulation Core, Core Rule 3, step b), not in construction's slot.
13. **Storage capacity (ADOPTED).** Storage & Stockpiles Core Rules 4–7 own free space, deposit results, capacity endings and completion timing. Stocks remain bounded by the integer ceiling of 2,147,483,647; deposits use that owner contract.

### States and Transitions

| Thing | State | Meaning | Enters from | Leaves to |
|---|---|---|---|---|
| Carrier | Empty | Carries nothing | start, full deposit | Loading |
| Carrier | Loading | Carries 1 to capacity − 1 units of one kind | take_unit from Empty or Loading | Loading (another unit), Full, Empty (full deposit); Loading (partial or refused deposit) |
| Carrier | Full | Carries the full capacity | take_unit | Empty (full deposit), Loading (partial deposit), Full (refused deposit) |
| Node | Fresh or partly gathered | Has 1 or more units | creation, take_unit | Depleted |
| Node | Depleted | Has 0 units; removed at the end of the tick | take_unit of the last unit | none |

A faction's stock has no states: it is a number per kind that changes only by `deposit` and `spend`.

### Interactions with Other Systems

Storage and deposit caller contracts are adopted; unrelated event additions remain provisional.

| System | Direction | What flows | Owner of the interface |
|---|---|---|---|
| Simulation Core | both | The state holds stocks, loads and node amounts; commands are checked with `can_afford`; events are added to the events of the frame | Simulation Core (state, commands, events), this system (the goods rules) |
| Content Database | in | Resource ids and names (the only thing its Interactions table names for this system), plus what this GDD also reads: node amounts, carry capacity, ticks per unit, building costs, the birth food cost, the start stock (see Dependencies) | Content Database |
| Gathering & Carrying | in | Calls `take_unit` and `deposit`. Constraint on it: it must call `deposit` in its own (gathering) slot, right after movement, in the tick the carrier arrives next to a store (Game Feel, AC 23) | this system (the operations), Gathering & Carrying (when to call them) |
| Villager Jobs | out | Reads what a villager carries to choose its next job | this system (the queries) |
| Workplaces & Assigned Workers | both | Calls `take_unit` and `deposit` in the workplaces slot, through the same operations | this system (the operations), Workplaces & Assigned Workers (when) |
| Construction | in | Calls `can_afford` and `spend` when a building is placed | this system |
| Housing & Population Growth | in | Calls `spend` for the food of a birth | this system |
| Storage & Stockpiles | both | Owns stores, adjacency, capacity and the adopted deposit result contract (Core Rules 4–7) | Storage & Stockpiles |
| Era Progression | out | Reads stocks to test the requirements to leave an era; whether leaving also spends stock is Era Progression's decision (then via `spend`) | this system (the queries) |
| Voxel Rendering & Models | out | Reads carried loads and stocks to draw goods | this system (the queries) |
| HUD & Era Panel | out | Reads stocks and affordability to show counters and greyed items | this system (the queries) |
| Rival Village AI | in | Submits commands that spend goods, through the same path as the player | Simulation Core |

## Formulas

All numbers in these formulas come from the Content Database (`data file`); this system adds no tuning values of its own.

The **conservation** rule is defined as:

`nodes[k] + carried[k] + stock[k] + spent[k] + lost[k] = initial[k]` for every kind k, at every tick

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| nodes[k] | int | 0 upward | calculated | Units of kind k left in all resource nodes |
| carried[k] | int | 0 upward | calculated | Units of kind k in all carried loads |
| stock[k] | int | 0 to 2,147,483,647 | calculated | Units of kind k in all faction stocks |
| spent[k] | int | 0 upward | calculated | Units of kind k spent so far (building costs and births). A **test accumulator** summed from the *goods spent* events; it is not part of the state (Simulation Core, Core Rules 1 and 11: the state does not hold it and events are not saved) |
| lost[k] | int | 0 upward | calculated | Units of kind k destroyed with a removed carrier; always 0 in Milestone 1 (no villager can be removed). Like `spent`, a test accumulator |
| initial[k] | int | 0 upward | calculated | Units of kind k when the game was created: the start stock plus the nodes' amounts |

**Output Range:** always true. Any difference is a bug in a system that moved goods. After a load the accumulators are gone, so conservation is checked from the load point on: the total of the loaded state (nodes + carried + stock) becomes the new `initial[k]` and `spent[k]` and `lost[k]` start at 0 from that point.
**Example (wood):** at the start a node holds 40 and the stock holds 50, so initial = 90. After one unit is gathered and a Hut (30 wood) is placed: nodes 39, carried 1, stock 20, spent 30, lost 0, which is 39 + 1 + 20 + 30 + 0 = 90 again.

The **affordability** rule is defined as:

`can_afford(stock, cost) = ALL(stock[k] ≥ cost[k] for each kind k)` and, when true, `spend` gives `stock'[k] = stock[k] − cost[k]` for every kind k, all or nothing. The pre-check result is the shortfall: `shortfall[k] = max(0, cost[k] − stock[k])`, listing only the kinds above 0 in declared order; affordable means an empty shortfall

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| stock[k] | int | 0 upward | calculated | Units of kind k the faction holds |
| cost[k] | int | 0 upward | data file | Units of kind k the item costs; a kind not listed costs 0 |

**Output Range:** true or false; after a spend every stock is 0 or more. A cost that is all 0 is always affordable and spends nothing. A stock exactly equal to the cost is affordable and leaves 0.
**Example:** a faction with 50 wood, 0 stone and 50 food can afford a Hut (30 wood) but not a Gatherers' Camp (40 wood and 10 stone): the shortfall is `{stone: 10}`, so the camp is rejected with the reason "not enough stone" and the payload `{stone: 10}` (the build menu shows "10 stone short" from the pre-check, or from that payload after a rejection) and nothing changes.

The **load** formulas are defined as:

`load_ticks = carry_capacity × gather_ticks_per_unit` and `loads_for(amount) = (amount + carry_capacity - 1) / carry_capacity` (integer division, which is `ceil(amount / carry_capacity)`)

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| carry_capacity | int | 1 upward | data file | Units one villager carries (Content Database villager tuning) |
| gather_ticks_per_unit | int | 1 upward | data file | Ticks of work to gather one unit (Content Database villager tuning) |
| amount | int | 0 upward | calculated | Units to move, for example a node's amount |
| load_ticks | int | 1 upward | calculated | Ticks of work to fill one load, not counting walking |
| loads_for | int | 0 upward | calculated | Number of loads needed to move `amount` units |

**Output Range:** `load_ticks` is at least 1 (capacity 1 with 1 tick per unit) and, divided by `TICK_HZ` (10), gives seconds; `loads_for(0)` is 0 and the last load may be smaller than the capacity.
**Example:** capacity 5 and 8 ticks per unit give 40 ticks (4 s) per load. A fir (40 units) takes `loads_for(40)` = 8 loads and 40 × 8 = 320 ticks (32 s) of work; a node of 41 units would need 9 loads.

The **gathering lower bound** is a balance check, not a rule:

`gather_ticks(units, gatherers) = (units × gather_ticks_per_unit + gatherers - 1) / gatherers` (integer division, which is `ceil(units × gather_ticks_per_unit / gatherers)`)

**Variables:**
| Variable | Type | Range | Source | Description |
|----------|------|-------|--------|-------------|
| units | int | 0 upward | calculated | Units that must be gathered |
| gatherers | int | 1 upward | calculated | Villagers gathering at the same time |

**Output Range:** the fewest ticks possible, because walking, waiting and idle time add to it; it is undefined for 0 gatherers.
**Example:** leaving the Stone Age needs 370 wood, 120 stone and 350 food gathered (Content Database balance reasoning, including one 20-wood Stockpile), which is 840 units. With 5 gatherers this is ceil(840 × 8 / 5) = 1,344 ticks (134.4 s) of work at best. This work-only lower bound is below the birth floor of 3,000 ticks (300 s); travel time, waiting and idle time are not included, so it does not establish which sets the actual pace.

**No feedback loops of its own.** More goods allow more births and buildings, which allow more gatherers; that loop is owned by Housing & Population Growth and Construction and damped there (housing, finite nodes).

## Edge Cases

- **If a faction cannot pay a cost**: the command is rejected whole, nothing is spent, and the world hash is unchanged. The "command rejected" event carries the shortfall per kind computed at apply time and the reason "not enough [good]" (the first kind of that shortfall in declared order). The pre-check returns the shortfall computed at submit time, which can differ if the stock changed meanwhile.
- **If two commands in one tick want the same goods**: they are applied in queue order; the first is paid, the second is rejected if what is left is not enough.
- **If the stock equals the cost exactly**: the cost is affordable and the stock becomes 0.
- **If a cost lists a kind with 0 units**: it is treated as not listed.
- **If a carrier takes a unit from a node that was just emptied by another carrier in the same tick**: the units are taken in ascending id order within each owner slot; gathering runs before workplaces (Simulation Core Core Rule 3), so across slots tick order wins, so the first carrier gets the last unit and the second gets nothing and retargets (Gathering & Carrying).
- **If a node reaches 0 units**: it is removed at the end of that tick, a *node depleted* event is added, and carriers heading for it must choose another node (Gathering & Carrying decides how).
- **If a carrier holds one kind and is ordered to gather another**: it deposits first. If it cannot reach any store it keeps its load and stops.
- **If a carrier is idle with a load**: it keeps the load; the goods are not lost, and are counted as carried.
- **If a deposit approaches capacity or the integer ceiling**: Storage & Stockpiles Core Rules 4–5 determine `full`, `partial` or `refused`; partial/refused results keep the remainder and end the job with `no store`, with no automatic retry.
- **If a carrier's faction has no built store**: it cannot deposit; it keeps its load and stops.
- **If a villager is removed while carrying** (a future death): the load is destroyed and counted as lost, so the conservation formula gains a `lost[k]` term. No villager can be removed in Milestone 1.
- **If a building is cancelled or demolished**: there is no refund in Milestone 1; there is no cancel or demolish yet (Construction decides later).
- **If a rival and the player deposit in the same tick**: each goes into its own faction's stock, and order does not matter.
- **If the game is paused**: no goods move, because no tick runs; commands queued while paused are paid when applied on the first tick after resuming.
- **If a game is loaded**: stocks, loads and node amounts are restored exactly; `spent[k]` is a test accumulator and is not saved, so conservation is checked from the load point on, with `spent[k]` and `lost[k]` starting at 0 there (Formulas).
- **If a good's id is unknown to the Content Database**: a programming error (assertion) in test builds; the load of a save with such a good is refused (Content Database, Core Rule 9).

## Dependencies

**Upstream (this system needs them)**

| System | Type | Interface |
|---|---|---|
| Simulation Core | Hard | Holds the state (stocks, loads, node amounts), the command queue and the events. Its Dependencies table lists "Resources & Goods, Pathfinding & Movement" as Hard with "Use the seeded generator, the tick and the state container"; that is the only row naming this system. It does not list this system among its registered systems, and this system uses no random numbers and holds no state of its own, so the row is not exact (Open Questions). |
| Content Database | Hard | This GDD reads resource ids and names, node amounts, carry capacity, ticks per unit, costs and the start stock. Its Dependencies table lists Resources & Goods as Hard for "resource ids and names" only, so this GDD reads more data than that row names (Open Questions). |

**Downstream (they need this system)**

| System | Type | Interface |
|---|---|---|
| Gathering & Carrying | Hard | Calls `take_unit` and `deposit`. |
| Construction | Hard | Calls `can_afford` and `spend` at placement. |
| Housing & Population Growth | Hard | Calls `spend` for a birth. |
| Storage & Stockpiles | Hard | Defines the stores that accept deposits and may split the stock. |
| Villager Jobs | Hard | Reads what a villager carries to decide its next job. |
| Workplaces & Assigned Workers | Hard | Calls `take_unit` and `deposit` in the workplaces slot. |
| Era Progression | Hard | Reads stocks to test the requirements to leave an era. |
| Production & Recipes, Transport & Automation, Trade, Expeditions & Diplomacy | Hard (later) | Add conversions between goods, goods in transit and goods exchanged. |
| HUD & Era Panel | Soft | Reads stocks and affordability to show them. |
| Voxel Rendering & Models | Soft | Reads loads and stocks to draw goods. |

Storage and deposit caller contracts are adopted. The systems index lists every downstream system named above as depending on this one (Gathering & Carrying, Construction, Housing & Population Growth, Storage & Stockpiles, Villager Jobs, Workplaces & Assigned Workers, Era Progression, Production & Recipes, Transport & Automation, Trade, Expeditions & Diplomacy, HUD & Era Panel, Voxel Rendering & Models). The one reader named in Interactions but not in the index is Rival Village AI, which reaches goods only through commands (Simulation Core) and so has no direct dependency.

## Visual/Audio Requirements

This system draws nothing itself; Voxel Rendering & Models draws goods where they physically are (its Core Rule 2). What this system requires of them: each resource kind has its own small, recognisable model built from standard cubes in the base palette (logs for wood, a pile of rough stones for stone, baskets or berries for food); a carried load is visible on the villager that carries it and shows how full it is; the stack is drawn from the faction's stock, grows as the stock grows, and has no state of its own; in Milestone 1 it is drawn at one store only, the first built in id order (Core Rule 9). The size steps of a store's stack belong to Storage & Stockpiles. Goods keep the muted palette: nothing about a good is a saturated colour (art bible, Principle 2). Audio is none here: Audio reads the *goods deposited*, *goods spent* and *node depleted* events itself (provisional).

## Game Feel

None of its own. A deposit takes effect in the same tick the villager arrives, so the top-bar counter changes at that tick boundary (at most 100 ms at 1x after the villager reaches the store). This relies on Gathering & Carrying calling `deposit` in its own slot, right after movement, in the tick the carrier arrives (a constraint on that GDD, see Open Questions). A refused order is explained at once by the pre-check, without waiting for a tick.

## UI Requirements

The HUD shows one counter per resource kind (name from the Content Database, current stock of the player's faction), always visible. Anything the player cannot afford is greyed in the build menu, with the missing kinds and amounts shown (for example "10 stone short"), taken from the shortfall the pre-check returns (computed at submit time). A command rejected at its tick shows the same kind of message built from the shortfall in the "command rejected" event (computed at apply time), which can differ from the pre-check if the stock changed. A carried load needs no interface: it is drawn on the villager. This is a real UI requirement, so the UX spec for the HUD must cite it.

> **UX Flag — Resources & Goods:** this system has UI requirements. In Pre-Production, run `/ux-design` for the HUD resource bar and the build menu before writing epics.

## Cross-References

| This document references | Document | What is referenced | Why |
|---|---|---|---|
| Commands, pre-check, rejection reasons | `design/gdd/simulation-core.md`, Core Rule 4 | Two-step affordability check and "not enough [good]" | Core Rule 7 here follows it |
| Same road for every faction | `design/gdd/simulation-core.md`, Core Rule 8 | No privileged entry point | Core Rule 8 |
| Queries and the events of the frame | `design/gdd/simulation-core.md`, Core Rules 9 and 11 | Read-only queries; per-frame events | Core Rules 10 and 11 |
| Entity removal at the end of the tick; tick order | `design/gdd/simulation-core.md`, Core Rule 3 and Edge Cases | When a depleted node disappears; the provisional system order | Core Rules 4 and 12 |
| Resources, node amounts, carry capacity, ticks per unit, costs, start stock | `design/gdd/content-database.md`, Core Rule 2 and Formulas | The data every rule uses | All rules and formulas |
| Adopted capacity and deposit result contract | `design/gdd/storage-stockpiles.md`, Core Rules 4–7 | Capacity, results and caller endings | Core Rules 4/13 and ACs 15/23 |
| Integer ceiling; unknown ids in saves | `design/gdd/content-database.md`, Edge Cases and Core Rule 9 | 2,147,483,647 and the refusal of unknown ids | Core Rule 13, Edge Cases |
| Stone Age totals and work-only/birth lower bounds | `design/gdd/content-database.md`, Formulas | 420 wood, 120 stone, 400 food gross; 10 births take at least 300 s | The gathering lower bound |
| Goods drawn where they physically are | `design/gdd/voxel-rendering-models.md`, Core Rule 2 | Carried loads and store stacks | Core Rule 9, Visual/Audio |
| Pillars "Physical logistics" and "Slow progression" | `design/gdd/game-concept.md` | Goods exist in the world | Overview |
| Prototype goods logic | `src/sim/systems/gathering.ts`, `work.ts`, `commands.ts`, `population.ts` | Take, deposit, spend, births | Source of the rules |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4), **R** = review or profiling (drawing checks keep a retained screenshot in `production/qa/evidence/`).

| # | GIVEN / WHEN / THEN | Type |
|---|---|---|
| 1 | GIVEN a new game from seed S and a command list that gathers, deposits and places buildings, WHEN 1,000 ticks run, THEN at every 100th tick, for every kind k, nodes[k] + carried[k] + stock[k] + spent[k] + lost[k] equals initial[k], where spent[k] is summed by the test across all frames from the *goods spent* events (the buffer is cleared each frame, Simulation Core Core Rule 11) and lost[k] is 0 in Milestone 1. | A |
| 2 | GIVEN a carrier next to a node of 40 wood (8 ticks per unit, capacity 5), WHEN 40 ticks of gathering pass, THEN the carrier holds 5 wood and the node holds 35. | A |
| 3 | GIVEN a carrier holding 5 wood (the capacity), WHEN another unit is taken, THEN nothing moves: the load stays 5 and the node is unchanged. | A |
| 4 | GIVEN a carrier holding 3 wood ordered to gather stone, WHEN it works, THEN it first deposits the 3 wood (the stock gains 3 wood) and only then takes stone; no unit of wood is lost. | A |
| 5 | GIVEN a carrier with 5 wood standing next to a built store of its faction and at least 5 wood free space, WHEN it deposits, THEN the faction's wood stock rises by 5, the carrier is empty and a *goods deposited* event (faction, wood, 5) is added to that tick's events. | A |
| 6 | GIVEN a carrier with a load and no reachable store, WHEN it tries to deposit, THEN it keeps the load, stops, and the stock is unchanged. | A |
| 7 | GIVEN two games A and B from the same seed, a faction with 50 wood and 0 stone in both, and only B holding a command to place a Gatherers' Camp (40 wood and 10 stone), WHEN both run that tick, THEN their world hashes are equal, B's events hold "command rejected" with the reason "not enough stone" and the shortfall payload `{stone: 10}`, and no wood was spent. | A |
| 8 | GIVEN a stock of exactly 30 wood and a Hut costing 30 wood, WHEN the Hut is placed, THEN the stock is 0, the *goods spent* event names the Hut, and no stock is ever negative. | A |
| 9 | GIVEN 50 wood and two placement commands of 30 wood in the same tick, WHEN the tick runs, THEN the first is applied, the second is rejected with the reason "not enough wood" and the shortfall payload `{wood: 10}` (cost 30, stock 20 after the first), and the stock is 20. | A |
| 10 | GIVEN a cost that lists 0 units of a kind, WHEN it is checked and spent, THEN it behaves as if that kind were not listed. | A |
| 11 | GIVEN a Hut placed and later completed, WHEN the stock is read before the placement, after it and after completion, THEN it fell by 30 wood once, at placement, and not again. | A |
| 12 | GIVEN a birth that costs 20 food and a stock of 20 food, WHEN a birth happens, THEN the food stock is 0; GIVEN 19 food, THEN no birth happens and the stock is 19. | A |
| 13 | GIVEN a node with 1 unit and two carriers taking from it in the same owner slot of a tick, WHEN the tick runs, THEN the carrier with the lower id within that slot gets the unit (across slots, gathering precedes workplaces per Simulation Core Core Rule 3), the other gets nothing, the node is removed at the end of that tick, and a *node depleted* event is added. | A |
| 14 | GIVEN a rival faction's carrier and the player's carrier depositing in the same tick, WHEN the tick runs, THEN each load goes to its own faction's stock. | A |
| 15 | GIVEN capacity 150 and a 5-wood carrier next to a built own-faction store, WHEN stock is 148, 150 or 145, THEN results are respectively `partial` (stock 150, load 3), `refused` (stock 150, load 5, no goods-deposited event), and `full` exact fit (stock 150, load 0); partial/refused end with `no store`, full continues the caller loop. Repeat at the integer ceiling with capacity above it to verify the same bounded behavior and conservation. | A |
| 16 | GIVEN a game state, WHEN 1,000 read-only queries run (stock, load, node amount, affordability, totals), THEN the state hash and the random generator state are unchanged. | A |
| 17 | GIVEN capacity 5 and 8 ticks per unit, WHEN the load formulas are computed, THEN `load_ticks` is 40, `loads_for(40)` is 8, `loads_for(41)` is 9 and `loads_for(0)` is 0. | A |
| 18 | GIVEN the Milestone 1 database, WHEN the gathering lower bound is computed for 840 units with 5 gatherers, THEN it is 1,344 ticks (134.4 s, excluding travel), and it is smaller than the 3,000 ticks of the 10 births. | A |
| 19 | GIVEN the same seed and command list, WHEN two games run 1,000 ticks, THEN their stocks are equal at every 100th tick. | A |
| 20 | GIVEN a frame in which one load is deposited and one building is paid for, WHEN the frame ends, THEN its events hold *goods deposited* and *goods spent*, each with its tick number. | A |
| 21 | GIVEN a carried load and a store holding a stock, WHEN they are drawn, THEN the villager shows its load and, with two built stores, only the first in id order shows a stack that grows with the stock (the faction's goods are drawn once), and neither adds any state (stack steps owned by Storage & Stockpiles Core Rule 10). Evidence: a retained screenshot in `production/qa/evidence/`. | R |
| 22 | GIVEN a faction with 50 wood, 0 stone and 50 food and a Gatherers' Camp (40 wood, 10 stone), WHEN the build menu is open, THEN the pre-check returns the shortfall `{stone: 10}` (the camp is greyed and shows "10 stone short"), and, if the same command is submitted anyway and applied with the same stock, the "command rejected" event carries the shortfall payload `{stone: 10}` computed at apply time and the reason "not enough stone". | A |
| 23 | GIVEN a loaded carrier arriving at a built own-faction store, WHEN its owner slot runs, THEN the stock query immediately includes only the amount put down under Storage Core Rule 4, with the remainder carried; `full` continues normally, while `partial` or `refused` ends with `no store`. Exercise gathering phase 3 and finishing phase 4 and assigned phase 4, including exact fit; full finishing ends `target gone`. | A |

Criterion 22 tests the pre-check shortfall and the rejection event's payload and reason; the greyed rendering of the menu item is a UI screenshot owned by the HUD UX spec.

Coverage: criteria 1 covers Core Rule 3 and the conservation formula; 2-3 cover `take_unit` (Rule 4); 4 and 6 cover Rule 5; 5, 14 and 20 cover `deposit`, Rule 8 and the events (Rules 4, 8 and 11); 7-10 cover `spend`, Rules 6 and 7 and the affordability formula; 11 and 12 cover Rule 6; 13 covers the depleted node (Rule 2); 15 covers capacity results, integer ceiling and Rule 13; 16 covers Rule 10; 17 covers the load formulas; 18 covers the gathering lower bound; 19 covers determinism; 21 covers Rule 9 (type R, retained screenshot); 22 covers the pre-check shortfall and the rejection payload (Rule 7, UI Requirements); 7 and 9 also check the payload; 23 covers the same-tick deposit claim (Game Feel, Rule 4). Rule 12 (no slot in the tick order) is checked in `/architecture-review`.

## Open Questions

- **Storage contract adopted.** Storage & Stockpiles owns stores, adjacency, capacity and deposit results; per-store containers remain a later extension.
- **Store queries adopted.** Use Storage & Stockpiles Core Rules 1–4.
- Are goods refunded when a building is cancelled or demolished, and where does a destroyed carrier's load go? (Owners: Construction and Villager Jobs or Combat GDDs.)
- Do nodes ever regrow (trees, berry bushes)? Milestone 1 says no. (Owner: Gathering & Carrying and World & Map Generation GDDs.)
- Can a carrier hold mixed goods, as carts and belts may? (Owner: Transport & Automation GDD.)
- Where are the *goods deposited*, *goods spent* and *node depleted* events added to Simulation Core's list? (Owner: Simulation Core at its next revision, and an ADR.) `spent` is settled here: a test accumulator over the events, not kept in the state; after a load conservation is checked from the load point on (Formulas).
- Does leaving an era also spend the stock it asks for? Thresholds are defined by the Content Database; the spend decision is Era Progression's, and if it spends it must use `spend`. (Owner: Era Progression GDD.)
- Sibling rows to align at their next revision. Simulation Core's Dependencies row "Resources & Goods, Pathfinding & Movement: use the seeded generator, the tick and the state container" should say that this system uses no random numbers and holds no state of its own. Content Database's rows for Resources & Goods ("resource ids and names") should add that the reader also needs node amounts, carry capacity, ticks per unit, costs and the start stock. Simulation Core's request that each system state its tick slot is answered here by Core Rule 12 (this system has no slot). (Owners: Simulation Core and Content Database GDDs.)
- Gathering & Carrying must call `deposit` in its own slot, right after movement, in the tick the carrier arrives next to a store; Game Feel and criterion 23 depend on it. (Owner: Gathering & Carrying GDD.)
- **Store stack (adopted).** Storage & Stockpiles Core Rule 10 owns the drawing query.
- Conversions between goods (recipes, trade). (Owners: Production & Recipes and Trade GDDs.)
- Icons and names of goods for the HUD. (Owner: HUD & Era Panel GDD and the art bible's UI direction.)
- Known gap between this GDD and the prototype, to fix when porting: the prototype's `workNode` overwrites a carried load of a different kind instead of refusing; Core Rule 5 forbids it, and the prototype avoids it only because the gather loop deposits first. Two more gaps: the prototype removes an emptied node at once, not at the end of the tick as Core Rule 4 and Simulation Core's entity removal require; and it has no ceiling check on deposit (Core Rule 13, criterion 15).
