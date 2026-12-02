import { VILLAGER } from '../../content/villager';
import type { WorldMap } from '../../world/types';
import { nodeRect } from '../grid';
import { nearestNode, nodeById } from '../queries';
import { tileOf } from '../state';
import type { GameState, Villager } from '../types';
import { deliver, nextToNode, setIdle, walkNextTo, workNode } from './work';

const RETARGET_RADIUS2 = VILLAGER.retargetRadius * VILLAGER.retargetRadius;

/**
 * Gather loop: walk next to the node, work until the load is full (or the node is empty),
 * carry to the nearest store, deposit, repeat. A depleted node is replaced by the nearest
 * node of the same resource within the retarget radius; with none, the villager goes idle.
 */
export function updateGathering(state: GameState, world: WorldMap): void {
  for (const v of state.villagers) {
    if (v.task.kind === 'gather') runGather(state, world, v);
  }
}

function runGather(state: GameState, world: WorldMap, v: Villager): void {
  const task = v.task;
  if (task.kind !== 'gather') return;
  const delivering = v.carry !== null && (v.carry.amount >= VILLAGER.carryCapacity || v.carry.kind !== task.resource);
  let node = nodeById(state, task.node);
  if (node && node.amount <= 0) node = undefined;

  if (v.path.length > 0) {
    if (delivering || node) return; // walking: movement system does the work
    // The node vanished while we were walking to it: look for another one right away.
    const alt = nearestNode(state, tileOf(v.pos), task.resource, RETARGET_RADIUS2);
    if (alt) {
      v.task = { ...task, node: alt.id };
      v.path = [];
      node = alt;
    } else if (v.carry) {
      return; // keep walking; at the end of the path we deliver what we carry
    } else {
      setIdle(v);
      return;
    }
  }

  if (delivering) {
    const r = deliver(state, world, v);
    if (r === 'failed') setIdle(v);
    if (r !== 'deposited') return;
  }

  if (!node) {
    const alt = nearestNode(state, tileOf(v.pos), task.resource, RETARGET_RADIUS2);
    if (alt) {
      v.task = { ...task, node: alt.id };
      node = alt;
    } else {
      // Nothing left to gather: drop off what we carry (if we can), then idle.
      if (v.carry) {
        const r = deliver(state, world, v);
        if (r === 'walking') return;
      }
      setIdle(v);
      return;
    }
  }

  if (nextToNode(v, node)) {
    workNode(state, v, node);
    return;
  }
  if (!walkNextTo(state, world, v, nodeRect(node.tile))) setIdle(v);
}
