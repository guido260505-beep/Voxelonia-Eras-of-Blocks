import type { BuildingType, Stock } from '../sim/types';

export interface BuildingSpec {
  name: string;
  description: string;
  /**
   * Footprint in tiles before rotation: w along x, d along z. These tiles block movement,
   * and the 3D model is scaled to fit inside them, so they must follow the model's proportions.
   */
  footprint: { w: number; d: number };
  cost: Partial<Stock>;
  /** Ticks of work by one builder. */
  buildTicks: number;
  /** Population capacity added. */
  housing: number;
  /** Villagers can drop resources here. */
  isStore: boolean;
  /** Villagers that can be assigned (0 = none). */
  maxWorkers: number;
  /** Work radius in tiles for assigned villagers. */
  workRadius: number;
  /** Can the player place it from the build menu. */
  buildable: boolean;
}

export const BUILDINGS: Record<BuildingType, BuildingSpec> = {
  chief_hut: {
    name: "Chief's Hut",
    description: 'Heart of the village. Houses 5 and stores goods.',
    footprint: { w: 5, d: 5 },
    cost: {},
    buildTicks: 1,
    housing: 5,
    isStore: true,
    maxWorkers: 0,
    workRadius: 0,
    buildable: false,
  },
  hut: {
    name: 'Hut',
    description: 'Houses 3 villagers.',
    footprint: { w: 4, d: 4 },
    cost: { wood: 30 },
    buildTicks: 150,
    housing: 3,
    isStore: false,
    maxWorkers: 0,
    workRadius: 0,
    buildable: true,
  },
  stockpile: {
    name: 'Stockpile',
    description: 'A place to drop goods closer to the work.',
    footprint: { w: 2, d: 2 },
    cost: { wood: 20 },
    buildTicks: 80,
    isStore: true,
    housing: 0,
    maxWorkers: 0,
    workRadius: 0,
    buildable: true,
  },
  gatherers_camp: {
    name: "Gatherers' Camp",
    description: 'Assigned villagers gather around it on their own.',
    footprint: { w: 2, d: 2 },
    cost: { wood: 40, stone: 10 },
    buildTicks: 200,
    housing: 0,
    isStore: false,
    maxWorkers: 4,
    workRadius: 10,
    buildable: true,
  },
};

/** Footprint size after rotation (odd rotations swap w and d). */
export function rotatedFootprint(type: BuildingType, rotation: number): { w: number; d: number } {
  const f = BUILDINGS[type].footprint;
  return rotation % 2 === 0 ? { w: f.w, d: f.d } : { w: f.d, d: f.w };
}
