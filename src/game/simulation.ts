import { soundEngine } from './audio';
import { generateProceduralMap, mulberry32 } from './mapGenerator';
import { findNearestWalkable, findPath } from './pathfinding';
import {
  ARTISAN_NAMES,
  ArchitectureBlueprint,
  ArtisanRank,
  BUILDING_SPECS,
  Building,
  BuildingType,
  DEFAULT_ARCHITECTURE,
  DIFFICULTY_CONFIGS,
  DiplomacyStatus,
  ERA_SPECS,
  EraId,
  Faction,
  GameConfig,
  GameEvent,
  GameState,
  ProfessionId,
  Projectile,
  RIVAL_TEMPLATES,
  ResourceKey,
  Resources,
  SAVE_STORAGE_KEY,
  SPELL_SPECS,
  SpellType,
  TECH_SPECS,
  TechId,
  Tile,
  UNIT_SPECS,
  Unit,
  UnitType,
} from './types';

let idCounter = 1;
function uid(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter}_${Math.floor(Math.random() * 10000)}`;
}

let nameCursor = 0;
function nextArtisanName(): string {
  const n = ARTISAN_NAMES[nameCursor % ARTISAN_NAMES.length];
  nameCursor += 1;
  return n;
}

export function getTile(state: GameState, x: number, z: number): Tile | null {
  if (x < 0 || z < 0 || x >= state.width || z >= state.height) return null;
  return state.tiles[z * state.width + x] ?? null;
}

export function getFogAt(state: GameState, x: number, z: number): number {
  const gx = Math.round(x);
  const gz = Math.round(z);
  if (gx < 0 || gz < 0 || gx >= state.width || gz >= state.height) return 0;
  return state.fog[gz * state.width + gx] ?? 0;
}

export function getFaction(state: GameState, factionId: string): Faction | undefined {
  return state.factions.find((f) => f.id === factionId);
}

export function getPlayerFaction(state: GameState): Faction {
  return state.factions.find((f) => f.isPlayer) ?? state.factions[0];
}

export function hasTech(faction: Faction, techId: TechId): boolean {
  return faction.unlockedTechs.includes(techId);
}

export function canResearchTech(faction: Faction, techId: TechId): boolean {
  if (hasTech(faction, techId)) return false;
  const spec = TECH_SPECS[techId];
  if (faction.era < spec.era) return false;
  if (spec.requires) {
    return spec.requires.every((req) => faction.unlockedTechs.includes(req));
  }
  return true;
}

export function canAfford(resources: Resources, cost: Resources): boolean {
  return (
    resources.wood >= cost.wood &&
    resources.food >= cost.food &&
    resources.stone >= cost.stone &&
    resources.gold >= cost.gold &&
    resources.mana >= cost.mana
  );
}

export function spendResources(resources: Resources, cost: Resources): void {
  resources.wood -= cost.wood;
  resources.food -= cost.food;
  resources.stone -= cost.stone;
  resources.gold -= cost.gold;
  resources.mana -= cost.mana;
}

export function getUpgradeCost(building: Building): Resources {
  const base = BUILDING_SPECS[building.type].cost;
  const mult = building.level === 1 ? 0.85 : 1.35;
  return {
    wood: Math.max(25, Math.round(base.wood * mult)),
    food: Math.round(base.food * mult * 0.5),
    stone: Math.max(20, Math.round((base.stone + 18) * mult)),
    gold: building.level >= 2 ? Math.max(20, Math.round((base.gold + 20) * mult)) : Math.round(base.gold * mult),
    mana: Math.round(base.mana * mult),
  };
}

export function getFactionPop(state: GameState, factionId: string): { used: number; cap: number } {
  const used = state.units.filter((u) => u.factionId === factionId).length;
  let cap = 4;
  for (const b of state.buildings) {
    if (b.factionId === factionId && b.constructionProgress >= 100) {
      const bonus = BUILDING_SPECS[b.type].popBonus;
      cap += bonus > 0 ? bonus + (b.level - 1) * (b.type === 'house' ? 2 : 1) : 0;
    }
  }
  return { used, cap };
}

export function getIdleVillagers(state: GameState, factionId: string): Unit[] {
  return state.units.filter(
    (u) =>
      u.factionId === factionId &&
      u.type === 'villager' &&
      u.state === 'idle' &&
      !u.assignedBuildingId &&
      !u.buildSiteId
  );
}

export function getRankMultiplier(rank: ArtisanRank): number {
  if (rank === 'Master') return 1.32;
  if (rank === 'Artisan') return 1.16;
  return 1.0;
}

function awardArtisanXp(state: GameState, u: Unit, amount: number) {
  if (u.type !== 'villager') return;
  u.xp += amount;
  const prev = u.rank;
  if (u.xp >= 120) u.rank = 'Master';
  else if (u.xp >= 45) u.rank = 'Artisan';
  if (u.rank !== prev && u.factionId === 'player') {
    soundEngine.playTutorialStep();
    pushEvent(state, `${u.name} has become ${u.rank} in their trade!`, 'success');
  }
}

export function pushEvent(
  state: GameState,
  message: string,
  severity: GameEvent['severity'] = 'info'
) {
  state.events.unshift({
    id: uid('evt'),
    time: state.time,
    message,
    severity,
  });
  if (state.events.length > 28) {
    state.events.length = 28;
  }
}

export function addParticleBurst(
  state: GameState,
  x: number,
  y: number,
  z: number,
  color: string,
  kind: 'build' | 'hit' | 'gather' | 'era' | 'magic'
) {
  if (state.particles.length > 56) {
    state.particles.shift();
  }
  state.particles.push({
    id: uid('pt'),
    x,
    y,
    z,
    color,
    createdAt: state.time,
    duration: kind === 'era' || kind === 'magic' ? 1.2 : 0.55,
    kind,
  });
}

export function relationScoreToStatus(score: number): DiplomacyStatus {
  if (score <= -45) return 'war';
  if (score <= -15) return 'hostile';
  if (score < 30) return 'neutral';
  if (score < 65) return 'peace';
  return 'trade';
}

export function isAtWar(state: GameState, factionAId: string, factionBId: string): boolean {
  if (factionAId === factionBId) return false;
  const fA = getFaction(state, factionAId);
  const fB = getFaction(state, factionBId);
  if (!fA || !fB) return false;
  const relA = fA.relations[factionBId]?.status;
  const relB = fB.relations[factionAId]?.status;
  return relA === 'war' || relB === 'war';
}

export function setMutualRelation(
  state: GameState,
  factionAId: string,
  factionBId: string,
  deltaOrExact: number,
  mode: 'delta' | 'exact' = 'delta',
  forcedStatus?: DiplomacyStatus
) {
  const fA = getFaction(state, factionAId);
  const fB = getFaction(state, factionBId);
  if (!fA || !fB) return;

  const prevScore = fA.relations[factionBId]?.score ?? 0;
  const nextScore = Math.max(
    -100,
    Math.min(100, mode === 'exact' ? deltaOrExact : prevScore + deltaOrExact)
  );
  const status = forcedStatus ?? relationScoreToStatus(nextScore);

  fA.relations[factionBId] = { score: nextScore, status, lastActionTime: state.time };
  fB.relations[factionAId] = { score: nextScore, status, lastActionTime: state.time };
}

export function createNewGame(config: GameConfig): GameState {
  nameCursor = config.seed % ARTISAN_NAMES.length;
  const totalFactions = 1 + config.rivalCount;
  const world = generateProceduralMap(config.seed, config.mapSize, totalFactions);
  const rng = mulberry32(config.seed + 999);
  const diff = DIFFICULTY_CONFIGS[config.difficulty];

  const factions: Faction[] = [];

  factions.push({
    id: 'player',
    name: 'Your Town',
    isPlayer: true,
    color: '#2B5B9E',
    accentColor: '#93C5FD',
    personality: 'balanced',
    era: 1,
    resources: { wood: 120, food: 95, stone: 55, gold: 25, mana: 30 },
    researchPoints: 0,
    unlockedTechs: [],
    activeTechId: 'flint_tools',
    activeTechProgress: 0,
    relations: {},
    eliminated: false,
    aiThinkTimer: 0,
    aiRaidTimer: 0,
    homeX: world.spawns[0].x,
    homeZ: world.spawns[0].z,
  });

  for (let i = 0; i < config.rivalCount; i++) {
    const tmpl = RIVAL_TEMPLATES[i % RIVAL_TEMPLATES.length];
    const spawn = world.spawns[i + 1];
    factions.push({
      id: tmpl.id,
      name: tmpl.name,
      isPlayer: false,
      color: tmpl.color,
      accentColor: tmpl.accentColor,
      personality: tmpl.personality,
      era: 1,
      resources: {
        wood: Math.round(115 * diff.aiIncomeMult),
        food: Math.round(100 * diff.aiIncomeMult),
        stone: Math.round(50 * diff.aiIncomeMult),
        gold: Math.round(30 * diff.aiIncomeMult),
        mana: Math.round(25 * diff.aiIncomeMult),
      },
      researchPoints: 0,
      unlockedTechs: [],
      activeTechId: 'flint_tools',
      activeTechProgress: 0,
      relations: {},
      eliminated: false,
      aiThinkTimer: 7 + i * 2.5,
      aiRaidTimer: diff.aiRaidInterval * (1.05 + rng() * 0.45),
      homeX: spawn.x,
      homeZ: spawn.z,
    });
  }

  const fog = new Array<number>(world.width * world.height).fill(0);

  const state: GameState = {
    config,
    width: world.width,
    height: world.height,
    tiles: world.tiles,
    fog,
    discoveredFactions: ['player'],
    architecture: { ...DEFAULT_ARCHITECTURE },
    architectureVersion: 1,
    factions,
    buildings: [],
    units: [],
    projectiles: [],
    particles: [],
    spellEffects: [],
    spellCooldowns: {
      arcane_eye: 0,
      healing_rain: 0,
      lightning_storm: 0,
    },
    time: 0,
    timeScale: 1,
    outcome: 'playing',
    events: [],
    stats: {
      buildingsBuilt: 0,
      wallsBuilt: 0,
      techsResearched: 0,
      refinementsCompleted: 0,
      unitsTrained: 0,
      enemiesDefeated: 0,
      raidsRepelled: 0,
      tilesExplored: 0,
      spellsCast: 0,
    },
    tutorial: {
      active: config.enableTutorial,
      step: 0,
      cameraMoved: false,
      gatherOrdered: false,
      buildingCompleted: false,
      researchStarted: false,
      fogOrWallDone: false,
      initialExploredCount: 0,
    },
  };

  for (let i = 0; i < factions.length; i++) {
    for (let j = i + 1; j < factions.length; j++) {
      const a = factions[i];
      const b = factions[j];
      let baseScore = 0;
      if (a.personality === 'aggressive' || b.personality === 'aggressive') {
        baseScore = -16 - Math.round(diff.aiAggressionBias * 26);
      } else if (a.personality === 'trader' || b.personality === 'trader') {
        baseScore = 20 - Math.round(diff.aiAggressionBias * 18);
      } else {
        baseScore = 0 - Math.round(diff.aiAggressionBias * 16);
      }
      setMutualRelation(state, a.id, b.id, baseScore, 'exact');
    }
  }

  factions.forEach((faction) => {
    spawnBuildingInternal(state, 'town_hall', faction.id, faction.homeX, faction.homeZ, 100);

    const v1 = spawnUnitInternal(state, 'villager', faction.id, faction.homeX + 1, faction.homeZ + 1, 'builder');
    const v2 = spawnUnitInternal(state, 'villager', faction.id, faction.homeX - 1, faction.homeZ + 1, 'woodcutter');
    const v3 = spawnUnitInternal(state, 'villager', faction.id, faction.homeX, faction.homeZ - 1, 'farmer');
    spawnUnitInternal(
      state,
      faction.isPlayer ? 'scout' : 'clubman',
      faction.id,
      faction.homeX,
      faction.homeZ + 2,
      'builder'
    );

    if (!faction.isPlayer) {
      [v1, v2, v3].forEach((v, idx) => {
        if (!v) return;
        const pref = idx === 0 ? 'forest' : idx === 1 ? 'fertile' : 'rock';
        const resTile = findNearestResourceTile(state, faction.homeX, faction.homeZ, pref);
        if (resTile) assignUnitGather(state, v, resTile.x, resTile.z);
      });
    }
  });

  recomputeFogOfWar(state);
  state.tutorial.initialExploredCount = state.stats.tilesExplored;

  pushEvent(
    state,
    'Welcome to the Master Builder’s Table! Assign trades to your 3 Artisans, raise construction sites and found the Research Academy.',
    'info'
  );

  return state;
}

export function recomputeFogOfWar(state: GameState): void {
  const { width, height, fog } = state;

  for (let i = 0; i < fog.length; i++) {
    if (fog[i] === 2) fog[i] = 1;
  }

  const revealCircle = (cx: number, cz: number, radius: number) => {
    const rCeil = Math.ceil(radius);
    const rSq = radius * radius;
    const minX = Math.max(0, Math.floor(cx) - rCeil);
    const maxX = Math.min(width - 1, Math.ceil(cx) + rCeil);
    const minZ = Math.max(0, Math.floor(cz) - rCeil);
    const maxZ = Math.min(height - 1, Math.ceil(cz) + rCeil);
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dz = z - cz;
        if (dx * dx + dz * dz <= rSq) {
          const idx = z * width + x;
          if (fog[idx] === 0) {
            state.stats.tilesExplored += 1;
          }
          fog[idx] = 2;
        }
      }
    }
  };

  for (const b of state.buildings) {
    if (b.factionId === 'player') {
      const range =
        b.constructionProgress >= 100
          ? BUILDING_SPECS[b.type].visionRange
          : Math.min(4, BUILDING_SPECS[b.type].visionRange);
      revealCircle(b.x, b.z, range);
    }
  }

  for (const u of state.units) {
    if (u.factionId === 'player') {
      revealCircle(u.x, u.z, UNIT_SPECS[u.type].visionRange);
    }
  }

  for (const fx of state.spellEffects) {
    if (fx.type === 'arcane_eye') {
      revealCircle(fx.x, fx.z, fx.radius);
    }
  }

  for (const b of state.buildings) {
    if (b.factionId !== 'player' && !state.discoveredFactions.includes(b.factionId)) {
      if (getFogAt(state, b.x, b.z) === 2) {
        state.discoveredFactions.push(b.factionId);
        const f = getFaction(state, b.factionId);
        if (f) {
          soundEngine.playDiscover();
          pushEvent(state, `You have discovered a rival civilization: ${f.name}!`, 'warning');
        }
      }
    }
  }
  for (const u of state.units) {
    if (u.factionId !== 'player' && !state.discoveredFactions.includes(u.factionId)) {
      if (getFogAt(state, u.x, u.z) === 2) {
        state.discoveredFactions.push(u.factionId);
        const f = getFaction(state, u.factionId);
        if (f) {
          soundEngine.playDiscover();
          pushEvent(state, `Wanderers from ${f.name} spotted beyond the fog!`, 'warning');
        }
      }
    }
  }

  if (
    state.tutorial.active &&
    !state.tutorial.fogOrWallDone &&
    state.stats.tilesExplored >= state.tutorial.initialExploredCount + 20
  ) {
    state.tutorial.fogOrWallDone = true;
    advanceTutorialProgress(state);
  }
}

export function markTutorialCameraMoved(state: GameState) {
  if (!state.tutorial.active || state.tutorial.cameraMoved) return;
  state.tutorial.cameraMoved = true;
  advanceTutorialProgress(state);
}

export function skipTutorial(state: GameState) {
  state.tutorial.active = false;
  state.tutorial.step = 5;
}

export function advanceTutorialManual(state: GameState) {
  if (!state.tutorial.active) return;
  state.tutorial.step += 1;
  soundEngine.playTutorialStep();
  if (state.tutorial.step >= 5) {
    completeTutorial(state);
  }
}

function advanceTutorialProgress(state: GameState) {
  if (!state.tutorial.active) return;
  const t = state.tutorial;
  const prevStep = t.step;
  if (t.step === 0 && t.cameraMoved) t.step = 1;
  if (t.step === 1 && t.gatherOrdered) t.step = 2;
  if (t.step === 2 && t.buildingCompleted) t.step = 3;
  if (t.step === 3 && t.researchStarted) t.step = 4;
  if (t.step === 4 && t.fogOrWallDone) {
    completeTutorial(state);
    return;
  }
  if (t.step > prevStep) {
    soundEngine.playTutorialStep();
  }
}

function completeTutorial(state: GameState) {
  state.tutorial.active = false;
  state.tutorial.step = 5;
  const player = getPlayerFaction(state);
  player.resources.wood += 45;
  player.resources.food += 35;
  player.resources.stone += 30;
  soundEngine.playEraAdvance();
  pushEvent(
    state,
    'Master Builder’s Apprenticeship complete! Reward: +45 Wood, +35 Food, +30 Stone.',
    'success'
  );
}

function spawnBuildingInternal(
  state: GameState,
  type: BuildingType,
  factionId: string,
  x: number,
  z: number,
  initialProgress = 100
): Building | null {
  const tile = getTile(state, x, z);
  if (!tile) return null;
  const spec = BUILDING_SPECS[type];
  const faction = getFaction(state, factionId);
  const eraVisual: EraId = faction?.era ?? 1;
  const wallTechBonus =
    type === 'wall' && faction && hasTech(faction, 'fortified_palisades') ? 1.4 : 1.0;
  const hpMult = (1 + (eraVisual - 1) * 0.25) * wallTechBonus;
  const maxHp = Math.round(spec.maxHp * hpMult);
  const startHp =
    initialProgress >= 100 ? maxHp : Math.max(25, Math.round(maxHp * (0.2 + 0.8 * (initialProgress / 100))));

  const b: Building = {
    id: uid('bld'),
    type,
    factionId,
    x,
    z,
    hp: startHp,
    maxHp,
    eraVisual,
    builtAt: state.time,
    constructionProgress: initialProgress,
    level: 1,
    upgrading: false,
    upgradeProgress: 0,
    attackCooldown: 0,
    yieldTimer: 0,
    rallyX: x,
    rallyZ: Math.min(state.height - 2, z + 2),
    workerIds: [],
  };

  tile.buildingId = b.id;
  state.buildings.push(b);
  return b;
}

function spawnUnitInternal(
  state: GameState,
  type: UnitType,
  factionId: string,
  nearX: number,
  nearZ: number,
  profession: ProfessionId = 'builder'
): Unit | null {
  const spot = findNearestWalkable(state, Math.round(nearX), Math.round(nearZ), 5);
  if (!spot) return null;
  const spec = UNIT_SPECS[type];
  const faction = getFaction(state, factionId);
  const bronzeBonus =
    !spec.isGatherer && faction && hasTech(faction, 'bronze_alloys') ? 1.2 : 1.0;
  const maxHp = Math.round(spec.maxHp * bronzeBonus);

  const unit: Unit = {
    id: uid('u'),
    name: nextArtisanName(),
    type,
    factionId,
    profession,
    xp: 0,
    rank: 'Apprentice',
    x: spot.x,
    z: spot.z,
    targetX: spot.x,
    targetZ: spot.z,
    path: [],
    hp: maxHp,
    maxHp,
    state: 'idle',
    targetUnitId: null,
    targetBuildingId: null,
    buildSiteId: null,
    gatherTile: null,
    gatherTimer: 0,
    carryResource: null,
    carryAmount: 0,
    assignedBuildingId: null,
    attackCooldown: 0,
    facing: 0,
    walkPhase: Math.random() * Math.PI * 2,
    orderMarkerTimer: 0,
  };
  state.units.push(unit);
  return unit;
}

export function setUnitProfession(
  state: GameState,
  unitId: string,
  profession: ProfessionId
): boolean {
  const u = state.units.find((x) => x.id === unitId && x.factionId === 'player' && x.type === 'villager');
  if (!u) return false;
  u.profession = profession;
  soundEngine.playParchment();
  return true;
}

export function updateArchitectureBlueprint(
  state: GameState,
  patch: Partial<ArchitectureBlueprint>
): void {
  state.architecture = { ...state.architecture, ...patch };
  state.architectureVersion += 1;
  soundEngine.playParchment();
}

export function selectResearchTech(
  state: GameState,
  techId: TechId
): { ok: boolean; reason?: string } {
  const player = getPlayerFaction(state);
  if (hasTech(player, techId)) {
    return { ok: false, reason: 'Technology already researched' };
  }
  if (!canResearchTech(player, techId)) {
    soundEngine.playError();
    return { ok: false, reason: 'Complete the prerequisites first or reach the required Age' };
  }
  const hasAcademy = state.buildings.some(
    (b) => b.factionId === 'player' && b.type === 'academy' && b.constructionProgress >= 100
  );
  player.activeTechId = techId;
  player.activeTechProgress = Math.min(player.activeTechProgress, TECH_SPECS[techId].researchCost - 1);
  soundEngine.playParchment();
  if (!hasAcademy) {
    pushEvent(
      state,
      `Project "${TECH_SPECS[techId].name}" selected: build the Academy and assign a Scholar to start it!`,
      'info'
    );
  } else {
    pushEvent(state, `Research started at the Academy: ${TECH_SPECS[techId].name}.`, 'info');
  }
  return { ok: true };
}

function detachVillagerFromBuilding(state: GameState, unit: Unit) {
  if (unit.assignedBuildingId) {
    const b = state.buildings.find((x) => x.id === unit.assignedBuildingId);
    if (b) {
      b.workerIds = b.workerIds.filter((id) => id !== unit.id);
    }
    unit.assignedBuildingId = null;
  }
  unit.buildSiteId = null;
}

export function assignBuilderToBuilding(
  state: GameState,
  buildingId: string,
  specificVillagerId?: string
): { ok: boolean; reason?: string } {
  const b = state.buildings.find((x) => x.id === buildingId);
  if (!b) return { ok: false, reason: 'Construction site not found' };
  if (b.constructionProgress >= 100 && !b.upgrading) {
    return { ok: false, reason: 'This structure is already complete' };
  }

  let villager: Unit | undefined;
  if (specificVillagerId) {
    villager = state.units.find(
      (u) => u.id === specificVillagerId && u.factionId === b.factionId && u.type === 'villager'
    );
  } else {
    const candidates = state.units
      .filter((u) => u.factionId === b.factionId && u.type === 'villager' && !u.assignedBuildingId)
      .sort((a, c) => {
        const aBuilder = a.profession === 'builder' ? 0 : 1;
        const cBuilder = c.profession === 'builder' ? 0 : 1;
        if (aBuilder !== cBuilder) return aBuilder - cBuilder;
        const aIdle = a.state === 'idle' ? 0 : 1;
        const cIdle = c.state === 'idle' ? 0 : 1;
        if (aIdle !== cIdle) return aIdle - cIdle;
        return Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z);
      });
    villager = candidates[0];
  }

  if (!villager) {
    if (b.factionId === 'player') soundEngine.playError();
    return { ok: false, reason: 'No free Artisan to send to the construction site' };
  }

  detachVillagerFromBuilding(state, villager);
  villager.gatherTile = null;
  villager.targetUnitId = null;
  villager.targetBuildingId = null;
  villager.buildSiteId = b.id;
  villager.state = 'building';
  villager.path = findPath(state, villager.x, villager.z, b.x, b.z);
  villager.orderMarkerTimer = 1.6;

  if (b.factionId === 'player') {
    soundEngine.playOrder();
  }
  return { ok: true };
}

export function startBuildingUpgrade(
  state: GameState,
  buildingId: string
): { ok: boolean; reason?: string } {
  const b = state.buildings.find((x) => x.id === buildingId && x.factionId === 'player');
  if (!b) return { ok: false, reason: 'Structure not found' };
  const spec = BUILDING_SPECS[b.type];
  if (!spec.canUpgrade) return { ok: false, reason: 'This structure cannot be upgraded' };
  if (b.constructionProgress < 100) return { ok: false, reason: 'Finish the base construction first' };
  if (b.upgrading) return { ok: false, reason: 'Upgrade already in progress' };
  if (b.level >= 3) return { ok: false, reason: 'Master level (Lv. 3) already reached' };

  const player = getPlayerFaction(state);
  const cost = getUpgradeCost(b);
  if (!canAfford(player.resources, cost)) {
    soundEngine.playError();
    return { ok: false, reason: 'Not enough resources for the upgrade' };
  }

  spendResources(player.resources, cost);
  b.upgrading = true;
  b.upgradeProgress = 0;
  soundEngine.playBuild();

  // Auto-dispatch a free builder if one is available
  assignBuilderToBuilding(state, b.id);
  pushEvent(
    state,
    `Upgrade of ${spec.name} (Lv. ${b.level + 1}) opened! Send a Builder to the construction site.`,
    'info'
  );
  return { ok: true };
}

export function assignVillagerToBuilding(
  state: GameState,
  buildingId: string,
  specificVillagerId?: string
): { ok: boolean; reason?: string } {
  const b = state.buildings.find((x) => x.id === buildingId);
  if (!b) return { ok: false, reason: 'Building not found' };
  if (b.constructionProgress < 100) {
    return assignBuilderToBuilding(state, buildingId, specificVillagerId);
  }
  const spec = BUILDING_SPECS[b.type];
  if (spec.maxWorkers <= 0) return { ok: false, reason: 'This building does not need fixed workers' };
  if (b.workerIds.length >= spec.maxWorkers) {
    return { ok: false, reason: 'All work slots are full' };
  }

  let villager: Unit | undefined;
  if (specificVillagerId) {
    villager = state.units.find(
      (u) => u.id === specificVillagerId && u.factionId === b.factionId && u.type === 'villager'
    );
  } else {
    const candidates = state.units
      .filter((u) => u.factionId === b.factionId && u.type === 'villager' && !u.assignedBuildingId)
      .sort((a, c) => {
        const aMatch = spec.preferredProfession && a.profession === spec.preferredProfession ? 0 : 1;
        const cMatch = spec.preferredProfession && c.profession === spec.preferredProfession ? 0 : 1;
        if (aMatch !== cMatch) return aMatch - cMatch;
        const aIdle = a.state === 'idle' ? 0 : 1;
        const cIdle = c.state === 'idle' ? 0 : 1;
        if (aIdle !== cIdle) return aIdle - cIdle;
        return Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z);
      });
    villager = candidates[0];
  }

  if (!villager) {
    if (b.factionId === 'player') soundEngine.playError();
    return { ok: false, reason: 'No free Artisan (train more at the Town Hall)' };
  }

  detachVillagerFromBuilding(state, villager);
  b.workerIds.push(villager.id);
  villager.assignedBuildingId = b.id;
  villager.gatherTile = null;
  villager.targetUnitId = null;
  villager.targetBuildingId = null;
  villager.state = 'working';
  villager.path = findPath(state, villager.x, villager.z, b.x, b.z);

  if (b.factionId === 'player') {
    soundEngine.playOrder();
    if (state.tutorial.active && !state.tutorial.gatherOrdered) {
      state.tutorial.gatherOrdered = true;
      advanceTutorialProgress(state);
    }
    if (b.type === 'academy' && state.tutorial.active && !state.tutorial.researchStarted) {
      state.tutorial.researchStarted = true;
      advanceTutorialProgress(state);
    }
  }
  return { ok: true };
}

export function unassignVillagerFromBuilding(state: GameState, buildingId: string): boolean {
  const b = state.buildings.find((x) => x.id === buildingId);
  if (!b || b.workerIds.length === 0) return false;
  const vid = b.workerIds.pop()!;
  const v = state.units.find((u) => u.id === vid);
  if (v) {
    v.assignedBuildingId = null;
    v.state = 'idle';
  }
  if (b.factionId === 'player') soundEngine.playClick();
  return true;
}

export function canPlaceBuilding(
  state: GameState,
  factionId: string,
  type: BuildingType,
  x: number,
  z: number
): { ok: boolean; reason?: string } {
  const faction = getFaction(state, factionId);
  const spec = BUILDING_SPECS[type];
  if (!faction || !spec.buildable) return { ok: false, reason: 'Structure cannot be built' };
  if (faction.era < spec.minEra) return { ok: false, reason: `Requires Age ${spec.minEra}` };
  if (!canAfford(faction.resources, spec.cost)) return { ok: false, reason: 'Not enough resources' };

  const tile = getTile(state, x, z);
  if (!tile) return { ok: false, reason: 'Outside the map' };
  if (faction.isPlayer && getFogAt(state, x, z) === 0) {
    return { ok: false, reason: 'Explore this area in the fog first' };
  }
  if (tile.buildingId) return { ok: false, reason: 'Tile already occupied' };
  if (!spec.allowedBiomes.includes(tile.biome)) {
    return { ok: false, reason: 'Terrain not suitable for this structure' };
  }

  const ownBuildings = state.buildings.filter((b) => b.factionId === factionId);
  const maxDist = type === 'wall' ? 14.5 : 11.5;
  const nearOwn = ownBuildings.some((b) => Math.hypot(b.x - x, b.z - z) <= maxDist);
  if (!nearOwn) {
    return { ok: false, reason: 'Too far from your town' };
  }

  return { ok: true };
}

export function placeBuilding(
  state: GameState,
  factionId: string,
  type: BuildingType,
  x: number,
  z: number
): { ok: boolean; building?: Building; reason?: string } {
  const check = canPlaceBuilding(state, factionId, type, x, z);
  if (!check.ok) {
    if (factionId === 'player' && type !== 'wall') soundEngine.playError();
    return check;
  }

  const faction = getFaction(state, factionId)!;
  const spec = BUILDING_SPECS[type];
  spendResources(faction.resources, spec.cost);

  // Player buildings ALWAYS start as a 0% construction site built by workers!
  const initialProgress = faction.isPlayer ? 0 : 100;
  const b = spawnBuildingInternal(state, type, factionId, x, z, initialProgress);
  if (!b) return { ok: false, reason: 'Cannot place here' };

  const tile = getTile(state, x, z);
  addParticleBurst(state, x, (tile?.elevation ?? 1) * 0.48 + 0.55, z, '#D9A54A', 'build');

  if (faction.isPlayer) {
    soundEngine.playBuild();
    recomputeFogOfWar(state);

    // Auto-dispatch the best free builder if one is idle
    const freeBuilder = state.units
      .filter(
        (u) =>
          u.factionId === 'player' &&
          u.type === 'villager' &&
          u.state === 'idle' &&
          !u.assignedBuildingId &&
          !u.buildSiteId
      )
      .sort((a, c) => {
        const ab = a.profession === 'builder' ? 0 : 1;
        const cb = c.profession === 'builder' ? 0 : 1;
        if (ab !== cb) return ab - cb;
        return Math.hypot(a.x - x, a.z - z) - Math.hypot(c.x - x, c.z - z);
      })[0];

    if (freeBuilder) {
      assignBuilderToBuilding(state, b.id, freeBuilder.id);
    } else if (type !== 'wall') {
      pushEvent(
        state,
        `Construction site for ${spec.name} opened! Send an Artisan (right-click the site) to build it.`,
        'info'
      );
    }

    if (type === 'wall' && state.tutorial.active && !state.tutorial.fogOrWallDone) {
      state.tutorial.fogOrWallDone = true;
      advanceTutorialProgress(state);
    }
  } else {
    state.stats.buildingsBuilt += 0;
    if (spec.maxWorkers > 0) {
      assignVillagerToBuilding(state, b.id);
    }
  }

  return { ok: true, building: b };
}

export function demolishBuilding(state: GameState, factionId: string, buildingId: string): boolean {
  const idx = state.buildings.findIndex((b) => b.id === buildingId && b.factionId === factionId);
  if (idx === -1) return false;
  const b = state.buildings[idx];
  if (b.type === 'town_hall') return false;

  for (const vid of b.workerIds) {
    const v = state.units.find((u) => u.id === vid);
    if (v) {
      v.assignedBuildingId = null;
      v.state = 'idle';
    }
  }
  for (const u of state.units) {
    if (u.buildSiteId === b.id) {
      u.buildSiteId = null;
      u.state = 'idle';
    }
  }

  const tile = getTile(state, b.x, b.z);
  if (tile) tile.buildingId = null;

  const faction = getFaction(state, factionId);
  const cost = BUILDING_SPECS[b.type].cost;
  if (faction) {
    faction.resources.wood += Math.round(cost.wood * 0.5);
    faction.resources.stone += Math.round(cost.stone * 0.5);
    faction.resources.gold += Math.round(cost.gold * 0.5);
  }
  state.buildings.splice(idx, 1);
  addParticleBurst(state, b.x, 0.8, b.z, '#94A3B8', 'build');
  if (factionId === 'player') {
    soundEngine.playClick();
    recomputeFogOfWar(state);
  }
  return true;
}

export function trainUnit(
  state: GameState,
  factionId: string,
  unitType: UnitType,
  fromBuildingId?: string
): { ok: boolean; unit?: Unit; reason?: string } {
  const faction = getFaction(state, factionId);
  const spec = UNIT_SPECS[unitType];
  if (!faction) return { ok: false, reason: 'Invalid faction' };
  if (faction.era < spec.minEra) return { ok: false, reason: `Requires Age ${spec.minEra}` };

  const pop = getFactionPop(state, factionId);
  if (pop.used >= pop.cap) {
    if (faction.isPlayer) soundEngine.playError();
    return { ok: false, reason: 'Population cap reached (build Artisan Dwellings)' };
  }

  if (!canAfford(faction.resources, spec.cost)) {
    if (faction.isPlayer) soundEngine.playError();
    return { ok: false, reason: 'Not enough resources' };
  }

  let trainer = fromBuildingId
    ? state.buildings.find(
        (b) => b.id === fromBuildingId && b.factionId === factionId && b.constructionProgress >= 100
      )
    : undefined;
  if (!trainer || trainer.type !== spec.trainedAt) {
    trainer = state.buildings.find(
      (b) => b.factionId === factionId && b.type === spec.trainedAt && b.constructionProgress >= 100
    );
  }
  if (!trainer) {
    if (faction.isPlayer) soundEngine.playError();
    const needed =
      spec.trainedAt === 'barracks'
        ? 'Complete a Barracks with your Builders first'
        : spec.trainedAt === 'shrine'
          ? 'Complete an Arcane Shrine with your Builders first'
          : 'Town Hall not found';
    return { ok: false, reason: needed };
  }

  spendResources(faction.resources, spec.cost);
  const unit = spawnUnitInternal(state, unitType, factionId, trainer.rallyX, trainer.rallyZ, 'builder');
  if (!unit) return { ok: false, reason: 'No free space around the building' };

  addParticleBurst(state, unit.x, 0.9, unit.z, faction.accentColor, 'build');

  if (faction.isPlayer) {
    state.stats.unitsTrained += 1;
    soundEngine.playTrain();
    recomputeFogOfWar(state);
  }

  return { ok: true, unit };
}

export function castSpell(
  state: GameState,
  spellType: SpellType,
  x: number,
  z: number
): { ok: boolean; reason?: string } {
  const player = getPlayerFaction(state);
  const spec = SPELL_SPECS[spellType];
  if (state.spellCooldowns[spellType] > 0) {
    soundEngine.playError();
    return {
      ok: false,
      reason: `Spell on cooldown (${Math.ceil(state.spellCooldowns[spellType])}s)`,
    };
  }
  if (player.resources.mana < spec.manaCost) {
    soundEngine.playError();
    return { ok: false, reason: `You need ${spec.manaCost} Mana` };
  }

  player.resources.mana -= spec.manaCost;
  const cdMult = hasTech(player, 'nexus_harmonics') ? 0.7 : 1.0;
  state.spellCooldowns[spellType] = spec.cooldown * cdMult;
  state.stats.spellsCast += 1;

  state.spellEffects.push({
    id: uid('spl'),
    type: spellType,
    x,
    z,
    radius: spec.radius,
    createdAt: state.time,
    duration: spec.duration,
  });

  soundEngine.playSpell(spellType);
  addParticleBurst(state, x, 1.4, z, spec.accent, 'magic');

  if (spellType === 'arcane_eye') {
    recomputeFogOfWar(state);
    pushEvent(state, 'Arcane Eye summoned! The fog lifts over the area.', 'info');
  } else if (spellType === 'healing_rain') {
    let healed = 0;
    for (const u of state.units) {
      if (u.factionId === 'player' && Math.hypot(u.x - x, u.z - z) <= spec.radius) {
        u.hp = Math.min(u.maxHp, u.hp + 90);
        healed += 1;
      }
    }
    pushEvent(
      state,
      healed > 0
        ? `Healing Rain cast: ${healed} units restored!`
        : 'Healing Rain cast over the area!',
      'success'
    );
  } else if (spellType === 'lightning_storm') {
    let hitCount = 0;
    const struckFactions = new Set<string>();
    for (let i = state.units.length - 1; i >= 0; i--) {
      const u = state.units[i];
      if (u.factionId !== 'player' && Math.hypot(u.x - x, u.z - z) <= spec.radius) {
        struckFactions.add(u.factionId);
        applyDamage(state, 'player', 95, u.id, null, u.x, u.z);
        hitCount += 1;
      }
    }
    for (let i = state.buildings.length - 1; i >= 0; i--) {
      const b = state.buildings[i];
      if (b.factionId !== 'player' && Math.hypot(b.x - x, b.z - z) <= spec.radius) {
        struckFactions.add(b.factionId);
        applyDamage(state, 'player', 110, null, b.id, b.x, b.z);
        hitCount += 1;
      }
    }
    struckFactions.forEach((fid) => {
      if (!isAtWar(state, 'player', fid)) declareWar(state, 'player', fid);
    });
    pushEvent(
      state,
      hitCount > 0
        ? `Lightning Storm! ${hitCount} enemy targets struck!`
        : 'Lightning Storm struck the ground!',
      'warning'
    );
  }

  return { ok: true };
}

export function advanceEra(state: GameState, factionId: string): { ok: boolean; reason?: string } {
  const faction = getFaction(state, factionId);
  if (!faction) return { ok: false, reason: 'Faction not found' };
  if (faction.era >= 4) return { ok: false, reason: 'Maximum Age already reached' };

  const nextEra = (faction.era + 1) as EraId;
  const spec = ERA_SPECS[nextEra];
  if (faction.isPlayer && spec.requiredTech && !hasTech(faction, spec.requiredTech)) {
    soundEngine.playError();
    return {
      ok: false,
      reason: `Research "${TECH_SPECS[spec.requiredTech].name}" at the Academy first`,
    };
  }
  if (!spec.cost || !canAfford(faction.resources, spec.cost)) {
    if (faction.isPlayer) soundEngine.playError();
    return { ok: false, reason: 'Not enough resources to advance to the next Age' };
  }

  spendResources(faction.resources, spec.cost);
  faction.era = nextEra;

  for (const b of state.buildings) {
    if (b.factionId === factionId) {
      b.eraVisual = nextEra;
      const baseHp = BUILDING_SPECS[b.type].maxHp;
      const levelMult = 1 + (b.level - 1) * 0.25;
      const newMax = Math.round(baseHp * (1 + (nextEra - 1) * 0.25) * levelMult);
      const gain = Math.max(0, newMax - b.maxHp);
      b.maxHp = newMax;
      b.hp = Math.min(b.maxHp, b.hp + gain);
    }
  }

  addParticleBurst(state, faction.homeX, 1.8, faction.homeZ, '#F59E0B', 'era');

  if (faction.isPlayer) {
    soundEngine.playEraAdvance();
    pushEvent(state, `You have advanced to the ${spec.name}! New research, walls and structures unlocked.`, 'success');
  } else if (state.discoveredFactions.includes(faction.id)) {
    pushEvent(state, `${faction.name} has advanced to the ${spec.name}!`, 'warning');
  }

  return { ok: true };
}

export function issueMoveOrder(state: GameState, unitIds: string[], goalX: number, goalZ: number) {
  const units = state.units.filter((u) => unitIds.includes(u.id));
  if (units.length === 0) return;

  units.forEach((u, idx) => {
    detachVillagerFromBuilding(state, u);
    const ring = idx === 0 ? 0 : 1 + Math.floor((idx - 1) / 6);
    const angle = (idx * 2.399) % (Math.PI * 2);
    const ox = Math.max(1, Math.min(state.width - 2, Math.round(goalX + Math.cos(angle) * ring)));
    const oz = Math.max(1, Math.min(state.height - 2, Math.round(goalZ + Math.sin(angle) * ring)));
    u.targetUnitId = null;
    u.targetBuildingId = null;
    u.gatherTile = null;
    u.state = 'moving';
    u.targetX = ox;
    u.targetZ = oz;
    u.path = findPath(state, u.x, u.z, ox, oz);
    u.orderMarkerTimer = 2.0;
  });

  if (units[0].factionId === 'player') {
    soundEngine.playOrder();
  }
}

export function assignUnitGather(state: GameState, unit: Unit, tileX: number, tileZ: number) {
  const tile = getTile(state, tileX, tileZ);
  if (!tile) return;
  if (
    tile.biome !== 'forest' &&
    tile.biome !== 'fertile' &&
    tile.biome !== 'rock' &&
    tile.biome !== 'gold' &&
    tile.biome !== 'crystal'
  ) {
    return;
  }
  detachVillagerFromBuilding(state, unit);
  unit.targetUnitId = null;
  unit.targetBuildingId = null;
  unit.gatherTile = { x: tileX, z: tileZ };
  unit.state = 'gathering';
  unit.path = findPath(state, unit.x, unit.z, tileX, tileZ);
  unit.orderMarkerTimer = 1.6;
}

export function issueGatherOrder(state: GameState, unitIds: string[], tileX: number, tileZ: number) {
  const gatherers = state.units.filter(
    (u) => unitIds.includes(u.id) && UNIT_SPECS[u.type].isGatherer
  );
  if (gatherers.length === 0) {
    issueMoveOrder(state, unitIds, tileX, tileZ);
    return;
  }
  gatherers.forEach((u) => assignUnitGather(state, u, tileX, tileZ));
  if (gatherers[0].factionId === 'player') {
    soundEngine.playOrder();
    if (state.tutorial.active && !state.tutorial.gatherOrdered) {
      state.tutorial.gatherOrdered = true;
      advanceTutorialProgress(state);
    }
  }
}

export function issueAttackOrder(
  state: GameState,
  unitIds: string[],
  targetUnitId: string | null,
  targetBuildingId: string | null
) {
  const units = state.units.filter((u) => unitIds.includes(u.id));
  if (units.length === 0) return;

  const targetFactionId = targetUnitId
    ? state.units.find((u) => u.id === targetUnitId)?.factionId
    : state.buildings.find((b) => b.id === targetBuildingId)?.factionId;

  if (targetFactionId && targetFactionId !== units[0].factionId) {
    if (!isAtWar(state, units[0].factionId, targetFactionId)) {
      declareWar(state, units[0].factionId, targetFactionId);
    }
  }

  units.forEach((u) => {
    detachVillagerFromBuilding(state, u);
    u.gatherTile = null;
    u.targetUnitId = targetUnitId;
    u.targetBuildingId = targetBuildingId;
    u.state = 'attacking';
    u.orderMarkerTimer = 2.0;
    const targetPos = getTargetPosition(state, targetUnitId, targetBuildingId);
    if (targetPos) {
      u.path = findPath(state, u.x, u.z, targetPos.x, targetPos.z);
    }
  });

  if (units[0].factionId === 'player') {
    soundEngine.playOrder();
  }
}

export function sendDiplomaticGift(
  state: GameState,
  targetFactionId: string
): { ok: boolean; reason?: string } {
  const player = getPlayerFaction(state);
  const target = getFaction(state, targetFactionId);
  if (!target || target.eliminated) return { ok: false, reason: 'Civilization not available' };
  const giftCost: Resources = { wood: 0, food: 0, stone: 0, gold: 40, mana: 0 };
  if (!canAfford(player.resources, giftCost)) {
    soundEngine.playError();
    return { ok: false, reason: 'You need 40 Gold to send a gift' };
  }

  spendResources(player.resources, giftCost);
  target.resources.gold += 40;
  const bonus = target.personality === 'trader' ? 28 : target.personality === 'balanced' ? 22 : 16;
  setMutualRelation(state, player.id, target.id, bonus, 'delta');
  soundEngine.playDiplomacy();
  pushEvent(state, `You sent a gift of gold to ${target.name} (+${bonus} relations).`, 'info');
  return { ok: true };
}

export function proposePeaceOrTrade(
  state: GameState,
  targetFactionId: string
): { ok: boolean; message: string } {
  const player = getPlayerFaction(state);
  const target = getFaction(state, targetFactionId);
  if (!target || target.eliminated) return { ok: false, message: 'Civilization not available' };

  const rel = player.relations[target.id];
  const score = rel?.score ?? 0;

  if (rel?.status === 'war') {
    const peaceFee: Resources = { wood: 0, food: 0, stone: 0, gold: 60, mana: 0 };
    if (score < -75 && !canAfford(player.resources, peaceFee)) {
      soundEngine.playError();
      return { ok: false, message: `${target.name} refuses: a truce costs 60 Gold.` };
    }
    if (canAfford(player.resources, peaceFee)) {
      spendResources(player.resources, peaceFee);
      target.resources.gold += 60;
    }
    setMutualRelation(state, player.id, target.id, 15, 'exact', 'neutral');
    state.units.forEach((u) => {
      if (u.factionId === target.id && u.state === 'attacking') {
        u.state = 'moving';
        u.targetUnitId = null;
        u.targetBuildingId = null;
        u.path = findPath(state, u.x, u.z, target.homeX, target.homeZ);
      }
    });
    soundEngine.playDiplomacy();
    pushEvent(state, `You signed a peace treaty with ${target.name}!`, 'success');
    return { ok: true, message: 'Peace signed!' };
  }

  if (score >= 25) {
    setMutualRelation(state, player.id, target.id, Math.max(score + 20, 72), 'exact', 'trade');
    soundEngine.playDiplomacy();
    pushEvent(state, `Trade treaty active with ${target.name} (+1.4 Gold/s)!`, 'success');
    return { ok: true, message: 'Trade agreement signed!' };
  }

  soundEngine.playError();
  return {
    ok: false,
    message: `${target.name} wants better relations (+25) before a trade treaty.`,
  };
}

export function declareWar(state: GameState, attackerId: string, defenderId: string) {
  const attacker = getFaction(state, attackerId);
  const defender = getFaction(state, defenderId);
  if (!attacker || !defender || attacker.eliminated || defender.eliminated) return;
  if (isAtWar(state, attackerId, defenderId)) return;

  if (!state.discoveredFactions.includes(attackerId)) state.discoveredFactions.push(attackerId);
  if (!state.discoveredFactions.includes(defenderId)) state.discoveredFactions.push(defenderId);

  setMutualRelation(state, attackerId, defenderId, -75, 'exact', 'war');
  if (attacker.isPlayer || defender.isPlayer) {
    soundEngine.playWarHorn();
    const msg = attacker.isPlayer
      ? `You declared war on ${defender.name}!`
      : `${attacker.name} has declared war on you! Reinforce your walls!`;
    pushEvent(state, msg, 'danger');
  }
}

function getTargetPosition(
  state: GameState,
  unitId: string | null,
  buildingId: string | null
): { x: number; z: number } | null {
  if (unitId) {
    const u = state.units.find((x) => x.id === unitId);
    if (u) return { x: u.x, z: u.z };
  }
  if (buildingId) {
    const b = state.buildings.find((x) => x.id === buildingId);
    if (b) return { x: b.x, z: b.z };
  }
  return null;
}

function findNearestDropoff(state: GameState, factionId: string, x: number, z: number): Building | null {
  let best: Building | null = null;
  let bestD = Infinity;
  for (const b of state.buildings) {
    if (b.factionId !== factionId || b.constructionProgress < 100) continue;
    if (!['town_hall', 'lumber_camp', 'farm', 'mine', 'shrine'].includes(b.type)) continue;
    const d = Math.hypot(b.x - x, b.z - z);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

function findNextIncompleteSite(state: GameState, factionId: string, x: number, z: number): Building | null {
  let best: Building | null = null;
  let bestD = 12;
  for (const b of state.buildings) {
    if (b.factionId !== factionId) continue;
    if (b.constructionProgress >= 100 && !b.upgrading) continue;
    const d = Math.hypot(b.x - x, b.z - z);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

let fogRecomputeAccum = 0;
let hammerSoundCooldown = 0;

export function stepSimulation(state: GameState, rawDt: number): void {
  if (state.outcome !== 'playing') return;

  const dt = Math.min(rawDt, 0.1) * state.timeScale;
  if (dt <= 0) return;

  state.time += dt;
  hammerSoundCooldown = Math.max(0, hammerSoundCooldown - dt);
  const diff = DIFFICULTY_CONFIGS[state.config.difficulty];

  (['arcane_eye', 'healing_rain', 'lightning_storm'] as SpellType[]).forEach((sp) => {
    if (state.spellCooldowns[sp] > 0) {
      state.spellCooldowns[sp] = Math.max(0, state.spellCooldowns[sp] - dt);
    }
  });
  for (let i = state.spellEffects.length - 1; i >= 0; i--) {
    if (state.time - state.spellEffects[i].createdAt >= state.spellEffects[i].duration) {
      state.spellEffects.splice(i, 1);
    }
  }

  // 1. Diplomatic trade treaty income ONLY (no free dripping)
  for (const faction of state.factions) {
    if (faction.eliminated) continue;
    const mult = faction.isPlayer ? 1 : diff.aiIncomeMult;
    let tradePartners = 0;
    for (const other of state.factions) {
      if (other.id !== faction.id && !other.eliminated) {
        if (faction.relations[other.id]?.status === 'trade') {
          tradePartners += 1;
        }
      }
    }
    if (tradePartners > 0) {
      const marketCount = state.buildings.filter(
        (b) =>
          b.factionId === faction.id &&
          b.type === 'market' &&
          b.constructionProgress >= 100 &&
          b.workerIds.length > 0
      ).length;
      faction.resources.gold += tradePartners * (1.4 + marketCount * 0.9) * dt * mult;
    }
  }

  // 2. Completed Buildings: WORKER-DRIVEN production, Academy Research & Defensive Fire
  for (const b of state.buildings) {
    if (b.constructionProgress < 100) continue; // Construction sites do NOT operate until finished by workers!

    const spec = BUILDING_SPECS[b.type];
    const faction = getFaction(state, b.factionId);
    if (!faction || faction.eliminated) continue;

    b.workerIds = b.workerIds.filter((wid) => state.units.some((u) => u.id === wid));

    if ((spec.yieldPerWorker || spec.researchPerScholar) && b.workerIds.length > 0) {
      const activeWorkers = b.workerIds
        .map((wid) => state.units.find((u) => u.id === wid))
        .filter((w): w is Unit => Boolean(w && Math.hypot(w.x - b.x, w.z - b.z) <= 2.3));

      if (activeWorkers.length > 0) {
        const mult = faction.isPlayer ? 1 : diff.aiIncomeMult;
        const tile = getTile(state, b.x, b.z);
        const biomeBonus =
          (b.type === 'lumber_camp' && tile?.biome === 'forest') ||
          (b.type === 'farm' && tile?.biome === 'fertile') ||
          (b.type === 'mine' && tile?.biome === 'gold') ||
          (b.type === 'shrine' && tile?.biome === 'crystal')
            ? 1.4
            : 1.0;

        const levelBonus = 1 + (b.level - 1) * 0.35;
        const techProdBonus = hasTech(faction, 'irrigation_works') ? 1.25 : 1.0;
        const eraBonus = 1 + (faction.era - 1) * 0.14;

        let effectivePower = 0;
        for (const w of activeWorkers) {
          const profMatch =
            spec.preferredProfession && w.profession === spec.preferredProfession ? 1.4 : 1.0;
          const rankBonus = getRankMultiplier(w.rank);
          effectivePower += profMatch * rankBonus;
          awardArtisanXp(state, w, dt * 1.15);
        }

        const factor = effectivePower * biomeBonus * levelBonus * techProdBonus * eraBonus * mult * dt;

        if (spec.yieldPerWorker) {
          if (spec.yieldPerWorker.wood) faction.resources.wood += spec.yieldPerWorker.wood * factor;
          if (spec.yieldPerWorker.food) faction.resources.food += spec.yieldPerWorker.food * factor;
          if (spec.yieldPerWorker.stone) faction.resources.stone += spec.yieldPerWorker.stone * factor;
          if (spec.yieldPerWorker.gold) faction.resources.gold += spec.yieldPerWorker.gold * factor;
          if (spec.yieldPerWorker.mana) faction.resources.mana += spec.yieldPerWorker.mana * factor;
        }

        // Academy Research progression!
        if (spec.researchPerScholar) {
          const researchGain = spec.researchPerScholar * effectivePower * levelBonus * dt;
          faction.researchPoints += researchGain;
          if (faction.activeTechId && canResearchTech(faction, faction.activeTechId)) {
            faction.activeTechProgress += researchGain;
            const techSpec = TECH_SPECS[faction.activeTechId];
            if (faction.activeTechProgress >= techSpec.researchCost) {
              faction.unlockedTechs.push(faction.activeTechId);
              faction.activeTechProgress = 0;
              const finished = techSpec;
              faction.activeTechId = null;

              // Apply immediate buffs from completed tech
              if (finished.id === 'fortified_palisades') {
                state.buildings.forEach((wb) => {
                  if (wb.factionId === faction.id && wb.type === 'wall') {
                    const gain = Math.round(wb.maxHp * 0.4);
                    wb.maxHp += gain;
                    wb.hp += gain;
                  }
                });
              }

              if (faction.isPlayer) {
                state.stats.techsResearched += 1;
                soundEngine.playResearchComplete();
                pushEvent(
                  state,
                  `Research completed at the Academy: "${finished.name}"! (${finished.effectSummary})`,
                  'success'
                );
              }
            }
          }
        }
      }
    }

    // Defensive tower & Town Hall firing
    if (spec.attackRange && spec.attackDamage && spec.attackInterval) {
      b.attackCooldown = Math.max(0, b.attackCooldown - dt);
      if (b.attackCooldown <= 0) {
        const enemyUnit = findNearestEnemyUnit(state, b.factionId, b.x, b.z, spec.attackRange);
        if (enemyUnit) {
          b.attackCooldown = spec.attackInterval;
          const siegeBonus = hasTech(faction, 'siege_drafting') ? 1.3 : 1.0;
          const levelBonus = 1 + (b.level - 1) * 0.25;
          const eraDamage = Math.round(
            spec.attackDamage * (1 + (b.eraVisual - 1) * 0.3) * levelBonus * siegeBonus
          );
          const style: Projectile['style'] =
            b.eraVisual >= 4 ? 'laser' : b.eraVisual === 3 ? 'boulder' : 'arrow';
          const projColor =
            style === 'laser' ? '#38BDF8' : style === 'boulder' ? '#94A3B8' : '#FDE047';
          state.projectiles.push({
            id: uid('proj'),
            fromX: b.x,
            fromY: 1.85,
            fromZ: b.z,
            toX: enemyUnit.x,
            toY: 0.9,
            toZ: enemyUnit.z,
            progress: 0,
            speed: style === 'laser' ? 4.2 : 2.5,
            color: projColor,
            style,
            damage: eraDamage,
            targetUnitId: enemyUnit.id,
            targetBuildingId: null,
            factionId: b.factionId,
          });
          if (b.factionId === 'player' || enemyUnit.factionId === 'player') {
            soundEngine.playHit(style === 'laser' ? 'laser' : 'arrow');
          }
        }
      }
    }
  }

  // 3. Units: building construction sites & refinements, working, slow gathering, exploration, combat
  for (const u of state.units) {
    const spec = UNIT_SPECS[u.type];
    const faction = getFaction(state, u.factionId);
    u.attackCooldown = Math.max(0, u.attackCooldown - dt);
    if (u.orderMarkerTimer > 0) u.orderMarkerTimer = Math.max(0, u.orderMarkerTimer - dt);

    if (spec.healsAllies) {
      for (const ally of state.units) {
        if (
          ally.factionId === u.factionId &&
          ally.id !== u.id &&
          ally.hp < ally.maxHp &&
          Math.hypot(ally.x - u.x, ally.z - u.z) <= 3.5
        ) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 5.0 * dt);
        }
      }
    }

    if (u.state === 'idle' && !spec.isGatherer) {
      const nearbyEnemy = findNearestEnemyUnit(state, u.factionId, u.x, u.z, 5.5);
      if (nearbyEnemy) {
        u.targetUnitId = nearbyEnemy.id;
        u.state = 'attacking';
      } else {
        const nearbyBld = findNearestEnemyBuilding(state, u.factionId, u.x, u.z, 4.5);
        if (nearbyBld) {
          u.targetBuildingId = nearbyBld.id;
          u.state = 'attacking';
        }
      }
    }

    // WORKER CONSTRUCTION & REFINEMENT STATE
    if (u.state === 'building' && u.buildSiteId) {
      const site = state.buildings.find((x) => x.id === u.buildSiteId);
      if (!site || (site.constructionProgress >= 100 && !site.upgrading)) {
        // Automatically move to next nearby wall/construction site if any!
        const nextSite = findNextIncompleteSite(state, u.factionId, u.x, u.z);
        if (nextSite) {
          u.buildSiteId = nextSite.id;
          u.path = findPath(state, u.x, u.z, nextSite.x, nextSite.z);
        } else {
          u.buildSiteId = null;
          u.state = 'idle';
        }
      } else {
        const dist = Math.hypot(site.x - u.x, site.z - u.z);
        if (dist > 1.6) {
          moveUnitAlongPath(state, u, spec.speed, dt, site.x, site.z);
        } else {
          u.walkPhase += dt * 10.5;
          u.facing = Math.atan2(site.x - u.x, site.z - u.z);

          const bSpec = BUILDING_SPECS[site.type];
          const profMult = u.profession === 'builder' ? 1.5 : 1.0;
          const rankMult = getRankMultiplier(u.rank);
          const techMult =
            (faction && hasTech(faction, 'timber_framing') ? 1.3 : 1.0) *
            (site.type === 'nexus' && faction && hasTech(faction, 'nexus_harmonics') ? 1.4 : 1.0);

          awardArtisanXp(state, u, dt * 2.2);

          if (u.factionId === 'player' && hammerSoundCooldown <= 0) {
            hammerSoundCooldown = 0.65;
            soundEngine.playHammer();
            addParticleBurst(state, site.x, 0.9, site.z, '#E6B86A', 'build');
          }

          if (site.constructionProgress < 100) {
            const pctPerSec = (100 / Math.max(3, bSpec.buildWork)) * profMult * rankMult * techMult;
            site.constructionProgress = Math.min(100, site.constructionProgress + pctPerSec * dt);
            site.hp = Math.min(
              site.maxHp,
              Math.max(site.hp, Math.round(site.maxHp * (0.2 + 0.8 * (site.constructionProgress / 100))))
            );

            if (site.constructionProgress >= 100) {
              site.constructionProgress = 100;
              site.hp = site.maxHp;
              addParticleBurst(state, site.x, 1.25, site.z, '#F59E0B', 'era');

              if (site.factionId === 'player') {
                if (site.type === 'wall') state.stats.wallsBuilt += 1;
                else state.stats.buildingsBuilt += 1;
                soundEngine.playCompleteStructure();
                recomputeFogOfWar(state);

                if (state.tutorial.active && !state.tutorial.buildingCompleted) {
                  state.tutorial.buildingCompleted = true;
                  advanceTutorialProgress(state);
                }

                if (site.type === 'nexus') {
                  state.outcome = 'victory_nexus';
                  soundEngine.playEraAdvance();
                  pushEvent(
                    state,
                    'Your Builders have completed the Future Nexus! Techno-Magic Victory!',
                    'success'
                  );
                } else if (site.type !== 'wall') {
                  pushEvent(
                    state,
                    `${bSpec.name} completed by ${u.name}!${bSpec.maxWorkers > 0 ? ' You can now assign a worker.' : ''}`,
                    'success'
                  );
                }
              }

              // Chain to next nearby construction site (great for building drawn walls smoothly!)
              const nextSite = findNextIncompleteSite(state, u.factionId, site.x, site.z);
              if (nextSite) {
                u.buildSiteId = nextSite.id;
                u.path = findPath(state, u.x, u.z, nextSite.x, nextSite.z);
              } else {
                u.buildSiteId = null;
                u.state = 'idle';
              }
            }
          } else if (site.upgrading) {
            const upgradeWork = bSpec.buildWork * (site.level === 1 ? 0.9 : 1.35);
            const pctPerSec = (100 / Math.max(4, upgradeWork)) * profMult * rankMult * techMult;
            site.upgradeProgress = Math.min(100, site.upgradeProgress + pctPerSec * dt);

            if (site.upgradeProgress >= 100) {
              site.upgrading = false;
              site.upgradeProgress = 0;
              site.level = Math.min(3, site.level + 1) as 1 | 2 | 3;
              const hpBoost = Math.round(bSpec.maxHp * 0.3);
              site.maxHp += hpBoost;
              site.hp = site.maxHp;
              addParticleBurst(state, site.x, 1.35, site.z, '#FBBF24', 'era');

              if (site.factionId === 'player') {
                state.stats.refinementsCompleted += 1;
                soundEngine.playCompleteStructure();
                pushEvent(
                  state,
                  `${bSpec.name} upgraded to Level ${site.level} by ${u.name}!`,
                  'success'
                );
              }

              u.buildSiteId = null;
              u.state = 'idle';
            }
          }
        }
      }
    } else if (u.state === 'working' && u.assignedBuildingId) {
      const b = state.buildings.find((x) => x.id === u.assignedBuildingId);
      if (!b) {
        u.assignedBuildingId = null;
        u.state = 'idle';
      } else {
        const dist = Math.hypot(b.x - u.x, b.z - u.z);
        if (dist > 1.55) {
          moveUnitAlongPath(state, u, spec.speed, dt, b.x, b.z);
        } else {
          u.walkPhase += dt * 4.2;
          u.facing = Math.atan2(b.x - u.x, b.z - u.z);
        }
      }
    } else if (u.state === 'gathering' && u.gatherTile) {
      const dist = Math.hypot(u.gatherTile.x - u.x, u.gatherTile.z - u.z);
      if (dist > 1.35) {
        moveUnitAlongPath(state, u, spec.speed, dt, u.gatherTile.x, u.gatherTile.z);
      } else {
        u.gatherTimer += dt;
        u.walkPhase += dt * 8.5;
        u.facing = Math.atan2(u.gatherTile.x - u.x, u.gatherTile.z - u.z);
        // Deliberately slower, grounded gathering rhythm
        if (u.gatherTimer >= 2.65) {
          u.gatherTimer = 0;
          const tile = getTile(state, u.gatherTile.x, u.gatherTile.z);
          if (tile && faction && tile.resourceAmount > 0) {
            let resKey: ResourceKey = 'wood';
            let pColor = '#22C55E';
            let profMatch = false;
            if (tile.biome === 'forest') {
              resKey = 'wood';
              pColor = '#22C55E';
              profMatch = u.profession === 'woodcutter';
            } else if (tile.biome === 'fertile') {
              resKey = 'food';
              pColor = '#FACC15';
              profMatch = u.profession === 'farmer';
            } else if (tile.biome === 'rock') {
              resKey = 'stone';
              pColor = '#94A3B8';
              profMatch = u.profession === 'miner';
            } else if (tile.biome === 'gold') {
              resKey = 'gold';
              pColor = '#F59E0B';
              profMatch = u.profession === 'miner';
            } else if (tile.biome === 'crystal') {
              resKey = 'mana';
              pColor = '#C084FC';
              profMatch = u.profession === 'mystic';
            }

            const baseLoad = 9 + (faction.era - 1) * 2;
            const flintMult = hasTech(faction, 'flint_tools') ? 1.2 : 1.0;
            const profMult = profMatch ? 1.35 : 1.0;
            const rankMult = getRankMultiplier(u.rank);
            const load = Math.round(baseLoad * flintMult * profMult * rankMult);
            const taken = Math.min(load, tile.resourceAmount);
            tile.resourceAmount -= taken;

            awardArtisanXp(state, u, 3.5);
            addParticleBurst(state, tile.x, 1.05, tile.z, pColor, 'gather');
            u.carryResource = resKey;
            u.carryAmount = taken;

            if (tile.resourceAmount <= 0) {
              tile.biome = 'grass';
              tile.elevation = 1;
            }

            const drop = findNearestDropoff(state, u.factionId, u.x, u.z);
            if (drop) {
              u.state = 'returning';
              u.path = findPath(state, u.x, u.z, drop.x, drop.z);
            } else {
              faction.resources[resKey] += taken;
              u.carryResource = null;
              u.carryAmount = 0;
            }
          } else {
            const nextRes = findNearestResourceTile(state, u.x, u.z);
            if (nextRes) {
              u.gatherTile = { x: nextRes.x, z: nextRes.z };
              u.path = findPath(state, u.x, u.z, nextRes.x, nextRes.z);
            } else {
              u.gatherTile = null;
              u.state = 'idle';
            }
          }
        }
      }
    } else if (u.state === 'returning') {
      const drop = findNearestDropoff(state, u.factionId, u.x, u.z);
      if (!drop) {
        u.state = 'idle';
      } else {
        const dist = Math.hypot(drop.x - u.x, drop.z - u.z);
        if (dist > 1.6) {
          moveUnitAlongPath(state, u, spec.speed, dt, drop.x, drop.z);
        } else {
          if (faction && u.carryResource && u.carryAmount > 0) {
            const mult = faction.isPlayer ? 1 : diff.aiIncomeMult;
            faction.resources[u.carryResource] += Math.round(u.carryAmount * mult);
            if (faction.isPlayer) soundEngine.playDeposit();
          }
          u.carryResource = null;
          u.carryAmount = 0;

          if (u.gatherTile) {
            const gt = getTile(state, u.gatherTile.x, u.gatherTile.z);
            if (gt && gt.resourceAmount > 0) {
              u.state = 'gathering';
              u.path = findPath(state, u.x, u.z, gt.x, gt.z);
            } else {
              u.gatherTile = null;
              u.state = 'idle';
            }
          } else {
            u.state = 'idle';
          }
        }
      }
    } else if (u.state === 'attacking') {
      let targetUnit = u.targetUnitId
        ? state.units.find((x) => x.id === u.targetUnitId)
        : undefined;
      let targetBld = u.targetBuildingId
        ? state.buildings.find((x) => x.id === u.targetBuildingId)
        : undefined;

      if (!targetUnit && !targetBld) {
        targetUnit = findNearestEnemyUnit(state, u.factionId, u.x, u.z, 7) ?? undefined;
        if (targetUnit) {
          u.targetUnitId = targetUnit.id;
        } else {
          targetBld = findNearestEnemyBuilding(state, u.factionId, u.x, u.z, 7) ?? undefined;
          u.targetBuildingId = targetBld?.id ?? null;
        }
      }

      const tx = targetUnit ? targetUnit.x : targetBld?.x;
      const tz = targetUnit ? targetUnit.z : targetBld?.z;

      if (tx === undefined || tz === undefined) {
        u.state = 'idle';
        u.targetUnitId = null;
        u.targetBuildingId = null;
      } else {
        const dist = Math.hypot(tx - u.x, tz - u.z);
        if (dist > spec.range) {
          // If blocked by an enemy wall right next to unit, attack the wall!
          const adjacentWall = findNearestEnemyWall(state, u.factionId, u.x, u.z, 1.7);
          if (adjacentWall && targetBld?.id !== adjacentWall.id) {
            u.targetBuildingId = adjacentWall.id;
            u.targetUnitId = null;
          } else {
            moveUnitAlongPath(state, u, spec.speed, dt, tx, tz);
          }
        } else {
          u.facing = Math.atan2(tx - u.x, tz - u.z);
          if (u.attackCooldown <= 0) {
            u.attackCooldown = spec.attackInterval;
            const bronzeMult =
              !spec.isGatherer && faction && hasTech(faction, 'bronze_alloys') ? 1.2 : 1.0;
            const siegeMult =
              u.type === 'catapult' && faction && hasTech(faction, 'siege_drafting') ? 1.3 : 1.0;
            const dmg = Math.round(spec.damage * bronzeMult * siegeMult);

            if (spec.projectileStyle) {
              const color =
                spec.projectileStyle === 'laser'
                  ? '#38BDF8'
                  : spec.projectileStyle === 'arcane'
                    ? '#C084FC'
                    : spec.projectileStyle === 'boulder'
                      ? '#CBD5E1'
                      : '#FDE047';
              state.projectiles.push({
                id: uid('proj'),
                fromX: u.x,
                fromY: 1.05,
                fromZ: u.z,
                toX: tx,
                toY: targetBld ? 1.1 : 0.85,
                toZ: tz,
                progress: 0,
                speed:
                  spec.projectileStyle === 'laser'
                    ? 4.4
                    : spec.projectileStyle === 'arcane'
                      ? 3.4
                      : 2.5,
                color,
                style: spec.projectileStyle,
                damage: dmg,
                targetUnitId: targetUnit?.id ?? null,
                targetBuildingId: targetBld?.id ?? null,
                factionId: u.factionId,
              });
              if (
                u.factionId === 'player' ||
                targetUnit?.factionId === 'player' ||
                targetBld?.factionId === 'player'
              ) {
                soundEngine.playHit(spec.projectileStyle === 'boulder' ? 'melee' : spec.projectileStyle);
              }
            } else {
              applyDamage(
                state,
                u.factionId,
                dmg,
                targetUnit?.id ?? null,
                targetBld?.id ?? null,
                tx,
                tz
              );
              if (
                u.factionId === 'player' ||
                targetUnit?.factionId === 'player' ||
                targetBld?.factionId === 'player'
              ) {
                soundEngine.playHit('melee');
              }
            }
          }
        }
      }
    } else if (u.state === 'moving') {
      moveUnitAlongPath(state, u, spec.speed, dt, u.targetX, u.targetZ);
      if (u.path.length === 0 && Math.hypot(u.targetX - u.x, u.targetZ - u.z) < 0.25) {
        u.state = 'idle';
      }
    }
  }

  // Soft squad separation
  for (let i = 0; i < state.units.length; i++) {
    const a = state.units[i];
    for (let j = i + 1; j < state.units.length; j++) {
      const b = state.units[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.001 && d < 0.52) {
        const push = (0.52 - d) * 0.3 * dt * 5;
        const nx = (dx / d) * push;
        const nz = (dz / d) * push;
        if (getTile(state, Math.round(a.x - nx), Math.round(a.z - nz))?.biome !== 'water') {
          a.x -= nx;
          a.z -= nz;
        }
        if (getTile(state, Math.round(b.x + nx), Math.round(b.z + nz))?.biome !== 'water') {
          b.x += nx;
          b.z += nz;
        }
      }
    }
  }

  fogRecomputeAccum += dt;
  if (fogRecomputeAccum >= 0.22) {
    fogRecomputeAccum = 0;
    recomputeFogOfWar(state);
  }

  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.progress += p.speed * dt;
    if (p.progress >= 1) {
      applyDamage(state, p.factionId, p.damage, p.targetUnitId, p.targetBuildingId, p.toX, p.toZ);
      state.projectiles.splice(i, 1);
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    if (state.time - state.particles[i].createdAt > state.particles[i].duration) {
      state.particles.splice(i, 1);
    }
  }

  for (const faction of state.factions) {
    if (faction.isPlayer || faction.eliminated) continue;
    runAiFactionStep(state, faction, dt);
  }

  checkOutcome(state);
}

function moveUnitAlongPath(
  state: GameState,
  u: Unit,
  speed: number,
  dt: number,
  goalX: number,
  goalZ: number
) {
  if (u.path.length === 0) {
    if (Math.hypot(goalX - u.x, goalZ - u.z) > 0.85) {
      u.path = findPath(state, u.x, u.z, goalX, goalZ, 640);
    }
    if (u.path.length === 0) return;
  }

  const next = u.path[0];
  const dx = next.x - u.x;
  const dz = next.z - u.z;
  const dist = Math.hypot(dx, dz);
  const step = speed * dt;

  if (dist <= step) {
    u.x = next.x;
    u.z = next.z;
    u.path.shift();
  } else {
    u.x += (dx / dist) * step;
    u.z += (dz / dist) * step;
    u.facing = Math.atan2(dx, dz);
  }
  u.walkPhase += dt * speed * 4.5;
}

function applyDamage(
  state: GameState,
  attackerFactionId: string,
  damage: number,
  targetUnitId: string | null,
  targetBuildingId: string | null,
  hitX: number,
  hitZ: number
) {
  if (targetUnitId) {
    const idx = state.units.findIndex((u) => u.id === targetUnitId);
    if (idx !== -1) {
      const target = state.units[idx];
      target.hp -= damage;
      addParticleBurst(state, target.x, 0.9, target.z, '#EF4444', 'hit');

      if (target.state === 'idle' && !UNIT_SPECS[target.type].isGatherer) {
        const attacker = findNearestEnemyUnit(state, target.factionId, target.x, target.z, 6.5);
        if (attacker) {
          target.targetUnitId = attacker.id;
          target.state = 'attacking';
        }
      }

      if (target.hp <= 0) {
        detachVillagerFromBuilding(state, target);
        state.units.splice(idx, 1);
        if (attackerFactionId === 'player') {
          state.stats.enemiesDefeated += 1;
        }
      }
      return;
    }
  }

  if (targetBuildingId) {
    const idx = state.buildings.findIndex((b) => b.id === targetBuildingId);
    if (idx !== -1) {
      const b = state.buildings[idx];
      b.hp -= damage;
      addParticleBurst(state, hitX, 1.1, hitZ, '#F97316', 'hit');
      if (b.hp <= 0) {
        for (const wid of b.workerIds) {
          const w = state.units.find((u) => u.id === wid);
          if (w) {
            w.assignedBuildingId = null;
            w.state = 'idle';
          }
        }
        for (const u of state.units) {
          if (u.buildSiteId === b.id) {
            u.buildSiteId = null;
            u.state = 'idle';
          }
        }
        const tile = getTile(state, b.x, b.z);
        if (tile) tile.buildingId = null;
        state.buildings.splice(idx, 1);
        addParticleBurst(state, b.x, 1.3, b.z, '#EF4444', 'era');

        if (b.type === 'town_hall') {
          const defeatedFaction = getFaction(state, b.factionId);
          if (defeatedFaction) {
            defeatedFaction.eliminated = true;
            state.units = state.units.filter((u) => u.factionId !== defeatedFaction.id);
            state.buildings.forEach((ob) => {
              if (ob.factionId === defeatedFaction.id) {
                const t = getTile(state, ob.x, ob.z);
                if (t) t.buildingId = null;
              }
            });
            state.buildings = state.buildings.filter((ob) => ob.factionId !== defeatedFaction.id);
            if (defeatedFaction.isPlayer) {
              state.outcome = 'defeat';
              pushEvent(state, 'Your Town Hall has fallen! Defeat.', 'danger');
            } else {
              soundEngine.playEraAdvance();
              pushEvent(state, `${defeatedFaction.name} has been defeated!`, 'success');
            }
          }
        }
      }
    }
  }
}

function findNearestEnemyUnit(
  state: GameState,
  factionId: string,
  x: number,
  z: number,
  maxRange: number
): Unit | null {
  let best: Unit | null = null;
  let bestDist = maxRange;
  for (const u of state.units) {
    if (u.factionId === factionId) continue;
    if (!isAtWar(state, factionId, u.factionId)) continue;
    const d = Math.hypot(u.x - x, u.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = u;
    }
  }
  return best;
}

function findNearestEnemyBuilding(
  state: GameState,
  factionId: string,
  x: number,
  z: number,
  maxRange: number
): Building | null {
  let best: Building | null = null;
  let bestDist = maxRange;
  for (const b of state.buildings) {
    if (b.factionId === factionId) continue;
    if (!isAtWar(state, factionId, b.factionId)) continue;
    const d = Math.hypot(b.x - x, b.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return best;
}

function findNearestEnemyWall(
  state: GameState,
  factionId: string,
  x: number,
  z: number,
  maxRange: number
): Building | null {
  let best: Building | null = null;
  let bestDist = maxRange;
  for (const b of state.buildings) {
    if (b.factionId === factionId || b.type !== 'wall') continue;
    if (!isAtWar(state, factionId, b.factionId)) continue;
    const d = Math.hypot(b.x - x, b.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return best;
}

function findNearestResourceTile(
  state: GameState,
  x: number,
  z: number,
  preferred?: 'forest' | 'fertile' | 'rock' | 'gold' | 'crystal'
): Tile | null {
  let best: Tile | null = null;
  let bestDist = 24;
  for (const t of state.tiles) {
    if (t.buildingId || t.resourceAmount <= 0) continue;
    if (preferred && t.biome !== preferred) continue;
    if (!preferred && !['forest', 'fertile', 'rock', 'gold', 'crystal'].includes(t.biome)) continue;
    const d = Math.hypot(t.x - x, t.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = t;
    }
  }
  return best;
}

function findBuildSpotNear(
  state: GameState,
  cx: number,
  cz: number,
  type: BuildingType,
  maxRadius = 8
): { x: number; z: number } | null {
  const spec = BUILDING_SPECS[type];
  for (let r = 2; r <= maxRadius; r++) {
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        const tx = cx + dx;
        const tz = cz + dz;
        const t = getTile(state, tx, tz);
        if (!t || t.buildingId) continue;
        if (!spec.allowedBiomes.includes(t.biome)) continue;
        return { x: tx, z: tz };
      }
    }
  }
  return null;
}

function runAiFactionStep(state: GameState, faction: Faction, dt: number) {
  const diff = DIFFICULTY_CONFIGS[state.config.difficulty];
  faction.aiThinkTimer -= dt;
  faction.aiRaidTimer -= dt;

  const threat = findNearestEnemyUnit(state, faction.id, faction.homeX, faction.homeZ, 11);
  if (threat) {
    const idleDefenders = state.units.filter(
      (u) => u.factionId === faction.id && !UNIT_SPECS[u.type].isGatherer && u.state === 'idle'
    );
    idleDefenders.forEach((u) => {
      u.targetUnitId = threat.id;
      u.state = 'attacking';
    });
  }

  if (faction.aiThinkTimer <= 0) {
    faction.aiThinkTimer = diff.aiThinkInterval * (0.85 + Math.random() * 0.35);

    const ownBuildings = state.buildings.filter((b) => b.factionId === faction.id);
    const ownUnits = state.units.filter((u) => u.factionId === faction.id);
    const villagers = ownUnits.filter((u) => u.type === 'villager');
    const military = ownUnits.filter((u) => !UNIT_SPECS[u.type].isGatherer);
    const pop = getFactionPop(state, faction.id);

    villagers.forEach((v) => {
      if (v.state === 'idle' && !v.assignedBuildingId) {
        const needyBld = ownBuildings.find(
          (b) => BUILDING_SPECS[b.type].maxWorkers > b.workerIds.length
        );
        if (needyBld) {
          assignVillagerToBuilding(state, needyBld.id, v.id);
        } else {
          const res = findNearestResourceTile(state, faction.homeX, faction.homeZ);
          if (res) assignUnitGather(state, v, res.x, res.z);
        }
      }
    });

    // AI era progression (slower so early Era 1 stays contemplative)
    if (faction.era < 4 && state.time > faction.era * 150) {
      const nextEraCost = ERA_SPECS[(faction.era + 1) as EraId].cost;
      if (nextEraCost && canAfford(faction.resources, nextEraCost)) {
        advanceEra(state, faction.id);
        return;
      }
    }

    const countType = (t: BuildingType) => ownBuildings.filter((b) => b.type === t).length;
    const tryBuild = (type: BuildingType): boolean => {
      if (faction.era < BUILDING_SPECS[type].minEra) return false;
      if (!canAfford(faction.resources, BUILDING_SPECS[type].cost)) return false;
      const spot = findBuildSpotNear(state, faction.homeX, faction.homeZ, type, 8);
      if (!spot) return false;
      return placeBuilding(state, faction.id, type, spot.x, spot.z).ok;
    };

    if (pop.used >= pop.cap - 1 && countType('house') < 5) {
      if (tryBuild('house')) return;
    }
    if (countType('lumber_camp') < 2 && tryBuild('lumber_camp')) return;
    if (countType('farm') < 2 && tryBuild('farm')) return;
    if (countType('academy') < 1 && tryBuild('academy')) return;
    if (countType('barracks') < 1 && tryBuild('barracks')) return;
    if (countType('shrine') < 1 && tryBuild('shrine')) return;
    if (faction.era >= 2 && countType('mine') < 2 && tryBuild('mine')) return;
    if (faction.era >= 2 && countType('tower') < 2 && tryBuild('tower')) return;
    if (faction.era >= 3 && countType('market') < 1 && tryBuild('market')) return;

    if (villagers.length < 5 && pop.used < pop.cap) {
      if (trainUnit(state, faction.id, 'villager').ok) return;
    }

    if (military.length < diff.aiMaxArmy && pop.used < pop.cap && countType('barracks') >= 1) {
      const pool: UnitType[] =
        faction.era === 1
          ? ['clubman']
          : faction.era === 2
            ? ['spearman', 'archer', 'mage']
            : faction.era === 3
              ? ['knight', 'catapult', 'mage', 'archer']
              : ['mech', 'drone', 'mage'];
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      trainUnit(state, faction.id, chosen);
    }
  }

  if (faction.aiRaidTimer <= 0) {
    faction.aiRaidTimer = diff.aiRaidInterval * (0.9 + Math.random() * 0.45);
    const player = getPlayerFaction(state);
    const rel = faction.relations[player.id];
    const military = state.units.filter(
      (u) => u.factionId === faction.id && !UNIT_SPECS[u.type].isGatherer
    );

    if (rel && rel.status !== 'trade' && rel.status !== 'peace') {
      const warChance =
        (faction.personality === 'aggressive'
          ? 0.55
          : faction.personality === 'balanced'
            ? 0.35
            : 0.14) + diff.aiAggressionBias;

      if (rel.status !== 'war' && Math.random() < warChance && military.length >= 3) {
        declareWar(state, faction.id, player.id);
      }

      if (isAtWar(state, faction.id, player.id) && military.length >= 3) {
        const raidForce = military.slice(0, Math.max(2, Math.ceil(military.length * 0.55)));
        const playerTarget =
          state.buildings.find((b) => b.factionId === player.id && b.type !== 'town_hall') ??
          state.buildings.find((b) => b.factionId === player.id);

        if (playerTarget) {
          raidForce.forEach((u) => {
            u.targetBuildingId = playerTarget.id;
            u.targetUnitId = null;
            u.state = 'attacking';
            u.path = findPath(state, u.x, u.z, playerTarget.x, playerTarget.z, 700);
          });
          soundEngine.playWarHorn();
          pushEvent(
            state,
            `Alarm at the walls! ${faction.name} is advancing on your town with ${raidForce.length} soldiers!`,
            'danger'
          );
        }
      }
    }
  }
}

function checkOutcome(state: GameState) {
  if (state.outcome !== 'playing') return;
  const player = getPlayerFaction(state);
  if (player.eliminated) {
    state.outcome = 'defeat';
    return;
  }
  const activeRivals = state.factions.filter((f) => !f.isPlayer && !f.eliminated);
  if (activeRivals.length === 0) {
    state.outcome = 'victory_conquest';
    soundEngine.playEraAdvance();
    pushEvent(
      state,
      'All rival civilizations have been defeated! Conquest Victory!',
      'success'
    );
  }
}

export function saveGameState(state: GameState): boolean {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGameState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.tiles) || !Array.isArray(parsed.fog) || !parsed.architecture) {
      return null;
    }
    // Migrate saves created when artisan ranks were stored in Italian
    const legacyRanks: Record<string, ArtisanRank> = {
      Apprendista: 'Apprentice',
      Artigiano: 'Artisan',
      Maestro: 'Master',
    };
    for (const u of parsed.units ?? []) {
      const mapped = legacyRanks[u.rank as string];
      if (mapped) u.rank = mapped;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function hasSavedGame(): boolean {
  try {
    return localStorage.getItem(SAVE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}
