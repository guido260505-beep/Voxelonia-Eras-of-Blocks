import * as THREE from 'three';
import { rotatedFootprint } from '../content/buildings';
import { canPlace } from '../sim/queries';
import { PLAYER_FACTION } from '../sim/state';
import type { BuildingType, Rotation, Tile } from '../sim/types';
import type { AppStore } from '../app/store';
import { heightRange } from './buildings';

/** Translucent green/red block that follows the mouse tile while a building is being placed. */
export class PlacementGhost {
  rotation: Rotation = 0;
  /** The tile (top-left of the footprint) where the ghost currently is. */
  tile: Tile | null = null;
  /** Whether the current spot is valid. */
  ok = false;
  private readonly mesh: THREE.Mesh;
  private readonly mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false });
  private lastType: BuildingType | null = null;

  constructor(
    private readonly store: AppStore,
    parent: THREE.Object3D,
  ) {
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), this.mat);
    this.mesh.visible = false;
    this.mesh.renderOrder = 5;
    parent.add(this.mesh);
  }

  rotate(): void {
    this.rotation = ((this.rotation + 1) % 4) as Rotation;
  }

  /** Call every frame. `hover` is the tile under the mouse (or null). */
  update(hover: Tile | null): void {
    const type = this.store.placement;
    if (type !== this.lastType) {
      this.rotation = 0;
      this.lastType = type;
    }
    if (!type || !hover) {
      this.mesh.visible = false;
      this.tile = null;
      return;
    }
    const fp = rotatedFootprint(type, this.rotation);
    // The hovered tile is the middle of the footprint.
    this.tile = { x: hover.x - Math.floor(fp.w / 2), z: hover.z - Math.floor(fp.d / 2) };
    const world = this.store.world;
    this.ok = canPlace(this.store.getState(), world, type, this.tile, this.rotation, PLAYER_FACTION);
    this.mat.color.set(this.ok ? '#4fd05a' : '#e0463c');

    const { max } = heightRange(world, this.tile.x, this.tile.z, fp.w, fp.d);
    const h = 0.8;
    this.mesh.scale.set(fp.w, h, fp.d);
    this.mesh.position.set(this.tile.x + fp.w / 2, max + h / 2 + 0.02, this.tile.z + fp.d / 2);
    this.mesh.visible = true;
  }
}
