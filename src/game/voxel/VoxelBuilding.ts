import * as THREE from 'three';
import { buildVoxelGeometry, type VoxelCell } from './mesher';
import { buildTemplate, type VoxelModelData } from './VoxelCharacter';

/**
 * What `placeOn` puts under the building to fill the gap down to the lowest terrain:
 * - `box`: a stone slab the size of the bounding box (rectangular buildings);
 * - `footprint`: voxel columns under the model's bottom layer only, so round huts get a round base;
 * - `none`: nothing.
 */
export type FoundationShape = 'box' | 'footprint' | 'none';

export interface BuildingOptions {
  tribeColor?: string | null;
  /** Side length of one voxel in world units. */
  cellSize: number;
  /** Default `box`. */
  foundation?: FoundationShape;
  /** Foundation color (sRGB hex). Default warm grey stone. */
  foundationColor?: string;
}

const DEFAULT_FOUNDATION_COLOR = '#6c6a63';

/**
 * Static voxel building (a single part). The origin is at the center of the base;
 * the door (front view of the model sheet) faces +Z.
 */
export class VoxelBuilding {
  readonly root = new THREE.Group();
  /** Footprint in world units: width (x), height (y), depth (z). */
  readonly size: THREE.Vector3;
  private foundation?: THREE.Mesh;
  private readonly foundationShape: FoundationShape;
  private readonly foundationColor: string;
  private readonly cellSize: number;
  /** x, z of the model's bottom layer, in cells (for the `footprint` foundation). */
  private readonly baseCells: Array<[number, number]>;

  constructor(model: VoxelModelData, opts: BuildingOptions) {
    const s = opts.cellSize;
    this.cellSize = s;
    this.foundationShape = opts.foundation ?? 'box';
    this.foundationColor = opts.foundationColor ?? DEFAULT_FOUNDATION_COLOR;
    const template = buildTemplate(model, opts.tribeColor ?? null, s);
    for (const part of Object.values(template.parts)) {
      const mesh = new THREE.Mesh(part.geometry, template.material);
      // The geometry is centered on the pivot: bring the base back to y = 0.
      mesh.position.copy(part.pivot).multiplyScalar(s);
      mesh.position.y += 0.5 * s;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.root.add(mesh);
    }
    this.size = new THREE.Vector3(model.grid.cols * s, model.grid.rows * s, model.grid.depth * s);

    let minY = Infinity;
    for (const part of Object.values(model.parts)) for (const v of part.voxels) minY = Math.min(minY, v[1]);
    const seen = new Set<string>();
    this.baseCells = [];
    for (const part of Object.values(model.parts)) {
      for (const [x, y, z] of part.voxels) {
        const k = `${x},${z}`;
        if (y !== minY || seen.has(k)) continue;
        seen.add(k);
        this.baseCells.push([x, z]);
      }
    }
  }

  /**
   * Places the building on the stepped terrain: the base sits at the highest level
   * under the footprint and a foundation (see `FoundationShape`) extends down to the lowest.
   */
  placeOn(heightAt: (x: number, z: number) => number, x: number, z: number, rotationY: number) {
    this.root.position.set(x, 0, z);
    this.root.rotation.y = rotationY;
    this.root.updateMatrixWorld(true);
    let min = Infinity;
    let max = -Infinity;
    const p = new THREE.Vector3();
    for (const fx of [-0.5, 0, 0.5]) {
      for (const fz of [-0.5, 0, 0.5]) {
        p.set(fx * this.size.x, 0, fz * this.size.z).applyMatrix4(this.root.matrixWorld);
        const h = heightAt(p.x, p.z);
        min = Math.min(min, h);
        max = Math.max(max, h);
      }
    }
    this.root.position.y = max;
    const depth = max - min + 0.15;
    if (this.foundation) {
      this.root.remove(this.foundation);
      this.foundation.geometry.dispose();
      (this.foundation.material as THREE.Material).dispose();
      this.foundation = undefined;
    }
    if (this.foundationShape === 'none') return;
    if (this.foundationShape === 'footprint') {
      // One layer of voxels as tall as the gap, under the model's bottom layer only.
      const color = new THREE.Color(this.foundationColor);
      const cells: VoxelCell[] = this.baseCells.map(([cx, cz]) => ({ x: cx, y: 0, z: cz, color }));
      this.foundation = new THREE.Mesh(
        buildVoxelGeometry(cells, { cellSize: this.cellSize, cellHeight: depth }),
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
      );
    } else {
      this.foundation = new THREE.Mesh(
        new THREE.BoxGeometry(this.size.x * 0.98, depth, this.size.z * 0.98),
        new THREE.MeshStandardMaterial({ color: this.foundationColor, roughness: 0.95 }),
      );
    }
    this.foundation.position.y = -depth / 2;
    this.foundation.castShadow = true;
    this.foundation.receiveShadow = true;
    this.root.add(this.foundation);
  }
}
