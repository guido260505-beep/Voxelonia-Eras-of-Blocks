import houseModel from '../assets/buildings/house/model.json';
import type { VoxelModelData } from '../game/voxel/VoxelCharacter';
import type { BuildingType } from '../sim/types';

/**
 * Voxel model for each building type (null = code placeholder).
 * Models come from Flow sheets via tools/png_to_voxels.py; to swap one in, import its
 * model.json and put it here. The renderer scales every model to fit its footprint.
 *
 * TEMPORARY: hut and chief_hut both use the Bronze Age house until the Stone Age
 * round hut (S02) and chief's hut (S04) are converted.
 */
export const BUILDING_MODELS: Record<BuildingType, VoxelModelData | null> = {
  hut: houseModel as unknown as VoxelModelData,
  chief_hut: houseModel as unknown as VoxelModelData,
  stockpile: null,
  gatherers_camp: null,
};

/** How much of the footprint the model may fill (the rest is a walkable margin). */
export const FOOTPRINT_FILL = 0.92;
