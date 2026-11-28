export type EraId = 1 | 2 | 3 | 4;

export type DifficultyId = 'easy' | 'normal' | 'hard';

export type MapSizeId = 'large' | 'epic';

export type BiomeType =
  | 'water'
  | 'sand'
  | 'grass'
  | 'forest'
  | 'rock'
  | 'gold'
  | 'fertile'
  | 'crystal';

export type ResourceKey = 'wood' | 'food' | 'stone' | 'gold' | 'mana';

export interface Resources {
  wood: number;
  food: number;
  stone: number;
  gold: number;
  mana: number;
}

export type ProfessionId =
  | 'builder'
  | 'woodcutter'
  | 'farmer'
  | 'miner'
  | 'scholar'
  | 'mystic';

export type ArtisanRank = 'Apprentice' | 'Artisan' | 'Master';

export interface ProfessionSpec {
  id: ProfessionId;
  name: string;
  shortName: string;
  bonusLabel: string;
  accent: string;
  description: string;
}

export const PROFESSION_SPECS: Record<ProfessionId, ProfessionSpec> = {
  builder: {
    id: 'builder',
    name: 'Builder',
    shortName: 'Bldr.',
    bonusLabel: '+50% construction & upgrades',
    accent: '#D97706',
    description: 'Raises construction sites and defensive walls, and upgrades existing buildings.',
  },
  woodcutter: {
    id: 'woodcutter',
    name: 'Woodcutter',
    shortName: 'Wood.',
    bonusLabel: '+35% Wood',
    accent: '#15803D',
    description: 'Expert at felling forests and sawing timber at the Lumber Camp.',
  },
  farmer: {
    id: 'farmer',
    name: 'Farmer',
    shortName: 'Farm.',
    bonusLabel: '+35% Food',
    accent: '#CA8A04',
    description: 'Tends fertile fields and runs the village Farms.',
  },
  miner: {
    id: 'miner',
    name: 'Miner',
    shortName: 'Min.',
    bonusLabel: '+35% Stone & Gold',
    accent: '#64748B',
    description: 'Extracts stone and gold from rocky deposits and Mines.',
  },
  scholar: {
    id: 'scholar',
    name: 'Scholar',
    shortName: 'Schol.',
    bonusLabel: '+50% Research',
    accent: '#2563EB',
    description: 'Studies scrolls and technical designs inside the Research Academy.',
  },
  mystic: {
    id: 'mystic',
    name: 'Mystic',
    shortName: 'Myst.',
    bonusLabel: '+40% Mana',
    accent: '#9333EA',
    description: 'Channels Arcane Crystals and distills essence at the Shrine.',
  },
};

export type TechId =
  | 'flint_tools'
  | 'timber_framing'
  | 'fortified_palisades'
  | 'stone_masonry'
  | 'bronze_alloys'
  | 'irrigation_works'
  | 'arcane_alchemy'
  | 'siege_drafting'
  | 'artisan_guilds'
  | 'nexus_harmonics';

export interface TechSpec {
  id: TechId;
  name: string;
  era: EraId;
  description: string;
  effectSummary: string;
  researchCost: number;
  requires?: TechId[];
  unlocksEra?: EraId;
}

