import { useEffect, useRef, useState } from 'react';
import type { AppStore } from '../app/store';
import { BUILDINGS } from '../content/buildings';
import { ERAS } from '../content/eras';
import { RESOURCE_KINDS, RESOURCES } from '../content/resources';
import { eraProgress, population } from '../sim/queries';
import { PLAYER_FACTION } from '../sim/state';
import type { Building, BuildingType, GameState, Speed, Villager } from '../sim/types';
import './hud.css';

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

/** True when the keyboard focus is in a text field, where shortcuts must not fire. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** Describes what a villager is doing, e.g. "gathering wood". */
function activityLabel(v: Villager): string {
  switch (v.task.kind) {
    case 'gather':
      return `gathering ${RESOURCES[v.task.resource].name.toLowerCase()}`;
    case 'build':
      return 'building';
    case 'move':
      return 'walking';
    case 'assigned':
      return 'working at camp';
    default:
      return 'idle';
  }
}

function groupActivities(villagers: Villager[]): string {
  const counts = new Map<string, number>();
  let carrying = 0;
  for (const v of villagers) {
    const label = activityLabel(v);
    counts.set(label, (counts.get(label) ?? 0) + 1);
    if (v.carry) carrying++;
  }
  const parts = [...counts].map(([label, n]) => `${n} ${label}`);
  if (carrying > 0) parts.push(`${carrying} carrying`);
  return parts.join(' · ');
}

const SPEEDS: Speed[] = [1, 2, 3];

