import {
  ArrowUpCircle,
  BookOpen,
  BrickWall,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Crown,
  Flag,
  Gift,
  Hammer,
  Handshake,
  Lock,
  MapPin,
  Pickaxe,
  Plus,
  Minus,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  UserPlus,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { canAfford, canResearchTech, getUpgradeCost, hasTech } from '../game/simulation';
import {
  BUILDING_SPECS,
  Building,
  BuildingType,
  ERA_SPECS,
  EraId,
  Faction,
  GameState,
  PORTRAITS,
  PROFESSION_SPECS,
  ProfessionId,
  Resources,
  SPELL_SPECS,
  SpellType,
  TECH_SPECS,
  TechId,
  UNIT_SPECS,
  Unit,
  UnitType,
} from '../game/types';

export type DockTab =
  | 'build'
  | 'professions'
  | 'research'
  | 'train'
  | 'magic'
  | 'diplomacy';

interface BottomDockProps {
  state: GameState;
  player: Faction;
  activeTab: DockTab;
  collapsed: boolean;
  buildMode: BuildingType | null;
  spellMode: SpellType | null;
  selectedUnits: Unit[];
  selectedBuilding: Building | null;
  touchOrderMode: boolean;
  diplomacyFeedback: string | null;
  onChangeTab: (tab: DockTab) => void;
  onToggleCollapse: () => void;
  onSelectBuildMode: (type: BuildingType | null) => void;
  onSelectSpellMode: (spell: SpellType | null) => void;
  onTrainUnit: (unitType: UnitType) => void;
  onAdvanceEra: () => void;
  onSelectAllArmy: () => void;
  onSelectAllVillagers: () => void;
  onFocusUnit: (unit: Unit) => void;
  onSetUnitProfession: (unitId: string, prof: ProfessionId) => void;
  onAssignWorker: (buildingId: string) => void;
  onUnassignWorker: (buildingId: string) => void;
  onSendBuilder: (buildingId: string) => void;
  onStartUpgrade: (buildingId: string) => void;
  onSelectResearch: (techId: TechId) => void;
  onSendGift: (factionId: string) => void;
  onProposePeaceOrTrade: (factionId: string) => void;
  onDeclareWar: (factionId: string) => void;
  onLocateFaction: (x: number, z: number) => void;
  onToggleTouchOrderMode: () => void;
  onDemolishBuilding: (id: string) => void;
  onClearSelection: () => void;
}

const BUILD_ORDER: BuildingType[] = [
  'wall',
  'academy',
  'lumber_camp',
  'farm',
  'house',
  'shrine',
  'barracks',
  'mine',
  'tower',
  'market',
  'nexus',
];

const TRAIN_ORDER: UnitType[] = [
  'villager',
  'scout',
  'clubman',
  'spearman',
  'archer',
  'mage',
  'knight',
  'catapult',
  'mech',
  'drone',
];

const SPELL_ORDER: SpellType[] = ['arcane_eye', 'healing_rain', 'lightning_storm'];

const TECH_ORDER: TechId[] = [
  'flint_tools',
  'timber_framing',
  'fortified_palisades',
  'stone_masonry',
  'bronze_alloys',
  'irrigation_works',
  'arcane_alchemy',
  'siege_drafting',
  'artisan_guilds',
  'nexus_harmonics',
];

const PROFESSION_ORDER: ProfessionId[] = [
  'builder',
  'woodcutter',
  'farmer',
  'miner',
  'scholar',
  'mystic',
];

function CostRow({ cost, resources }: { cost: Resources; resources: Resources }) {
  const entries: Array<{ label: string; val: number; have: number; color: string }> = [
    { label: 'L', val: cost.wood, have: resources.wood, color: 'text-[#C99B62]' },
    { label: 'C', val: cost.food, have: resources.food, color: 'text-[#E5BD59]' },
    { label: 'P', val: cost.stone, have: resources.stone, color: 'text-[#B5BFC9]' },
    { label: 'O', val: cost.gold, have: resources.gold, color: 'text-[#F0B43A]' },
    { label: 'M', val: cost.mana, have: resources.mana, color: 'text-[#C89CF5]' },
  ].filter((e) => e.val > 0);

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-num">
      {entries.map((e) => (
        <span
          key={e.label}
          className={e.have >= e.val ? e.color : 'text-[#E06C65] font-bold'}
        >
          {e.val}
          {e.label}
        </span>
      ))}
    </div>
  );
}