export const TECH_SPECS: Record<TechId, TechSpec> = {
  flint_tools: {
    id: 'flint_tools',
    name: 'Flint Tools',
    era: 1,
    description: 'Knapped blades and ash handles to improve every manual harvest.',
    effectSummary: '+20% load gathered by villagers',
    researchCost: 35,
  },
  timber_framing: {
    id: 'timber_framing',
    name: 'Timber Joinery',
    era: 1,
    description: 'Seasoned wood joints that make construction sites faster and sturdier.',
    effectSummary: '+30% construction speed at building sites',
    researchCost: 45,
    requires: ['flint_tools'],
  },
  fortified_palisades: {
    id: 'fortified_palisades',
    name: 'Reinforced Palisades',
    era: 1,
    description: 'Crossed beams and shallow ditches along the defensive perimeter.',
    effectSummary: '+40% durability for all Walls',
    researchCost: 50,
    requires: ['flint_tools'],
  },
  stone_masonry: {
    id: 'stone_masonry',
    name: 'Masonry & Metallurgy',
    era: 1,
    description: 'Unlocks the working of dressed stone and bronze.',
    effectSummary: 'Unlocks the advance to the Bronze Age',
    researchCost: 75,
    requires: ['timber_framing'],
    unlocksEra: 2,
  },
  bronze_alloys: {
    id: 'bronze_alloys',
    name: 'Bronze Alloys',
    era: 2,
    description: 'Forged armor and spearheads that strengthen front-line troops.',
    effectSummary: '+20% attack and health for military units',
    researchCost: 90,
    requires: ['stone_masonry'],
  },
  irrigation_works: {
    id: 'irrigation_works',
    name: 'Irrigation Channels',
    era: 2,
    description: 'A network of handcrafted sluices to boost the yield of fields and workshops.',
    effectSummary: '+25% output from buildings with workers',
    researchCost: 95,
    requires: ['stone_masonry'],
  },
  arcane_alchemy: {
    id: 'arcane_alchemy',
    name: 'Alchemy & Gothic Architecture',
    era: 2,
    description: 'A fusion of medieval engineering and arcane crystallography.',
    effectSummary: 'Unlocks the advance to the Medieval Age',
    researchCost: 130,
    requires: ['bronze_alloys', 'irrigation_works'],
    unlocksEra: 3,
  },
  siege_drafting: {
    id: 'siege_drafting',
    name: 'Siege Engineering',
    era: 3,
    description: 'Counterweights and crenellated towers to defend and besiege strongholds.',
    effectSummary: '+30% damage from Towers, Catapults and defenses',
    researchCost: 155,
    requires: ['arcane_alchemy'],
  },
  artisan_guilds: {
    id: 'artisan_guilds',
    name: 'Techno-Artisan Guilds',
    era: 3,
    description: 'Brings together scholars, mystics and smiths to open the age of future progress.',
    effectSummary: 'Unlocks the advance to the Future Age',
    researchCost: 200,
    requires: ['siege_drafting'],
    unlocksEra: 4,
  },
  nexus_harmonics: {
    id: 'nexus_harmonics',
    name: 'Nexus Harmonics',
    era: 4,
    description: 'Energy resonance between Arcane Crystals and futuristic architecture.',
    effectSummary: '-30% spell cooldown and +40% Nexus speed',
    researchCost: 220,
    requires: ['artisan_guilds'],
  },
};

export interface ArchitectureBlueprint {
  projectName: string;
  roofStyle: 'pitched' | 'stepped' | 'domed';
  masonryTint: 'warm_oak' | 'limestone' | 'slate' | 'ivory';
  crestMotif: 'banner' | 'spire' | 'lantern';
  wallStyle: 'palisade' | 'battlement' | 'reinforced';
}

export const DEFAULT_ARCHITECTURE: ArchitectureBlueprint = {
  projectName: 'Oakshire',
  roofStyle: 'pitched',
  masonryTint: 'warm_oak',
  crestMotif: 'banner',
  wallStyle: 'battlement',
};

export type BuildingType =
  | 'town_hall'
  | 'house'
  | 'lumber_camp'
  | 'farm'
  | 'academy'
  | 'wall'
  | 'shrine'
  | 'barracks'
  | 'mine'
  | 'tower'
  | 'market'
  | 'nexus';

export type UnitType =
  | 'villager'
  | 'scout'
  | 'clubman'
  | 'spearman'
  | 'archer'
  | 'mage'
  | 'knight'
  | 'catapult'
  | 'mech'
  | 'drone';

export type SpellType = 'arcane_eye' | 'healing_rain' | 'lightning_storm';

export type AIPersonality = 'aggressive' | 'trader' | 'balanced';

export type DiplomacyStatus = 'war' | 'hostile' | 'neutral' | 'peace' | 'trade';

export interface DiplomacyRelation {
  score: number;
  status: DiplomacyStatus;
  lastActionTime: number;
}

