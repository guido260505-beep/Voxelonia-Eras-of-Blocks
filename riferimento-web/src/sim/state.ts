import { BUILDINGS, rotatedFootprint } from '../content/buildings';
import { NODES } from '../content/resources';
import { BIRTH, START } from '../content/villager';
import type { WorldMap } from '../world/types';
import { SUB, type Command, type EntityId, type GameState, type Tile, type Vec2i } from './types';

export const PLAYER_FACTION = 1;

/** Next free entity id. Ids only grow, so pushing new entities keeps arrays sorted by id. */
export function newId(state: GameState): EntityId {
  return state.nextId++;
}

/** Center of a tile in sub-tile units. */
export function tileCenter(t: Tile): Vec2i {
  return { x: t.x * SUB + SUB / 2, z: t.z * SUB + SUB / 2 };
}

/** Tile containing a sub-tile position. */
export function tileOf(p: Vec2i): Tile {
  return { x: Math.floor(p.x / SUB), z: Math.floor(p.z / SUB) };
}

/** New game: player faction, Chief's Hut on the spawn, villagers around it, nodes from the map. */
export function createGame(seed: number, world: WorldMap): GameState {
  const state: GameState = {
    version: 1,
    seed,
    tick: 0,
    rng: (seed ^ 0x9e3779b9) | 0,
    nextId: 1,
    speed: 1,
    factions: [],
    villagers: [],
    nodes: [],
    buildings: [],
    queue: [],
  };
  state.factions.push({
    id: PLAYER_FACTION,
    isPlayer: true,
    stock: { ...START.stock },
    birthTimer: BIRTH.intervalTicks,
  });

  const fp = rotatedFootprint('chief_hut', 0);
  const hutTile = { x: world.spawn.x - Math.floor(fp.w / 2), z: world.spawn.z - Math.floor(fp.d / 2) };
  state.buildings.push({
    id: newId(state),
    faction: PLAYER_FACTION,
    type: 'chief_hut',
    tile: hutTile,
    rotation: 0,
    progress: BUILDINGS.chief_hut.buildTicks,
    built: true,
    workers: [],
  });

  // Villagers in a row in front of the hut (+z side).
  for (let i = 0; i < START.villagers; i++) {
    const t = { x: world.spawn.x - 2 + i, z: hutTile.z + fp.d + 1 };
    state.villagers.push({
      id: newId(state),
      faction: PLAYER_FACTION,
      pos: tileCenter(t),
      path: [],
      task: { kind: 'idle' },
      activity: 'idle',
      carry: null,
      timer: 0,
    });
  }

  for (const n of world.initialNodes) {
    state.nodes.push({ id: newId(state), kind: n.kind, tile: { ...n.tile }, amount: NODES[n.kind].amount });
  }
  return state;
}

/** Queues a command for the next tick. */
export function enqueue(state: GameState, cmd: Command): void {
  state.queue.push({ tick: state.tick + 1, cmd });
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Parses a saved game. Returns null for anything that is not a valid version-1 state. */
export function deserialize(json: string): GameState | null {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const s = data as Partial<GameState>;
  if (s.version !== 1) return null;
  if (!isNum(s.seed) || !isNum(s.tick) || !isNum(s.rng) || !isNum(s.nextId) || !isNum(s.speed)) return null;
  for (const key of ['factions', 'villagers', 'nodes', 'buildings', 'queue'] as const) {
    if (!Array.isArray(s[key])) return null;
  }
  return s as GameState;
}

/** FNV-1a 32-bit hash of the serialized state: equal states give equal hashes. */
export function hashState(state: GameState): string {
  const text = serialize(state);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
