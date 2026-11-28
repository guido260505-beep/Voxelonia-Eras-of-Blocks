import * as THREE from 'three';
import type { AppStore } from '../app/store';
import type { BuildingViews } from '../render/buildings';
import type { PlacementGhost } from '../render/placement';
import type { UnitViews } from '../render/units';
import type { NodeViews } from '../render/nodes';
import { PLAYER_FACTION } from '../sim/state';
import type { EntityId, Tile } from '../sim/types';
import type { WorldMap } from '../world/types';
import { isTyping, type RtsCamera } from './camera';
import { placeBuilding, rightClick } from './commands';

const DRAG_PX = 5;
const CLICK_RADIUS_PX = 22;

export interface InputDeps {
  canvas: HTMLCanvasElement;
  store: AppStore;
  camera: THREE.PerspectiveCamera;
  rts: RtsCamera;
  units: UnitViews;
  buildings: BuildingViews;
  nodes: NodeViews;
  ghost: PlacementGhost;
}

/**
 * Finds where a ray meets the terrain by marching along it and checking `heightAt`.
 * Cheap and independent of the terrain mesh (no triangle raycast over the whole map).
 */
export function pickGround(ray: THREE.Ray, world: WorldMap): THREE.Vector3 | null {
  const step = 0.25;
  const p = new THREE.Vector3();
  const above = (t: number) => {
    ray.at(t, p);
    return p.y - world.heightAt(p.x, p.z);
  };
  let prev = 0;
  for (let t = 0; t < 300; t += step) {
    if (above(t) <= 0) {
      let lo = prev;
      let hi = t;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        if (above(mid) > 0) lo = mid;
        else hi = mid;
      }
      return ray.at(hi, new THREE.Vector3());
    }
    prev = t;
  }
  return null;
}

