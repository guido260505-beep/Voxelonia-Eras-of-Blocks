import * as THREE from 'three';

interface Flight {
  mesh: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  apex: number;
  duration: number;
  t: number;
  /** Returns true if the arrow hit a unit (then it disappears). */
  onArrive: () => boolean;
  stuckFor: number; // > 0: stuck in the ground, countdown
  length: number; // arrow length, from nock to tip
}

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Arrows flying in an arc. When they miss the target they stay stuck in the
 * ground for a few seconds, as in the battle frame.
 */
export class ArrowSystem {
  private readonly flights: Flight[] = [];
  private readonly pos = new THREE.Vector3();
  private readonly prev = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();

  constructor(private readonly scene: THREE.Scene) {}

  /**
   * @param mesh arrow mesh with the origin at the nock and the tip toward +Y
   * @param speed horizontal speed in units per second
   */
  fire(mesh: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, speed: number, onArrive: () => boolean) {
    const dist = from.distanceTo(to);
    mesh.quaternion.identity();
    const length = new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3()).y;
    this.scene.add(mesh);
    this.flights.push({
      mesh,
      from: from.clone(),
      to: to.clone(),
      apex: Math.min(3, 0.2 + dist * 0.22),
      duration: Math.max(0.25, dist / speed),
      t: 0,
      onArrive,
      stuckFor: 0,
      length,
    });
  }

  private at(f: Flight, u: number, out: THREE.Vector3) {
    out.lerpVectors(f.from, f.to, u);
    out.y += 4 * f.apex * u * (1 - u);
    return out;
  }

  update(dt: number) {
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i];
      if (f.stuckFor > 0) {
        f.stuckFor -= dt;
        if (f.stuckFor <= 0) {
          this.scene.remove(f.mesh);
          this.flights.splice(i, 1);
        }
        continue;
      }
      f.t += dt;
      const u = Math.min(1, f.t / f.duration);
      this.at(f, Math.max(0, u - 0.02), this.prev);
      this.at(f, u, this.pos);
      this.dir.subVectors(this.pos, this.prev);
      if (this.dir.lengthSq() > 1e-8) f.mesh.quaternion.setFromUnitVectors(UP, this.dir.normalize());
      // The trajectory is that of the tip: the nock (mesh origin) trails behind.
      f.mesh.position.copy(this.pos).addScaledVector(this.dir, -f.length * 0.9);
      if (u >= 1) {
        const hit = f.onArrive();
        if (hit) {
          this.scene.remove(f.mesh);
          this.flights.splice(i, 1);
        } else {
          // Stuck: sunk slightly into the ground, stays still.
          f.mesh.position.addScaledVector(this.dir, f.length * 0.25);
          f.stuckFor = 4 + Math.random() * 2;
        }
      }
    }
  }
}