export interface Tile {
  x: number;
  z: number;
  biome: BiomeType;
  elevation: number;
  resourceAmount: number;
  buildingId: string | null;
}

export interface Building {
  id: string;
  type: BuildingType;
  factionId: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  eraVisual: EraId;
  builtAt: number;
  /** 0..100 — player structures begin at 0 (construction site) and require workers on site! */
  constructionProgress: number;
  /** 1..3 — can be refined by workers once built */
  level: 1 | 2 | 3;
  /** true when an upgrade project is active and waiting for builders */
  upgrading: boolean;
  /** 0..100 progress toward next level */
  upgradeProgress: number;
  attackCooldown: number;
  yieldTimer: number;
  rallyX: number;
  rallyZ: number;
  workerIds: string[];
}

export type UnitState =
  | 'idle'
  | 'moving'
  | 'gathering'
  | 'returning'
  | 'working'
  | 'building'
  | 'attacking';

export interface Unit {
  id: string;
  name: string;
  type: UnitType;
  factionId: string;
  profession: ProfessionId;
  xp: number;
  rank: ArtisanRank;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  path: Array<{ x: number; z: number }>;
  hp: number;
  maxHp: number;
  state: UnitState;
  targetUnitId: string | null;
  targetBuildingId: string | null;
  buildSiteId: string | null;
  gatherTile: { x: number; z: number } | null;
  gatherTimer: number;
  carryResource: ResourceKey | null;
  carryAmount: number;
  assignedBuildingId: string | null;
  attackCooldown: number;
  facing: number;
  walkPhase: number;
  orderMarkerTimer: number;
}

export interface Projectile {
  id: string;
  fromX: number;
  fromY: number;
  fromZ: number;
  toX: number;
  toY: number;
  toZ: number;
  progress: number;
  speed: number;
  color: string;
  style: 'arrow' | 'boulder' | 'laser' | 'arcane';
  damage: number;
  targetUnitId: string | null;
  targetBuildingId: string | null;
  factionId: string;
}

export interface ParticleBurst {
  id: string;
  x: number;
  y: number;
  z: number;
  color: string;
  createdAt: number;
  duration: number;
  kind: 'build' | 'hit' | 'gather' | 'era' | 'magic';
}

export interface SpellEffect {
  id: string;
  type: SpellType;
  x: number;
  z: number;
  radius: number;
  createdAt: number;
  duration: number;
}

export interface Faction {
  id: string;
  name: string;
  isPlayer: boolean;
  color: string;
  accentColor: string;
  personality: AIPersonality;
  era: EraId;
  resources: Resources;
  researchPoints: number;
  unlockedTechs: TechId[];
  activeTechId: TechId | null;
  activeTechProgress: number;
  relations: Record<string, DiplomacyRelation>;
  eliminated: boolean;
  aiThinkTimer: number;
  aiRaidTimer: number;
  homeX: number;
  homeZ: number;
}

export interface GameEvent {
  id: string;
  time: number;
  message: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
}

export interface GameStats {
  buildingsBuilt: number;
  wallsBuilt: number;
  techsResearched: number;
  refinementsCompleted: number;
  unitsTrained: number;
  enemiesDefeated: number;
  raidsRepelled: number;
  tilesExplored: number;
  spellsCast: number;
}

export interface TutorialState {
  active: boolean;
  step: number; // 0..4
  cameraMoved: boolean;
  gatherOrdered: boolean;
  buildingCompleted: boolean;
  researchStarted: boolean;
  fogOrWallDone: boolean;
  initialExploredCount: number;
}

export interface GameConfig {
  seed: number;
  difficulty: DifficultyId;
  rivalCount: 2 | 3;
  mapSize: MapSizeId;
  enableTutorial: boolean;
}

