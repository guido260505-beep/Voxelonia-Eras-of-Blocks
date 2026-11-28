import { BUILDINGS } from '../../content/buildings';
import { NODES, RESOURCE_KINDS } from '../../content/resources';
import type { WorldMap } from '../../world/types';
import { findPath } from '../path';
import { buildingById, canPlace, nodeById } from '../queries';
import { newId, tileOf } from '../state';
import type { Command, GameState, Villager } from '../types';
import { releaseWorker, setIdle } from './work';

function villagerById(state: GameState, id: number): Villager | undefined {
  return state.villagers.find((v) => v.id === id);
}

/** Starts a new order: forget the old path, timer and camp assignment. */
function startOrder(state: GameState, v: Villager): void {
  releaseWorker(state, v.id);
  v.path = [];
  v.timer = 0;
}

/**
 * Turns a player (or AI) command into changes of tasks or state.
 * Ids that do not exist, or belong to another faction than the target, are ignored.
 * Gather and build orders only set the task: the gathering/construction systems do the walking.
 */
export function applyCommand(state: GameState, world: WorldMap, cmd: Command): void {
  switch (cmd.type) {
    case 'setSpeed':
      state.speed = cmd.speed;
      return;

    case 'move': {
      if (!world.inBounds(cmd.tile)) return;
      for (const id of cmd.units) {
        const v = villagerById(state, id);
        if (!v) continue;
        startOrder(state, v);
        const path = findPath(world, state, tileOf(v.pos), cmd.tile);
        if (path === null || path.length === 0) {
          setIdle(v);
          continue;
        }
        v.task = { kind: 'move', goal: { ...cmd.tile } };
        v.path = path;
        v.activity = v.carry ? 'carrying' : 'walking';
      }
      return;
    }

    case 'gather': {
      const node = nodeById(state, cmd.node);
      if (!node || node.amount <= 0) return;
      for (const id of cmd.units) {
        const v = villagerById(state, id);
        if (!v) continue;
        startOrder(state, v);
        v.task = { kind: 'gather', node: node.id, resource: NODES[node.kind].resource };
        v.activity = v.carry ? 'carrying' : 'walking';
      }
      return;
    }

    case 'build': {
      const site = buildingById(state, cmd.site);
      if (!site || site.built) return;
      for (const id of cmd.units) {
        const v = villagerById(state, id);
        if (!v || v.faction !== site.faction) continue;
        startOrder(state, v);
        v.task = { kind: 'build', site: site.id };
        v.activity = 'walking';
      }
      return;
    }

    case 'placeBuilding': {
      const faction = state.factions.find((f) => f.id === cmd.faction);
      if (!faction || !BUILDINGS[cmd.building].buildable) return;
      if (!canPlace(state, world, cmd.building, cmd.tile, cmd.rotation, cmd.faction)) return;
      const cost = BUILDINGS[cmd.building].cost;
      for (const k of RESOURCE_KINDS) faction.stock[k] -= cost[k] ?? 0;
      state.buildings.push({
        id: newId(state),
        faction: faction.id,
        type: cmd.building,
        tile: { ...cmd.tile },
        rotation: cmd.rotation,
        progress: 0,
        built: false,
        workers: [],
      });
      return;
    }

    case 'assign': {
      const b = buildingById(state, cmd.building);
      if (!b || !b.built) return;
      const max = BUILDINGS[b.type].maxWorkers;
      if (max <= 0) return;
      for (const id of cmd.units) {
        const v = villagerById(state, id);
        if (!v || v.faction !== b.faction || b.workers.includes(id)) continue;
        if (b.workers.length >= max) break;
        startOrder(state, v);
        b.workers.push(id);
        v.task = { kind: 'assigned', building: b.id };
        v.activity = 'idle';
      }
      return;
    }

    case 'unassign': {
      for (const id of cmd.units) {
        const v = villagerById(state, id);
        if (!v) continue;
        releaseWorker(state, id);
        setIdle(v);
      }
      return;
    }
  }
}
