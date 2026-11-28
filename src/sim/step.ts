import type { WorldMap } from '../world/types';
import { applyCommand } from './systems/commands';
import { updateConstruction } from './systems/construction';
import { updateCamps } from './systems/camps';
import { updateGathering } from './systems/gathering';
import { updateMovement } from './systems/movement';
import { updatePopulation } from './systems/population';
import type { GameState } from './types';

/**
 * Advances the simulation by exactly one tick.
 * Order matters for determinism: commands first, then the systems, always in this order.
 */
export function step(state: GameState, world: WorldMap): void {
  state.tick++;
  const due = state.queue.filter((q) => q.tick <= state.tick);
  if (due.length > 0) {
    state.queue = state.queue.filter((q) => q.tick > state.tick);
    for (const q of due) applyCommand(state, world, q.cmd);
  }
  updateMovement(state, world);
  updateGathering(state, world);
  updateConstruction(state, world);
  updateCamps(state, world);
  updatePopulation(state, world);
}
