import type { NodeKind, Tile } from '../sim/types';
import { fbm } from './noise';
import { createRandom } from './random';
import { LEVEL_HEIGHT, VOXELS_PER_TILE, type WorldMap } from './types';

const WATER_LEVEL = 0.5; // world units (2 terrain levels)
const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Terrain: rolling hills, one wide river crossing the map west to east with stepped banks,
 * forests in clusters, rock outcrops on slopes, bushes along forest edges,
 * and a flattened dry spawn area north of the river.
 */
export function generateWorld(seed: number, size = 128): WorldMap {
  const vSize = size * VOXELS_PER_TILE;
  const voxelHeights = new Int16Array(vSize * vSize);
  const water = new Uint8Array(size * size);

  // River centre line and half width per world x (in tiles).
  const riverZ = (x: number) => size * 0.58 + Math.sin(x * 0.045 + seed * 0.7) * size * 0.05 + (fbm(x * 0.03, 3, seed + 1) - 0.47) * 12;
  const riverW = (x: number) => 5 + (fbm(x * 0.05, 9, seed + 2) - 0.47) * 4;

  // Spawn: north bank, a good way from the river.
  const sx = Math.floor(size / 2);
  const spawn: Tile = { x: sx, z: Math.max(12, Math.floor(riverZ(sx) - riverW(sx) - 12)) };

  const land = (x: number, z: number, d: number) => {
    const s = smoothstep(0, 14, d);
    const hills = fbm(x * 0.035, z * 0.035, seed) * 4.2 + fbm(x * 0.12, z * 0.12, seed + 5) * 0.6;
    return 0.85 + hills * (0.25 + 0.75 * s);
  };
  // River parameters per voxel column (they only depend on x).
  const colZ = new Float64Array(vSize);
  const colW = new Float64Array(vSize);
  for (let i = 0; i < vSize; i++) {
    colZ[i] = riverZ((i + 0.5) / VOXELS_PER_TILE);
    colW[i] = riverW((i + 0.5) / VOXELS_PER_TILE);
  }
  const rawHeight = (x: number, z: number) => {
    const ci = Math.min(vSize - 1, Math.floor(x * VOXELS_PER_TILE));
    const d = Math.abs(z - colZ[ci]);
    const w = colW[ci];
    const l = land(x, z, d - w);
    const bed = 0.05 + fbm(x * 0.2, z * 0.2, seed + 8) * 0.25;
    return bed + (Math.max(l, 0.8) - bed) * smoothstep(w - 0.3, w + 3.2, d);
  };

  // Flat pad under the village.
  const padLevel = Math.max(0.9, rawHeight(spawn.x + 0.5, spawn.z + 0.5));
  const padR0 = 8;
  const padR1 = 15;
  for (let j = 0; j < vSize; j++) {
    const z = (j + 0.5) / VOXELS_PER_TILE;
    for (let i = 0; i < vSize; i++) {
      const x = (i + 0.5) / VOXELS_PER_TILE;
      let h = rawHeight(x, z);
      const dd = Math.hypot(x - spawn.x - 0.5, z - spawn.z - 0.5);
      if (dd < padR1) h = padLevel + (h - padLevel) * smoothstep(padR0, padR1, dd);
      voxelHeights[j * vSize + i] = Math.floor(h / LEVEL_HEIGHT);
    }
  }
  const topAt = (i: number, j: number) => voxelHeights[Math.min(vSize - 1, Math.max(0, j)) * vSize + Math.min(vSize - 1, Math.max(0, i))];

  const waterLevelIdx = WATER_LEVEL / LEVEL_HEIGHT;
  for (let tz = 0; tz < size; tz++) {
    for (let tx = 0; tx < size; tx++) {
      // A tile is water if its centre voxels sit below the surface.
      if (topAt(tx * 4 + 1, tz * 4 + 1) < waterLevelIdx && topAt(tx * 4 + 2, tz * 4 + 2) < waterLevelIdx) water[tz * size + tx] = 1;
    }
  }

  const inBounds = (t: Tile) => t.x >= 0 && t.z >= 0 && t.x < size && t.z < size;
  const isWater = (t: Tile) => inBounds(t) && water[t.z * size + t.x] === 1;
  const wet = (x: number, z: number) => x < 0 || z < 0 || x >= size || z >= size || water[z * size + x] === 1;

  // Resource nodes.
  const rand = createRandom(seed ^ 0x5eed);
  const initialNodes: Array<{ kind: NodeKind; tile: Tile }> = [];
  const free: Array<[number, number]> = [];
  const taken = new Uint8Array(size * size);
  const add = (kind: NodeKind, x: number, z: number) => {
    taken[z * size + x] = 1;
    initialNodes.push({ kind, tile: { x, z } });
  };
  const forestAt = (x: number, z: number) => fbm(x * 0.07, z * 0.07, seed + 31);
  const FOREST = 0.5;
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      if (wet(x, z) || wet(x + 1, z) || wet(x - 1, z) || wet(x, z + 1) || wet(x, z - 1)) continue;
      if (Math.abs(x - spawn.x) <= 7 && Math.abs(z - spawn.z) <= 7) continue;
      const f = forestAt(x + 0.5, z + 0.5);
      const here = topAt(x * 4 + 2, z * 4 + 2);
      let slope = 0;
      for (const [ox, oz] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) slope = Math.max(slope, Math.abs(topAt(x * 4 + 2 + ox, z * 4 + 2 + oz) - here));
      const r = rand();
      const outcrop = fbm(x * 0.15, z * 0.15, seed + 77);
      if (f > FOREST && r < 0.55) add('tree', x, z);
      else if ((slope >= 3 && r < 0.2) || (outcrop > 0.6 && r < 0.18)) add('rock', x, z);
      else if (f > FOREST - 0.07 && f <= FOREST && r < 0.22) add('bush', x, z);
      else if (r < 0.012) add(r < 0.006 ? 'tree' : 'bush', x, z);
      else free.push([x, z]);
    }
  }
  // Top up so every map has playable amounts of each resource.
  const count = (k: NodeKind) => initialNodes.filter((n) => n.kind === k).length;
  for (const [kind, min] of [['tree', 650], ['rock', 90], ['bush', 90]] as const) {
    let have = count(kind);
    while (have < min && free.length > 0) {
      const idx = Math.floor(rand() * free.length);
      const [x, z] = free[idx];
      free[idx] = free[free.length - 1];
      free.pop();
      if (taken[z * size + x]) continue;
      add(kind, x, z);
      have++;
    }
  }

  return {
    seed,
    size,
    voxelsPerTile: VOXELS_PER_TILE,
    voxelHeights,
    water,
    waterLevel: WATER_LEVEL,
    spawn,
    initialNodes,
    heightAt(x, z) {
      const i = Math.min(vSize - 1, Math.max(0, Math.floor(x * VOXELS_PER_TILE)));
      const j = Math.min(vSize - 1, Math.max(0, Math.floor(z * VOXELS_PER_TILE)));
      return voxelHeights[j * vSize + i] * LEVEL_HEIGHT;
    },
    isWater,
    inBounds,
  };
}
