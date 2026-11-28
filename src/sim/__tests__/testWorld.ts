import type { WorldMap } from '../../world/types';
import { newId } from '../state';
import type { GameState, NodeKind } from '../types';
import { NODES } from '../../content/resources';

/** Hand-built flat world for tests: `isWater(x, z)` decides the water mask. */
export function makeWorld(size: number, isWaterAt: (x: number, z: number) => boolean = () => false): WorldMap {
  const water = new Uint8Array(size * size);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) water[z * size + x] = isWaterAt(x, z) ? 1 : 0;
  }
  const inBounds = (t: { x: number; z: number }): boolean => t.x >= 0 && t.z >= 0 && t.x < size && t.z < size;
  return {
    seed: 1,
    size,
    voxelsPerTile: 4,
    voxelHeights: new Int16Array(size * 4 * size * 4),
    water,
    waterLevel: 0,
    spawn: { x: Math.floor(size / 2), z: Math.floor(size / 2) },
    initialNodes: [],
    heightAt: () => 1,
    isWater: (t) => inBounds(t) && water[t.z * size + t.x] === 1,
    inBounds,
  };
}

/** Adds a fresh node to the state (ids only grow, so the array stays sorted). */
export function addNode(state: GameState, kind: NodeKind, x: number, z: number, amount = NODES[kind].amount) {
  const node = { id: newId(state), kind, tile: { x, z }, amount };
  state.nodes.push(node);
  return node;
}
