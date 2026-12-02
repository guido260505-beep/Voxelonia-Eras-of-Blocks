import * as THREE from 'three';
import type { Loop } from '../app/loop';
import type { AppStore } from '../app/store';
import { RtsCamera } from '../input/camera';
import { attachInput } from '../input/select';
import type { GameState } from '../sim/types';
import { BuildingViews } from './buildings';
import { NodeViews } from './nodes';
import { PlacementGhost } from './placement';
import { createScene } from './scene';
import { SelectionView } from './selection';
import { createTerrainMesh } from './terrain';
import { UnitViews } from './units';

/** Starts drawing the game: scene, terrain, nodes, villagers, buildings, RTS camera and mouse input. */
export function startRender(canvas: HTMLCanvasElement, store: AppStore, loop: Loop): void {
  const { renderer, scene, camera, followTarget } = createScene(canvas);
  const world = store.world;

  scene.add(createTerrainMesh(world));
  const nodes = new NodeViews(world, scene);
  const buildings = new BuildingViews(world, scene);
  const units = new UnitViews(world, scene);
  const selection = new SelectionView(world, scene);
  const ghost = new PlacementGhost(store, scene);

  const rts = new RtsCamera(camera, canvas, world);
  rts.focus(world.spawn.x + 0.5, world.spawn.z + 0.5);
  const input = attachInput({ canvas, store, camera, rts, units, buildings, nodes, ghost });

  loop.onBeforeTick(() => units.snapshot(store.getState()));

  let syncedState: GameState | null = null;
  let syncedTick = -1;
  const clock = new THREE.Clock();

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    const state = store.getState();

    // Static things only change with ticks (or when a save is loaded).
    if (state !== syncedState || state.tick !== syncedTick) {
      nodes.sync(state);
      buildings.sync(state);
      syncedState = state;
      syncedTick = state.tick;
    }

    rts.update(dt);
    units.update(state, loop.alpha, dt);
    selection.update(store.selection, state, units);
    ghost.update(store.placement ? input.hoverTile() : null);

    followTarget(rts.target);
    renderer.render(scene, camera);
  });
}
