import * as THREE from 'three';
import { rotatedFootprint } from '../content/buildings';
import type { EntityId, GameState } from '../sim/types';
import type { WorldMap } from '../world/types';
import { buildingCenter, heightRange } from './buildings';
import type { UnitViews } from './units';

const RING_COLOR = '#f4e6a0';

/** Rings under selected villagers and an outline around a selected building. */
export class SelectionView {
  private readonly group = new THREE.Group();
  private readonly rings = new Map<EntityId, THREE.Mesh>();
  private readonly ringGeo = new THREE.RingGeometry(0.34, 0.44, 24).rotateX(-Math.PI / 2);
  private readonly ringMat = new THREE.MeshBasicMaterial({
    color: RING_COLOR,
    transparent: true,
    opacity: 0.9,
    depthTest: false,
  });
  private outline: THREE.LineSegments | null = null;
  private outlineKey = '';

  constructor(
    private readonly world: WorldMap,
    parent: THREE.Object3D,
  ) {
    parent.add(this.group);
  }

  update(selection: EntityId[], state: GameState, units: UnitViews): void {
    const wanted = new Set(selection);
    for (const id of wanted) {
      const pos = units.position(id);
      if (!pos) continue;
      let ring = this.rings.get(id);
      if (!ring) {
        ring = new THREE.Mesh(this.ringGeo, this.ringMat);
        ring.renderOrder = 10;
        this.group.add(ring);
        this.rings.set(id, ring);
      }
      ring.position.set(pos.x, pos.y + 0.06, pos.z);
    }
    for (const [id, ring] of this.rings) {
      if (units.position(id) && wanted.has(id)) continue;
      this.group.remove(ring);
      this.rings.delete(id);
    }

    const b = state.buildings.find((x) => wanted.has(x.id));
    if (!b) return this.clearOutline();
    const key = `${b.id}|${b.type}|${b.rotation}`;
    if (key === this.outlineKey) return;
    this.clearOutline();
    const fp = rotatedFootprint(b.type, b.rotation);
    const c = buildingCenter(b);
    const { max } = heightRange(this.world, c.x - fp.w / 2, c.z - fp.d / 2, fp.w, fp.d);
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(fp.w + 0.1, 0.05, fp.d + 0.1));
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: RING_COLOR, depthTest: false }));
    line.position.set(c.x, max + 0.08, c.z);
    line.renderOrder = 10;
    this.group.add(line);
    this.outline = line;
    this.outlineKey = key;
  }

  private clearOutline(): void {
    if (!this.outline) return;
    this.group.remove(this.outline);
    this.outline.geometry.dispose();
    (this.outline.material as THREE.Material).dispose();
    this.outline = null;
    this.outlineKey = '';
  }
}