export interface GameState {
  config: GameConfig;
  width: number;
  height: number;
  tiles: Tile[];
  fog: number[];
  discoveredFactions: string[];
  architecture: ArchitectureBlueprint;
  architectureVersion: number;
  factions: Faction[];
  buildings: Building[];
  units: Unit[];
  projectiles: Projectile[];
  particles: ParticleBurst[];
  spellEffects: SpellEffect[];
  spellCooldowns: Record<SpellType, number>;
  time: number;
  timeScale: 0 | 0.5 | 1 | 2;
  outcome: 'playing' | 'victory_conquest' | 'victory_nexus' | 'defeat';
  events: GameEvent[];
  stats: GameStats;
  tutorial: TutorialState;
}

export interface EraSpec {
  id: EraId;
  name: string;
  shortName: string;
  description: string;
  cost: Resources | null;
  requiredTech?: TechId;
  badgeColor: string;
  unlocks: string[];
}

export const ERA_SPECS: Record<EraId, EraSpec> = {
  1: {
    id: 1,
    name: 'Stone Age',
    shortName: 'Stone',
    description: 'Slow, handcrafted foundations: trades, manual construction, palisades and early studies.',
    cost: null,
    badgeColor: '#92602A',
    unlocks: ['Artisan Dwelling', 'Lumber Camp', 'Farm', 'Academy', 'Walls', 'Shrine'],
  },
  2: {
    id: 2,
    name: 'Bronze Age',
    shortName: 'Bronze',
    description: 'Requires the Masonry & Metallurgy research. Unlocks Mines, Towers, Spearmen and Mages.',
    cost: { wood: 165, food: 140, stone: 95, gold: 25, mana: 0 },
    requiredTech: 'stone_masonry',
    badgeColor: '#C2781F',
    unlocks: ['Mine', 'Watchtower', 'Spearman', 'Archer', 'Arcane Mage'],
  },
  3: {
    id: 3,
    name: 'Medieval Age',
    shortName: 'Medieval',
    description: 'Requires Alchemy & Gothic Architecture. Crenellated fortifications, Markets, Knights.',
    cost: { wood: 240, food: 220, stone: 210, gold: 145, mana: 55 },
    requiredTech: 'arcane_alchemy',
    badgeColor: '#2B5B9E',
    unlocks: ['Market', 'Knight', 'Catapult', 'Stone Walls'],
  },
  4: {
    id: 4,
    name: 'Future Age',
    shortName: 'Future',
    description: 'Requires Techno-Artisan Guilds. Gleaming architecture, Mechs, Drones and the Victory Nexus.',
    cost: { wood: 310, food: 280, stone: 290, gold: 260, mana: 120 },
    requiredTech: 'artisan_guilds',
    badgeColor: '#1E7A8C',
    unlocks: ['Future Nexus', 'Voxel Mech', 'Assault Drone', 'Energy Bulwarks'],
  },
};

export interface BuildingSpec {
  type: BuildingType;
  name: string;
  description: string;
  minEra: EraId;
  cost: Resources;
  buildWork: number; // Seconds of single-builder work required
  maxHp: number;
  popBonus: number;
  visionRange: number;
  maxWorkers: number;
  preferredProfession?: ProfessionId;
  yieldPerWorker?: Partial<Resources>;
  researchPerScholar?: number;
  allowedBiomes: BiomeType[];
  attackRange?: number;
  attackDamage?: number;
  attackInterval?: number;
  buildable: boolean;
  canUpgrade?: boolean;
}

