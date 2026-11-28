import * as THREE from 'three';
import spearmanModel from '../assets/units/spearman-red/model.json';
import { VoxelCharacter, type CharacterAction, type VoxelModelData } from '../game/voxel/VoxelCharacter';
import { SUB, type Activity, type EntityId, type GameState } from '../sim/types';
import type { WorldMap } from '../world/types';

/** Same voxel size as the lab, so a unit is about 0.9 world units tall. */
const CELL = 0.9 / 56;

const ACTION: Record<Activity, CharacterAction> = {
  idle: 'idle',
  walking: 'walk',
  carrying: 'walk',
  working: 'attack',
};

interface View {
  char: VoxelCharacter;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Draws every villager with the spearman model (spear and shield hidden).
 * Positions are interpolated between the last two ticks.
 */
export class UnitViews {
  readonly group = new THREE.Group();
  private readonly views = new Map<EntityId, View>();
  private readonly prev = new Map<EntityId, { x: number; z: number }>();
  private readonly byChar = new Map<VoxelCharacter, EntityId>();

  constructor(
    private readonly world: WorldMap,
    parent: THREE.Object3D,
  ) {
    parent.add(this.group);
  }

  /** Call right before each sim tick: remembers where everybody was. */
  snapshot(state: GameState): void {
    this.prev.clear();
    for (const v of state.villagers) this.prev.set(v.id, { x: v.pos.x / SUB, z: v.pos.z / SUB });
  }

  update(state: GameState, alpha: number, dt: number): void {
    const alive = new Set<EntityId>();
    const turn = 1 - Math.exp(-12 * dt);
    const settle = 1 - Math.exp(-14 * dt);

    for (const v of state.villagers) {
      alive.add(v.id);
      const cx = v.pos.x / SUB;
      const cz = v.pos.z / SUB;
      const p = this.prev.get(v.id) ?? { x: cx, z: cz };
      const x = p.x + (cx - p.x) * alpha;
      const z = p.z + (cz - p.z) * alpha;

      let view = this.views.get(v.id);
      if (!view) {
        view = this.create(v.id, x, z);
        this.views.set(v.id, view);
      }

      // Facing follows the motion of the last tick, smoothed.
      const dx = cx - p.x;
      const dz = cz - p.z;
      if (dx * dx + dz * dz > 1e-6) {
        const want = Math.atan2(dx, dz); // the model faces +Z
        view.yaw += wrapAngle(want - view.yaw) * turn;
      }

      view.x = x;
      view.z = z;
      // Smooth the height so the stepped terrain does not make units pop.
      view.y += (this.world.heightAt(x, z) - view.y) * settle;
      view.char.root.position.set(x, view.y, z);
      view.char.root.rotation.y = view.yaw;

      const want = ACTION[v.activity];
      // The attack is a timed action that falls back to idle: replay it while the villager works.
      if (view.char.action !== want) view.char.play(want);
      view.char.update(dt);
    }

    for (const [id, view] of this.views) {
      if (alive.has(id)) continue;
      this.group.remove(view.char.root);
      this.byChar.delete(view.char);
      this.views.delete(id);
    }
  }

  private create(id: EntityId, x: number, z: number): View {
    const char = new VoxelCharacter(spearmanModel as unknown as VoxelModelData, { tribeColor: null, cellSize: CELL });
    // Equipment groups are the root children without a name (parts are named): hide spear and shield.
    for (const child of char.root.children) if (child.name === '') child.visible = false;
    char.play('idle');
    this.group.add(char.root);
    this.byChar.set(char, id);
    const y = this.world.heightAt(x, z);
    char.root.position.set(x, y, z);
    return { char, x, y, z, yaw: 0 };
  }

  /** Feet position of a villager in world space, or null. */
  position(id: EntityId): THREE.Vector3 | null {
    const v = this.views.get(id);
    return v ? new THREE.Vector3(v.x, v.y, v.z) : null;
  }

  /** The villager under the ray, or null. */
  pick(ray: THREE.Raycaster): EntityId | null {
    const roots = [...this.views.values()].map((v) => v.char.root);
    for (const hit of ray.intersectObjects(roots, true)) {
      const char = hit.object.userData.character as VoxelCharacter | undefined;
      const id = char ? this.byChar.get(char) : undefined;
      if (id !== undefined) return id;
    }
    return null;
  }
}
