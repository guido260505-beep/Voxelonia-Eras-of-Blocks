import { BUILDINGS, rotatedFootprint } from '../content/buildings';
import type { WorldMap } from '../world/types';
import type { Building, GameState, Tile } from './types';

/*
 * Tile-grid helpers shared by pathfinding, queries and systems.
 * All integer math, no randomness: safe to use inside the deterministic sim.
 */

export interface Rect {
  x: number;
  z: number;
  w: number;
  d: number;
}

/** Tiles covered by a building (top-left tile plus rotated footprint). */
export function buildingRect(b: Pick<Building, 'type' | 'tile' | 'rotation'>): Rect {
  const f = rotatedFootprint(b.type, b.rotation);
  return { x: b.tile.x, z: b.tile.z, w: f.w, d: f.d };
}

/** Is the tile inside the rectangle? */
export function inRect(r: Rect, x: number, z: number): boolean {
  return x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.d;
}

/** Is the tile in the one-tile ring around the rectangle (diagonals included)? */
export function inRing(r: Rect, x: number, z: number): boolean {
  return x >= r.x - 1 && x <= r.x + r.w && z >= r.z - 1 && z <= r.z + r.d && !inRect(r, x, z);
}

/** Tiles of the ring around a rectangle, in a fixed order (z, then x). */
export function ringTiles(r: Rect): Tile[] {
  const out: Tile[] = [];
  for (let z = r.z - 1; z <= r.z + r.d; z++) {
    for (let x = r.x - 1; x <= r.x + r.w; x++) {
      if (!inRect(r, x, z)) out.push({ x, z });
    }
  }
  return out;
}

export function nodeRect(t: Tile): Rect {
  return { x: t.x, z: t.z, w: 1, d: 1 };
}

/** Squared distance between two tiles. */
export function dist2(a: Tile, b: Tile): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return dx * dx + dz * dz;
}

/** Center tile of a building (for distance comparisons). */
export function buildingCenter(b: Building): Tile {
  const r = buildingRect(b);
  return { x: r.x + (r.w >> 1), z: r.z + (r.d >> 1) };
}

/** 1 = blocked for walking: water, buildings (also sites) and nodes. Row-major, index z*size+x. */
export function blockedMap(world: WorldMap, state: GameState): Uint8Array {
  const size = world.size;
  const blocked = new Uint8Array(size * size);
  for (let i = 0; i < blocked.length; i++) blocked[i] = world.water[i] ? 1 : 0;
  for (const b of state.buildings) {
    const r = buildingRect(b);
    for (let z = r.z; z < r.z + r.d; z++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        if (x >= 0 && z >= 0 && x < size && z < size) blocked[z * size + x] = 1;
      }
    }
  }
  for (const n of state.nodes) {
    if (n.tile.x >= 0 && n.tile.z >= 0 && n.tile.x < size && n.tile.z < size) blocked[n.tile.z * size + n.tile.x] = 1;
  }
  return blocked;
}

/** Is the tile in bounds and free to walk on? */
export function isFree(world: WorldMap, blocked: Uint8Array, x: number, z: number): boolean {
  return x >= 0 && z >= 0 && x < world.size && z < world.size && blocked[z * world.size + x] === 0;
}

export function isStoreBuilding(b: Building): boolean {
  return b.built && BUILDINGS[b.type].isStore;
}
