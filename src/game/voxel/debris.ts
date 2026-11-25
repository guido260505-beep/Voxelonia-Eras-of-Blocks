import * as THREE from 'three';

interface Chunk {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  spin: THREE.Vector3;
  size: number;
  life: number;
  maxLife: number;
}

/**
 * Schegge di voxel: quando un'unità muore si frantuma nei cubetti di cui è fatta,
 * che rimbalzano sul terreno e poi spariscono.
 */
export class DebrisSystem {
  readonly mesh: THREE.InstancedMesh;
  private readonly chunks: (Chunk | null)[];
  private cursor = 0;
  private readonly dummy = new THREE.Object3D();

  constructor(
    capacity: number,
    private readonly groundHeight: (x: number, z: number) => number,
  ) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
    this.mesh = new THREE.InstancedMesh(geo, mat, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.chunks = new Array(capacity).fill(null);
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < capacity; i++) {
      this.mesh.setMatrixAt(i, hidden);
      this.mesh.setColorAt(i, new THREE.Color(1, 1, 1));
    }
  }

  /**
   * @param voxels posizioni e colori nel mondo
   * @param impulse direzione del colpo (le schegge volano soprattutto da quella parte)
   * @param size lato di una scheggia
   */
  burst(voxels: Array<{ pos: THREE.Vector3; color: THREE.Color }>, impulse: THREE.Vector3, size: number) {
    if (voxels.length === 0) return;
    const center = new THREE.Vector3();
    for (const v of voxels) center.add(v.pos);
    center.divideScalar(voxels.length);
    for (const v of voxels) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.chunks.length;
      // Più un crollo che un'esplosione: le schegge si allargano poco e cadono ai piedi.
      const out = v.pos.clone().sub(center);
      out.y = 0;
      const height = Math.max(0, v.pos.y - center.y + 0.3);
      const vel = out
        .multiplyScalar(1.4)
        .add(impulse.clone().multiplyScalar((0.3 + Math.random() * 0.5) * (0.4 + height)))
        .add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.3 + Math.random() * 0.9, (Math.random() - 0.5) * 0.5));
      const life = 1.8 + Math.random() * 1.6;
      this.chunks[i] = {
        pos: v.pos.clone(),
        vel,
        rot: new THREE.Euler(),
        spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(14),
        size,
        life,
        maxLife: life,
      };
      this.mesh.setColorAt(i, v.color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number) {
    const g = -9.8;
    const d = this.dummy;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      if (!c) continue;
      c.life -= dt;
      if (c.life <= 0) {
        this.chunks[i] = null;
        d.scale.setScalar(0);
        d.updateMatrix();
        this.mesh.setMatrixAt(i, d.matrix);
        continue;
      }
      c.vel.y += g * dt;
      c.pos.addScaledVector(c.vel, dt);
      const floor = this.groundHeight(c.pos.x, c.pos.z) + c.size / 2;
      if (c.pos.y < floor) {
        c.pos.y = floor;
        c.vel.y = Math.abs(c.vel.y) > 0.6 ? -c.vel.y * 0.25 : 0;
        c.vel.x *= 0.35;
        c.vel.z *= 0.35;
        c.spin.multiplyScalar(0.4);
      }
      c.rot.x += c.spin.x * dt;
      c.rot.y += c.spin.y * dt;
      c.rot.z += c.spin.z * dt;
      // Negli ultimi istanti le schegge si rimpiccioliscono fino a sparire.
      const fade = Math.min(1, c.life / 0.8);
      d.position.copy(c.pos);
      d.rotation.copy(c.rot);
      d.scale.setScalar(c.size * fade);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