export const BUILDING_SPECS: Record<BuildingType, BuildingSpec> = {
  town_hall: {
    type: 'town_hall',
    name: 'Town Hall',
    description: 'Heart of the town. Resource depot; trains villagers and scouts.',
    minEra: 1,
    cost: { wood: 0, food: 0, stone: 0, gold: 0, mana: 0 },
    buildWork: 1,
    maxHp: 620,
    popBonus: 6,
    visionRange: 9,
    maxWorkers: 0,
    allowedBiomes: ['grass', 'sand'],
    attackRange: 4.5,
    attackDamage: 14,
    attackInterval: 1.55,
    buildable: false,
    canUpgrade: true,
  },
  house: {
    type: 'house',
    name: 'Artisan Dwelling',
    description: 'Raises the population cap (+5) and welcomes new professionals.',
    minEra: 1,
    cost: { wood: 45, food: 15, stone: 0, gold: 0, mana: 0 },
    buildWork: 9,
    maxHp: 160,
    popBonus: 5,
    visionRange: 5,
    maxWorkers: 0,
    allowedBiomes: ['grass', 'sand'],
    buildable: true,
    canUpgrade: true,
  },
  lumber_camp: {
    type: 'lumber_camp',
    name: 'Lumber Camp',
    description: 'Assign up to 2 Woodcutters to produce Wood (+1.45/s base); also acts as a depot.',
    minEra: 1,
    cost: { wood: 45, food: 15, stone: 0, gold: 0, mana: 0 },
    buildWork: 10,
    maxHp: 170,
    popBonus: 0,
    visionRange: 6,
    maxWorkers: 2,
    preferredProfession: 'woodcutter',
    yieldPerWorker: { wood: 1.45 },
    allowedBiomes: ['grass', 'forest'],
    buildable: true,
    canUpgrade: true,
  },
  farm: {
    type: 'farm',
    name: 'Farm',
    description: 'Assign up to 2 Farmers to grow Food (+1.55/s base, bonus on fertile land).',
    minEra: 1,
    cost: { wood: 50, food: 10, stone: 0, gold: 0, mana: 0 },
    buildWork: 11,
    maxHp: 155,
    popBonus: 0,
    visionRange: 5,
    maxWorkers: 2,
    preferredProfession: 'farmer',
    yieldPerWorker: { food: 1.55 },
    allowedBiomes: ['grass', 'fertile'],
    buildable: true,
    canUpgrade: true,
  },
  academy: {
    type: 'academy',
    name: 'Research Academy',
    description: 'Place of study: assign up to 2 Scholars to research technologies and unlock the Ages.',
    minEra: 1,
    cost: { wood: 65, food: 20, stone: 30, gold: 0, mana: 0 },
    buildWork: 14,
    maxHp: 230,
    popBonus: 1,
    visionRange: 7,
    maxWorkers: 2,
    preferredProfession: 'scholar',
    researchPerScholar: 2.0,
    allowedBiomes: ['grass', 'sand'],
    buildable: true,
    canUpgrade: true,
  },
  wall: {
    type: 'wall',
    name: 'Defensive Walls',
    description: 'Draw continuous segments that link together and block enemies. Built by workers.',
    minEra: 1,
    cost: { wood: 14, food: 0, stone: 8, gold: 0, mana: 0 },
    buildWork: 5.5,
    maxHp: 290,
    popBonus: 0,
    visionRange: 4,
    maxWorkers: 0,
    allowedBiomes: ['grass', 'sand', 'rock'],
    buildable: true,
    canUpgrade: true,
  },
  shrine: {
    type: 'shrine',
    name: 'Arcane Shrine',
    description: 'Assign up to 2 Mystics to distill Mana (+1.2/s base) and train Mages.',
    minEra: 1,
    cost: { wood: 55, food: 15, stone: 35, gold: 0, mana: 0 },
    buildWork: 13,
    maxHp: 210,
    popBonus: 1,
    visionRange: 7,
    maxWorkers: 2,
    preferredProfession: 'mystic',
    yieldPerWorker: { mana: 1.2 },
    allowedBiomes: ['grass', 'crystal', 'rock'],
    buildable: true,
    canUpgrade: true,
  },
  barracks: {
    type: 'barracks',
    name: 'Barracks',
    description: 'Trains warriors, spearmen, archers, knights and artillery.',
    minEra: 1,
    cost: { wood: 75, food: 25, stone: 25, gold: 0, mana: 0 },
    buildWork: 13,
    maxHp: 280,
    popBonus: 2,
    visionRange: 6,
    maxWorkers: 0,
    allowedBiomes: ['grass', 'sand'],
    buildable: true,
    canUpgrade: true,
  },
  mine: {
    type: 'mine',
    name: 'Mine',
    description: 'Assign up to 2 Miners to extract Stone (+1.4/s) and Gold (+1.15/s).',
    minEra: 2,
    cost: { wood: 75, food: 25, stone: 25, gold: 0, mana: 0 },
    buildWork: 14,
    maxHp: 240,
    popBonus: 0,
    visionRange: 6,
    maxWorkers: 2,
    preferredProfession: 'miner',
    yieldPerWorker: { stone: 1.4, gold: 1.15 },
    allowedBiomes: ['rock', 'gold', 'grass'],
    buildable: true,
    canUpgrade: true,
  },
  tower: {
    type: 'tower',
    name: 'Watchtower',
    description: 'Wide vision through the fog and automatic defensive fire.',
    minEra: 2,
    cost: { wood: 55, food: 0, stone: 65, gold: 20, mana: 0 },
    buildWork: 14,
    maxHp: 330,
    popBonus: 0,
    visionRange: 10,
    maxWorkers: 0,
    allowedBiomes: ['grass', 'sand', 'rock'],
    attackRange: 6.2,
    attackDamage: 22,
    attackInterval: 1.35,
    buildable: true,
    canUpgrade: true,
  },
  market: {
    type: 'market',
    name: 'Guild Market',
    description: 'Assign up to 2 villagers to generate Gold (+1.9/s) and strengthen treaties.',
    minEra: 3,
    cost: { wood: 110, food: 45, stone: 70, gold: 35, mana: 0 },
    buildWork: 16,
    maxHp: 250,
    popBonus: 2,
    visionRange: 6,
    maxWorkers: 2,
    yieldPerWorker: { gold: 1.9 },
    allowedBiomes: ['grass', 'sand'],
    buildable: true,
    canUpgrade: true,
  },
  nexus: {
    type: 'nexus',
    name: 'Future Nexus',
    description: 'Great techno-magic work of Age 4: complete it with your Builders to win!',
    minEra: 4,
    cost: { wood: 320, food: 240, stone: 320, gold: 300, mana: 150 },
    buildWork: 36,
    maxHp: 850,
    popBonus: 6,
    visionRange: 12,
    maxWorkers: 0,
    allowedBiomes: ['grass', 'sand'],
    buildable: true,
    canUpgrade: false,
  },
};

