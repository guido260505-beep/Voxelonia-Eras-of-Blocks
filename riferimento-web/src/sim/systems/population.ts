import { BIRTH } from '../../content/villager';
import type { WorldMap } from '../../world/types';
import { blockedMap, buildingRect, isFree, ringTiles } from '../grid';
import { population } from '../queries';
import { newId, tileCenter } from '../state';
import type { GameState } from '../types';

/**
 * Every `birthInterval` ticks a faction with free housing and enough food gets a new villager,
 * standing next to its Chief's Hut. The timer restarts whether or not a birth happened.
 */
export function updatePopulation(state: GameState, world: WorldMap): void {
  for (const f of state.factions) {
    f.birthTimer--;
    if (f.birthTimer > 0) continue;
    f.birthTimer = BIRTH.intervalTicks;
    if (f.stock.food < BIRTH.foodCost) continue;
    const pop = population(state, f.id);
    if (pop.used >= pop.cap) continue;
    const hut = state.buildings.find((b) => b.faction === f.id && b.type === 'chief_hut' && b.built);
    if (!hut) continue;
    const blocked = blockedMap(world, state);
    const spot = ringTiles(buildingRect(hut)).find((t) => isFree(world, blocked, t.x, t.z));
    if (!spot) continue;
    f.stock.food -= BIRTH.foodCost;
    state.villagers.push({
      id: newId(state),
      faction: f.id,
      pos: tileCenter(spot),
      path: [],
      task: { kind: 'idle' },
      activity: 'idle',
      carry: null,
      timer: 0,
    });
  }
}
