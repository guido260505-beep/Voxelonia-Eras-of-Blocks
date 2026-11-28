# Game Brief: Voxelonia: Eras of Blocks

> Source of truth: [`docs/superpowers/specs/2026-11-28-voxelonia-game-design.md`](../docs/superpowers/specs/2026-11-28-voxelonia-game-design.md)
> (approved 2026-11-28). This brief is a one-page digest; the spec wins on any conflict.
> Art: [`docs/art-direction.md`](../docs/art-direction.md). Status: prototype, milestone 1 done.

## In your words
Taken from the approved spec's Intent: a slow, calm voxel strategy-management game. You guide a small tribe from the Stone Age to the Modern Age on one large 3D map shared with rival villages. You direct villagers by hand, grow the settlement, and step by step hand work over to machines, from watermills to conveyor belts and factories. Target: a Steam release.

**Pitch:** Guide a small tribe from the Stone Age to the Modern Age on a shared 3D voxel map, handing work from villagers to machines one era at a time.

**Genre:** Voxel strategy / settlement management, single-player first.

**Controls:** Mouse. Left click selects, drag box-selects, Shift adds; right click on a resource gathers, on the ground moves, on a site builds.

**Question:** Is directing villagers by hand, then watching physical logistics grow into automation, satisfying at a slow pace?

**Hooks:** Direct control, then delegation; goods physically exist in the world (carried, then carted, then belted); a living map shared with rival villages.

## Look and references
- Look: a believable diorama of voxel characters and buildings, see `docs/art-direction.md`.
- References: none named in the spec.
- View: 3D · Camera: strategy camera over the map (details in the spec and art direction).

## First minute
Start with 5 villagers and the Chief's Hut on a seeded map; select villagers and right-click a tree, rock or berry bush; they keep gathering the nearest node of that kind and carry loads to the nearest store.

## Challenge
Milestone 1 has no enemies: the pressure is growth (food stored plus free housing births a villager) and the Bronze Age requirements shown in the era panel. Rivals and combat arrive in M2.

## Core loop
- Select villagers and give tasks (gather, build, carry) or assign them to buildings.
- Goods are stored and spent on buildings; housing and food grow the population.
- Meet era requirements, unlock new materials, buildings and a higher level of automation.

## Goal & fail state
- Goal: advance through six eras (Stone, Bronze, Iron/Classical, Medieval, Industrial, Modern) while keeping the village inhabited and thriving.
- Fail state: not defined for M1 (no enemies). Rival pressure from M2 on.

## Features
Milestone 1, Stone Age village:
- [x] Seeded ~128x128 map (river, hills, forest, rocks, berry bushes), 5 villagers, Chief's Hut as store
- [x] Selection and gather/move/build commands; villagers auto-continue gathering and carrying
- [x] Buildings: Chief's Hut, Hut, Stockpile, Gatherers' Camp
- [x] Population growth from stored food and free housing
- [x] Era panel with Bronze Age requirements
- [x] Time controls (pause, 1x, 2x, 3x) and save/load to localStorage
- [ ] M2: rival village with scripted AI, lab combat in the game
- [ ] M3: Bronze and Iron eras, workplaces, recipes, era transition

## Your systems
- gathering and carrying · in the slice
- housing and births · in the slice
- era progression · thin stand-in
- rival AI and combat · later
- trade and expeditions · later
- automation (carts, mills, belts, production lines) · later

## Keep
- Deterministic sim: fixed 10 Hz tick, seeded RNG in state, integer positions (1 tile = 256 sub-units), ID-ordered iteration, timestamped commands, JSON-serializable and hashable state.
- `sim` and `world` never import three.js or the DOM.

## Avoid
- Real-time twitch micro (not an APM race).
- An LLM at runtime; rivals use scripted utility AI.
- Automation that removes the player: the village must still feel inhabited.

## Out of scope
- Milestone 1: rivals, combat, trade, expeditions, automation, audio, other eras.

## Build order
1. M1 Stone Age village (done)
2. M2 rival village with scripted AI, lab combat moved into the game
3. M3 Bronze and Iron eras, workplaces and recipes, era transition
4. M4 Medieval watermills and windmills
5. M5 trade, expeditions, diplomacy
6. M6 Industrial steam and belts
7. M7 Modern; then the Steam build (desktop packaging with Electron or Tauri)

---
**Kill condition:** none stated.

**Who it's for / what they feel:** players of slow, calm strategy-management games who enjoy a believable diorama and watching their village grow.

**Games you love / don't:** none stated.
