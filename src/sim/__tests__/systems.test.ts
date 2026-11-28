import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../../content/buildings';
import type { WorldMap } from '../../world/types';
import { eraProgress, population } from '../queries';
import { createGame, enqueue, hashState, PLAYER_FACTION, tileCenter, tileOf } from '../state';
import { step } from '../step';
import type { Building, GameState } from '../types';
import { addNode, makeWorld } from './testWorld';

/** 32x32 land, chief hut at tiles 15..17 x 15..17, villagers on row z = 18. */
function setup(isWaterAt?: (x: number, z: number) => boolean): { world: WorldMap; state: GameState } {
  const world = makeWorld(32, isWaterAt);
  return { world, state: createGame(1, world) };
}

function run(state: GameState, world: WorldMap, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(state, world);
}

const stock = (s: GameState) => s.factions[0].stock;

function addHut(state: GameState, x: number, z: number, built: boolean, type: Building['type'] = 'hut'): Building {
  const b: Building = {
    id: state.nextId++,
    faction: PLAYER_FACTION,
    type,
    tile: { x, z },
    rotation: 0,
    progress: built ? BUILDINGS[type].buildTicks : 0,
    built,
    workers: [],
  };
  state.buildings.push(b);
  return b;
}

describe('commands and movement', () => {
  it('move reaches goal', () => {
    const { world, state } = setup();
    const v = state.villagers[0];
    const goal = { x: tileOf(v.pos).x + 5, z: tileOf(v.pos).z };
    enqueue(state, { type: 'move', units: [v.id], tile: goal });
    run(state, world, 100);
    expect(tileOf(v.pos)).toEqual(goal);
    expect(v.task.kind).toBe('idle');
    expect(v.activity).toBe('idle');
  });

  it('ignores unknown ids and commands to unknown targets', () => {
    const { world, state } = setup();
    const snap = () => JSON.stringify([state.villagers, state.nodes, state.buildings, state.factions[0].stock]);
    const before = snap();
    enqueue(state, { type: 'gather', units: [9999], node: 9998 });
    enqueue(state, { type: 'build', units: [9999], site: 9998 });
    enqueue(state, { type: 'assign', units: [9999], building: 9998 });
    step(state, world);
    expect(snap()).toBe(before);
  });

  it('placeBuilding spends and creates site', () => {
    const { world, state } = setup();
    enqueue(state, { type: 'placeBuilding', faction: PLAYER_FACTION, building: 'hut', tile: { x: 8, z: 8 }, rotation: 0 });
    step(state, world);
    expect(stock(state).wood).toBe(50 - 30);
    const site = state.buildings[state.buildings.length - 1];
    expect(site.type).toBe('hut');
    expect(site.built).toBe(false);
    expect(site.progress).toBe(0);
  });

  it('rejects invalid placement without spending', () => {
    const { world, state } = setup((x, z) => x === 3 && z === 3);
    addNode(state, 'tree', 20, 20);
    const place = (x: number, z: number, wood?: number) => {
      if (wood !== undefined) stock(state).wood = wood;
      enqueue(state, { type: 'placeBuilding', faction: PLAYER_FACTION, building: 'hut', tile: { x, z }, rotation: 0 });
      step(state, world);
    };
    const count = state.buildings.length;
    place(2, 2); // 2x2 covers the water tile (3,3)
    place(16, 16); // on the chief hut
    place(19, 19); // covers the tree at (20,20)
    place(-1, 5); // out of bounds
    place(31, 31); // sticks out of the east/south edge
    expect(state.buildings.length).toBe(count);
    expect(stock(state).wood).toBe(50);
    place(8, 8, 10); // not enough wood
    expect(state.buildings.length).toBe(count);
    expect(stock(state).wood).toBe(10);
  });

  it('build completes', () => {
    const { world, state } = setup();
    enqueue(state, { type: 'placeBuilding', faction: PLAYER_FACTION, building: 'hut', tile: { x: 8, z: 8 }, rotation: 0 });
    step(state, world);
    const site = state.buildings[state.buildings.length - 1];
    // Two builders start right next to the site.
    const [a, b] = state.villagers;
    a.pos = tileCenter({ x: 7, z: 8 });
    b.pos = tileCenter({ x: 7, z: 9 });
    enqueue(state, { type: 'build', units: [a.id, b.id], site: site.id });
    run(state, world, 80);
    expect(site.built).toBe(true);
    expect(site.progress).toBe(BUILDINGS.hut.buildTicks);
    expect(a.task.kind).toBe('idle');
  });

  it('assign respects maxWorkers and unassign frees', () => {
    const { world, state } = setup();
    const camp = addHut(state, 8, 8, true, 'gatherers_camp');
    const ids = state.villagers.map((v) => v.id);
    enqueue(state, { type: 'assign', units: ids, building: camp.id });
    step(state, world);
    expect(camp.workers).toEqual(ids.slice(0, 4));
    expect(state.villagers[4].task.kind).toBe('idle');
    enqueue(state, { type: 'unassign', units: [ids[0]] });
    step(state, world);
    expect(camp.workers).toEqual(ids.slice(1, 4));
    expect(state.villagers[0].task.kind).toBe('idle');
  });
});

