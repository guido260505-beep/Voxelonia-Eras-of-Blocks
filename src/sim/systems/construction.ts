import { BUILDINGS } from '../../content/buildings';
import { VILLAGER } from '../../content/villager';
import type { WorldMap } from '../../world/types';
import { buildingRect, inRing } from '../grid';
import { buildingById } from '../queries';
import { tileOf } from '../state';
import type { GameState } from '../types';
import { setIdle, walkNextTo } from './work';

/** Builders walk next to their site and add progress; the building is built when it is full. */
export function updateConstruction(state: GameState, world: WorldMap): void {
  for (const v of state.villagers) {
    if (v.task.kind !== 'build') continue;
    const site = buildingById(state, v.task.site);
    if (!site || site.built) {
      setIdle(v);
      continue;
    }
    if (v.path.length > 0) continue; // walking: movement system does the work
    const rect = buildingRect(site);
    const here = tileOf(v.pos);
    if (inRing(rect, here.x, here.z)) {
      v.activity = 'working';
      site.progress += VILLAGER.buildPerTick;
      if (site.progress >= BUILDINGS[site.type].buildTicks) {
        site.progress = BUILDINGS[site.type].buildTicks;
        site.built = true;
      }
    } else if (!walkNextTo(state, world, v, rect)) {
      setIdle(v);
    }
  }
}