/** Mouse and keyboard interaction: selection, box select, commands, placement. */
export function attachInput(deps: InputDeps): { hoverTile(): Tile | null; dispose(): void } {
  const { canvas, store, camera, rts, units, buildings, nodes, ghost } = deps;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let mouse: { x: number; y: number } | null = null;
  let down: { x: number; y: number } | null = null;
  let dragging = false;

  const boxEl = document.createElement('div');
  Object.assign(boxEl.style, {
    position: 'fixed',
    display: 'none',
    border: '1px solid #f4e6a0',
    background: 'rgba(244, 230, 160, 0.12)',
    pointerEvents: 'none',
    zIndex: '5',
  });
  document.body.appendChild(boxEl);

  const castAt = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  };
  const tileAt = (x: number, y: number): Tile | null => {
    castAt(x, y);
    const hit = pickGround(raycaster.ray, store.world);
    if (!hit) return null;
    const t = { x: Math.floor(hit.x), z: Math.floor(hit.z) };
    return store.world.inBounds(t) ? t : null;
  };

  const screenOf = (p: THREE.Vector3) => {
    const r = canvas.getBoundingClientRect();
    const v = p.clone().project(camera);
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, behind: v.z > 1 };
  };
  const myVillagers = (): EntityId[] =>
    store
      .getState()
      .villagers.filter((v) => v.faction === PLAYER_FACTION)
      .map((v) => v.id);

  /** Villager under the cursor: a ray hit, or the nearest one within a few pixels. */
  const pickVillager = (x: number, y: number): EntityId | null => {
    castAt(x, y);
    const hit = units.pick(raycaster);
    if (hit !== null) return hit;
    let best: EntityId | null = null;
    let bestD = CLICK_RADIUS_PX;
    for (const id of myVillagers()) {
      const pos = units.position(id);
      if (!pos) continue;
      const s = screenOf(pos.add(new THREE.Vector3(0, 0.45, 0)));
      const d = Math.hypot(s.x - x, s.y - y);
      if (!s.behind && d < bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  };

  const selectInRect = (x0: number, y0: number, x1: number, y1: number, add: boolean) => {
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1);
    const maxY = Math.max(y0, y1);
    const inside: EntityId[] = [];
    for (const id of myVillagers()) {
      const pos = units.position(id);
      if (!pos) continue;
      const s = screenOf(pos.add(new THREE.Vector3(0, 0.45, 0)));
      if (!s.behind && s.x >= minX && s.x <= maxX && s.y >= minY && s.y <= maxY) inside.push(id);
    }
    const base = add ? store.selection : [];
    store.setSelection([...new Set([...base, ...inside])]);
  };

  const onDown = (e: MouseEvent) => {
    if (e.button !== 0 || e.altKey) return; // Alt + left-drag rotates the camera
    down = { x: e.clientX, y: e.clientY };
    dragging = false;
  };
  const onMove = (e: MouseEvent) => {
    mouse = { x: e.clientX, y: e.clientY };
    if (!down || store.placement) return;
    if (!dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > DRAG_PX) {
      dragging = true;
      rts.edgePan = false;
    }
    if (dragging) {
      Object.assign(boxEl.style, {
        display: 'block',
        left: `${Math.min(down.x, e.clientX)}px`,
        top: `${Math.min(down.y, e.clientY)}px`,
        width: `${Math.abs(e.clientX - down.x)}px`,
        height: `${Math.abs(e.clientY - down.y)}px`,
      });
    }
  };
  const onUp = (e: MouseEvent) => {
    if (e.button !== 0 || !down) return;
    const start = down;
    down = null;
    boxEl.style.display = 'none';
    rts.edgePan = true;

    if (store.placement) {
      if (dragging || e.target !== canvas) return;
      if (ghost.tile && ghost.ok) {
        placeBuilding(store, store.placement, ghost.tile, ghost.rotation);
        if (!e.shiftKey) store.setPlacement(null);
      }
      return;
    }
    if (dragging) {
      dragging = false;
      selectInRect(start.x, start.y, e.clientX, e.clientY, e.shiftKey);
      return;
    }
    if (e.target !== canvas) return;

    const villager = pickVillager(e.clientX, e.clientY);
    if (villager !== null) {
      const has = store.selection.includes(villager);
      if (e.shiftKey) store.setSelection(has ? store.selection.filter((i) => i !== villager) : [...store.selection, villager]);
      else store.setSelection([villager]);
      return;
    }
    castAt(e.clientX, e.clientY);
    const building = buildings.pick(raycaster);
    if (building !== null) store.setSelection([building]);
    else if (!e.shiftKey) store.setSelection([]);
  };
  const onContext = (e: MouseEvent) => {
    e.preventDefault(); // no browser menu on the canvas
    if (rts.consumeRightDrag()) return; // the player dragged the map: not an order
    if (store.placement) {
      store.setPlacement(null);
      return;
    }
    castAt(e.clientX, e.clientY);
    const node = nodes.pick(raycaster);
    if (node !== null) return rightClick(store, { kind: 'node', id: node });
    const building = buildings.pick(raycaster);
    if (building !== null) return rightClick(store, { kind: 'building', id: building });
    const tile = tileAt(e.clientX, e.clientY);
    if (tile) rightClick(store, { kind: 'ground', tile });
  };
  const onKey = (e: KeyboardEvent) => {
    if (isTyping(e)) return;
    if (e.key === 'Escape') {
      store.setSelection([]);
      store.setPlacement(null);
    } else if (e.key.toLowerCase() === 'r' && store.placement && !e.ctrlKey && !e.metaKey) {
      ghost.rotate();
    }
  };

  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('contextmenu', onContext);
  window.addEventListener('keydown', onKey);

  return {
    hoverTile: () => (mouse ? tileAt(mouse.x, mouse.y) : null),
    dispose() {
      canvas.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      canvas.removeEventListener('contextmenu', onContext);
      window.removeEventListener('keydown', onKey);
      boxEl.remove();
    },
  };
}
