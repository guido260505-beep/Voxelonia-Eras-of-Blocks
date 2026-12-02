import { VILLAGER } from '../../content/villager';
import type { WorldMap } from '../../world/types';
import { tileCenter } from '../state';
import type { GameState, Villager } from '../types';

/** Speed on a diagonal step per axis: speed * 0.707, rounded down, so diagonals are not faster. */
const DIAGONAL_STEP = Math.floor((VILLAGER.speed * 707) / 1000);

function approach(from: number, to: number, step: number): number {
  const d = to - from;
  if (d > step) return from + step;
  if (d < -step) return from - step;
  return to;
}

function moveAlongPath(v: Villager): void {
  const target = tileCenter(v.path[0]);
  const diagonal = v.pos.x !== target.x && v.pos.z !== target.z;
  const step = diagonal ? DIAGONAL_STEP : VILLAGER.speed;
  v.pos.x = approach(v.pos.x, target.x, step);
  v.pos.z = approach(v.pos.z, target.z, step);
  if (v.pos.x === target.x && v.pos.z === target.z) v.path.shift();
}

/** Follows paths at villager speed; finishes the move task when the path is done. */
export function updateMovement(state: GameState, _world: WorldMap): void {
  for (const v of state.villagers) {
    if (v.path.length > 0) {
      moveAlongPath(v);
      v.activity = v.carry ? 'carrying' : 'walking';
    }
    if (v.path.length === 0 && v.task.kind === 'move') {
      v.task = { kind: 'idle' };
      v.activity = 'idle';
    }
  }
}
