# Housing & Population Growth

> **Status**: Approved
> **Author**: user + Claude (autonomous mode)
> **Last Updated**: 2026-12-02
> **Last Verified**: 2026-12-02
> **Implements Pillar**: Pillar 3 (slow progression: the tribe grows one villager at a time, on a steady beat, as fast as it is fed and housed), Pillar 2 (physical logistics: a birth is paid in real food and needs a real roof)

## Summary

Housing & Population Growth decides how many villagers a faction has. A faction's **housing** is the sum of the places its built buildings offer (the Chief's Hut 5, a Hut 3), its **population** is the number of its villagers, and every **30 seconds** a **birth beat** gives the faction one new villager if there is free housing, enough food (20) and a free spot next to the Chief's Hut. The newborn costs the food, appears idle beside the hut, and is ready for orders. The rhythm is fixed and slow: the beat comes whether or not a birth is possible, so growth is limited by what the player builds and gathers, not by clicking.

> **Quick reference** — Layer: `Feature` · Priority: `MVP` · Key deps: `Construction, Storage & Stockpiles, Resources & Goods, Content Database`

## Overview

A tribe that does not grow stays at five villagers. Growth needs two things the player provides: **roofs** (a Hut costs 30 wood and houses 3, so the first Hut lifts the limit from 5 to 8) and **food** (20 per new villager, gathered from berry bushes and stored). Every 300 ticks (30 s at 1x) the population slot runs a **birth beat** for each faction: if the faction has fewer villagers than housing places, at least 20 food in its stock, and a free tile beside its built Chief's Hut, one villager is born, the food is spent, and the beat timer restarts. If any condition fails, nothing is born and the timer restarts anyway (the same slow beat, never a catch-up).

The system adds no building rules and no goods rules: it reads the housing of built buildings (Construction, Content Database), spends food through Resources & Goods, and creates a villager record with the job `idle` (Villager Jobs). Leaving the Stone Age asks for 15 villagers (Content Database), which at best needs ten births, five minutes and four Huts.

## Player Fantasy

The village fills up. You build a Hut, and thirty seconds later a new villager steps out beside the Chief's Hut, ready to work. You watch the counter climb, you feel the pull of food and roofs, and when it stalls you know exactly why: no room, or no food. Nobody is ever hurried and nobody is ever lost.

## Detailed Design

### Core Rules

1. **Population and housing.** The **population** of a faction is the number of its villagers (a count over the state, `population(f)`). Its **housing** is `housing(f) = Σ housing_places(b)` over the faction's **built** buildings `b` (a site houses nobody), where `housing_places` is the Content Database `housing` field of the type: Chief's Hut 5, Hut 3, Stockpile 0, Gatherers' Camp 0. **Free housing** is `housing(f) − population(f)` (normally 0 or more in Milestone 1 because no villager is removed and housing only grows; a value-only content update that lowers a building's `housing` below the current population can make it negative, in which case no birth happens and nobody is removed, see Edge Cases). Both are queries computed from the state; nothing about them is stored. Housing is **pooled**: villagers do not live in a particular building (Open Questions).

2. **The beat timer.** Every faction has a **birth timer** (`birth_timer`), one whole number of ticks (1 to 2,147,483,647; 1 to `birth_interval_ticks` in normal play), a field of the faction record in the state (saved and hashed). It is set to `birth_interval_ticks` (300) when a game is created. Each tick, in the **population slot** (the last system slot of the tick, after construction and workplaces: Simulation Core, Core Rule 3), the timer of each faction goes down by 1; when it reaches 0 the **birth beat** of that faction runs and the timer is set to `birth_interval_ticks` again, **whether or not a birth happened**. So the beats fall at ticks 300, 600, 900, … of a game that has never been paused (a paused game does not advance it). The timer is not in the Content Database; its interval (`birth_interval_ticks`) is.