describe('gathering', () => {
  it('gather then haul increases stock', () => {
    const { world, state } = setup();
    addNode(state, 'tree', 21, 16);
    const tree = state.nodes[state.nodes.length - 1];
    enqueue(state, { type: 'gather', units: [state.villagers[0].id], node: tree.id });
    run(state, world, 300);
    expect(stock(state).wood).toBeGreaterThanOrEqual(50 + 5);
  });

  it('continues on same resource', () => {
    const { world, state } = setup();
    const first = addNode(state, 'tree', 21, 16, 3);
    const second = addNode(state, 'tree', 21, 19);
    const v = state.villagers[0];
    enqueue(state, { type: 'gather', units: [v.id], node: first.id });
    for (let i = 0; i < 300 && state.nodes.includes(first); i++) step(state, world);
    expect(state.nodes.includes(first)).toBe(false);
    run(state, world, 2);
    expect(v.task).toMatchObject({ kind: 'gather', node: second.id });
  });

  it('retargets when node depleted', () => {
    const { world, state } = setup();
    const first = addNode(state, 'tree', 21, 16, 3);
    const other = addNode(state, 'tree', 21, 22);
    const [a, b] = state.villagers;
    enqueue(state, { type: 'gather', units: [a.id, b.id], node: first.id });
    run(state, world, 150);
    expect(state.nodes.includes(first)).toBe(false);
    for (const v of [a, b]) expect(v.task).toMatchObject({ kind: 'gather', node: other.id });
  });

  it('goes idle when nothing is left within 12 tiles', () => {
    const { world, state } = setup();
    const first = addNode(state, 'tree', 21, 16, 3);
    addNode(state, 'tree', 2, 2); // far away
    const [a, b] = state.villagers;
    enqueue(state, { type: 'gather', units: [a.id, b.id], node: first.id });
    run(state, world, 300);
    for (const v of [a, b]) {
      expect(v.task.kind).toBe('idle');
      expect(v.carry).toBeNull(); // the partial load was delivered first
    }
    expect(stock(state).wood).toBe(50 + 3);
  });

  it('idles holding load when no store', () => {
    const { world, state } = setup();
    const tree = addNode(state, 'tree', 21, 16);
    state.buildings = [];
    const v = state.villagers[0];
    v.carry = { kind: 'wood', amount: 5 };
    enqueue(state, { type: 'gather', units: [v.id], node: tree.id });
    run(state, world, 20);
    expect(v.activity).toBe('idle');
    expect(v.task.kind).toBe('idle');
    expect(v.carry).not.toBeNull();
  });

  it('idles when the node cannot be reached', () => {
    // The tree sits on an island.
    const { world, state } = setup((x, z) => Math.abs(x - 25) === 1 && Math.abs(z - 25) <= 1 || Math.abs(z - 25) === 1 && Math.abs(x - 25) <= 1);
    const tree = addNode(state, 'tree', 25, 25);
    const v = state.villagers[0];
    enqueue(state, { type: 'gather', units: [v.id], node: tree.id });
    run(state, world, 5);
    expect(v.task.kind).toBe('idle');
  });

  it('camp workers gather on their own', () => {
    const { world, state } = setup();
    const camp = addHut(state, 8, 12, true, 'gatherers_camp');
    for (let i = 0; i < 6; i++) addNode(state, 'tree', 6 + i, 8);
    const [a, b] = state.villagers;
    enqueue(state, { type: 'assign', units: [a.id, b.id], building: camp.id });
    run(state, world, 500);
    expect(stock(state).wood).toBeGreaterThan(50);
    expect(a.task).toMatchObject({ kind: 'assigned', building: camp.id });
  });
});

describe('population and eras', () => {
  it('birth needs food and housing', () => {
    const { world, state } = setup();
    addHut(state, 8, 8, true); // cap 5 + 3
    stock(state).food = 20;
    run(state, world, 300);
    expect(state.villagers.length).toBe(6);
    expect(stock(state).food).toBe(0);
    expect(population(state, PLAYER_FACTION)).toEqual({ used: 6, cap: 8 });

    const other = setup();
    addHut(other.state, 8, 8, true);
    other.state.factions[0].stock.food = 0;
    run(other.state, other.world, 300);
    expect(other.state.villagers.length).toBe(5);
  });

  it('no birth without free housing', () => {
    const { world, state } = setup();
    run(state, world, 300); // cap 5, used 5, food 50
    expect(state.villagers.length).toBe(5);
    expect(stock(state).food).toBe(50);
  });

  it('eraProgress reports items', () => {
    const { state } = setup();
    const p = eraProgress(state, PLAYER_FACTION);
    expect(p.items).toHaveLength(5);
    expect(p.met).toBe(false);
    expect(p.items.find((i) => i.label === 'Population')).toMatchObject({ have: 5, need: 15 });
  });

  it('eraProgress is met when everything is there', () => {
    const { state } = setup();
    Object.assign(stock(state), { food: 200, wood: 200, stone: 100 });
    addHut(state, 1, 1, true, 'gatherers_camp');
    addHut(state, 4, 1, true, 'gatherers_camp');
    for (let i = 0; i < 10; i++) {
      state.villagers.push({ ...state.villagers[0], id: state.nextId++ });
    }
    expect(eraProgress(state, PLAYER_FACTION).met).toBe(true);
  });
});

describe('determinism', () => {
  it('same commands give the same hash', () => {
    const make = () => {
      const { world, state } = setup();
      const tree = addNode(state, 'tree', 21, 16);
      enqueue(state, { type: 'gather', units: state.villagers.map((v) => v.id), node: tree.id });
      run(state, world, 400);
      return hashState(state);
    };
    expect(make()).toBe(make());
  });
});
