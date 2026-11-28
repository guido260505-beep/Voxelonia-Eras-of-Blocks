import * as THREE from 'three';
import { buildTemplate, type VoxelModelData } from './VoxelCharacter';

export interface BuildingOptions {
  tribeColor?: string | null;
  /** Side length of one voxel in world units. */
  cellSize: number;
}

/**
 * Static voxel building (a single part). The origin is at the center of the base;
 * the door (front view of the model sheet) faces +Z.
 */
export class VoxelBuilding {
  readonly root = new THREE.Group();
  /** Footprint in world units: width (x), height (y), depth (z). */
  readonly size: THREE.Vector3;
  private foundation?: THREE.Mesh;

  constructor(model: VoxelModelData, opts: BuildingOptions) {
    const s = opts.cellSize;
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
  }

  /**
   * Places the building on the stepped terrain: the base sits at the highest level
   * under the footprint and a stone foundation extends down to the lowest.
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
    if (this.foundation) this.root.remove(this.foundation);
    this.foundation = new THREE.Mesh(
      new THREE.BoxGeometry(this.size.x * 0.98, depth, this.size.z * 0.98),
      new THREE.MeshStandardMaterial({ color: '#6c6a63', roughness: 0.95 }),
    );
    this.foundation.position.y = -depth / 2;
    this.foundation.castShadow = true;
    this.foundation.receiveShadow = true;
    this.root.add(this.foundation);
  }
}
