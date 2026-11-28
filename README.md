# Voxelonia: Eras of Blocks

Voxel strategy-management game with a vast map, multiple tribes, slow progression through the eras,
automation and animated combat. Goal: release on Steam.

> Claude Code Game Studios (CCGS) workflow docs: see [`docs/studio/`](docs/studio/README.md).

## Running locally

Requirements: Node.js 22+.

```powershell
npm install
npm run dev
```

The game runs at http://localhost:3000; the lab (terrain, light, animated voxel units,
test battle) at http://localhost:3000/lab.html.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server with automatic reload |
| `npm run build` | Production build into `dist/` |
| `npm run lint` | TypeScript type check |

## Structure

- `src/game/` — simulation, map generation, pathfinding, Three.js rendering
- `src/components/` — React interface
- `src/assets/` — images (portraits, concepts, textures)
- `docs/` — art direction, Google Flow prompt library, game design

## Workflow

- Code is edited only here (Claude Code + git), no longer in AI Studio.
- Images are generated with Google Flow following `docs/art-direction.md`;
  the chosen files go in `src/assets/` and the prompts used in `docs/flow-prompts.md`.
