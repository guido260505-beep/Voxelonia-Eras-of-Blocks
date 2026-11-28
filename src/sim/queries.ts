import { BUILDINGS, rotatedFootprint } from '../content/buildings';
import { ERAS } from '../content/eras';
import { NODES, RESOURCE_KINDS, RESOURCES } from '../content/resources';
import type { WorldMap } from '../world/types';
import { buildingCenter, buildingRect, dist2, inRect, isStoreBuilding } from './grid';
import { PLAYER_FACTION } from './state';
import type {
  Building,
  BuildingType,
  EntityId,
  FactionId,
  GameState,
  ResourceKind,
  ResourceNode,
  Rotation,
  Tile,
} from './types';

/*
 * Read-only questions about the state, shared by sim systems, render and UI.
 */

export function nodeById(state: GameState, id: EntityId): ResourceNode | undefined {
  return state.nodes.find((n) => n.id === id);
}

export function buildingById(state: GameState, id: EntityId): Building | undefined {
  return state.buildings.find((b) => b.id === id);
}

/** Can the faction pay this cost? */
export function canAfford(state: GameState, faction: FactionId, type: BuildingType): boolean {
  const f = state.factions.find((x) => x.id === faction);
  if (!f) return false;
  const cost = BUILDINGS[type].cost;
  return RESOURCE_KINDS.every((k) => f.stock[k] >= (cost[k] ?? 0));
}

/** Can this building go here (in bounds, dry, free of buildings and nodes, affordable)? */
export function canPlace(
  state: GameState,
  world: WorldMap,
  type: BuildingType,
  tile: Tile,
  rotation: Rotation,
  faction: FactionId = PLAYER_FACTION,
): boolean {
  if (!canAfford(state, faction, type)) return false;
  const fp = rotatedFootprint(type, rotation);
  const rect = { x: tile.x, z: tile.z, w: fp.w, d: fp.d };
  for (let z = rect.z; z < rect.z + rect.d; z++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      if (x < 0 || z < 0 || x >= world.size || z >= world.size) return false;
      if (world.isWater({ x, z })) return false;
    }
  }
  for (const b of state.buildings) {
    const o = buildingRect(b);
    if (rect.x < o.x + o.w && o.x < rect.x + rect.w && rect.z < o.z + o.d && o.z < rect.z + rect.d) return false;
  }
  for (const n of state.nodes) {
    if (inRect(rect, n.tile.x, n.tile.z)) return false;
  }
  return true;
}

/**
 * Nearest node of a resource within `radius2` (squared tiles) of `from`; ties go to the lowest id.
 * `exclude` skips one node id.
 */
export function nearestNode(
  state: GameState,
  from: Tile,
  resource: ResourceKind | null,
  radius2: number,
  exclude: EntityId = -1,
): ResourceNode | null {
  let best: ResourceNode | null = null;
  let bestD = Infinity;
  for (const n of state.nodes) {
    if (n.id === exclude || n.amount <= 0) continue;
    if (resource && NODES[n.kind].resource !== resource) continue;
    const d = dist2(from, n.tile);
    if (d <= radius2 && d < bestD) {
      best = n;
      bestD = d;
    }
  }
  return best;
}

/** Built stores of a faction, nearest first (ties by id). */
export function storesByDistance(state: GameState, faction: FactionId, from: Tile): Building[] {
  return state.buildings
    .filter((b) => b.faction === faction && isStoreBuilding(b))
    .map((b) => ({ b, d: dist2(from, buildingCenter(b)) }))
    .sort((a, c) => a.d - c.d || a.b.id - c.b.id)
    .map((e) => e.b);
}

export function nearestStore(state: GameState, faction: FactionId, from: Tile): Building | null {
  return storesByDistance(state, faction, from)[0] ?? null;
}

export interface EraProgress {
  met: boolean;
  items: Array<{ label: string; have: number; need: number }>;
}

/** Requirements to leave the current era (Stone Age in Milestone 1), with what the faction has now. */
export function eraProgress(state: GameState, faction: FactionId): EraProgress {
  const req = ERAS[0].toNext;
  const items: EraProgress['items'] = [];
  if (!req) return { met: false, items };
  const f = state.factions.find((x) => x.id === faction);
  for (const k of RESOURCE_KINDS) {
    const need = req.stock[k];
    if (need !== undefined) items.push({ label: RESOURCES[k].name, have: f ? f.stock[k] : 0, need });
  }
  items.push({ label: 'Population', have: population(state, faction).used, need: req.population });
  for (const type of Object.keys(req.buildings) as BuildingType[]) {
    const have = state.buildings.filter((b) => b.faction === faction && b.type === type && b.built).length;
    items.push({ label: BUILDINGS[type].name, have, need: req.buildings[type] ?? 0 });
  }
  return { met: items.every((i) => i.have >= i.need), items };
}

/** Villagers vs housing capacity of built buildings. */
export function population(state: GameState, faction: FactionId): { used: number; cap: number } {
  let cap = 0;
  for (const b of state.buildings) {
    if (b.faction === faction && b.built) cap += BUILDINGS[b.type].housing;
  }
  return { used: state.villagers.filter((v) => v.faction === faction).length, cap };
}
