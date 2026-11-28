import type { WorldMap } from '../world/types';
import type { BuildingType, FactionId, GameState, Rotation, Tile } from './types';

/*
 * Read-only questions about the state, shared by sim systems, render and UI.
 * STUB signatures (Task 0) — Task 1 implements them.
 */

/** Can this building go here (in bounds, dry, free of buildings and nodes, affordable)? */
export function canPlace(
  _state: GameState,
  _world: WorldMap,
  _type: BuildingType,
  _tile: Tile,
  _rotation: Rotation,
  _faction?: FactionId,
): boolean {
  return true; // TODO(Task 1)
}

export interface EraProgress {
  met: boolean;
  items: Array<{ label: string; have: number; need: number }>;
}

/** Requirements to leave the current era, with what the faction has now. */
export function eraProgress(_state: GameState, _faction: FactionId): EraProgress {
  return { met: false, items: [] }; // TODO(Task 1)
}

/** Villagers vs housing capacity of built buildings. */
export function population(state: GameState, faction: FactionId): { used: number; cap: number } {
  return { used: state.villagers.filter((v) => v.faction === faction).length, cap: 0 }; // TODO(Task 1)
}
