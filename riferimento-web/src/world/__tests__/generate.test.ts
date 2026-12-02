import { describe, expect, it } from 'vitest';
import { generateWorld } from '../generate';

describe('generateWorld', () => {
  it('deterministic', () => {
    const a = generateWorld(7);
    const b = generateWorld(7);
    expect(Buffer.from(a.voxelHeights.buffer).equals(Buffer.from(b.voxelHeights.buffer))).toBe(true);
    expect(a.initialNodes).toEqual(b.initialNodes);
    expect(a.spawn).toEqual(b.spawn);
  });

  it('has a river', () => {
    const w = generateWorld(7);
    const n = w.size;
    let count = 0;
    for (let i = 0; i < w.water.length; i++) count += w.water[i];
    expect(count / (n * n)).toBeGreaterThanOrEqual(0.03);
    // the band crosses the map: every 8th column has water, and neighbouring columns connect
    let prev = -1;
    for (let x = 0; x < n; x += 1) {
      let found = -1;
      for (let z = 0; z < n; z++) if (w.water[z * n + x]) { found = z; break; }
      expect(found).toBeGreaterThanOrEqual(0);
      if (prev >= 0) expect(Math.abs(found - prev)).toBeLessThanOrEqual(3);
      prev = found;
    }
  });

  it('spawn is dry and open', () => {
    const w = generateWorld(7);
    const nodeKeys = new Set(w.initialNodes.map((o) => o.tile.z * w.size + o.tile.x));
    for (let dz = -4; dz <= 4; dz++) {
      for (let dx = -4; dx <= 4; dx++) {
        const t = { x: w.spawn.x + dx, z: w.spawn.z + dz };
        expect(w.inBounds(t)).toBe(true);
        expect(w.isWater(t)).toBe(false);
        expect(nodeKeys.has(t.z * w.size + t.x)).toBe(false);
      }
    }
  });

  it('nodes not on water', () => {
    const w = generateWorld(7);
    const seen = new Set<number>();
    for (const o of w.initialNodes) {
      expect(w.inBounds(o.tile)).toBe(true);
      expect(w.isWater(o.tile)).toBe(false);
      const k = o.tile.z * w.size + o.tile.x;
      expect(seen.has(k)).toBe(false);
      seen.add(k);
    }
  });

  it('node counts', () => {
    const w = generateWorld(7);
    const trees = w.initialNodes.filter((o) => o.kind === 'tree');
    expect(trees.length).toBeGreaterThanOrEqual(600);
    expect(w.initialNodes.filter((o) => o.kind === 'rock').length).toBeGreaterThanOrEqual(80);
    expect(w.initialNodes.filter((o) => o.kind === 'bush').length).toBeGreaterThanOrEqual(80);
    // forests: most trees have at least 2 tree neighbours within 2 tiles
    const keys = new Set(trees.map((o) => o.tile.z * w.size + o.tile.x));
    let clustered = 0;
    for (const t of trees) {
      let nb = 0;
      for (let dz = -2; dz <= 2; dz++)
        for (let dx = -2; dx <= 2; dx++)
          if ((dx || dz) && keys.has((t.tile.z + dz) * w.size + t.tile.x + dx)) nb++;
      if (nb >= 2) clustered++;
    }
    expect(clustered / trees.length).toBeGreaterThan(0.7);
  });

  it('is fast and heightAt matches voxelHeights', () => {
    const t0 = performance.now();
    const w = generateWorld(3);
    expect(performance.now() - t0).toBeLessThan(300);
    expect(w.heightAt(10.1, 20.9)).toBe(w.voxelHeights[Math.floor(20.9 * 4) * 512 + Math.floor(10.1 * 4)] * 0.25);
  });
});
