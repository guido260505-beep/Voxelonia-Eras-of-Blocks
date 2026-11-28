import type { WorldMap } from '../../world/types';
import type { Command, GameState } from '../types';

/**
 * Turns a player (or AI) command into changes of tasks or state.
 * Task 0 handles only setSpeed; Task 1 implements the rest.
 */
export function applyCommand(state: GameState, _world: WorldMap, cmd: Command): void {
  switch (cmd.type) {
    case 'setSpeed':
      state.speed = cmd.speed;
      return;
    default:
      // TODO(Task 1): move, gather, build, placeBuilding, assign, unassign.
      return;
  }
}
