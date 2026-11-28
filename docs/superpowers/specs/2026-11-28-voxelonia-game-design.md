# Voxelonia — Game Design (rebuild)

Status: approved 2026-11-28. Supersedes the Google AI Studio prototype.

## Intent

A slow, calm voxel strategy-management game. You guide a small tribe from the
Stone Age to the Modern Age on one large 3D map shared with rival villages.
You direct villagers by hand, grow the settlement, and step by step hand work over to
machines: from watermills to conveyor belts and factories. Target: a Steam release.

## Pillars

1. **Direct control, then delegation.** You select villagers with the mouse and give
   them tasks (gather, build, carry) or assign them to buildings. They then keep
   working on their own.
2. **Physical logistics.** Goods exist in the world. Villagers carry them, and later
   carts, belts and machines do. Automation grows out of this, so it is never just a
   multiplier in a menu.
3. **Slow progression.** Growth is deliberate. Each era adds new materials, buildings
   and a new level of automation.
4. **A living shared map.** Rival villages grow on the same map. You meet them by
   walking there: expeditions, trade, war.
5. **A believable diorama.** See `docs/art-direction.md`.

## Non-goals and anti-goals

- No real-time twitch micro. Combat matters, but the game is not an APM race.
- No LLM at runtime. Rivals use scripted game AI: priorities plus a personality.
  It runs locally and costs nothing per player.
- Anti-goal: automation that removes the player. Machines extend the villagers; the
  village must still feel inhabited.

## Eras and automation

| # | Era | New in the economy | Automation level |
|---|---|---|---|
| 1 | Stone Age | gathering, huts, stockpiles | none: everything carried by hand |
| 2 | Bronze Age | workplaces, first recipes (tools) | assigned workers produce on their own |
| 3 | Iron / Classical | roads, carts, farms | carts haul between buildings |
| 4 | Medieval | watermills, windmills, mechanical saws | machines powered by water or wind, placed by rivers or on hills |
| 5 | Industrial | steam engines, conveyor belts | belts move goods with no carriers |
| 6 | Modern | electricity, assembly lines | multi-step production lines |

## Rivals

Scripted AI built on utility scores (needs → actions). Each village has a personality:
aggressive, trader, or builder. It plays by the same rules and commands as the player,
through the same command API.

## Technical shape

- **Single-player first. The simulation is deterministic, so multiplayer can be added later
  without a rewrite:**
  - fixed 10 Hz tick;
  - seeded RNG kept in state;
  - integer positions (1 tile = 256 sub-units);
  - ID-ordered iteration;
  - every action goes through a timestamped command;
  - state is JSON-serializable (save/load) and hashable (tests).
- **Modules:**

  | Module | Role |
  |---|---|
  | `src/sim` | pure TS |
  | `src/content` | data |
  | `src/world` | map generation |
  | `src/render` | three.js |
  | `src/input` | input handling |
  | `src/ui` | React |

  `sim` and `world` never import three.js or the DOM.
- **Reused from earlier work:**
  - voxel characters and buildings (`src/game/voxel/`);
  - lab terrain approach (`src/lab/terrain.ts`);
  - asset pipeline (`tools/`).
- **Desktop packaging later:** Electron or Tauri.

## Milestone 1 — Stone Age village (no enemies)

- **Seeded map** of about 128×128 tiles: river, hills, forest, rocks, berry bushes.
  Start with 5 villagers and the Chief's Hut, which also works as a store.
- **Controls:**
  - left click selects, drag selects a box, Shift adds to the selection;
  - right click on a tree, rock or bush gathers; on the ground moves; on a site builds.
- **Villagers keep gathering** the nearest node of the same kind and carry their load
  to the nearest store.
- **Buildings:** Chief's Hut, Hut (housing), Stockpile (store), Gatherers' Camp (assigned
  villagers work the area on their own).
- **Growth:** a villager is born when food is stored and housing is free.
- **Era panel:** shows the requirements for the Bronze Age (the transition itself comes in milestone 3).
- **Other:** time controls (pause, 1×, 2×, 3×) and save/load to localStorage.
- **Out of scope:** rivals, combat, trade, expeditions, automation, audio, other eras.

## Roadmap

- M2: a rival village with scripted AI, and the lab combat moved into the game.
- M3: Bronze and Iron eras, workplaces and recipes, the era transition.
- M4: Medieval watermills and windmills.
- M5: trade, expeditions, diplomacy.
- M6: Industrial steam and belts.
- M7: Modern.
- Then the Steam build.

## Left to the builder

- Exact numbers: costs, rates, carry capacity, birth timing. Tune them in `src/content`.
- Pathfinding details, chunk size and interpolation, provided the rules above hold.