3. **The birth beat.** At a beat, in this order, the first failing condition ends the beat with no birth (and the reason below): (a) **housing**: `population(f) < housing(f)` ("no housing"); (b) **food**: the faction can afford the birth cost, `can_afford(f, {food: birth_food_cost})` (Resources & Goods, Formulas and Core Rule 10; `birth_food_cost` 20) ("not enough food"); (c) **a place**: the faction has a **built Chief's Hut** and a free spot beside it (Rule 4) ("no place"). When all hold: the food is **spent** (`spend`, all or nothing, Resources & Goods; the event "goods spent" carries the reason `birth`), a new villager record is created (Rule 5), and two events are added to the events of the frame (Simulation Core, Core Rule 11): **"entity created"** (so Voxel Rendering & Models creates the newborn's model, its Core Rule 12, matching Construction Core Rule 5) and **"villager born"** (already listed in general in Simulation Core, Core Rule 11; exact payload `(faction, villager id, tile)` proposed here).

4. **The birth spot.** The spot is the **first free tile that is reachable from outside** (the same outside-reachability test as Construction Rule 4(h): a 4-neighbour path through free tiles to a walkable tile at distance more than 2 tiles from the Chief's Hut footprint) in the ring of tiles orthogonally adjacent to the footprint of the faction's built Chief's Hut with the lowest building id, taken in ascending order of `z` and then `x`, where *free* means inside the map (`in_bounds`) and walkable (`is_walkable`, both World & Map Generation, Core Rule 16) and not occupied by a building or a **live resource node** (Pathfinding & Movement, Core Rule 2; depleted nodes are removed at the end of the tick, and other villagers do not occupy tiles, so several can be born on one tile over time). If the faction has several built Chief's Huts only the one with the lowest id is used in Milestone 1.

5. **The newborn.** A new villager has the next entity id (Simulation Core, Core Rules 1 and 6; ids only grow), the faction, a position at the **centre of the spot tile** (`tile_centre`, Simulation Core, Formulas) with `prev_pos` equal to `curr_pos` (so it does not slide), an empty route, no load, and the job `idle` (Villager Jobs, Core Rule 1: a new villager has the job `idle`). It does nothing until it is given an order (Villager Jobs, Core Rule 7). It counts in the population from that tick.

6. **A skipped beat.** When a beat ends with no birth, the event **"birth skipped"** (faction, reason: `no housing`, `not enough food` or `no place`) is added to the events of the frame (a proposed addition to Simulation Core's event list, Core Rule 11 there), so the interface can tell the player what is missing ("Build a Hut", "Gather more food"). A skipped beat spends nothing and changes nothing else.

7. **No growth by itself beyond the beat.** There is no other way to gain a villager in Milestone 1 (no recruiting, no immigration); no villager is ever removed (no death, no starvation, no emigration). Food is only spent by births and by building costs (Resources & Goods, Core Rule 6): villagers do not eat in Milestone 1 (Open Questions).

8. **Era requirements.** Leaving the Stone Age needs a population of 15 (Content Database, `need_population`): Era Progression reads `population(f)`; this system supplies the query and the growth.

9. **Same road for every faction.** A rival's birth beat, housing and costs follow the same rules (Simulation Core, Core Rule 8). Each faction has its own timer.

10. **Determinism.** The birth beat uses no random number: the timer, the conditions, the spot and the id order decide everything, so the same seed and commands give the same villagers at the same ticks at every speed.

### States and Transitions

| State | Meaning | Enters when | Leaves when |
|---|---|---|---|
| Counting | The timer runs down | Game created; after every beat | The timer reaches 0 |
| Beat | The conditions are checked this tick (the timer is reset in the same tick) | The timer reaches 0 | In the same tick (a birth or a skip) |

### Interactions with Other Systems

| System | Direction | What is exchanged | Owner of the interface |
|---|---|---|---|
| Simulation Core | both | The population slot; the `birth_timer` field of the faction record; the villager records; the events "entity created" (existing), "villager born" (existing event; payload `(faction, villager id, tile)` *proposed here*) and "birth skipped" (*proposed new event*) | Simulation Core (slot, state, events), this document (the timer and the beat) |
| Construction | in | Adopted birth-ring placement protection (Construction 4(h)); the `built` flag of buildings (only built buildings house; housing reads the state directly, never the events buffer); the Chief's Hut built at the start | Construction |
| Content Database | in | `housing` per building, `birth_interval_ticks` 300, `birth_food_cost` 20, `need_population` 15, the start setup (5 villagers) | Content Database |
| Resources & Goods | out | `can_afford` and `spend` for the food of a birth | Resources & Goods |
| Villager Jobs | out | A new villager starts with the job `idle` | Villager Jobs |
| World & Map Generation | in | `in_bounds(tile)` and `is_walkable(tile)` for the birth spot | World & Map Generation |
| Pathfinding & Movement | in | Tile occupancy rule (buildings and live resource nodes occupy tiles; units never occupy tiles or block each other) | Pathfinding & Movement |
| Era Progression | out | `population(f)` against the requirement | Era Progression (*not yet designed*) |
| HUD & Era Panel | out | `population / housing`, the hint from "birth skipped", a birth notice (*not yet designed: proposed contract*) | HUD & Era Panel |
| Voxel Rendering & Models | out | A new villager appears at its spot on the "entity created" event (Voxel Rendering & Models, Core Rule 12) | Voxel Rendering & Models |
| Save/Load | out | The `birth_timer` is saved with the faction record and validated | Save/Load |

## Formulas

**Housing:** `housing(f) = Σ_{b built, faction f} housing_places(type(b))`. Milestone 1: the Chief's Hut alone 5; each built Hut adds 3 (8, 11, 14, 17 with 1 to 4 Huts).

**Free housing:** `free(f) = housing(f) − population(f)`. A birth is possible by housing when `free(f) ≥ 1`.

**Beats:** a game starts with `birth_timer = birth_interval_ticks`; the timer goes down by 1 each tick of the population slot; the beat runs when it reaches 0 and resets it. So the n-th beat falls at tick `n × birth_interval_ticks` (300, 600, …) while the game runs without pause. **Time to a population:** the fewest ticks to grow from `p0` to `p1` villagers is `(p1 − p0) × birth_interval_ticks` (one birth per beat at most), if housing and food never limit it: from 5 to 15 villagers it is 10 beats = 3,000 ticks = 300 s (5 minutes).

**Food and housing needed to reach a population:** births needed `p1 − p0`; food `20 × (p1 − p0)` (200 for 10 births); housing `p1` (15 villagers need at least 15 places: the Chief's Hut 5 and four Huts 12 give 17).

**Variables**

| Variable | Type | Range | Source | Description |
|---|---|---|---|---|
| `housing_places` | int | 0 upward | Content Database (`housing`, building table) | Places a built building offers |
| `birth_interval_ticks` | int | 1 upward (300 in M1) | Content Database (villager and population tuning) | Ticks between birth beats |
| `birth_food_cost` | int | 0 upward (20 in M1) | Content Database (villager and population tuning) | Food spent per birth |
| `birth_timer` | int | 1 to 2,147,483,647 (1 to `birth_interval_ticks` in normal play) | faction record (state) | Ticks until the next beat |
| `population(f)` | int | 0 upward | calculated | Villagers of the faction |
| `housing(f)` | int | 0 upward | calculated | Places of the built buildings |

**Examples:** at the start (5 villagers, housing 5, food 50): the beat at tick 300 is skipped, "no housing". A Hut completed at tick 250 (cost 30 wood, 0 food) gives housing 8: the beat at tick 300 spends 20 food (leaving 30 food) and a sixth villager appears beside the Chief's Hut; the beat at tick 600 spends another 20 food (leaving 10 food) and gives the seventh villager; the eighth villager at tick 900 needs food to reach 20 again (at least 10 more food gathered); the ninth needs a second Hut. A beat with 19 food is skipped "not enough food" and the next comes 300 ticks later.

## Edge Cases

- **If housing is full and food is plentiful**: the beat is skipped "no housing"; the food is not spent; the player builds a Hut (Construction).
- **If food is short**: the beat is skipped "not enough food"; housing stays free; the next beat is 300 ticks later (no catch-up).
- **If there is no free tile beside the Chief’s Hut**: skip the beat "no place" without spending. Construction Rule 4(h) prevents legal placements from sealing the birth ring; live resource nodes can still temporarily block the birth spot. Units do not occupy tiles, so units alone never cause this skip (Core Rule 4).
- **If a Hut is completed in the same tick as a beat**: construction runs before the population slot, so that housing counts at that beat.
- **If the faction has no built Chief's Hut**: no birth is possible ("no place"); in Milestone 1 the hut exists from the start and cannot be removed.
- **If the game is paused or loaded**: the timer does not advance; after a load it resumes from the saved value; a content update that lowers `birth_interval_ticks` below the saved `birth_timer` is legal for this field (the timer remains within its valid domain of 1 to 2,147,483,647 and simply runs down to 0, then resets to the new `birth_interval_ticks`; Save/Load does not refuse a value-only change to `birth_interval_ticks`, although Save/Load and Construction do refuse certain other content changes such as lowering `carry_capacity` below a saved carried load or changing a building's footprint out of bounds or into an overlap).
- **If two factions have beats in the same tick**: they are processed in faction id order; ids of the newborns grow in that order.
- **If a birth needs the last 20 food and a building was placed in the same tick**: command application (step (b)) comes before the slots, so the cost of the building was already spent; the beat sees the remaining stock.
- **If many births put many villagers on one spot tile**: they share the tile and move off when ordered (units never block each other, Pathfinding & Movement, Core Rule 2).
- **If the population exceeds the housing** (for example after a value-only content update lowers a building's `housing`, or by a rule outside this document): `free(f)` is negative, no birth happens until housing is back above the population, and nobody is removed.

## Dependencies

| System | Type | Notes |
|---|---|---|
| Construction | Hard | Which buildings are built; the Chief's Hut at the start. Its document lists Housing & Population Growth as a reader of `built`. |
| Resources & Goods | Hard | `can_afford` and `spend`; its document names this system as the caller for the birth food. |
| Content Database | Hard (data) | `housing`, `birth_interval_ticks`, `birth_food_cost`, `need_population` and the start setup (villager and population tuning). |
| Storage & Stockpiles | Soft | The food stock is held under its capacity; a full food store does not block a birth but a birth frees room. |
| Simulation Core | Hard | The population slot, the faction record with `birth_timer`, the villager records and the events. |
| Villager Jobs | Soft | A new villager starts `idle`. |
| World & Map Generation | Hard | `in_bounds` and `is_walkable` for the birth spot (Core Rule 4). |
| Pathfinding & Movement | Soft | Tile occupancy rule (buildings and live resource nodes occupy tiles; units do not block). |
| Voxel Rendering & Models | Downstream | Creates the newborn's drawn model on the `"entity created"` event (Core Rule 12 there). |
| Save/Load | Downstream | Saves and validates `birth_timer` with the faction record (Core Rule 7 step 7 there). |
| Era Progression, HUD & Era Panel | Downstream (not yet designed) | Read the population and housing. |

The systems index lists Housing & Population Growth (row 12) as depending on Construction, Storage & Stockpiles, Resources & Goods and Content Database; it also depends on Simulation Core (the slot and the state), World & Map Generation (`in_bounds`, `is_walkable`), Pathfinding & Movement (occupancy) and Villager Jobs (the new villager's job), see Open Questions.

## Tuning Knobs

| Knob | Default | Safe range | Affects |
|---|---|---|---|
| `birth_interval_ticks` | 300 ticks (30 s) | 100 to 1,200 | The pace of growth: shorter is a faster village, longer a calmer one (Content Database). |
| `birth_food_cost` | 20 | 5 to 60 | How much gathering a villager costs; with 20, ten births need 200 food (Content Database). |
| `housing` of each building | 5 (Chief's Hut), 3 (Hut) | 1 to 20 | How many Huts the player must build for a population (Content Database). |

## Visual/Audio Requirements

- **Visual:** a newborn appears beside the Chief's Hut, standing idle; a soft, short appearance (a small puff or a brief fade-in) is Voxel Rendering & Models' decision; the Chief's Hut and Huts show how many places are used in the selection panel (HUD).
- **Audio:** a gentle chime for "villager born" and a softer, distinct cue for a skipped beat that the HUD reports (Audio's decision).

## Game Feel

Growth is a heartbeat: every 30 seconds one of two things happens, a villager steps out or a hint says what is missing. The player never waits for a click and never loses anyone. The first Hut is a satisfying relief (5 to 8 places), the second beat after it a small reward.

## UI Requirements

The HUD & Era Panel shows `population / housing` (for example "5 / 5") and, when a beat is skipped, one short line ("No housing: build a Hut", "Not enough food", "No room beside the Chief's Hut"), with a countdown to the next beat if the owner wants it. Text at least 16 px at 1080 p; the warning does not rely on colour alone (art bible).

## Cross-References

Construction Core Rule 4(h) (`design/gdd/construction.md`) protects access to this document’s birth ring; it does not redefine the birth spot or skipped-beat rule.

| This document says | Source | File |
|---|---|---|
| Chief's Hut housing 5, Hut housing 3; births 20 food every 300 ticks; start 5 villagers; 15 villagers to leave the Stone Age | Content Database, Milestone 1 data set and balance reasoning | `design/gdd/content-database.md` |
| A birth spends its food with `spend` all or nothing; the stock is per faction | Resources & Goods, Core Rules 6 to 8 | `design/gdd/resources-goods.md` |
| Only built buildings count; the Chief's Hut is built at the start | Construction, Core Rules 8 and 11 | `design/gdd/construction.md` |
| A new villager starts idle | Villager Jobs, Core Rule 1 | `design/gdd/villager-jobs.md` |
| Units never block each other; tile occupancy (buildings and live resource nodes) | Pathfinding & Movement, Core Rule 2 | `design/gdd/pathfinding-movement.md` |
| `in_bounds` and `is_walkable` tile queries | World & Map Generation, Core Rule 16 | `design/gdd/world-map-generation.md` |
| The population slot is last in the tick order; events of the frame; entity ids only grow | Simulation Core, Core Rules 1, 3, 6, 11 | `design/gdd/simulation-core.md` |
| The prototype's birth beat, hut and food rule | Prototype | `src/sim/systems/population.ts`, `src/content/villager.ts` |

## Acceptance Criteria

Type: **A** = automated test (gdUnit4) with a small fake game; **R** = review or screenshot; **N** = provisional until an owner document of an interface exists.

| # | Criterion | Type |
|---|---|---|
| 1 | GIVEN the Milestone 1 start (5 villagers, the built Chief's Hut, 50 food), WHEN a game is created, THEN `population` is 5, `housing` is 5, `free` is 0 and the birth timer is 300. | A |
| 2 | GIVEN that start and no Hut, WHEN 300 ticks run, THEN the beat at tick 300 is skipped with the reason "no housing", the food is still 50, the timer is 300 again and the event "birth skipped" is added. | A |
| 3 | GIVEN a Hut completed at tick 250 and 50 food, WHEN the beat at tick 300 runs, THEN a villager is born beside the Chief's Hut at the first free ring tile (ascending z then x), the food is 30, the population is 6, both "entity created" and "villager born" (faction, villager id, tile) are added, and the newborn is idle with `prev_pos` equal to `curr_pos`. | A |
| 4 | GIVEN 19 food and free housing, WHEN a beat runs, THEN it is skipped "not enough food" and nothing is spent; GIVEN exactly 20 food, THEN a birth happens and the food is 0 (Resources & Goods, AC 12). | A |
| 5 | GIVEN legal placement commands, WHEN a candidate would seal the Chief’s Hut birth ring, THEN Construction 4(h) refuses it; a sealed ring cannot be reached through legal placement. GIVEN an otherwise valid synthetic state with all ring tiles blocked by live nodes, WHEN a beat runs with housing and food, THEN it skips "no place" without spending; GIVEN only units on those tiles, THEN the beat succeeds because units do not block (Core Rule 4). | A |
| 6 | GIVEN a game that never pauses, WHEN 3,000 ticks run with ample housing and food, THEN exactly 10 births happened, at ticks 300, 600, …, 3,000, the population is 15 and the food spent is 200. | A |
| 7 | GIVEN a paused game, WHEN time passes, THEN the timer does not change; GIVEN a game saved and loaded between two beats, THEN the next beat comes at the same tick as in an uninterrupted game (equal hash). | A |
| 8 | GIVEN a Hut under construction, WHEN housing is computed, THEN it counts 0; WHEN the Hut is completed in the construction slot of tick T, THEN the beat of tick T (population slot) sees housing +3. | A |
| 9 | GIVEN two factions with beats in the same tick, WHEN they run, THEN the villager ids grow in faction id order and each faction uses its own stock, housing and timer (Simulation Core, AC 8). | A |
| 10 | GIVEN the population equal to the housing and more Huts being built, WHEN none is finished, THEN every beat is skipped and no villager is ever removed. | A |
| 11 | GIVEN a saved state with a `birth_timer` above the current `birth_interval_ticks` and at most 2,147,483,647 (after a content update lowered `birth_interval_ticks`), WHEN it is loaded, THEN it loads (with the content-changed warning) and the timer runs down to 0 before resetting to the new `birth_interval_ticks`; GIVEN a `birth_timer` of 0 or less, above 2,147,483,647, or a state field (such as a villager or building) referencing a faction id absent from the state's factions, THEN the load is refused (proposed Save/Load validation). | A (the validation is N) |
| 12 | GIVEN the same commands run at 1x and 3x, WHEN both reach the same tick, THEN the state hashes are equal (the beat uses no random number). | A |
| 13 | GIVEN a screenshot of a birth beside the Chief's Hut and the HUD showing "6 / 8", WHEN it is retained in `production/qa/evidence/`, THEN the newborn is visible and the counter is correct. | R |
| 14 | GIVEN a flat, node-free start with the Chief's Hut NW anchor at (62,62) and 2x2 Stockpiles at (61,59), (60,61) and (63,60), WHEN a birth beat runs with housing, food and a free ring, THEN the newborn appears on a ring tile that has a path to the outside, never on the enclosed tile (62,61). | A |

Coverage: 1-2 cover the start and a skipped beat; 3-5 cover a birth and its conditions, including adopted placement protection and node/unit obstruction; 6-7 cover the rhythm and saving; 8-10 cover housing, factions and permanence; 11-12 cover loading and determinism; 13 covers the look; 14 covers the outside-reachable birth spot.

## Open Questions

- **Residents per building.** Housing is pooled; assigning villagers to a home (families, a home for each villager) is a richer Pillar 2 idea for later.
- **Eating.** Villagers do not eat in Milestone 1; food consumption and starvation would change the economy and belong to a later milestone.
- **A blocked ring (resolved).** Construction Rule 4(h) adopts protection against sealing the Chief’s Hut birth ring. Temporary node obstruction still uses the skipped-beat rule; units remain non-blocking.
- **More than one Chief's Hut.** Only the lowest-id hut is used; a village with several town halls is a later design.
- **Proposed contracts.** Events (Simulation Core, Core Rule 11): "entity created" and "villager born" already exist in Simulation Core, while the exact payload `(faction, villager id, tile)` of "villager born" and the new event "birth skipped" are proposed here; the `birth_timer` field of the faction record and its Save/Load validation (Simulation Core, Save/Load Core Rule 7 step 7); the HUD hints; the appearance effect of a newborn (Voxel Rendering & Models). (The Content Database fields `housing`, `birth_interval_ticks`, `birth_food_cost` and `need_population` already exist.)
- **Systems index and registry.** Row 12 should also list Simulation Core, World & Map Generation, Pathfinding & Movement and Villager Jobs; the registry may list `tick_hz` (300 ticks = 30 s) and `tile_centre` (Core Rule 5) for this document.
