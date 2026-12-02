import * as THREE from 'three';
import { buildVoxelGeometry, type VoxelCell } from '../game/voxel/mesher';
import type { VoxelModelData } from '../game/voxel/VoxelCharacter';
import type { EntityId, GameState, ResourceNode } from '../sim/types';
import { hash2 } from '../world/noise';
import type { WorldMap } from '../world/types';
import { NODE_MODELS } from './nodesModels';

/** Geometry of a model, recentred: x/z centred on 0, bottom at y = 0. */
function geometryOf(model: VoxelModelData, cellSize: number): THREE.BufferGeometry {
  const palette = model.palette.map((h) => new THREE.Color(h));
  const cells: VoxelCell[] = [];
  for (const part of Object.values(model.parts)) {
    for (const [x, y, z, c] of part.voxels) cells.push({ x, y, z, color: palette[c] });
  }
  const geo = buildVoxelGeometry(cells, { cellSize });
  geo.computeBoundingBox();
  const b = geo.boundingBox!;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  geo.computeBoundingSphere();
  return geo;
}

interface Variant {
  geometry: THREE.BufferGeometry;
  mesh: THREE.InstancedMesh;
  capacity: number;
  /** instanceId -> node id */
  ids: EntityId[];
}

const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
const dummy = new THREE.Object3D();

/**
 * Views of the resource nodes (trees, rocks, bushes): one InstancedMesh per model variant,
 * with the models taken from NODE_MODELS.
 */
export class NodeViews {
  private readonly group = new THREE.Group();
  private readonly byKind = new Map<string, Variant[]>();
  private signature = '';

  constructor(
    private readonly world: WorldMap,
    parent: THREE.Object3D,
  ) {
    parent.add(this.group);
    for (const [kind, set] of Object.entries(NODE_MODELS)) {
      this.byKind.set(
        kind,
        set.variants.map((model) => {
          const geometry = geometryOf(model, set.cellSize);
          return { geometry, mesh: this.makeMesh(geometry, 16), capacity: 16, ids: [] };
        }),
      );
    }
  }

  private makeMesh(geo: THREE.BufferGeometry, capacity: number): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geo, material, capacity);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.count = 0;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }

  /** Shows exactly the nodes in state.nodes (a removed node disappears). */
  sync(state: GameState): void {
    // Cheap change check: nodes are only added or removed, so count plus an id checksum is enough.
    let sum = 0;
    for (const n of state.nodes) sum = (Math.imul(sum, 31) + n.id) | 0;
    const sig = `${state.nodes.length}:${sum}`;
    if (sig === this.signature) return;
    this.signature = sig;

    const buckets = new Map<Variant, ResourceNode[]>();
    for (const list of this.byKind.values()) for (const v of list) buckets.set(v, []);
    for (const n of state.nodes) {
      const list = this.byKind.get(n.kind);
      if (!list) continue;
      // Deterministic variant from the node id.
      buckets.get(list[Math.floor(hash2(n.id, 17, 5) * list.length) % list.length])!.push(n);
    }

    for (const [v, nodes] of buckets) {
      if (nodes.length > v.capacity) {
        const capacity = Math.max(nodes.length, v.capacity * 2);
        this.group.remove(v.mesh);
        v.mesh.dispose();
        v.mesh = this.makeMesh(v.geometry, capacity);
        v.capacity = capacity;
      }
      v.ids = nodes.map((n) => n.id);
      nodes.forEach((n, k) => {
        const x = n.tile.x + 0.5 + (hash2(n.id, 1, 11) - 0.5) * 0.4;
        const z = n.tile.z + 0.5 + (hash2(n.id, 2, 11) - 0.5) * 0.4;
        const s = 0.9 + hash2(n.id, 3, 11) * 0.25;
        dummy.position.set(x, this.world.heightAt(x, z) - 0.02, z);
        dummy.rotation.set(0, Math.floor(hash2(n.id, 4, 11) * 4) * (Math.PI / 2), 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        v.mesh.setMatrixAt(k, dummy.matrix);
      });
      v.mesh.count = nodes.length;
      v.mesh.instanceMatrix.needsUpdate = true;
      v.mesh.boundingSphere = null; // recomputed on the next raycast
    }
  }

  /** The node under the ray, or null. */
  pick(ray: THREE.Raycaster): EntityId | null {
    const all: Variant[] = [];
    for (const list of this.byKind.values()) all.push(...list.filter((v) => v.mesh.count > 0));
    const hit = ray.intersectObjects(
      all.map((v) => v.mesh),
      false,
    )[0];
    if (!hit || hit.instanceId === undefined) return null;
    return all.find((v) => v.mesh === hit.object)?.ids[hit.instanceId] ?? null;
  }
}
