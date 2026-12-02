import type { BuildingType, Stock } from '../sim/types';

export type EraId = 'stone' | 'bronze' | 'iron' | 'medieval' | 'industrial' | 'modern';

export interface EraSpec {
  id: EraId;
  name: string;
  /** What it takes to leave this era (null for the last one). */
  toNext: {
    stock: Partial<Stock>;
    population: number;
    buildings: Partial<Record<BuildingType, number>>;
  } | null;
}

export const ERAS: EraSpec[] = [
  {
    id: 'stone',
    name: 'Stone Age',
    toNext: { stock: { food: 200, wood: 200, stone: 100 }, population: 15, buildings: { gatherers_camp: 2 } },
  },
  // Requirements for later eras are defined in their milestones.
  { id: 'bronze', name: 'Bronze Age', toNext: null },
  { id: 'iron', name: 'Iron Age', toNext: null },
  { id: 'medieval', name: 'Medieval Age', toNext: null },
  { id: 'industrial', name: 'Industrial Age', toNext: null },
  { id: 'modern', name: 'Modern Age', toNext: null },
];
