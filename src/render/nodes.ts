import * as THREE from 'three';
import type { EntityId, GameState, NodeKind } from '../sim/types';
import type { WorldMap } from '../world/types';

const STUB_COLORS: Record<NodeKind, string> = { tree: '#2f5a32', rock: '#8c8a82', bush: '#6b3a4a' };

/**
 * Views of the resource nodes (trees, rocks, bushes).
 * TEMPORARY STUB (Task 0): one box per node. Task 2 replaces it with procedural
 * voxel models drawn with InstancedMesh.
 */
export class NodeViews {
  private readonly group = new THREE.Group();
  private readonly meshes = new Map<EntityId, THREE.Mesh>();

  constructor(
    private readonly world: WorldMap,
    parent: THREE.Object3D,
  ) {
    parent.add(this.group);
  }

  /** Adds views for new nodes and removes those of depleted (removed) nodes. */
  sync(state: GameState): void {
    const alive = new Set<EntityId>();
    for (const n of state.nodes) {
      alive.add(n.id);
      if (this.meshes.has(n.id)) continue;
      const h = n.kind === 'tree' ? 1.4 : 0.4;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, h, 0.6),
        new THREE.MeshStandardMaterial({ color: STUB_COLORS[n.kind] }),
      );
      const x = n.tile.x + 0.5;
      const z = n.tile.z + 0.5;
      mesh.position.set(x, this.world.heightAt(x, z) + h / 2, z);
      mesh.castShadow = true;
      mesh.userData.nodeId = n.id;
      this.group.add(mesh);
      this.meshes.set(n.id, mesh);
    }
    for (const [id, mesh] of this.meshes) {
      if (alive.has(id)) continue;
      this.group.remove(mesh);
      mesh.geometry.dispose();
      this.meshes.delete(id);
    }
  }

  /** The node under the ray, or null. */
  pick(ray: THREE.Raycaster): EntityId | null {
    const hit = ray.intersectObjects([...this.meshes.values()], false)[0];
    return hit ? (hit.object.userData.nodeId as EntityId) : null;
  }
}
