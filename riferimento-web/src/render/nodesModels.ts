import type { NodeKind } from '../sim/types';
import type { VoxelModelData } from '../game/voxel/VoxelCharacter';
import { hash2 } from '../world/noise';

/**
 * Voxel models of the resource nodes, in the format produced by tools/png_to_voxels.py:
 * one part, a palette, voxels as [x, y, z, paletteIndex] (x/z centred, y up from 0).
 *
 * TEMPORARY: these are procedural placeholders. The final models come from Google Flow images:
 * to swap one in, import e.g. `../assets/nodes/fir-a/model.json` and put it in the list below
 * (NodeViews recentres every model, so the pivot of the converted model does not matter).
 */
type Voxel = [number, number, number, number];

class ModelBuilder {
  readonly palette: string[] = [];
  readonly voxels: Voxel[] = [];
  private readonly index = new Map<string, number>();
  private readonly taken = new Set<string>();

  private color(hex: string): number {
    let i = this.index.get(hex);
    if (i === undefined) {
      i = this.palette.length;
      this.palette.push(hex);
      this.index.set(hex, i);
    }
    return i;
  }
  put(x: number, y: number, z: number, hex: string) {
    const k = `${x},${y},${z}`;
    if (this.taken.has(k)) return;
    this.taken.add(k);
    this.voxels.push([x, y, z, this.color(hex)]);
  }
  build(name: string): VoxelModelData {
    let maxX = 0;
    let maxY = 0;
    let maxZ = 0;
    for (const [x, y, z] of this.voxels) {
      maxX = Math.max(maxX, Math.abs(x) * 2 + 1);
      maxY = Math.max(maxY, y + 1);
      maxZ = Math.max(maxZ, Math.abs(z) * 2 + 1);
    }
    return {
      name,
      grid: { cols: maxX, rows: maxY, depth: maxZ },
      palette: this.palette,
      parts: { [name]: { pivot: [0, 0, 0], voxels: this.voxels } },
      equipment: {},
    };
  }
}

const mix = (a: string, b: string, t: number): string => {
  const pa = [1, 3, 5].map((o) => parseInt(a.slice(o, o + 2), 16));
  const pb = [1, 3, 5].map((o) => parseInt(b.slice(o, o + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

/** Tiered fir: brown trunk, cone of dark green voxels with a ledge at each tier. */
function fir(name: string, tall: number, maxR: number, seed: number): VoxelModelData {
  const m = new ModelBuilder();
  const trunkH = 3;
  for (let y = 0; y < trunkH + 1; y++) m.put(0, y, 0, mix('#5A3E28', '#6E4A2E', hash2(0, y, seed)));
  const span = tall - trunkH;
  for (let y = trunkH; y < tall; y++) {
    const t = (y - trunkH) / span;
    const local = (y - trunkH) % 3;
    const r = Math.max(0, Math.round((1 - t) * maxR) + (local === 0 ? 1 : 0) - (y === tall - 1 ? 1 : 0));
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) + Math.abs(dz) > r + (r > 1 ? 1 : 0)) continue;
        m.put(dx, y, dz, mix('#2F4A2A', '#3E5C33', hash2(dx + seed, dz, y)));
      }
    }
  }
  return m.build(name);
}

/** Grey irregular lump. */
function rock(name: string, rx: number, ry: number, rz: number, seed: number): VoxelModelData {
  const m = new ModelBuilder();
  for (let y = 0; y < ry; y++) {
    for (let dz = -rz; dz <= rz; dz++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx / (rx + 0.5)) ** 2 + (dz / (rz + 0.5)) ** 2 + (y / ry) ** 2 * 1.3;
        if (d + (hash2(dx, dz + y * 7, seed) - 0.5) * 0.6 > 1) continue;
        m.put(dx, y, dz, mix('#767469', '#9C9A90', hash2(dx + y, dz, seed + 3) * 0.8 + (y / ry) * 0.2));
      }
    }
  }
  return m.build(name);
}

/** Round dark green bush with red berries. */
function bush(name: string, r: number, seed: number): VoxelModelData {
  const m = new ModelBuilder();
  for (let y = 0; y <= r + 1; y++) {
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        const d = dx * dx + dz * dz + (y - 1) * (y - 1) * 1.4;
        if (d > r * r + 0.5) continue;
        const berry = hash2(dx, dz + y * 5, seed) > 0.86 && d > (r - 1) * (r - 1);
        m.put(dx, y, dz, berry ? '#A63D2F' : mix('#2F4A2A', '#46602F', hash2(dx, dz, y + seed)));
      }
    }
  }
  return m.build(name);
}

export interface NodeModelSet {
  /** Voxel side length in world units. */
  cellSize: number;
  variants: VoxelModelData[];
}

export const NODE_MODELS: Record<NodeKind, NodeModelSet> = {
  tree: {
    cellSize: 0.075,
    variants: [fir('fir-s', 12, 2, 1), fir('fir-m', 16, 3, 2), fir('fir-l', 21, 3, 3)],
  },
  rock: {
    cellSize: 0.075,
    variants: [rock('rock-a', 4, 5, 3, 1), rock('rock-b', 3, 4, 4, 2)],
  },
  bush: {
    cellSize: 0.06,
    variants: [bush('bush-a', 4, 1)],
  },
};
