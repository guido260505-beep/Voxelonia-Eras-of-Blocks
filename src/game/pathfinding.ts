import { GameState } from './types';

interface PathNode {
  x: number;
  z: number;
  g: number;
  f: number;
  parent: PathNode | null;
}

export function isTileWalkable(state: GameState, x: number, z: number, allowBuildingId?: string | null): boolean {
  if (x < 0 || z < 0 || x >= state.width || z >= state.height) return false;
  const tile = state.tiles[z * state.width + x];
  if (!tile || tile.biome === 'water') return false;
  if (tile.buildingId && tile.buildingId !== allowBuildingId) return false;
  return true;
}

export function findNearestWalkable(
  state: GameState,
  gx: number,
  gz: number,
  maxRadius = 6,
  allowBuildingId?: string | null
): { x: number; z: number } | null {
  if (isTileWalkable(state, gx, gz, allowBuildingId)) {
    return { x: gx, z: gz };
  }
  for (let r = 1; r <= maxRadius; r++) {
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        const nx = gx + dx;
        const nz = gz + dz;
        if (isTileWalkable(state, nx, nz, allowBuildingId)) {
          return { x: nx, z: nz };
        }
      }
    }
  }
  return null;
}

const DIRS = [
  { dx: 1, dz: 0, cost: 1 },
  { dx: -1, dz: 0, cost: 1 },
  { dx: 0, dz: 1, cost: 1 },
  { dx: 0, dz: -1, cost: 1 },
  { dx: 1, dz: 1, cost: 1.414 },
  { dx: -1, dz: 1, cost: 1.414 },
  { dx: 1, dz: -1, cost: 1.414 },
  { dx: -1, dz: -1, cost: 1.414 },
];

export function findPath(
  state: GameState,
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  maxIterations = 420
): Array<{ x: number; z: number }> {
  const sx = Math.max(0, Math.min(state.width - 1, Math.round(startX)));
  const sz = Math.max(0, Math.min(state.height - 1, Math.round(startZ)));
  let tx = Math.max(0, Math.min(state.width - 1, Math.round(goalX)));
  let tz = Math.max(0, Math.min(state.height - 1, Math.round(goalZ)));

  if (!isTileWalkable(state, tx, tz)) {
    const fallback = findNearestWalkable(state, tx, tz, 5);
    if (!fallback) return [];
    tx = fallback.x;
    tz = fallback.z;
  }

  if (sx === tx && sz === tz) {
    return [{ x: tx, z: tz }];
  }

  const key = (x: number, z: number) => z * state.width + x;
  const open: PathNode[] = [];
  const gScores = new Map<number, number>();
  const closed = new Set<number>();

  const startNode: PathNode = {
    x: sx,
    z: sz,
    g: 0,
    f: Math.hypot(tx - sx, tz - sz),
    parent: null,
  };
  open.push(startNode);
  gScores.set(key(sx, sz), 0);

  let bestNode = startNode;
  let bestDist = Math.hypot(tx - sx, tz - sz);
  let iter = 0;

  while (open.length > 0 && iter < maxIterations) {
    iter++;
    // Pick lowest f
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const current = open.splice(bestIdx, 1)[0];
    const cKey = key(current.x, current.z);
    if (closed.has(cKey)) continue;
    closed.add(cKey);

    const dToGoal = Math.hypot(tx - current.x, tz - current.z);
    if (dToGoal < bestDist) {
      bestDist = dToGoal;
      bestNode = current;
    }

    if (current.x === tx && current.z === tz) {
      return reconstructPath(current);
    }

    for (const dir of DIRS) {
      const nx = current.x + dir.dx;
      const nz = current.z + dir.dz;
      const nKey = key(nx, nz);
      if (closed.has(nKey)) continue;
      if (!isTileWalkable(state, nx, nz)) continue;

      // Prevent squeezing diagonally between two blocked tiles
      if (dir.dx !== 0 && dir.dz !== 0) {
        if (
          !isTileWalkable(state, current.x + dir.dx, current.z) ||
          !isTileWalkable(state, current.x, current.z + dir.dz)
        ) {
          continue;
        }
      }

      const tentativeG = current.g + dir.cost;
      const prevG = gScores.get(nKey);
      if (prevG === undefined || tentativeG < prevG) {
        gScores.set(nKey, tentativeG);
        open.push({
          x: nx,
          z: nz,
          g: tentativeG,
          f: tentativeG + Math.hypot(tx - nx, tz - nz),
          parent: current,
        });
      }
    }
  }

  return reconstructPath(bestNode);
}

function reconstructPath(node: PathNode): Array<{ x: number; z: number }> {
  const path: Array<{ x: number; z: number }> = [];
  let curr: PathNode | null = node;
  while (curr && curr.parent) {
    path.push({ x: curr.x, z: curr.z });
    curr = curr.parent;
  }
  path.reverse();
  return path;
}
