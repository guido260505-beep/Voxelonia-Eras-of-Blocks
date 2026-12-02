import { describe, expect, it } from 'vitest';
import { generateWorld } from '../../world/generate';
import { nextRandom } from '../rng';
import { createGame, deserialize, enqueue, hashState, serialize } from '../state';
import { step } from '../step';
import type { GameState } from '../types';

const world = generateWorld(42, 64);

function run(ticks: number): GameState {
  const s = createGame(42, world);
  const ids = s.villagers.map((v) => v.id);
  enqueue(s, { type: 'move', units: [ids[0]], tile: { x: 10, z: 10 } });
  enqueue(s, { type: 'move', units: [ids[1], ids[2]], tile: { x: 40, z: 20 } });
  enqueue(s, { type: 'setSpeed', speed: 2 });
  for (let i = 0; i < ticks; i++) step(s, world);
  return s;
}

describe('game state', () => {
  it('same seed and commands give same hash', () => {
    expect(hashState(run(200))).toBe(hashState(run(200)));
  });

  it('serialize round-trips', () => {
    const s = run(50);
    const back = deserialize(serialize(s));
    expect(back).not.toBeNull();
    expect(hashState(back!)).toBe(hashState(s));
  });

  it('deserialize rejects bad input', () => {
    expect(deserialize('{')).toBeNull();
    expect(deserialize('{}')).toBeNull();
    const wrongVersion = { ...createGame(1, world), version: 2 };
    expect(deserialize(JSON.stringify(wrongVersion))).toBeNull();
  });

  it('command applies on next tick', () => {
    const s = createGame(1, world);
    enqueue(s, { type: 'setSpeed', speed: 2 });
    expect(s.speed).toBe(1);
    step(s, world);
    expect(s.speed).toBe(2);
    expect(s.queue).toHaveLength(0);
  });

  it('rng is deterministic', () => {
    const a = createGame(9, world);
    const b = createGame(9, world);
    const seqA = Array.from({ length: 5 }, () => nextRandom(a));
    const seqB = Array.from({ length: 5 }, () => nextRandom(b));
    expect(seqA).toEqual(seqB);
    expect(new Set(seqA).size).toBe(5);
  });

  it('new game has the chief hut, 5 villagers and the map nodes', () => {
    const s = createGame(1, world);
    expect(s.buildings.map((b) => b.type)).toEqual(['chief_hut']);
    expect(s.villagers).toHaveLength(5);
    expect(s.nodes).toHaveLength(world.initialNodes.length);
    const ids = [...s.buildings, ...s.villagers, ...s.nodes].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