function TopBar({ store, state }: { store: AppStore; state: GameState }) {
  const [eraOpen, setEraOpen] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const lastSpeed = useRef<Speed>(1);
  const faction = state.factions.find((f) => f.id === PLAYER_FACTION);
  const pop = population(state, PLAYER_FACTION);
  const era = eraProgress(state, PLAYER_FACTION);
  const eraName = ERAS[0].name; // Milestone 1 only has the first era in the state.

  // Remember the last running speed so that unpausing restores it.
  if (state.speed > 0) lastSpeed.current = state.speed;

  const speedRef = useRef(state.speed);
  speedRef.current = state.speed;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || isTyping(e.target)) return;
      e.preventDefault();
      const next: Speed = speedRef.current === 0 ? lastSpeed.current : 0;
      store.dispatch({ type: 'setSpeed', speed: next });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store]);

  useEffect(() => {
    if (!loadFailed) return;
    const t = setTimeout(() => setLoadFailed(false), 2500);
    return () => clearTimeout(t);
  }, [loadFailed]);

  const setSpeed = (speed: Speed) => store.dispatch({ type: 'setSpeed', speed });

  return (
    <>
      <div className="hud-panel hud-top">
        <span className="hud-title" style={{ fontSize: 17 }}>
          Voxelonia
        </span>
        <div className="hud-sep" />
        {RESOURCE_KINDS.map((k) => (
          <span key={k} className="hud-stat">
            <span className="hud-dim">{RESOURCES[k].name}</span>
            <span className="hud-num">{faction ? Math.floor(faction.stock[k]) : '—'}</span>
          </span>
        ))}
        <div className="hud-sep" />
        <span className="hud-stat">
          <span className="hud-dim">Population</span>
          <span className="hud-num">{pop.cap > 0 ? `${pop.used}/${pop.cap}` : `${pop.used}/—`}</span>
        </span>
        <div className="hud-sep" />
        <button
          className="hud-btn hud-era"
          aria-expanded={eraOpen}
          onClick={() => setEraOpen((o) => !o)}
          title="Requirements for the next era"
        >
          {eraName} {eraOpen ? '▴' : '▾'}
        </button>
        <div className="spacer" />
        <div className="hud-speed">
          <button
            className={`hud-btn${state.speed === 0 ? ' active' : ''}`}
            onClick={() => setSpeed(0)}
            title="Pause (Space)"
          >
            ❚❚
          </button>
          {SPEEDS.map((s) => (
            <button
              key={s}
              className={`hud-btn${state.speed === s ? ' active' : ''}`}
              onClick={() => setSpeed(s)}
            >
              {s}×
            </button>
          ))}
        </div>
        <div className="hud-sep" />
        {loadFailed && <span className="hud-note">No valid save</span>}
        <button className="hud-btn" onClick={() => store.save()}>
          Save
        </button>
        <button className="hud-btn" onClick={() => setLoadFailed(!store.load())}>
          Load
        </button>
      </div>

      {eraOpen && (
        <div className="hud-panel hud-era-panel">
          <div className="hud-title" style={{ fontSize: 15 }}>
            Next era requirements
          </div>
          {era.items.length === 0 ? (
            <div className="hud-dim" style={{ marginTop: 6 }}>
              —
            </div>
          ) : (
            <ul>
              {era.items.map((item) => {
                const done = item.have >= item.need;
                return (
                  <li key={item.label}>
                    <span className={`hud-box${done ? ' done' : ''}`}>{done ? '✓' : ''}</span>
                    <span className="grow">{item.label}</span>
                    <span className="hud-num" style={{ color: done ? 'var(--brass)' : undefined }}>
                      {Math.floor(item.have)}/{item.need}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

function SelectionPanel({ store, state }: { store: AppStore; state: GameState }) {
  const ids = new Set(store.selection);
  if (ids.size === 0) return null;

  const villagers = state.villagers.filter((v) => ids.has(v.id));
  const building: Building | undefined =
    villagers.length === 0 ? state.buildings.find((b) => ids.has(b.id)) : undefined;

  if (villagers.length > 0) {
    return (
      <div className="hud-panel hud-bottom hud-sel">
        <div className="hud-title" style={{ fontSize: 16 }}>
          {villagers.length === 1 ? 'Villager' : `${villagers.length} villagers`}
        </div>
        <div className="hud-dim" style={{ marginTop: 3 }}>
          {groupActivities(villagers)}
        </div>
      </div>
    );
  }

  if (!building) return null;
  const spec = BUILDINGS[building.type];
  const pct = Math.min(100, Math.round((building.progress / spec.buildTicks) * 100));
  return (
    <div className="hud-panel hud-bottom hud-sel">
      <div className="hud-title" style={{ fontSize: 16 }}>
        {spec.name}
      </div>
      {building.built ? (
        <div className="hud-dim" style={{ marginTop: 3 }}>
          {spec.description}
        </div>
      ) : (
        <>
          <div className="hud-bar">
            <div style={{ width: `${pct}%` }} />
          </div>
          <div className="hud-dim">Under construction · {pct}%</div>
        </>
      )}
      {spec.maxWorkers > 0 && (
        <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span>
            Workers <span className="hud-num">{building.workers.length}/{spec.maxWorkers}</span>
          </span>
          <button
            className="hud-btn"
            disabled={building.workers.length === 0}
            onClick={() => store.dispatch({ type: 'unassign', units: [...building.workers] })}
          >
            Unassign
          </button>
        </div>
      )}
    </div>
  );
}

function BuildMenu({ store, state }: { store: AppStore; state: GameState }) {
  const faction = state.factions.find((f) => f.id === PLAYER_FACTION);
  const types = (Object.keys(BUILDINGS) as BuildingType[]).filter((t) => BUILDINGS[t].buildable);
  return (
    <div className="hud-panel hud-bottom hud-build">
      <div className="hud-title" style={{ fontSize: 16 }}>
        Build
      </div>
      <div className="hud-build-list">
        {types.map((t) => {
          const spec = BUILDINGS[t];
          const costs = RESOURCE_KINDS.filter((k) => (spec.cost[k] ?? 0) > 0);
          const affordable = !!faction && costs.every((k) => faction.stock[k] >= (spec.cost[k] ?? 0));
          const active = store.placement === t;
          return (
            <button
              key={t}
              className={`hud-btn hud-build-item${active ? ' active' : ''}`}
              disabled={!affordable && !active}
              title={spec.description}
              onClick={() => store.setPlacement(active ? null : t)}
            >
              <span>{spec.name}</span>
              <span className="hud-cost">
                {costs.map((k, i) => (
                  <span key={k}>
                    {i > 0 ? ' ' : ''}
                    <span className={faction && faction.stock[k] < (spec.cost[k] ?? 0) ? 'short' : ''}>
                      {spec.cost[k]} {RESOURCES[k].name.toLowerCase()}
                    </span>
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Game interface over the 3D view. The root ignores the mouse; only the panels take clicks. */
export function Hud({ store }: { store: AppStore }) {
  useStoreTick(store);
  const state = store.getState();
  return (
    // Panels never take keyboard focus from clicks, so Space keeps toggling pause.
    <div className="hud" onMouseDown={(e) => e.preventDefault()}>
      <TopBar store={store} state={state} />
      <SelectionPanel store={store} state={state} />
      <BuildMenu store={store} state={state} />
    </div>
  );
}
