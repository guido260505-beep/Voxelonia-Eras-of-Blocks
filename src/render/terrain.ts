import * as THREE from 'three';
import type { WorldMap } from '../world/types';

/**
 * TEMPORARY STUB (Task 0): one flat grass plane at the spawn height.
 * Task 2 replaces it with chunked voxel terrain (built with buildVoxelGeometry) and water.
 */
export function createTerrainMesh(world: WorldMap): THREE.Group {
  const group = new THREE.Group();
  const y = world.heightAt(world.spawn.x + 0.5, world.spawn.z + 0.5);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(world.size, world.size),
    new THREE.MeshStandardMaterial({ color: '#7a8c44', roughness: 1 }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(world.size / 2, y, world.size / 2);
  plane.receiveShadow = true;
  group.add(plane);
  return group;
}
