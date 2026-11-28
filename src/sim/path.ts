import type { WorldMap } from '../world/types';
import { blockedMap, isFree, ringTiles, nodeRect } from './grid';
import type { GameState, Tile } from './types';

/** A* gives up after this many expanded nodes (e.g. goal across the river). */
export const MAX_EXPANSIONS = 4000;

const ORTHO = 10;
const DIAG = 14;
const DIRS: ReadonlyArray<readonly [number, number]> = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
];

/** Octile distance (cost 10 straight, 14 diagonal). */
function octile(ax: number, az: number, bx: number, bz: number): number {
  const dx = Math.abs(ax - bx);
  const dz = Math.abs(az - bz);
  return ORTHO * (dx + dz) + (DIAG - 2 * ORTHO) * Math.min(dx, dz);
}

/** Min-heap of node indices ordered by (f, index): deterministic ties. */
class Heap {
  private idx: number[] = [];
  private f: number[] = [];
  get size(): number {
    return this.idx.length;
  }
  private less(a: number, b: number): boolean {
    return this.f[a] < this.f[b] || (this.f[a] === this.f[b] && this.idx[a] < this.idx[b]);
  }
  private swap(a: number, b: number): void {
    [this.idx[a], this.idx[b]] = [this.idx[b], this.idx[a]];
    [this.f[a], this.f[b]] = [this.f[b], this.f[a]];
  }
  push(index: number, f: number): void {
    this.idx.push(index);
    this.f.push(f);
    let i = this.idx.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(i, p)) break;
      this.swap(i, p);
      i = p;
    }
  }
  pop(): number {
    const top = this.idx[0];
    const lastIdx = this.idx.pop()!;
    const lastF = this.f.pop()!;
    if (this.idx.length > 0) {
      this.idx[0] = lastIdx;
      this.f[0] = lastF;
      let i = 0;
      const n = this.idx.length;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < n && this.less(l, m)) m = l;
        if (r < n && this.less(r, m)) m = r;
        if (m === i) break;
        this.swap(i, m);
        i = m;
      }
    }
    return top;
  }
}

/**
 * 8-neighbour A* from `from` to the nearest of `goals`. Blocked tiles (water, buildings, nodes)
 * are not walked through; no diagonal move cuts a blocked corner. Returns the tiles to walk
 * (start excluded, goal included), [] if already on a goal, or null if unreachable
 * (or more than MAX_EXPANSIONS nodes would be expanded).
 */
export function findPathToAny(world: WorldMap, state: GameState, from: Tile, goals: Tile[]): Tile[] | null {
  const size = world.size;
  const blocked = blockedMap(world, state);
  const goalSet = new Uint8Array(size * size);
  const valid: Tile[] = [];
  for (const g of goals) {
    if (g.x >= 0 && g.z >= 0 && g.x < size && g.z < size) {
      goalSet[g.z * size + g.x] = 1;
      valid.push(g);
    }
  }
  if (valid.length === 0) return null;
  if (from.x < 0 || from.z < 0 || from.x >= size || from.z >= size) return null;
  const start = from.z * size + from.x;
  if (goalSet[start]) return [];

  const heuristic = (x: number, z: number): number => {
    let best = Infinity;
    for (const g of valid) {
      const h = octile(x, z, g.x, g.z);
      if (h < best) best = h;
    }
    return best;
  };

  const cost = new Int32Array(size * size).fill(-1);
  const parent = new Int32Array(size * size).fill(-1);
  const closed = new Uint8Array(size * size);
  const heap = new Heap();
  cost[start] = 0;
  heap.push(start, heuristic(from.x, from.z));
  let expansions = 0;

  while (heap.size > 0) {
    const cur = heap.pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (goalSet[cur]) {
      const path: Tile[] = [];
      for (let i = cur; i !== start; i = parent[i]) path.push({ x: i % size, z: (i / size) | 0 });
      return path.reverse();
    }
    if (++expansions > MAX_EXPANSIONS) return null;
    const cx = cur % size;
    const cz = (cur / size) | 0;
    for (const [dx, dz] of DIRS) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (!isFree(world, blocked, nx, nz)) continue;
      const diagonal = dx !== 0 && dz !== 0;
      if (diagonal && (!isFree(world, blocked, cx + dx, cz) || !isFree(world, blocked, cx, cz + dz))) continue;
      const ni = nz * size + nx;
      if (closed[ni]) continue;
      const nc = cost[cur] + (diagonal ? DIAG : ORTHO);
      if (cost[ni] === -1 || nc < cost[ni]) {
        cost[ni] = nc;
        parent[ni] = cur;
        heap.push(ni, nc + heuristic(nx, nz));
      }
    }
  }
  return null;
}

/**
 * Path to a tile. If the goal tile is blocked (a node, a building, water) the path ends on a
 * free tile next to it instead.
 */
export function findPath(world: WorldMap, state: GameState, from: Tile, to: Tile): Tile[] | null {
  const blocked = blockedMap(world, state);
  if (isFree(world, blocked, to.x, to.z)) return findPathToAny(world, state, from, [to]);
  const goals = ringTiles(nodeRect(to)).filter((t) => isFree(world, blocked, t.x, t.z));
  return findPathToAny(world, state, from, goals);
}