export interface UnitSpec {
  type: UnitType;
  name: string;
  description: string;
  minEra: EraId;
  trainedAt: 'town_hall' | 'barracks' | 'shrine';
  cost: Resources;
  maxHp: number;
  damage: number;
  range: number;
  visionRange: number;
  speed: number;
  attackInterval: number;
  portraitUrl: string;
  projectileStyle?: 'arrow' | 'boulder' | 'laser' | 'arcane';
  isGatherer?: boolean;
  healsAllies?: boolean;
}

export const PORTRAITS = {
  villager: '/src/assets/images/portrait_villager_1795645545765.jpg',
  scout: '/src/assets/images/portrait_scout_1795645546859.jpg',
  soldier: '/src/assets/images/portrait_soldier_1795645547273.jpg',
  mage: '/src/assets/images/portrait_mage_1795645547762.jpg',
  blueprint: '/src/assets/images/blueprint_keep_1795645549207.jpg',
} as const;

export const UNIT_SPECS: Record<UnitType, UnitSpec> = {
  villager: {
    type: 'villager',
    name: 'Artisan',
    description: 'Practices trades, raises construction sites, upgrades buildings, gathers resources and studies at the Academy.',
    minEra: 1,
    trainedAt: 'town_hall',
    cost: { wood: 12, food: 40, stone: 0, gold: 0, mana: 0 },
    maxHp: 70,
    damage: 6,
    range: 1.15,
    visionRange: 6,
    speed: 1.65,
    attackInterval: 1.5,
    portraitUrl: PORTRAITS.villager,
    isGatherer: true,
  },
  scout: {
    type: 'scout',
    name: 'Scout',
    description: 'Nimble lantern-bearing scout (vision 10) who reveals the fog across the continent.',
    minEra: 1,
    trainedAt: 'town_hall',
    cost: { wood: 22, food: 40, stone: 0, gold: 0, mana: 0 },
    maxHp: 80,
    damage: 10,
    range: 1.25,
    visionRange: 10,
    speed: 2.45,
    attackInterval: 1.15,
    portraitUrl: PORTRAITS.scout,
  },
  clubman: {
    type: 'clubman',
    name: 'Militiaman',
    description: 'Stone Age defender, cheap and dependable at the village gates.',
    minEra: 1,
    trainedAt: 'barracks',
    cost: { wood: 25, food: 45, stone: 0, gold: 0, mana: 0 },
    maxHp: 105,
    damage: 14,
    range: 1.25,
    visionRange: 6,
    speed: 1.75,
    attackInterval: 1.2,
    portraitUrl: PORTRAITS.soldier,
  },
  spearman: {
    type: 'spearman',
    name: 'Bronze Spearman',
    description: 'Armored guardian with shield and spear, steady behind the walls.',
    minEra: 2,
    trainedAt: 'barracks',
    cost: { wood: 35, food: 55, stone: 20, gold: 12, mana: 0 },
    maxHp: 165,
    damage: 21,
    range: 1.35,
    visionRange: 6,
    speed: 1.7,
    attackInterval: 1.15,
    portraitUrl: PORTRAITS.soldier,
  },
  archer: {
    type: 'archer',
    name: 'Archer',
    description: 'Ranged shooter, effective from the rear lines and along the walls.',
    minEra: 2,
    trainedAt: 'barracks',
    cost: { wood: 55, food: 35, stone: 0, gold: 15, mana: 0 },
    maxHp: 95,
    damage: 19,
    range: 4.6,
    visionRange: 7,
    speed: 1.85,
    attackInterval: 1.25,
    portraitUrl: PORTRAITS.scout,
    projectileStyle: 'arrow',
  },
  mage: {
    type: 'mage',
    name: 'Arcane Mage',
    description: 'Hurls runic bolts and restores the health of nearby allies.',
    minEra: 2,
    trainedAt: 'shrine',
    cost: { wood: 20, food: 45, stone: 0, gold: 25, mana: 40 },
    maxHp: 110,
    damage: 26,
    range: 5.0,
    visionRange: 8,
    speed: 1.75,
    attackInterval: 1.3,
    portraitUrl: PORTRAITS.mage,
    projectileStyle: 'arcane',
    healsAllies: true,
  },
  knight: {
    type: 'knight',
    name: 'Knight',
    description: 'Heavy medieval cavalry in steel armor.',
    minEra: 3,
    trainedAt: 'barracks',
    cost: { wood: 35, food: 80, stone: 25, gold: 50, mana: 0 },
    maxHp: 235,
    damage: 34,
    range: 1.35,
    visionRange: 7,
    speed: 2.35,
    attackInterval: 1.05,
    portraitUrl: PORTRAITS.soldier,
  },
  catapult: {
    type: 'catapult',
    name: 'Catapult',
    description: 'Siege engine built to bring down rival walls and strongholds.',
    minEra: 3,
    trainedAt: 'barracks',
    cost: { wood: 100, food: 30, stone: 70, gold: 55, mana: 0 },
    maxHp: 180,
    damage: 52,
    range: 6.2,
    visionRange: 7,
    speed: 1.2,
    attackInterval: 2.3,
    portraitUrl: PORTRAITS.villager,
    projectileStyle: 'boulder',
  },
  mech: {
    type: 'mech',
    name: 'Voxel Mech',
    description: 'Armored techno-magic biped with twin energy cannons.',
    minEra: 4,
    trainedAt: 'barracks',
    cost: { wood: 45, food: 65, stone: 90, gold: 100, mana: 35 },
    maxHp: 370,
    damage: 54,
    range: 4.8,
    visionRange: 8,
    speed: 1.7,
    attackInterval: 1.05,
    portraitUrl: PORTRAITS.soldier,
    projectileStyle: 'laser',
  },
  drone: {
    type: 'drone',
    name: 'Assault Drone',
    description: 'Fast scout with a wide field of view and laser beams.',
    minEra: 4,
    trainedAt: 'barracks',
    cost: { wood: 35, food: 40, stone: 45, gold: 80, mana: 25 },
    maxHp: 175,
    damage: 36,
    range: 5.0,
    visionRange: 11,
    speed: 2.75,
    attackInterval: 0.85,
    portraitUrl: PORTRAITS.mage,
    projectileStyle: 'laser',
  },
};

