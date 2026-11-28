import type { Stock } from '../sim/types';

/** Villager tuning. Speeds in sub-tile units per tick (SUB = 256 per tile, 10 ticks/s). */
export const VILLAGER = {
  /** About 1.05 tiles per second, as in the lab. */
  speed: 27,
  carryCapacity: 5,
  /** Ticks of work to gather one unit. */
  gatherTicksPerUnit: 8,
  /** Construction progress added per builder per tick. */
  buildPerTick: 1,
  /** Max distance (tiles) to look for another node of the same kind. */
  retargetRadius: 12,
};

export const BIRTH = {
  foodCost: 20,
  intervalTicks: 300,
};

export const START = {
  villagers: 5,
  stock: { wood: 50, stone: 0, food: 50 } satisfies Stock,
};