function unitTaskLabel(u: Unit): string {
  if (u.state === 'building') return 'Al cantiere';
  if (u.state === 'working') return 'In bottega';
  if (u.state === 'gathering') return 'Raccolta';
  if (u.state === 'returning') return 'Consegna';
  if (u.state === 'attacking') return 'In battaglia';
  if (u.state === 'moving') return 'In cammino';
  return 'Libero';
}

export function BottomDock({
  state,
  player,
  activeTab,
  collapsed,
  buildMode,
  spellMode,
  selectedUnits,
  selectedBuilding,
  touchOrderMode,
  diplomacyFeedback,
  onChangeTab,
  onToggleCollapse,
  onSelectBuildMode,
  onSelectSpellMode,
  onTrainUnit,
  onAdvanceEra,
  onSelectAllArmy,
  onSelectAllVillagers,
  onFocusUnit,
  onSetUnitProfession,
  onAssignWorker,
  onUnassignWorker,
  onSendBuilder,
  onStartUpgrade,
  onSelectResearch,
  onSendGift,
  onProposePeaceOrTrade,
  onDeclareWar,
  onLocateFaction,
  onToggleTouchOrderMode,
  onDemolishBuilding,
  onClearSelection,
}: BottomDockProps) {
  const nextEraId = player.era < 4 ? ((player.era + 1) as EraId) : null;
  const nextEraSpec = nextEraId ? ERA_SPECS[nextEraId] : null;
  const nextEraTechOk =
    !nextEraSpec?.requiredTech || hasTech(player, nextEraSpec.requiredTech);
  const canAdvanceNextEra = Boolean(
    nextEraSpec?.cost && nextEraTechOk && canAfford(player.resources, nextEraSpec.cost)
  );

  const playerVillagers = state.units.filter(
    (u) => u.factionId === 'player' && u.type === 'villager'
  );
  const playerAcademies = state.buildings.filter(
    (b) => b.factionId === 'player' && b.type === 'academy' && b.constructionProgress >= 100
  );
  const activeScholars = playerAcademies.reduce((sum, a) => sum + a.workerIds.length, 0);
  const rivals = state.factions.filter((f) => !f.isPlayer);

  return (
    <div className="pointer-events-none fixed bottom-2.5 left-2.5 right-2.5 lg:right-[184px] z-20 flex flex-col gap-1.5">
      {/* Contextual Active Mode Banner (Wall Drawing / Building / Spell) */}
      {(buildMode || spellMode) && (
        <div className="pointer-events-auto self-start flex items-center gap-2.5 rounded-lg hud-frame border-[#D8A756] px-3 py-1.5 text-xs">
          {buildMode === 'wall' ? (
            <>
              <BrickWall className="w-4 h-4 text-[#E8B858] shrink-0" />
              <span className="font-bold text-[#F6EBD4]">
                Disegna Mura: clicca o trascina sulla mappa per tracciare una cinta continua (tasto destro o Esc per uscire)
              </span>
            </>
          ) : buildMode ? (
            <>
              <Hammer className="w-4 h-4 text-[#E8B858] shrink-0" />
              <span className="font-bold text-[#F6EBD4]">
                Posiziona Cantiere: {BUILDING_SPECS[buildMode].name} — Clicca su una cella valida (i lavoratori lo costruiranno)
              </span>
            </>
          ) : spellMode ? (
            <>
              <Sparkles className="w-4 h-4 text-[#C89CF5] shrink-0" />
              <span className="font-bold text-[#E6D4FA]">
                Incantesimo: {SPELL_SPECS[spellMode].name} — Clicca sull’area bersaglio
              </span>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => {
              onSelectBuildMode(null);
              onSelectSpellMode(null);
            }}
            className="ml-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[#EFE5D1] font-semibold cursor-pointer"
          >
            Annulla
          </button>
        </div>
      )}

      {/* Single Unified Master-Builder Command Table */}
      <div className="pointer-events-auto rounded-xl hud-frame overflow-hidden">
        {/* Top Command Table Tabs Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 border-b border-[#4B3D2A] bg-[#16120F]">
          <div className="flex flex-wrap items-center gap-1" role="tablist">
            {(
              [
                { id: 'build', label: 'Costruisci', icon: Hammer },
                { id: 'professions', label: `Professioni (${playerVillagers.length})`, icon: Users },
                { id: 'research', label: 'Ricerca', icon: BookOpen },
                { id: 'train', label: 'Addestra', icon: UserPlus },
                { id: 'magic', label: 'Magia', icon: Wand2 },
                { id: 'diplomacy', label: 'Diplomazia', icon: Flag },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id && !collapsed;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    onChangeTab(tab.id);
                    if (collapsed) onToggleCollapse();
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'hud-btn-brass'
                      : 'text-[#C6B9A2] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Squad Controls & Collapse */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onSelectAllVillagers}
              className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-md hud-plate text-[11px] font-semibold text-[#D6C8B0] hover:text-white cursor-pointer whitespace-nowrap"
              title="Seleziona tutti gli Artigiani"
            >
              <Pickaxe className="w-3 h-3 text-[#DFB56A]" />
              <span>Artigiani</span>
            </button>
            <button
              type="button"
              onClick={onSelectAllArmy}
              className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-md hud-plate text-[11px] font-semibold text-[#D6C8B0] hover:text-white cursor-pointer whitespace-nowrap"
              title="Seleziona tutte le unità militari ed esploratori"
            >
              <Swords className="w-3 h-3 text-[#E06C65]" />
              <span>Guardia</span>
            </button>
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex items-center gap-1 px-2 py-1 rounded-md hud-plate text-[11px] font-semibold text-[#C6B9A2] hover:text-white cursor-pointer whitespace-nowrap"
              title="Riduci / Espandi Tavolo di Comando (H)"
            >
              {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{collapsed ? 'Apri' : 'Riduci'}</span>
            </button>
          </div>
        </div>

        {/* Main Unified Body: Left Contextual Portrait/Building Dossier + Right Active Tab Panel */}
        {!collapsed && (
          <div className="flex flex-col md:flex-row gap-2.5 p-2.5 max-h-[255px] overflow-y-auto">
            {/* LEFT CONTEXTUAL DOSSIER (Shows rich Portrait Character Sheet or Building Cantiere/Upgrade Sheet when selected!) */}
            {(selectedUnits.length > 0 || selectedBuilding) && (
              <div className="w-full md:w-[272px] shrink-0 rounded-lg parchment-card p-2.5 flex flex-col justify-between gap-2">
                {selectedUnits.length === 1 ? (
                  (() => {
                    const u = selectedUnits[0];
                    const uSpec = UNIT_SPECS[u.type];
                    const profSpec = PROFESSION_SPECS[u.profession];
                    const nextRankXp = u.rank === 'Apprendista' ? 45 : u.rank === 'Artigiano' ? 120 : 120;
                    const xpPct = u.rank === 'Maestro' ? 100 : Math.min(100, Math.round((u.xp / nextRankXp) * 100));
                    return (
                      <>
                        <div className="flex items-start gap-2.5">
                          <div className="relative w-14 h-14 rounded-lg overflow-hidden border-2 border-[#7E5D34] bg-[#3E3022] shrink-0 shadow">
                            <img
                              src={uSpec.portraitUrl}
                              alt={`Ritratto di ${u.name}, ${uSpec.name}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display text-sm font-bold text-[#241A10] truncate">
                                {u.name}
                              </span>
                              <button
                                type="button"
                                onClick={onClearSelection}
                                className="text-[#6F5A3E] hover:text-[#241A10] cursor-pointer"
                                aria-label="Deseleziona"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="text-[11px] font-bold text-[#7A5121]">
                              {u.type === 'villager'
                                ? `${profSpec.name} · ${u.rank}`
                                : uSpec.name}
                            </div>
                            <div className="text-[10px] text-[#5B4832] mt-0.5">
                              Stato: <span className="font-bold">{unitTaskLabel(u)}</span>
                            </div>
                            {/* Health & Artisan XP bars */}
                            <div className="mt-1 space-y-1">
                              <div className="h-1.5 w-full rounded-xs bg-[#CBB894] overflow-hidden">
                                <div
                                  className="h-full bg-[#3C7F4B]"
                                  style={{ width: `${Math.max(4, Math.round((u.hp / u.maxHp) * 100))}%` }}
                                />
                              </div>
                              {u.type === 'villager' && (
                                <div className="flex items-center gap-1.5">
                                  <div className="h-1 flex-1 rounded-xs bg-[#CBB894] overflow-hidden">
                                    <div
                                      className="h-full bg-[#B47A24]"
                                      style={{ width: `${xpPct}%` }}
                                    />
                                  </div>
                                  <span className="text-[9px] font-mono-num text-[#6B5439]">
                                    XP {Math.floor(u.xp)}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Interactive 6-Profession Switcher for Villagers */}
                        {u.type === 'villager' ? (
                          <div>
                            <div className="text-[10px] font-bold text-[#5A442A] mb-1">
                              Assegna Professione ({profSpec.bonusLabel})
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                              {PROFESSION_ORDER.map((pid) => {
                                const p = PROFESSION_SPECS[pid];
                                const active = u.profession === pid;
                                return (
                                  <button
                                    key={pid}
                                    type="button"
                                    onClick={() => onSetUnitProfession(u.id, pid)}
                                    className={`px-1.5 py-1 rounded text-[10px] font-bold border transition-colors cursor-pointer truncate ${
                                      active
                                        ? 'bg-[#2E2419] text-[#F5D68E] border-[#8F652C]'
                                        : 'bg-[#EAD9B8] text-[#3B2C1B] border-[#BCA171] hover:bg-[#DEC89F]'
                                    }`}
                                    title={`${p.name}: ${p.bonusLabel}`}
                                  >
                                    {p.name}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#C9B288]">
                            <span className="text-[10px] text-[#52402C]">
                              Clic destro su mappa o nemici per ordinare
                            </span>
                            <button
                              type="button"
                              onClick={onToggleTouchOrderMode}
                              className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                touchOrderMode ? 'hud-btn-brass' : 'parchment-inset text-[#2C2115]'
                              }`}
                            >
                              <Crosshair className="w-3 h-3" />
                              <span>Ordina</span>
                            </button>
                          </div>
                        )}
                      </>
                    );
                  })()
                ) : selectedUnits.length > 1 ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-[#241A10]">
                        Squadra ({selectedUnits.length} unità)
                      </span>
                      <button
                        type="button"
                        onClick={onClearSelection}
                        className="text-[#6F5A3E] hover:text-[#241A10] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center -space-x-2">
                      {selectedUnits.slice(0, 6).map((u) => (
                        <img
                          key={u.id}
                          src={UNIT_SPECS[u.type].portraitUrl}
                          alt={u.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-md border-2 border-[#7E5D34] object-cover bg-[#3E3022]"
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#C9B288]">
                      <span className="text-[10px] text-[#52402C]">
                        Clic destro per marciare, raccogliere o costruire
                      </span>
                      <button
                        type="button"
                        onClick={onToggleTouchOrderMode}
                        className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                          touchOrderMode ? 'hud-btn-brass' : 'parchment-inset'
                        }`}
                      >
                        <Crosshair className="w-3 h-3" />
                        <span>Ordina</span>
                      </button>
                    </div>
                  </div>
                ) : selectedBuilding ? (
                  (() => {
                    const b = selectedBuilding;
                    const spec = BUILDING_SPECS[b.type];
                    const isMine = b.factionId === 'player';
                    const isCantiere = b.constructionProgress < 100;
                    const upgradeCost = getUpgradeCost(b);
                    const canAffordUp = canAfford(player.resources, upgradeCost);
                    return (
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-1">
                          <div>
                            <div className="font-display text-sm font-bold text-[#241A10] leading-tight">
                              {spec.name}{' '}
                              {!isCantiere && (
                                <span className="text-[11px] font-mono-num text-[#7A5121]">
                                  Liv.{b.level}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-mono-num text-[#5A442A]">
                              HP {Math.ceil(b.hp)}/{b.maxHp}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={onClearSelection}
                            className="text-[#6F5A3E] hover:text-[#241A10] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {isCantiere ? (
                          <div className="rounded-md parchment-inset p-2 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold text-[#7A4B14]">
                              <span>Cantiere in costruzione</span>
                              <span className="font-mono-num">
                                {Math.floor(b.constructionProgress)}%
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-xs bg-[#CBB894] overflow-hidden">
                              <div
                                className="h-full bg-[#B97B23]"
                                style={{ width: `${Math.round(b.constructionProgress)}%` }}
                              />
                            </div>
                            {isMine && (
                              <button
                                type="button"
                                onClick={() => onSendBuilder(b.id)}
                                className="w-full py-1 rounded hud-btn-brass text-[11px] font-bold cursor-pointer"
                              >
                                Invia Costruttore al Cantiere
                              </button>
                            )}
                          </div>
                        ) : (
                          <>
                            {/* Assigned Workers Bar */}
                            {isMine && spec.maxWorkers > 0 && (
                              <div className="rounded-md parchment-inset p-2 space-y-1.5">
                                <div className="flex items-center justify-between text-[11px] font-bold text-[#2C2115]">
                                  <span>
                                    Lavoratori ({b.workerIds.length}/{spec.maxWorkers})
                                  </span>
                                  {spec.preferredProfession && (
                                    <span className="text-[10px] text-[#7A5121]">
                                      Ideale: {PROFESSION_SPECS[spec.preferredProfession].name}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={b.workerIds.length >= spec.maxWorkers}
                                    onClick={() => onAssignWorker(b.id)}
                                    className="flex-1 flex items-center justify-center gap-1 py-1 rounded hud-btn-brass text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>Assegna</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={b.workerIds.length === 0}
                                    onClick={() => onUnassignWorker(b.id)}
                                    className="px-2.5 py-1 rounded bg-[#D7C29B] border border-[#9E8255] text-[11px] font-bold text-[#2C2115] disabled:opacity-40 cursor-pointer"
                                    title="Libera un lavoratore"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Worker-Only Refinement / Upgrade Panel */}
                            {isMine && spec.canUpgrade && b.level < 3 && (
                              <div className="rounded-md parchment-inset p-2 space-y-1.5">
                                {b.upgrading ? (
                                  <>
                                    <div className="flex items-center justify-between text-[11px] font-bold text-[#7A4B14]">
                                      <span>Perfezionamento Liv.{b.level + 1}</span>
                                      <span className="font-mono-num">
                                        {Math.floor(b.upgradeProgress)}%
                                      </span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-xs bg-[#CBB894] overflow-hidden">
                                      <div
                                        className="h-full bg-[#B97B23]"
                                        style={{ width: `${Math.round(b.upgradeProgress)}%` }}
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => onSendBuilder(b.id)}
                                      className="w-full py-1 rounded hud-btn-brass text-[10px] font-bold cursor-pointer"
                                    >
                                      Invia Costruttore
                                    </button>
                                  </>
                                ) : (
                                  <div className="flex items-center justify-between gap-2">
                                    <div>
                                      <div className="text-[10px] font-bold text-[#2C2115]">
                                        Perfeziona a Liv.{b.level + 1}
                                      </div>
                                      <div className="text-[9px] font-mono-num text-[#6B5439]">
                                        {upgradeCost.wood}L · {upgradeCost.stone}P
                                        {upgradeCost.gold > 0 ? ` · ${upgradeCost.gold}O` : ''}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={!canAffordUp}
                                      onClick={() => onStartUpgrade(b.id)}
                                      className="flex items-center gap-1 px-2.5 py-1 rounded hud-btn-brass text-[10px] font-bold disabled:opacity-40 cursor-pointer whitespace-nowrap"
                                    >
                                      <ArrowUpCircle className="w-3 h-3" />
                                      <span>Avvia</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

                            {isMine && b.type !== 'town_hall' && (
                              <button
                                type="button"
                                onClick={() => onDemolishBuilding(b.id)}
                                className="w-full flex items-center justify-center gap-1 py-1 rounded bg-[#D9B8AE] border border-[#A45C4E] text-[10px] font-bold text-[#6E2219] hover:bg-[#CFA396] cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Demolisci (+50% materiali)</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })()
                ) : null}
              </div>
            )}

            {/* RIGHT MAIN PANEL FOR ACTIVE TAB */}
            <div className="flex-1 min-w-0">
              {/* TAB 1: COSTRUISCI (Buildings & Drawable Walls) */}
              {activeTab === 'build' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
                  {BUILD_ORDER.map((type) => {
                    const spec = BUILDING_SPECS[type];
                    const locked = player.era < spec.minEra;
                    const affordable = canAfford(player.resources, spec.cost);
                    const active = buildMode === type;
                    const isWall = type === 'wall';
                    return (
                      <button
                        key={type}
                        type="button"
                        disabled={locked}
                        onClick={() => onSelectBuildMode(active ? null : type)}
                        className={`text-left rounded-lg p-2 transition-colors cursor-pointer ${
                          active
                            ? 'hud-plate-active'
                            : locked
                              ? 'bg-[#171411] border border-[#2F271E] opacity-55 cursor-not-allowed'
                              : isWall
                                ? 'bg-[#2C251C] border border-[#9E7A45] hover:border-[#E8B858]'
                                : 'hud-plate hover:border-[#A8844A]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#F5EAD5] truncate">
                            {spec.name}
                          </span>
                          {locked ? (
                            <Lock className="w-3 h-3 text-[#8A7D68] shrink-0" />
                          ) : isWall ? (
                            <span className="text-[9px] font-bold text-[#E8B858] shrink-0">
                              Trascina
                            </span>
                          ) : (
                            <span className="text-[9px] font-mono-num text-[#B0A188] shrink-0">
                              {spec.buildWork}s
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-[#B8A990] line-clamp-2 mt-0.5 leading-snug">
                          {spec.description}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <CostRow cost={spec.cost} resources={player.resources} />
                          {!locked && !affordable && (
                            <span className="text-[9px] text-[#E06C65] font-bold">Manca</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: PROFESSIONI (Artisan Roster with Portraits & Live Trade Assignment) */}
              {activeTab === 'professions' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#C8B99F]">
                    <span>
                      Ogni Artigiano matura esperienza nel proprio mestiere (<strong className="text-[#F0CB82]">Apprendista → Artigiano → Maestro</strong>). Clicca un ritratto per seguirlo.
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                    {playerVillagers.map((v) => {
                      const prof = PROFESSION_SPECS[v.profession];
                      return (
                        <div
                          key={v.id}
                          className="rounded-lg parchment-card p-2 flex flex-col gap-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onFocusUnit(v)}
                              className="w-10 h-10 rounded-md overflow-hidden border border-[#7E5D34] bg-[#3E3022] shrink-0 cursor-pointer"
                              title={`Centra la telecamera su ${v.name}`}
                            >
                              <img
                                src={PORTRAITS.villager}
                                alt={v.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </button>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <button
                                  type="button"
                                  onClick={() => onFocusUnit(v)}
                                  className="font-display text-xs font-bold text-[#241A10] hover:underline truncate cursor-pointer"
                                >
                                  {v.name}
                                </button>
                                <span className="text-[10px] font-bold text-[#7A5121]">
                                  {v.rank}
                                </span>
                              </div>
                              <div className="text-[10px] text-[#5B4832] flex items-center justify-between">
                                <span>{unitTaskLabel(v)}</span>
                                <span className="font-mono-num">XP {Math.floor(v.xp)}</span>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-1">
                            {PROFESSION_ORDER.map((pid) => {
                              const p = PROFESSION_SPECS[pid];
                              const active = v.profession === pid;
                              return (
                                <button
                                  key={pid}
                                  type="button"
                                  onClick={() => onSetUnitProfession(v.id, pid)}
                                  className={`px-1 py-0.5 rounded text-[10px] font-bold border cursor-pointer truncate ${
                                    active
                                      ? 'bg-[#2E2419] text-[#F5D68E] border-[#8F652C]'
                                      : 'bg-[#EAD9B8] text-[#3B2C1B] border-[#BCA171] hover:bg-[#DEC89F]'
                                  }`}
                                  title={`${p.name}: ${p.bonusLabel}`}
                                >
                                  {p.shortName}
                                </button>
                              );
                            })}
                          </div>
                          <div className="text-[9px] text-[#6A5236] truncate">
                            Bonus attivo: {prof.bonusLabel}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: RICERCA & ERE (Academy Tech Tree + Era Gates) */}
              {activeTab === 'research' && (
                <div className="flex flex-col xl:flex-row gap-2.5">
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#D4C6AE]">
                      <span>
                        Accademie attive: <strong className="text-[#F0CB82]">{playerAcademies.length}</strong> · Studiosi al lavoro: <strong className="text-[#8AB4F8]">{activeScholars}</strong>
                      </span>
                      {playerAcademies.length === 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onChangeTab('build');
                            onSelectBuildMode('academy');
                          }}
                          className="px-2 py-0.5 rounded hud-btn-brass text-[10px] font-bold cursor-pointer"
                        >
                          Costruisci Accademia
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                      {TECH_ORDER.map((tid) => {
                        const t = TECH_SPECS[tid];
                        const done = hasTech(player, tid);
                        const active = player.activeTechId === tid;
                        const unlocked = canResearchTech(player, tid);
                        const pct = active
                          ? Math.min(100, Math.round((player.activeTechProgress / t.researchCost) * 100))
                          : 0;
                        return (
                          <button
                            key={tid}
                            type="button"
                            disabled={done || !unlocked}
                            onClick={() => onSelectResearch(tid)}
                            className={`text-left rounded-lg p-2 border transition-colors ${
                              done
                                ? 'bg-[#222D23] border-[#4A7C59] text-[#D7EEDB]'
                                : active
                                  ? 'parchment-card border-[#B47A24]'
                                  : unlocked
                                    ? 'hud-plate hover:border-[#C99746] cursor-pointer'
                                    : 'bg-[#171411] border-[#2D261E] opacity-55 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-[11px] font-bold truncate ${
                                  active ? 'text-[#241A10]' : 'text-[#F5EAD5]'
                                }`}
                              >
                                {t.name}
                              </span>
                              <span
                                className={`text-[9px] font-mono-num font-bold shrink-0 ${
                                  done
                                    ? 'text-[#7BE098]'
                                    : active
                                      ? 'text-[#8B5312]'
                                      : 'text-[#B8A990]'
                                }`}
                              >
                                {done ? 'Completata' : active ? `${pct}%` : `Era ${t.era} · ${t.researchCost}pt`}
                              </span>
                            </div>
                            <p
                              className={`text-[10px] mt-0.5 leading-snug ${
                                active ? 'text-[#4B3A26]' : 'text-[#B8A990]'
                              }`}
                            >
                              {t.effectSummary}
                            </p>
                            {active && (
                              <div className="mt-1.5 h-1.5 w-full rounded-xs bg-[#CBB894] overflow-hidden">
                                <div
                                  className="h-full bg-[#2B5B9E]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Era Gate Column */}
                  <div className="w-full xl:w-[240px] shrink-0 rounded-lg parchment-card p-2.5 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#241A10]">
                        <Crown className="w-4 h-4 text-[#A46D1B]" />
                        <span>Era {player.era}: {ERA_SPECS[player.era].shortName}</span>
                      </div>
                      {nextEraSpec ? (
                        <div className="mt-1.5 space-y-1">
                          <div className="text-[11px] font-bold text-[#6E4414]">
                            Prossima: {nextEraSpec.name}
                          </div>
                          {nextEraSpec.requiredTech && (
                            <div
                              className={`text-[10px] font-bold ${
                                nextEraTechOk ? 'text-[#2B6E3E]' : 'text-[#9B2C24]'
                              }`}
                            >
                              {nextEraTechOk ? '✓' : '•'} Ricerca:{' '}
                              {TECH_SPECS[nextEraSpec.requiredTech].name}
                            </div>
                          )}
                          {nextEraSpec.cost && (
                            <div className="pt-1">
                              <CostRow cost={nextEraSpec.cost} resources={player.resources} />
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#4A3A28] mt-1">
                          Era massima raggiunta! Erigi il Nexus del Futuro con i tuoi Costruttori.
                        </p>
                      )}
                    </div>

                    {nextEraSpec && (
                      <button
                        type="button"
                        disabled={!canAdvanceNextEra}
                        onClick={onAdvanceEra}
                        className={`w-full py-2 rounded-md text-xs font-bold cursor-pointer ${
                          canAdvanceNextEra
                            ? 'hud-btn-brass'
                            : 'bg-[#CDBB9A] text-[#786852] cursor-not-allowed'
                        }`}
                      >
                        Avanza a {nextEraSpec.shortName}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: ADDESTRA (With Handcrafted Character Portraits!) */}
              {activeTab === 'train' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
                  {TRAIN_ORDER.map((type) => {
                    const spec = UNIT_SPECS[type];
                    const locked = player.era < spec.minEra;
                    const hasTrainer = state.buildings.some(
                      (b) =>
                        b.factionId === 'player' &&
                        b.type === spec.trainedAt &&
                        b.constructionProgress >= 100
                    );
                    const affordable = canAfford(player.resources, spec.cost);
                    return (
                      <button
                        key={type}
                        type="button"
                        disabled={locked}
                        onClick={() => onTrainUnit(type)}
                        className={`text-left rounded-lg p-2 transition-colors cursor-pointer flex flex-col gap-1.5 ${
                          locked
                            ? 'bg-[#171411] border border-[#2F271E] opacity-55 cursor-not-allowed'
                            : 'hud-plate hover:border-[#C99746]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <img
                            src={spec.portraitUrl}
                            alt={spec.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-md object-cover border border-[#7E5D34] bg-[#3E3022] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#F5EAD5] truncate">
                              {spec.name}
                            </div>
                            <div className="text-[10px] font-mono-num text-[#B8A990]">
                              HP {spec.maxHp} · Att {spec.damage}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <CostRow cost={spec.cost} resources={player.resources} />
                          {!locked && !hasTrainer && (
                            <span className="text-[9px] font-bold text-[#E8B858]">
                              {spec.trainedAt === 'shrine' ? 'Santuario' : 'Caserma'}
                            </span>
                          )}
                          {!locked && hasTrainer && !affordable && (
                            <span className="text-[9px] font-bold text-[#E06C65]">Risorse</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* TAB 6: MAGIA */}
              {activeTab === 'magic' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SPELL_ORDER.map((sp) => {
                    const spec = SPELL_SPECS[sp];
                    const cd = state.spellCooldowns[sp];
                    const canCast = cd <= 0 && player.resources.mana >= spec.manaCost;
                    const active = spellMode === sp;
                    return (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => onSelectSpellMode(active ? null : sp)}
                        className={`text-left rounded-lg p-2.5 transition-colors cursor-pointer ${
                          active
                            ? 'hud-plate-active border-[#C49CF5]'
                            : 'hud-plate hover:border-[#9B72C9]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#F5EAD5] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#C49CF5]" />
                            {spec.name}
                          </span>
                          <span
                            className={`text-[10px] font-mono-num font-bold ${
                              canCast ? 'text-[#C89CF5]' : 'text-[#E06C65]'
                            }`}
                          >
                            {cd > 0 ? `${Math.ceil(cd)}s` : `${spec.manaCost} Mana`}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#BFB29C] mt-1 leading-snug">
                          {spec.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* TAB 7: DIPLOMAZIA (Inline Unified Ledger — Zero Separate Popups!) */}
              {activeTab === 'diplomacy' && (
                <div className="space-y-2">
                  {diplomacyFeedback && (
                    <div className="rounded-md bg-[#2A2218] border border-[#C99746] px-2.5 py-1 text-[11px] font-semibold text-[#F5D68E]">
                      {diplomacyFeedback}
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                    {rivals.map((rival) => {
                      const discovered = state.discoveredFactions.includes(rival.id);
                      const rel = player.relations[rival.id] ?? {
                        score: 0,
                        status: 'neutral',
                        lastActionTime: 0,
                      };

                      if (!discovered && !rival.eliminated) {
                        return (
                          <div
                            key={rival.id}
                            className="rounded-lg hud-plate p-2.5 flex items-center gap-2.5 opacity-80"
                          >
                            <Compass className="w-5 h-5 text-[#9E8B6E] shrink-0" />
                            <div>
                              <div className="text-xs font-bold text-[#D6C8B0]">
                                Civiltà nella Nebbia
                              </div>
                              <div className="text-[10px] text-[#9E8F78]">
                                Invia l’Esploratore o lancia Occhio Arcano per scoprirla.
                              </div>
                            </div>
                          </div>
                        );
                      }

                      const statusText =
                        rel.status === 'war'
                          ? 'Guerra'
                          : rel.status === 'hostile'
                            ? 'Ostile'
                            : rel.status === 'trade'
                              ? 'Commercio (+Oro)'
                              : rel.status === 'peace'
                                ? 'Pace'
                                : 'Neutrale';

                      return (
                        <div
                          key={rival.id}
                          className="rounded-lg parchment-card p-2.5 flex flex-col justify-between gap-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3 h-3 rounded-xs border border-[#3B2C1B] shrink-0"
                                style={{ backgroundColor: rival.color }}
                              />
                              <div>
                                <div className="font-display text-xs font-bold text-[#241A10]">
                                  {rival.name}
                                </div>
                                <div className="text-[10px] text-[#5B4832]">
                                  Era {rival.era} · {rival.eliminated ? 'Sconfitta' : `${statusText} (${rel.score})`}
                                </div>
                              </div>
                            </div>
                            {!rival.eliminated && (
                              <button
                                type="button"
                                onClick={() => onLocateFaction(rival.homeX, rival.homeZ)}
                                className="p-1 rounded parchment-inset text-[#2C2115] hover:bg-[#DEC89F] cursor-pointer"
                                title="Mostra sulla mappa"
                              >
                                <MapPin className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {!rival.eliminated && (
                            <div className="flex flex-wrap items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onSendGift(rival.id)}
                                className="flex items-center gap-1 px-2 py-1 rounded parchment-inset text-[10px] font-bold hover:bg-[#DEC89F] cursor-pointer"
                              >
                                <Gift className="w-3 h-3 text-[#9B6619]" />
                                <span>Dono 40O</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onProposePeaceOrTrade(rival.id)}
                                className="flex items-center gap-1 px-2 py-1 rounded parchment-inset text-[10px] font-bold text-[#245A37] hover:bg-[#DEC89F] cursor-pointer"
                              >
                                {rel.status === 'war' ? (
                                  <>
                                    <Shield className="w-3 h-3" />
                                    <span>Tregua</span>
                                  </>
                                ) : (
                                  <>
                                    <Handshake className="w-3 h-3" />
                                    <span>Trattato</span>
                                  </>
                                )}
                              </button>
                              {rel.status !== 'war' && (
                                <button
                                  type="button"
                                  onClick={() => onDeclareWar(rival.id)}
                                  className="ml-auto flex items-center gap-1 px-2 py-1 rounded wax-seal text-[10px] font-bold cursor-pointer"
                                >
                                  <Swords className="w-3 h-3" />
                                  <span>Guerra</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
