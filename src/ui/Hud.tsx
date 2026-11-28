import { useEffect, useState } from 'react';
import type { AppStore } from '../app/store';
import { RESOURCE_KINDS, RESOURCES } from '../content/resources';
import { PLAYER_FACTION } from '../sim/state';

/** Re-renders the component when the store changes, at most 10 times per second. */
export function useStoreTick(store: AppStore): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let pending = false;
    const unsubscribe = store.subscribe(() => {
      if (pending) return;
      pending = true;
      setTimeout(() => {
        pending = false;
        setVersion((v) => v + 1);
      }, 100);
    });
    return unsubscribe;
  }, [store]);
  return version;
}

/**
 * Game interface over the 3D view.
 * TEMPORARY STUB (Task 0): resource counts only. Task 4 builds the real HUD.
 */
export function Hud({ store }: { store: AppStore }) {
  useStoreTick(store);
  const state = store.getState();
  const faction = state.factions.find((f) => f.id === PLAYER_FACTION)!;
  return (
    <div className="pointer-events-none fixed inset-0">
      <div className="pointer-events-auto absolute left-4 top-4 flex gap-4 rounded-md border border-[#7a6342] bg-[rgba(32,27,22,0.82)] px-4 py-2 text-sm text-[#f1e9d8]">
        {RESOURCE_KINDS.map((k) => (
          <span key={k}>
            {RESOURCES[k].name} <b>{faction.stock[k]}</b>
          </span>
        ))}
        <span>
          Villagers <b>{state.villagers.length}</b>
        </span>
      </div>
    </div>
  );
}
