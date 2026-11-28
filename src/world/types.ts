import type { NodeKind, Tile } from '../sim/types';

/** Terrain voxels per tile side: one terrain voxel is 0.25 world units, one tile is 1 world unit. */
export const VOXELS_PER_TILE = 4;
/** Height of one terrain level in world units. */
export const LEVEL_HEIGHT = 0.25;

/**
 * The generated map. It is rebuilt from the seed on load and never saved.
 * World coordinates: tile (x, z) covers [x, x+1) × [z, z+1); y is up.
 */
export interface WorldMap {
  seed: number;
  /** Tiles per side. */
  size: number;
  voxelsPerTile: typeof VOXELS_PER_TILE;
  /** Terrain level per terrain voxel, row-major (index = j * size*4 + i). World height = level * LEVEL_HEIGHT. */
  voxelHeights: Int16Array;
  /** 1 = water tile, row-major (index = z * size + x). */
  water: Uint8Array;
  /** Water surface level in world units. */
  waterLevel: number;
  /** Where the player's village starts (center of a dry, open area). */
  spawn: Tile;
  initialNodes: Array<{ kind: NodeKind; tile: Tile }>;
  /** Walkable surface height in world units at world point (x, z). */
  heightAt(x: number, z: number): number;
  isWater(t: Tile): boolean;
  inBounds(t: Tile): boolean;
}