export interface SpellSpec {
  type: SpellType;
  name: string;
  description: string;
  manaCost: number;
  cooldown: number;
  radius: number;
  duration: number;
  accent: string;
}

export const SPELL_SPECS: Record<SpellType, SpellSpec> = {
  arcane_eye: {
    type: 'arcane_eye',
    name: 'Arcane Eye',
    description: 'Lifts the fog over a wide region for 22 seconds.',
    manaCost: 25,
    cooldown: 18,
    radius: 10,
    duration: 22,
    accent: '#38BDF8',
  },
  healing_rain: {
    type: 'healing_rain',
    name: 'Healing Rain',
    description: 'Restores +90 HP to all your units in the chosen area.',
    manaCost: 35,
    cooldown: 20,
    radius: 4.5,
    duration: 2.5,
    accent: '#34D399',
  },
  lightning_storm: {
    type: 'lightning_storm',
    name: 'Lightning Storm',
    description: 'Strikes down arcane bolts, dealing 95 damage to enemies in the area.',
    manaCost: 55,
    cooldown: 26,
    radius: 4.0,
    duration: 1.8,
    accent: '#C084FC',
  },
};

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  description: string;
  aiIncomeMult: number;
  aiThinkInterval: number;
  aiRaidInterval: number;
  aiAggressionBias: number;
  aiMaxArmy: number;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Relaxed',
    description: 'Very laid-back pace: slow rivals, plenty of time to build, research and draw walls.',
    aiIncomeMult: 0.62,
    aiThinkInterval: 11.5,
    aiRaidInterval: 190,
    aiAggressionBias: -0.25,
    aiMaxArmy: 6,
  },
  normal: {
    id: 'normal',
    label: 'Balanced',
    description: 'Calm but lively progression: rivals grow their towns, study and stage gradual raids.',
    aiIncomeMult: 0.88,
    aiThinkInterval: 8.5,
    aiRaidInterval: 140,
    aiAggressionBias: 0.0,
    aiMaxArmy: 10,
  },
  hard: {
    id: 'hard',
    label: 'Ambitious',
    description: 'Enterprising rival civilizations that fortify early and test your walls.',
    aiIncomeMult: 1.18,
    aiThinkInterval: 6.0,
    aiRaidInterval: 95,
    aiAggressionBias: 0.22,
    aiMaxArmy: 14,
  },
};

export const RIVAL_TEMPLATES: Array<{
  id: string;
  name: string;
  color: string;
  accentColor: string;
  personality: AIPersonality;
}> = [
  {
    id: 'ai_crimson',
    name: 'Crimson County',
    color: '#B91C1C',
    accentColor: '#FCA5A5',
    personality: 'aggressive',
  },
  {
    id: 'ai_amber',
    name: 'Amber Guild',
    color: '#B45309',
    accentColor: '#FDE68A',
    personality: 'trader',
  },
  {
    id: 'ai_violet',
    name: 'Amethyst Order',
    color: '#6D28D9',
    accentColor: '#DDD6FE',
    personality: 'balanced',
  },
];

export const ARTISAN_NAMES = [
  'Lorenzo',
  'Beatrice',
  'Matteo',
  'Chiara',
  'Giacomo',
  'Elena',
  'Tommaso',
  'Sofia',
  'Niccolò',
  'Vittoria',
  'Filippo',
  'Bianca',
  'Leonardo',
  'Caterina',
  'Pietro',
  'Lucia',
  'Edoardo',
  'Agnese',
];

export const SAVE_STORAGE_KEY = 'voxelonia_save_v3';
