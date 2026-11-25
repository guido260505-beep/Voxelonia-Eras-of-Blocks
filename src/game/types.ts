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

export type ArtisanRank = 'Apprendista' | 'Artigiano' | 'Maestro';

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
    name: 'Costruttore',
    shortName: 'Costr.',
    bonusLabel: '+50% cantieri e perfezionamenti',
    accent: '#D97706',
    description: 'Erige cantieri, mura difensive e perfeziona gli edifici esistenti.',
  },
  woodcutter: {
    id: 'woodcutter',
    name: 'Boscaiolo',
    shortName: 'Bosc.',
    bonusLabel: '+35% Legno',
    accent: '#15803D',
    description: 'Esperto nell’abbattimento foreste e nella segheria del Taglialegna.',
  },
  farmer: {
    id: 'farmer',
    name: 'Contadino',
    shortName: 'Cont.',
    bonusLabel: '+35% Cibo',
    accent: '#CA8A04',
    description: 'Coltiva campi fertili e gestisce le Fattorie del villaggio.',
  },
  miner: {
    id: 'miner',
    name: 'Minatore',
    shortName: 'Min.',
    bonusLabel: '+35% Pietra e Oro',
    accent: '#64748B',
    description: 'Estrae pietra e oro dai giacimenti rocciosi e dalle Miniere.',
  },
  scholar: {
    id: 'scholar',
    name: 'Studioso',
    shortName: 'Stud.',
    bonusLabel: '+50% Ricerca',
    accent: '#2563EB',
    description: 'Studia pergamene e progetti tecnici dentro l’Accademia di Ricerca.',
  },
  mystic: {
    id: 'mystic',
    name: 'Mistico',
    shortName: 'Mist.',
    bonusLabel: '+40% Mana',
    accent: '#9333EA',
    description: 'Canalizza Cristalli Arcani e distilla essenza al Santuario.',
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
    name: 'Utensili in Selce',
    era: 1,
    description: 'Lame scheggiate e manici in frassino per migliorare ogni raccolta manuale.',
    effectSummary: '+20% carico raccolto dagli abitanti',
    researchCost: 35,
  },
  timber_framing: {
    id: 'timber_framing',
    name: 'Carpenteria a Incastro',
    era: 1,
    description: 'Giunti in legno stagionato che rendono i cantieri più rapidi e solidi.',
    effectSummary: '+30% velocità di costruzione nei cantieri',
    researchCost: 45,
    requires: ['flint_tools'],
  },
  fortified_palisades: {
    id: 'fortified_palisades',
    name: 'Palizzate Rinforzate',
    era: 1,
    description: 'Travi incrociate e fossati bassi lungo il perimetro difensivo.',
    effectSummary: '+40% resistenza per tutte le Mura',
    researchCost: 50,
    requires: ['flint_tools'],
  },
  stone_masonry: {
    id: 'stone_masonry',
    name: 'Muratura & Metallurgia',
    era: 1,
    description: 'Sblocca la lavorazione della pietra squadrata e del bronzo.',
    effectSummary: 'Sblocca il passaggio all’Era del Bronzo',
    researchCost: 75,
    requires: ['timber_framing'],
    unlocksEra: 2,
  },
  bronze_alloys: {
    id: 'bronze_alloys',
    name: 'Leghe di Bronzo',
    era: 2,
    description: 'Armature e punte forgiate che potenziano le truppe in prima linea.',
    effectSummary: '+20% attacco e salute alle unità militari',
    researchCost: 90,
    requires: ['stone_masonry'],
  },
  irrigation_works: {
    id: 'irrigation_works',
    name: 'Canali d’Irrigazione',
    era: 2,
    description: 'Rete di chiuse artigianali per raddoppiare la resa dei campi e delle botteghe.',
    effectSummary: '+25% produzione degli edifici con lavoratori',
    researchCost: 95,
    requires: ['stone_masonry'],
  },
  arcane_alchemy: {
    id: 'arcane_alchemy',
    name: 'Alchimia & Architettura Gotica',
    era: 2,
    description: 'Fusione tra ingegneria medievale e cristallografia arcana.',
    effectSummary: 'Sblocca il passaggio all’Era del Medioevo',
    researchCost: 130,
    requires: ['bronze_alloys', 'irrigation_works'],
    unlocksEra: 3,
  },
  siege_drafting: {
    id: 'siege_drafting',
    name: 'Ingegneria d’Assedio',
    era: 3,
    description: 'Contrappesi e torri merlate per proteggere e assediare roccaforti.',
    effectSummary: '+30% danni di Torri, Catapulte e difese',
    researchCost: 155,
    requires: ['arcane_alchemy'],
  },
  artisan_guilds: {
    id: 'artisan_guilds',
    name: 'Gilde Tecno-Artigiane',
    era: 3,
    description: 'Riunisce studiosi, mistici e fabbri per aprire l’era del progresso futuro.',
    effectSummary: 'Sblocca il passaggio all’Era del Futuro',
    researchCost: 200,
    requires: ['siege_drafting'],
    unlocksEra: 4,
  },
  nexus_harmonics: {
    id: 'nexus_harmonics',
    name: 'Armonia del Nexus',
    era: 4,
    description: 'Risonanza energetica tra Cristalli Arcani e architettura futuristica.',
    effectSummary: '-30% ricarica incantesimi e +40% velocità Nexus',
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
  projectName: 'Borgo delle Querce',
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
  /** 0..100 — player structures begin at 0 (Cantiere) and require workers on site! */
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
    name: 'Era della Pietra',
    shortName: 'Pietra',
    description: 'Fondazione lenta e artigianale: mestieri, cantieri manuali, palizzate e primi studi.',
    cost: null,
    badgeColor: '#92602A',
    unlocks: ['Capanna', 'Taglialegna', 'Fattoria', 'Accademia', 'Mura', 'Santuario'],
  },
  2: {
    id: 2,
    name: 'Era del Bronzo',
    shortName: 'Bronzo',
    description: 'Richiede la ricerca Muratura & Metallurgia. Sblocca Miniere, Torri, Lancieri e Maghi.',
    cost: { wood: 165, food: 140, stone: 95, gold: 25, mana: 0 },
    requiredTech: 'stone_masonry',
    badgeColor: '#C2781F',
    unlocks: ['Miniera', 'Torre di Vedetta', 'Lanciere', 'Arciere', 'Mago Arcano'],
  },
  3: {
    id: 3,
    name: 'Era del Medioevo',
    shortName: 'Medioevo',
    description: 'Richiede Alchimia & Architettura Gotica. Fortificazioni merlate, Mercati, Cavalieri.',
    cost: { wood: 240, food: 220, stone: 210, gold: 145, mana: 55 },
    requiredTech: 'arcane_alchemy',
    badgeColor: '#2B5B9E',
    unlocks: ['Mercato', 'Cavaliere', 'Catapulta', 'Mura in Pietra'],
  },
  4: {
    id: 4,
    name: 'Era del Futuro',
    shortName: 'Futuro',
    description: 'Richiede Gilde Tecno-Artigiane. Architettura lucente, Mech, Droni e Nexus della Vittoria.',
    cost: { wood: 310, food: 280, stone: 290, gold: 260, mana: 120 },
    requiredTech: 'artisan_guilds',
    badgeColor: '#1E7A8C',
    unlocks: ['Nexus del Futuro', 'Mech Voxel', 'Drone d’Assalto', 'Bastioni Energetici'],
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
    name: 'Municipio',
    description: 'Cuore del borgo. Deposito risorse, addestramento abitanti ed esploratori.',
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
    name: 'Dimora Artigiana',
    description: 'Aumenta il limite di popolazione (+5) e accoglie nuovi professionisti.',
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
    name: 'Falegnameria',
    description: 'Assegna fino a 2 Boscaioli per produrre Legno (+1.45/s base) e funge da deposito.',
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
    name: 'Fattoria',
    description: 'Assegna fino a 2 Contadini per coltivare Cibo (+1.55/s base, bonus su terra fertile).',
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
    name: 'Accademia di Ricerca',
    description: 'Struttura di studio: assegna fino a 2 Studiosi per ricercare tecnologie e sbloccare le Ere.',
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
    name: 'Mura Difensive',
    description: 'Traccia segmenti continui che si collegano tra loro e bloccano i nemici. Costruite dai lavoratori.',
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
    name: 'Santuario Arcano',
    description: 'Assegna fino a 2 Mistici per distillare Mana (+1.2/s base) e addestrare Maghi.',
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
    name: 'Caserma',
    description: 'Addestra guerrieri, lancieri, arcieri, cavalieri e artiglieria.',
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
    name: 'Miniera',
    description: 'Assegna fino a 2 Minatori per estrarre Pietra (+1.4/s) e Oro (+1.15/s).',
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
    name: 'Torre di Vedetta',
    description: 'Ampia visione nella nebbia e tiro difensivo automatico.',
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
    name: 'Mercato delle Gilde',
    description: 'Assegna fino a 2 abitanti per generare Oro (+1.9/s) e potenziare i trattati.',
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
    name: 'Nexus del Futuro',
    description: 'Grande opera tecno-magica dell’Era 4: completala con i tuoi Costruttori per la Vittoria!',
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
    name: 'Artigiano',
    description: 'Svolge mestieri, erige cantieri, perfeziona edifici, raccoglie risorse e studia in Accademia.',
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
    name: 'Esploratore',
    description: 'Agile ricognitore con lanterna (vista 10) per svelare la nebbia del continente.',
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
    name: 'Miliziano',
    description: 'Difensore dell’Era della Pietra, economico e affidabile alle porte del villaggio.',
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
    name: 'Lanciere Bronzo',
    description: 'Guardiano corazzato con scudo e lancia, saldo dietro le mura.',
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
    name: 'Arciere',
    description: 'Tiratore a distanza efficace dalle retrovie e lungo le mura.',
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
    name: 'Mago Arcano',
    description: 'Scaglia dardi runici e rigenera la salute degli alleati vicini.',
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
    name: 'Cavaliere',
    description: 'Cavalleria pesante medievale con armatura d’acciaio.',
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
    name: 'Catapulta',
    description: 'Macchina d’assedio progettata per abbattere mura e roccaforti rivali.',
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
    name: 'Mech Voxel',
    description: 'Corazzato bipede tecno-magico con doppi cannoni energetici.',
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
    name: 'Drone d’Assalto',
    description: 'Ricognitore veloce con ampio raggio visivo e fasci laser.',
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
    name: 'Occhio Arcano',
    description: 'Dirada la nebbia su un’ampia regione per 22 secondi.',
    manaCost: 25,
    cooldown: 18,
    radius: 10,
    duration: 22,
    accent: '#38BDF8',
  },
  healing_rain: {
    type: 'healing_rain',
    name: 'Pioggia Curativa',
    description: 'Rigenera +90 HP a tutte le tue unità nella zona scelta.',
    manaCost: 35,
    cooldown: 20,
    radius: 4.5,
    duration: 2.5,
    accent: '#34D399',
  },
  lightning_storm: {
    type: 'lightning_storm',
    name: 'Tempesta di Fulmini',
    description: 'Abatte saette arcane infliggendo 95 danni ai nemici nell’area.',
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
    label: 'Contemplativa',
    description: 'Sviluppo molto rilassato: rivali lenti, tempo ampio per costruire, ricercare e disegnare mura.',
    aiIncomeMult: 0.62,
    aiThinkInterval: 11.5,
    aiRaidInterval: 190,
    aiAggressionBias: -0.25,
    aiMaxArmy: 6,
  },
  normal: {
    id: 'normal',
    label: 'Equilibrata',
    description: 'Progressione calma ma viva: i rivali sviluppano borghi, studiano e organizzano incursioni graduali.',
    aiIncomeMult: 0.88,
    aiThinkInterval: 8.5,
    aiRaidInterval: 140,
    aiAggressionBias: 0.0,
    aiMaxArmy: 10,
  },
  hard: {
    id: 'hard',
    label: 'Ambiziosa',
    description: 'Civiltà rivali intraprendenti che fortificano presto e mettono alla prova le tue mura.',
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
    name: 'Contea Cremisi',
    color: '#B91C1C',
    accentColor: '#FCA5A5',
    personality: 'aggressive',
  },
  {
    id: 'ai_amber',
    name: 'Gilda d’Ambra',
    color: '#B45309',
    accentColor: '#FDE68A',
    personality: 'trader',
  },
  {
    id: 'ai_violet',
    name: 'Ordine Ametista',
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
