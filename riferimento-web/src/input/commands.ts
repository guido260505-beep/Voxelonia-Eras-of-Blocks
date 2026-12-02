import type { AppStore } from '../app/store';
import { BUILDINGS } from '../content/buildings';
import { PLAYER_FACTION } from '../sim/state';
import type { BuildingType, EntityId, Rotation, Tile } from '../sim/types';

/** What a right click landed on. */
export type RightClickTarget =
  | { kind: 'node'; id: EntityId }
  | { kind: 'building'; id: EntityId }
  | { kind: 'ground'; tile: Tile };

/** Selected ids that are villagers of the player. */
export function selectedVillagers(store: AppStore): EntityId[] {
  const mine = new Set(store.getState().villagers.filter((v) => v.faction === PLAYER_FACTION).map((v) => v.id));
  return store.selection.filter((id) => mine.has(id));
}

/** Turns a right click into a command for the selected villagers. */
export function rightClick(store: AppStore, target: RightClickTarget): void {
  const units = selectedVillagers(store);
  if (units.length === 0) return;
  const state = store.getState();

  if (target.kind === 'node') {
    store.dispatch({ type: 'gather', units, node: target.id });
  } else if (target.kind === 'building') {
    const b = state.buildings.find((x) => x.id === target.id);
    if (!b || b.faction !== PLAYER_FACTION) return;
    if (!b.built) store.dispatch({ type: 'build', units, site: b.id });
    else if (BUILDINGS[b.type].maxWorkers > 0) store.dispatch({ type: 'assign', units, building: b.id });
  } else {
    store.dispatch({ type: 'move', units, tile: target.tile });
  }
}

export function placeBuilding(store: AppStore, building: BuildingType, tile: Tile, rotation: Rotation): void {
  store.dispatch({ type: 'placeBuilding', faction: PLAYER_FACTION, building, tile, rotation });
}
