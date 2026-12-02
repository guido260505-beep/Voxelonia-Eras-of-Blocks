import { createGame, deserialize, enqueue, serialize } from '../sim/state';
import type { BuildingType, Command, EntityId, GameState } from '../sim/types';
import { generateWorld } from '../world/generate';
import type { WorldMap } from '../world/types';

const SAVE_KEY = 'voxelonia_save_m1';

/**
 * The bridge between the simulation and the screen.
 * Render and UI read through getState() and write ONLY through dispatch().
 */
export interface AppStore {
  world: WorldMap;
  getState(): GameState;
  /** Selected entity ids (villagers or one building). */
  selection: EntityId[];
  /** Building type being placed, or null. */
  placement: BuildingType | null;
  dispatch(cmd: Command): void;
  setSelection(ids: EntityId[]): void;
  setPlacement(type: BuildingType | null): void;
  /** Called after each tick batch and after selection/placement changes. */
  subscribe(fn: () => void): () => void;
  /** Notifies subscribers (used by the loop after ticking). */
  notify(): void;
  save(): void;
  /** Returns false (and keeps the current game) if there is no valid save. */
  load(): boolean;
}

export function createStore(seed: number): AppStore {
  let world = generateWorld(seed);
  let state = createGame(seed, world);
  const listeners = new Set<() => void>();

  const store: AppStore = {
    get world() {
      return world;
    },
    getState: () => state,
    selection: [],
    placement: null,
    dispatch(cmd) {
      enqueue(state, cmd);
    },
    setSelection(ids) {
      store.selection = ids;
      store.notify();
    },
    setPlacement(type) {
      store.placement = type;
      store.notify();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    notify() {
      for (const fn of listeners) fn();
    },
    save() {
      try {
        localStorage.setItem(SAVE_KEY, serialize(state));
      } catch {
        // Storage full or blocked: saving silently fails, the game goes on.
      }
    },
    load() {
      let text: string | null = null;
      try {
        text = localStorage.getItem(SAVE_KEY);
      } catch {
        return false;
      }
      const loaded = text ? deserialize(text) : null;
      if (!loaded) return false;
      if (loaded.seed !== world.seed) world = generateWorld(loaded.seed);
      state = loaded;
      store.selection = [];
      store.placement = null;
      store.notify();
      return true;
    },
  };
  return store;
}
