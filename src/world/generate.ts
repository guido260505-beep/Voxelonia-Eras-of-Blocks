import type { NodeKind, Tile } from '../sim/types';
import { createRandom } from './random';
import { LEVEL_HEIGHT, VOXELS_PER_TILE, type WorldMap } from './types';

/**
 * TEMPORARY STUB (Task 0): flat land, no river, a few nodes.
 * Task 2 replaces it with the real generator (hills, river, forests).
 */
export function generateWorld(seed: number, size = 128): WorldMap {
  const rand = createRandom(seed);
  const vSize = size * VOXELS_PER_TILE;
  const voxelHeights = new Int16Array(vSize * vSize).fill(2);
  const water = new Uint8Array(size * size);
  const spawn: Tile = { x: Math.floor(size / 2), z: Math.floor(size / 2) };

  const initialNodes: WorldMap['initialNodes'] = [];
  const taken = new Set<number>();
  const place = (kind: NodeKind, count: number) => {
    let placed = 0;
    while (placed < count) {
      const x = spawn.x - 20 + Math.floor(rand() * 40);
      const z = spawn.z - 20 + Math.floor(rand() * 40);
      if (Math.abs(x - spawn.x) <= 4 && Math.abs(z - spawn.z) <= 4) continue;
      const k = z * size + x;
      if (taken.has(k)) continue;
      taken.add(k);
      initialNodes.push({ kind, tile: { x, z } });
      placed++;
    }
  };
  place('tree', 30);
  place('rock', 10);
  place('bush', 10);

  const inBounds = (t: Tile) => t.x >= 0 && t.z >= 0 && t.x < size && t.z < size;
  return {
    seed,
    size,
    voxelsPerTile: VOXELS_PER_TILE,
    voxelHeights,
    water,
    waterLevel: 0,
    spawn,
    initialNodes,
    heightAt(x, z) {
      const i = Math.min(vSize - 1, Math.max(0, Math.floor(x * VOXELS_PER_TILE)));
      const j = Math.min(vSize - 1, Math.max(0, Math.floor(z * VOXELS_PER_TILE)));
      return voxelHeights[j * vSize + i] * LEVEL_HEIGHT;
    },
    isWater: (t) => inBounds(t) && water[t.z * size + t.x] === 1,
    inBounds,
  };
}
