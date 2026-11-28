import * as THREE from 'three';
import { rotatedFootprint } from '../content/buildings';
import { VoxelBuilding } from '../game/voxel/VoxelBuilding';
import type { VoxelModelData } from '../game/voxel/VoxelCharacter';
import type { Building, BuildingType, EntityId, GameState } from '../sim/types';
import type { WorldMap } from '../world/types';
import { BUILDING_FOUNDATION, BUILDING_MODELS, FOOTPRINT_FILL } from './buildingModels';

const SITE_OPACITY = 0.4;

/**
 * Voxel size that makes a model fit its (unrotated) footprint: model x ↔ footprint w,
 * model z ↔ footprint d. Keeps the drawn walls inside the tiles that block movement.
 */
export function fitCellSize(model: VoxelModelData, f: { w: number; d: number }): number {
  return Math.min((f.w * FOOTPRINT_FILL) / model.grid.cols, (f.d * FOOTPRINT_FILL) / model.grid.depth);
}

interface BuildingView {
  /** Changes when the look must be rebuilt (type, rotation, built or not). */
  key: string;
  root: THREE.Object3D;
  /** Materials cloned for a construction site: disposed with the view. */
  owned: THREE.Material[];
}

/** World-space center of a building footprint. */
export function buildingCenter(b: Pick<Building, 'type' | 'tile' | 'rotation'>): { x: number; z: number } {
  const fp = rotatedFootprint(b.type, b.rotation);
  return { x: b.tile.x + fp.w / 2, z: b.tile.z + fp.d / 2 };
}

/** Lowest and highest terrain height under a rectangle of world units. */
export function heightRange(world: WorldMap, x0: number, z0: number, w: number, d: number): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i <= 4; i++) {
    for (let j = 0; j <= 4; j++) {
      const h = world.heightAt(x0 + (w * i) / 4, z0 + (d * j) / 4);
      min = Math.min(min, h);
      max = Math.max(max, h);
    }
  }
  return { min, max };
}

const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, rotY = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.95 }));
  m.position.set(x, y + h / 2, z);
  m.rotation.y = rotY;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** Simple voxel-looking placeholder for the stockpile (log piles on a platform). */
function stockpileModel(w: number, d: number): THREE.Group {
  const g = new THREE.Group();
  g.add(box(w * 0.9, 0.12, d * 0.9, '#7a5a38', 0, 0, 0));
  g.add(box(w * 0.38, 0.4, d * 0.7, '#8d6a42', -w * 0.22, 0.12, 0));
  g.add(box(w * 0.38, 0.3, d * 0.7, '#9a7a4e', w * 0.22, 0.12, 0));
  g.add(box(w * 0.3, 0.18, d * 0.3, '#6b6b66', w * 0.22, 0.42, d * 0.15));
  return g;
}

/** Simple voxel-looking placeholder for the gatherers' camp (lean-to and a fire ring). */
function campModel(w: number, d: number): THREE.Group {
  const g = new THREE.Group();
  for (const [sx, sz] of [[-1, -1], [1, -1]] as const) g.add(box(0.1, 0.9, 0.1, '#6a4a2c', sx * w * 0.38, 0, sz * d * 0.25));
  g.add(box(w * 0.9, 0.08, d * 0.6, '#a08050', 0, 0.9, -d * 0.1));
  g.add(box(w * 0.9, 0.5, 0.08, '#8a6c40', 0, 0.2, -d * 0.35));
  g.add(box(0.4, 0.12, 0.4, '#5f5d58', 0, 0, d * 0.25));
  g.add(box(0.18, 0.16, 0.18, '#d8892f', 0, 0.12, d * 0.25));
  return g;
}

/**
 * Draws the buildings. Houses use the house voxel model, the rest are placeholders.
 * A building still under construction is drawn at 40% opacity.
 */
export class BuildingViews {
  readonly group = new THREE.Group();
  private readonly views = new Map<EntityId, BuildingView>();

  constructor(
    private readonly world: WorldMap,
    parent: THREE.Object3D,
  ) {
    parent.add(this.group);
  }

  sync(state: GameState): void {
    const alive = new Set<EntityId>();
    for (const b of state.buildings) {
      alive.add(b.id);
      const key = `${b.type}|${b.rotation}|${b.built}|${b.tile.x},${b.tile.z}`;
      const old = this.views.get(b.id);
      if (old?.key === key) continue;
      if (old) this.remove(b.id);
      this.views.set(b.id, this.create(b, key));
    }
    for (const id of [...this.views.keys()]) if (!alive.has(id)) this.remove(id);
  }

  private remove(id: EntityId): void {
    const v = this.views.get(id);
    if (!v) return;
    this.group.remove(v.root);
    for (const m of v.owned) m.dispose();
    this.views.delete(id);
  }

  private create(b: Building, key: string): BuildingView {
    const c = buildingCenter(b);
    const rotY = b.rotation * (Math.PI / 2);
    let root: THREE.Object3D;
    const model = BUILDING_MODELS[b.type];
    if (model) {
      const foundation = BUILDING_FOUNDATION[b.type];
      const house = new VoxelBuilding(model, {
        cellSize: fitCellSize(model, rotatedFootprint(b.type, 0)),
        foundation: foundation?.shape,
        foundationColor: foundation?.color,
      });
      house.placeOn((x, z) => this.world.heightAt(x, z), c.x, c.z, rotY);
      root = house.root;
    } else {
      const f = rotatedFootprint(b.type, 0);
      const fp = rotatedFootprint(b.type, b.rotation);
      const { min, max } = heightRange(this.world, c.x - fp.w / 2, c.z - fp.d / 2, fp.w, fp.d);
      const g = b.type === 'stockpile' ? stockpileModel(f.w, f.d) : campModel(f.w, f.d);
      const depth = max - min + 0.15;
      g.add(box(f.w * 0.98, depth, f.d * 0.98, '#6c6a63', 0, -depth, 0));
      g.position.set(c.x, max, c.z);
      g.rotation.y = rotY;
      root = g;
    }

    const owned: THREE.Material[] = [];
    if (!b.built) {
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mat = (mesh.material as THREE.Material).clone();
        mat.transparent = true;
        mat.opacity = SITE_OPACITY;
        mat.depthWrite = false;
        mesh.material = mat;
        mesh.castShadow = false;
        owned.push(mat);
      });
    }
    root.traverse((o) => (o.userData.buildingId = b.id));
    this.group.add(root);
    return { key, root, owned };
  }

  /** The building under the ray, or null. */
  pick(ray: THREE.Raycaster): EntityId | null {
    const roots = [...this.views.values()].map((v) => v.root);
    const hit = ray.intersectObjects(roots, true)[0];
    return hit ? (hit.object.userData.buildingId as EntityId) : null;
  }
}

export type { BuildingType };
