import hutChiefModel from '../assets/buildings/hut-chief/model.json';
import hutStoneModel from '../assets/buildings/hut-stone/model.json';
import type { FoundationShape } from '../game/voxel/VoxelBuilding';
import type { VoxelModelData } from '../game/voxel/VoxelCharacter';
import type { BuildingType } from '../sim/types';

/**
 * Voxel model for each building type (null = code placeholder).
 * Models come from Flow sheets via tools/png_to_voxels.py; to swap one in, import its
 * model.json and put it here. The renderer scales every model to fit its footprint.
 *
 * hut = Stone Age round hut (S02), chief_hut = chief's hut with totem and banner (S04).
 * The Bronze Age house model (assets/buildings/house) is not used yet.
 */
export const BUILDING_MODELS: Record<BuildingType, VoxelModelData | null> = {
  hut: hutStoneModel as unknown as VoxelModelData,
  chief_hut: hutChiefModel as unknown as VoxelModelData,
  stockpile: null,
  gatherers_camp: null,
};

/**
 * Foundation under each building model (see VoxelBuilding): the round huts get a base that
 * follows their round bottom layer, in the packed-earth color of the sheet's iso view.
 */
export const BUILDING_FOUNDATION: Partial<Record<BuildingType, { shape: FoundationShape; color?: string }>> = {
  hut: { shape: 'footprint', color: '#7a5c3e' },
  chief_hut: { shape: 'footprint', color: '#7a5c3e' },
};

/** How much of the footprint the model may fill (the rest is a walkable margin). */
export const FOOTPRINT_FILL = 0.92;
