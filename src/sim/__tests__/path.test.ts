import { describe, expect, it } from 'vitest';
import { findPath } from '../path';
import { createGame } from '../state';
import { makeWorld } from './testWorld';

describe('findPath', () => {
  it('straight path on open land', () => {
    const world = makeWorld(32);
    const state = createGame(1, world);
    const path = findPath(world, state, { x: 2, z: 2 }, { x: 12, z: 2 });
    expect(path).not.toBeNull();
    expect(path!.length).toBeLessThanOrEqual(11);
    expect(path![path!.length - 1]).toEqual({ x: 12, z: 2 });
  });

  it('avoids water', () => {
    // A river along x = 8 with a ford at z = 25.
    const world = makeWorld(32, (x, z) => x === 8 && z !== 25);
    const state = createGame(1, world);
    const path = findPath(world, state, { x: 2, z: 2 }, { x: 14, z: 2 });
    expect(path).not.toBeNull();
    for (const t of path!) expect(world.isWater(t)).toBe(false);
    expect(path!.some((t) => t.x === 8 && t.z === 25)).toBe(true);
  });

  it('unreachable goal returns null quickly', () => {
    // Goal on an island in a 128x128 world: the search must give up at the expansion cap.
    const world = makeWorld(128, (x, z) => Math.abs(x - 100) <= 2 && Math.abs(z - 100) <= 2 && !(x === 100 && z === 100));
    const state = createGame(1, world);
    const t0 = Date.now();
    const path = findPath(world, state, { x: 5, z: 5 }, { x: 100, z: 100 });
    expect(path).toBeNull();
    expect(Date.now() - t0).toBeLessThan(50);
  });

  it('ends next to a blocked goal', () => {
    const world = makeWorld(32);
    const state = createGame(1, world);
    const hut = state.buildings[0];
    const path = findPath(world, state, { x: 2, z: 2 }, hut.tile);
    expect(path).not.toBeNull();
    const last = path![path!.length - 1];
    expect(Math.max(Math.abs(last.x - hut.tile.x), Math.abs(last.z - hut.tile.z))).toBeLessThanOrEqual(1);
  });
});
