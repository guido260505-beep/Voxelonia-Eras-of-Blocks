import * as THREE from 'three';
import { buildVoxelGeometry, type VoxelCell } from '../game/voxel/mesher';
import { smoothNoise } from '../world/noise';
import { LEVEL_HEIGHT, VOXELS_PER_TILE, type WorldMap } from '../world/types';
import { TERRAIN_PALETTE } from './terrainPalette';

const CHUNK_TILES = 32;

/**
 * Chunked voxel terrain (one terrain voxel = 0.25 world units) plus one water plane.
 * Only exposed faces are built: tops, and side faces down to the neighbour's level.
 * The surface of a voxel at level L is at world y = L * LEVEL_HEIGHT.
 */
export function createTerrainMesh(world: WorldMap): THREE.Group {
  const group = new THREE.Group();
  const vSize = world.size * VOXELS_PER_TILE;
  const H = world.voxelHeights;
  const level = (i: number, j: number) => H[Math.min(vSize - 1, Math.max(0, j)) * vSize + Math.min(vSize - 1, Math.max(0, i))];

  const P = Object.fromEntries(
    Object.entries(TERRAIN_PALETTE)
      .filter(([, v]) => typeof v === 'string')
      .map(([k, v]) => [k, new THREE.Color(v as string)]),
  ) as Record<Exclude<keyof typeof TERRAIN_PALETTE, 'waterOpacity'>, THREE.Color>;
  const tmp = new THREE.Color();
  const waterIdx = world.waterLevel / LEVEL_HEIGHT;
  const sandIdx = waterIdx + 2;

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const chunkVoxels = CHUNK_TILES * VOXELS_PER_TILE;
  const chunks = Math.ceil(world.size / CHUNK_TILES);

  for (let cj = 0; cj < chunks; cj++) {
    for (let ci = 0; ci < chunks; ci++) {
      const i0 = ci * chunkVoxels;
      const j0 = cj * chunkVoxels;
      const cells: VoxelCell[] = [];
      for (let j = j0; j < Math.min(vSize, j0 + chunkVoxels); j++) {
        for (let i = i0; i < Math.min(vSize, i0 + chunkVoxels); i++) {
          const top = level(i, j);
          const border = i === 0 || j === 0 || i === vSize - 1 || j === vSize - 1;
          const lowest = border
            ? top - 3
            : Math.min(top, level(i - 1, j), level(i + 1, j), level(i, j - 1), level(i, j + 1)) - 1;
          const v = smoothNoise(i * 0.35, j * 0.35, world.seed + 99);
          for (let y = lowest; y <= top; y++) {
            const depth = top - y;
            if (top < waterIdx) {
              tmp.copy(P.riverbed).lerp(P.sand, Math.max(0, (top - waterIdx + 3) / 3) * 0.6).lerp(P.earthDark, Math.min(1, depth * 0.1));
            } else if (depth === 0) {
              if (top <= sandIdx) tmp.copy(P.sand).lerp(P.earth, v * 0.35);
              else tmp.copy(P.grass).lerp(P.grassLight, v);
            } else if (depth === 1) {
              if (top <= sandIdx) tmp.copy(P.sand).lerp(P.earth, 0.5);
              else tmp.copy(P.stepSide).lerp(P.earth, 0.2 + v * 0.2);
            } else {
              tmp.copy(y % 3 === 0 ? P.earthDark : P.earth).lerp(P.rock, depth > 5 ? 0.5 : 0);
            }
            cells.push({ x: i - i0, y, z: j - j0, color: tmp.clone() });
          }
        }
      }
      const geo = buildVoxelGeometry(cells, { cellSize: LEVEL_HEIGHT, jitter: 0.04 });
      const mesh = new THREE.Mesh(geo, material);
      // The mesher centres cell i at i * size; shift so voxel i spans [i, i+1] * size and its top sits at level * size.
      mesh.position.set(i0 * LEVEL_HEIGHT + LEVEL_HEIGHT / 2, -LEVEL_HEIGHT / 2, j0 * LEVEL_HEIGHT + LEVEL_HEIGHT / 2);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(world.size, world.size),
    new THREE.MeshStandardMaterial({
      color: TERRAIN_PALETTE.water,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: TERRAIN_PALETTE.waterOpacity,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(world.size / 2, world.waterLevel, world.size / 2);
  water.receiveShadow = true;
  group.add(water);
  return group;
}
