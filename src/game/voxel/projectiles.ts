import * as THREE from 'three';

interface Flight {
  mesh: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  apex: number;
  duration: number;
  t: number;
  /** Ritorna true se la freccia ha colpito un'unità (allora sparisce). */
  onArrive: () => boolean;
  stuckFor: number; // > 0: piantata nel terreno, conto alla rovescia
  length: number; // lunghezza della freccia, dalla cocca alla punta
}

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Frecce che volano ad arco. Quando mancano il bersaglio restano piantate nel
 * terreno per qualche secondo, come nel frame di battaglia.
 */
export class ArrowSystem {
  private readonly flights: Flight[] = [];
  private readonly pos = new THREE.Vector3();
  private readonly prev = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();

  constructor(private readonly scene: THREE.Scene) {}

  /**
   * @param mesh mesh della freccia con l'origine sulla cocca e la punta verso +Y
   * @param speed velocità orizzontale in unità al secondo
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
      // La traiettoria è quella della punta: la cocca (origine della mesh) sta dietro.
      f.mesh.position.copy(this.pos).addScaledVector(this.dir, -f.length * 0.9);
      if (u >= 1) {
        const hit = f.onArrive();
        if (hit) {
          this.scene.remove(f.mesh);
          this.flights.splice(i, 1);
        } else {
          // Piantata: un po' affondata nel terreno, resta ferma.
          f.mesh.position.addScaledVector(this.dir, f.length * 0.25);
          f.stuckFor = 4 + Math.random() * 2;
        }
      }
    }
  }
}
