import { VILLAGER } from '../../content/villager';
import type { WorldMap } from '../../world/types';
import { blockedMap, buildingRect, inRing, isFree, nodeRect, ringTiles, type Rect } from '../grid';
import { NODES } from '../../content/resources';
import { findPathToAny } from '../path';
import { storesByDistance } from '../queries';
import { tileOf } from '../state';
import type { GameState, ResourceKind, ResourceNode, Tile, Villager } from '../types';

/** Shared helpers for the gather / build / camp loops. */

/** Back to doing nothing (the load, if any, is kept). */
export function setIdle(v: Villager): void {
  v.task = { kind: 'idle' };
  v.path = [];
  v.activity = 'idle';
  v.timer = 0;
}

/** Removes the villager from the worker list of every building. */
export function releaseWorker(state: GameState, id: number): void {
  for (const b of state.buildings) {
    const i = b.workers.indexOf(id);
    if (i >= 0) b.workers.splice(i, 1);
  }
}

/** Free (walkable) tiles around a rectangle, in a fixed order. */
export function freeRing(world: WorldMap, state: GameState, rect: Rect): Tile[] {
  const blocked = blockedMap(world, state);
  return ringTiles(rect).filter((t) => isFree(world, blocked, t.x, t.z));
}

/** Starts walking to the nearest free tile around the rectangle. False if there is no way. */
export function walkNextTo(state: GameState, world: WorldMap, v: Villager, rect: Rect): boolean {
  const path = findPathToAny(world, state, tileOf(v.pos), freeRing(world, state, rect));
  if (path === null) return false;
  v.path = path;
  v.activity = v.carry ? 'carrying' : 'walking';
  v.timer = 0;
  return true;
}

export type DeliverResult = 'deposited' | 'walking' | 'failed';

/**
 * Brings the load to the nearest reachable built store: deposits it if the villager already
 * stands next to one, otherwise starts walking. 'failed' means no store can be reached
 * (the caller decides what to do; the load is kept).
 */
export function deliver(state: GameState, world: WorldMap, v: Villager): DeliverResult {
  if (!v.carry) return 'deposited';
  const here = tileOf(v.pos);
  const stores = storesByDistance(state, v.faction, here);
  for (const s of stores) {
    if (inRing(buildingRect(s), here.x, here.z)) {
      const faction = state.factions.find((f) => f.id === v.faction);
      if (faction) faction.stock[v.carry.kind] += v.carry.amount;
      v.carry = null;
      v.timer = 0;
      return 'deposited';
    }
  }
  // Try the three nearest stores, in order.
  for (const s of stores.slice(0, 3)) {
    if (walkNextTo(state, world, v, buildingRect(s))) return 'walking';
  }
  return 'failed';
}

/** One tick of gathering from an adjacent node. */
export function workNode(state: GameState, v: Villager, node: ResourceNode): void {
  v.activity = 'working';
  if (v.timer <= 0) v.timer = VILLAGER.gatherTicksPerUnit;
  v.timer--;
  if (v.timer > 0) return;
  v.timer = VILLAGER.gatherTicksPerUnit;
  const kind: ResourceKind = NODES[node.kind].resource;
  node.amount--;
  if (v.carry && v.carry.kind === kind) v.carry.amount++;
  else v.carry = { kind, amount: 1 };
  if (node.amount <= 0) {
    const i = state.nodes.indexOf(node);
    if (i >= 0) state.nodes.splice(i, 1);
  }
}

/** Is the villager standing next to this node? */
export function nextToNode(v: Villager, node: ResourceNode): boolean {
  const t = tileOf(v.pos);
  return inRing(nodeRect(node.tile), t.x, t.z);
}
