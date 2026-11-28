import { BUILDINGS } from '../../content/buildings';
import { NODES } from '../../content/resources';
import { VILLAGER } from '../../content/villager';
import type { WorldMap } from '../../world/types';
import { buildingCenter, dist2, inRing, nodeRect } from '../grid';
import { buildingById } from '../queries';
import { tileOf } from '../state';
import type { Building, GameState, ResourceNode, Villager } from '../types';
import { deliver, releaseWorker, setIdle, walkNextTo, workNode } from './work';

/** Ticks an assigned worker waits before trying again after finding nothing to do. */
const RETRY_TICKS = 20;

/**
 * Assigned villagers gather on their own: they pick the nearest node within the camp radius
 * (of the resource they already carry, if any), work it, carry the load to the nearest store
 * and start over.
 */
export function updateCamps(state: GameState, world: WorldMap): void {
  for (const v of state.villagers) {
    if (v.task.kind !== 'assigned') continue;
    const camp = buildingById(state, v.task.building);
    if (!camp || !camp.built) {
      releaseWorker(state, v.id);
      setIdle(v);
      continue;
    }
    if (v.path.length > 0) continue; // walking: movement system does the work
    if (v.activity === 'idle' && v.timer > 0) {
      v.timer--;
      continue;
    }
    runCampWorker(state, world, v, camp);
  }
}

function wait(v: Villager): void {
  v.activity = 'idle';
  v.timer = RETRY_TICKS;
}

function runCampWorker(state: GameState, world: WorldMap, v: Villager, camp: Building): void {
  const radius = BUILDINGS[camp.type].workRadius;
  const radius2 = radius * radius;
  const center = buildingCenter(camp);
  const here = tileOf(v.pos);

  if (v.carry && v.carry.amount >= VILLAGER.carryCapacity) {
    const r = deliver(state, world, v);
    if (r === 'failed') wait(v);
    if (r !== 'deposited') return;
  }

  const wanted = v.carry ? v.carry.kind : null;
  let adjacent: ResourceNode | null = null;
  let target: ResourceNode | null = null;
  let targetD = Infinity;
  for (const n of state.nodes) {
    if (n.amount <= 0 || dist2(center, n.tile) > radius2) continue;
    if (wanted && NODES[n.kind].resource !== wanted) continue;
    if (inRing(nodeRect(n.tile), here.x, here.z)) {
      adjacent = n;
      break;
    }
    const d = dist2(here, n.tile);
    if (d < targetD) {
      target = n;
      targetD = d;
    }
  }

  if (adjacent) {
    workNode(state, v, adjacent);
    return;
  }
  if (!target) {
    // Nothing (more) to gather here: drop off a partial load, then wait.
    if (v.carry) {
      const r = deliver(state, world, v);
      if (r === 'walking') return;
    }
    wait(v);
    return;
  }
  if (!walkNextTo(state, world, v, nodeRect(target.tile))) wait(v);
}
