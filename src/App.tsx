import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomDock, DockTab } from './components/BottomDock';
import { Minimap } from './components/Minimap';
import { NewGameModal } from './components/NewGameModal';
import { OutcomeModal } from './components/OutcomeModal';
import { TopBar } from './components/TopBar';
import { TutorialOverlay } from './components/TutorialOverlay';
import { soundEngine } from './game/audio';
import {
  advanceEra,
  advanceTutorialManual,
  assignBuilderToBuilding,
  assignVillagerToBuilding,
  castSpell,
  createNewGame,
  declareWar,
  demolishBuilding,
  getFactionPop,
  getIdleVillagers,
  getPlayerFaction,
  getTile,
  hasSavedGame,
  isAtWar,
  issueAttackOrder,
  issueGatherOrder,
  issueMoveOrder,
  loadGameState,
  markTutorialCameraMoved,
  placeBuilding,
  proposePeaceOrTrade,
  saveGameState,
  selectResearchTech,
  sendDiplomaticGift,
  setUnitProfession,
  skipTutorial,
  startBuildingUpgrade,
  stepSimulation,
  trainUnit,
  unassignVillagerFromBuilding,
} from './game/simulation';
import {
  BUILDING_SPECS,
  BuildingType,
  GameConfig,
  GameState,
  SpellType,
  UNIT_SPECS,
  UnitType,
} from './game/types';
import { VoxelSceneController } from './game/VoxelScene';

const DEFAULT_CONFIG: GameConfig = {
  seed: 42815,
  difficulty: 'easy',
  rivalCount: 2,
  mapSize: 'large',
  enableTutorial: true,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<VoxelSceneController | null>(null);
  const stateRef = useRef<GameState>(createNewGame(DEFAULT_CONFIG));

  const [, setHudTick] = useState(0);
  const refreshHud = useCallback(() => setHudTick((t) => t + 1), []);

  const [dockTab, setDockTab] = useState<DockTab>('build');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [buildMode, setBuildMode] = useState<BuildingType | null>(null);
  const [spellMode, setSpellMode] = useState<SpellType | null>(null);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [touchOrderMode, setTouchOrderMode] = useState(false);

  const [showNewGameModal, setShowNewGameModal] = useState(true);
  const [diplomacyFeedback, setDiplomacyFeedback] = useState<string | null>(null);
  const [dismissedOutcome, setDismissedOutcome] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'warn' | 'good' } | null>(null);
  const [muted, setMuted] = useState(false);
  const [savedExists, setSavedExists] = useState<boolean>(() => hasSavedGame());

  const buildModeRef = useRef<BuildingType | null>(null);
  const spellModeRef = useRef<SpellType | null>(null);
  const selectedUnitIdsRef = useRef<string[]>([]);
  const showNewGameRef = useRef(showNewGameModal);

  useEffect(() => {
    buildModeRef.current = buildMode;
    sceneRef.current?.setBuildMode(buildMode);
  }, [buildMode]);

  useEffect(() => {
    spellModeRef.current = spellMode;
    sceneRef.current?.setSpellMode(spellMode);
  }, [spellMode]);

  useEffect(() => {
    selectedUnitIdsRef.current = selectedUnitIds;
    sceneRef.current?.setSelection(selectedUnitIds, selectedBuildingId);
  }, [selectedUnitIds, selectedBuildingId]);

  useEffect(() => {
    sceneRef.current?.setTouchOrderMode(touchOrderMode);
  }, [touchOrderMode]);

  useEffect(() => {
    showNewGameRef.current = showNewGameModal;
  }, [showNewGameModal]);

  const showToast = useCallback((text: string, tone: 'info' | 'warn' | 'good' = 'info') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (showNewGameModal) {
      stateRef.current.timeScale = 0;
      refreshHud();
    }
  }, [showNewGameModal, refreshHud]);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    let hudAccum = 0;
    let autosaveAccum = 0;

    const controller = new VoxelSceneController(
      container,
      stateRef.current,
      {
        onSelectUnits: (ids) => {
          setSelectedUnitIds(ids);
          if (ids.length > 0) setSelectedBuildingId(null);
        },
        onSelectBuilding: (id) => {
          setSelectedBuildingId(id);
          if (id) setSelectedUnitIds([]);
        },
        onBuildTile: (x, z) => {
          const mode = buildModeRef.current;
          if (!mode) return;
          const res = placeBuilding(stateRef.current, 'player', mode, x, z);
          if (res.ok) {
            // Keep wall drawing mode active so the player can draw continuous walls!
            if (mode !== 'wall') {
              setBuildMode(null);
              if (res.building) setSelectedBuildingId(res.building.id);
            }
            refreshHud();
          } else if (res.reason && mode !== 'wall') {
            showToast(res.reason, 'warn');
          }
        },
        onCastSpellTile: (x, z) => {
          const sp = spellModeRef.current;
          if (!sp) return;
          const res = castSpell(stateRef.current, sp, x, z);
          if (res.ok) {
            setSpellMode(null);
            refreshHud();
          } else if (res.reason) {
            showToast(res.reason, 'warn');
          }
        },
        onOrderTile: (x, z, targetUnitId, targetBuildingId) => {
          const ids = selectedUnitIdsRef.current;
          if (ids.length === 0) return;

          if (targetBuildingId) {
            const targetBld = stateRef.current.buildings.find((b) => b.id === targetBuildingId);
            if (targetBld && targetBld.factionId === 'player') {
              const villagers = stateRef.current.units.filter(
                (u) => ids.includes(u.id) && u.type === 'villager'
              );
              if (villagers.length > 0) {
                // If Cantiere or Upgrading -> dispatch selected villagers as Builders!
                if (targetBld.constructionProgress < 100 || targetBld.upgrading) {
                  let dispatched = 0;
                  for (const v of villagers) {
                    if (assignBuilderToBuilding(stateRef.current, targetBld.id, v.id).ok) {
                      dispatched += 1;
                    }
                  }
                  if (dispatched > 0) {
                    showToast(
                      `${dispatched} Artigiano inviato al cantiere di ${BUILDING_SPECS[targetBld.type].name}!`,
                      'good'
                    );
                  }
                  refreshHud();
                  return;
                }

                // If completed productive/research building -> assign workers!
                if (BUILDING_SPECS[targetBld.type].maxWorkers > 0) {
                  let assigned = 0;
                  for (const v of villagers) {
                    if (assignVillagerToBuilding(stateRef.current, targetBld.id, v.id).ok) {
                      assigned += 1;
                    }
                  }
                  if (assigned > 0) {
                    showToast(
                      `${assigned} Artigiano assegnato a ${BUILDING_SPECS[targetBld.type].name}!`,
                      'good'
                    );
                  } else {
                    showToast('Posti di lavoro al completo', 'info');
                  }
                  refreshHud();
                  return;
                }
              }
            }
          }

          if (targetUnitId || targetBuildingId) {
            const targetBld = targetBuildingId
              ? stateRef.current.buildings.find((b) => b.id === targetBuildingId)
              : null;
            if (!targetBld || targetBld.factionId !== 'player') {
              issueAttackOrder(stateRef.current, ids, targetUnitId, targetBuildingId);
              refreshHud();
              return;
            }
          }

          const tile = getTile(stateRef.current, x, z);
          const hasGatherer = stateRef.current.units.some(
            (u) => ids.includes(u.id) && UNIT_SPECS[u.type].isGatherer
          );
          if (
            hasGatherer &&
            tile &&
            tile.resourceAmount > 0 &&
            ['forest', 'fertile', 'rock', 'gold', 'crystal'].includes(tile.biome)
          ) {
            issueGatherOrder(stateRef.current, ids, x, z);
          } else {
            issueMoveOrder(stateRef.current, ids, x, z);
          }
          refreshHud();
        },
        onCameraPanned: () => {
          markTutorialCameraMoved(stateRef.current);
          refreshHud();
        },
      },
      (dt) => {
        const st = stateRef.current;
        if (!showNewGameRef.current) {
          stepSimulation(st, dt);
        }

        if (selectedUnitIdsRef.current.length > 0) {
          const alive = selectedUnitIdsRef.current.filter((id) =>
            st.units.some((u) => u.id === id)
          );
          if (alive.length !== selectedUnitIdsRef.current.length) {
            setSelectedUnitIds(alive);
          }
        }

        hudAccum += dt;
        if (hudAccum >= 0.14) {
          hudAccum = 0;
          refreshHud();
        }

        if (st.timeScale > 0 && st.outcome === 'playing') {
          autosaveAccum += dt;
          if (autosaveAccum >= 30) {
            autosaveAccum = 0;
            if (saveGameState(st)) setSavedExists(true);
          }
        }
      }
    );

    sceneRef.current = controller;
    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
  }, [refreshHud, showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (showNewGameModal) return;

      if (e.code === 'Space') {
        e.preventDefault();
        stateRef.current.timeScale = stateRef.current.timeScale === 0 ? 1 : 0;
        soundEngine.playClick();
        refreshHud();
      } else if (e.key === '1') {
        stateRef.current.timeScale = 1;
        refreshHud();
      } else if (e.key === '2') {
        stateRef.current.timeScale = 2;
        refreshHud();
      } else if (e.code === 'KeyQ') {
        sceneRef.current?.rotateCamera(-1);
      } else if (e.code === 'KeyE') {
        sceneRef.current?.rotateCamera(1);
      } else if (e.code === 'KeyC') {
        const player = getPlayerFaction(stateRef.current);
        sceneRef.current?.focusOn(player.homeX, player.homeZ);
      } else if (e.code === 'KeyH') {
        setDockCollapsed((c) => !c);
      } else if (e.code === 'Escape') {
        if (buildModeRef.current) setBuildMode(null);
        else if (spellModeRef.current) setSpellMode(null);
        else {
          setSelectedUnitIds([]);
          setSelectedBuildingId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showNewGameModal, refreshHud]);

  const handleStartNewGame = (config: GameConfig) => {
    const nextState = createNewGame(config);
    nextState.timeScale = 1;
    stateRef.current = nextState;
    sceneRef.current?.setState(nextState, true);
    setBuildMode(null);
    setSpellMode(null);
    setSelectedUnitIds([]);
    setSelectedBuildingId(null);
    setShowNewGameModal(false);
    setDismissedOutcome(false);
    soundEngine.playEraAdvance();
    refreshHud();
  };

  const handleLoadSave = () => {
    const loaded = loadGameState();
    if (!loaded) {
      showToast('Nessun salvataggio compatibile trovato', 'warn');
      return;
    }
    loaded.timeScale = 1;
    stateRef.current = loaded;
    sceneRef.current?.setState(loaded, true);
    setBuildMode(null);
    setSpellMode(null);
    setSelectedUnitIds([]);
    setSelectedBuildingId(null);
    setShowNewGameModal(false);
    setDismissedOutcome(false);
    showToast('Partita salvata caricata!', 'good');
    refreshHud();
  };

  const handleSaveManual = () => {
    if (saveGameState(stateRef.current)) {
      setSavedExists(true);
      soundEngine.playClick();
      showToast('Partita salvata in locale!', 'good');
    } else {
      showToast('Impossibile salvare la partita', 'warn');
    }
  };

  const handleSelectIdleVillager = () => {
    const idle = getIdleVillagers(stateRef.current, 'player');
    if (idle.length === 0) {
      const allV = stateRef.current.units.filter(
        (u) => u.factionId === 'player' && u.type === 'villager'
      );
      if (allV.length > 0) {
        setSelectedUnitIds([allV[0].id]);
        setSelectedBuildingId(null);
        sceneRef.current?.focusOn(allV[0].x, allV[0].z);
        showToast('Tutti i tuoi Artigiani stanno già lavorando!', 'good');
      } else {
        showToast('Nessun Artigiano disponibile: addestrane dal Municipio', 'info');
      }
      return;
    }
    const chosen = idle[0];
    setBuildMode(null);
    setSpellMode(null);
    setSelectedBuildingId(null);
    setSelectedUnitIds([chosen.id]);
    sceneRef.current?.focusOn(chosen.x, chosen.z);
    soundEngine.playClick();
  };

  const handleTutorialQuickAction = (step: number) => {
    const st = stateRef.current;
    const player = getPlayerFaction(st);
    if (step === 0) {
      sceneRef.current?.focusOn(player.homeX, player.homeZ);
    } else if (step === 1) {
      handleSelectIdleVillager();
    } else if (step === 2) {
      setDockCollapsed(false);
      setDockTab('build');
    } else if (step === 3) {
      setDockCollapsed(false);
      setDockTab('research');
    } else if (step === 4) {
      setDockCollapsed(false);
      setDockTab('build');
      setBuildMode('wall');
    }
  };

  const handleTrainUnit = (unitType: UnitType) => {
    const res = trainUnit(
      stateRef.current,
      'player',
      unitType,
      selectedBuildingId ?? undefined
    );
    if (!res.ok && res.reason) {
      showToast(res.reason, 'warn');
    } else {
      refreshHud();
    }
  };

  const handleAdvanceEra = () => {
    const res = advanceEra(stateRef.current, 'player');
    if (!res.ok && res.reason) {
      showToast(res.reason, 'warn');
    } else {
      showToast(`Benvenuto nell’Era ${stateRef.current.factions[0].era}!`, 'good');
      refreshHud();
    }
  };

  const handleSelectAllArmy = () => {
    const ids = stateRef.current.units
      .filter((u) => u.factionId === 'player' && !UNIT_SPECS[u.type].isGatherer)
      .map((u) => u.id);
    if (ids.length === 0) {
      showToast('Nessuna guardia o esploratore disponibile', 'info');
      return;
    }
    setBuildMode(null);
    setSpellMode(null);
    setSelectedBuildingId(null);
    setSelectedUnitIds(ids);
    soundEngine.playClick();
  };

  const handleSelectAllVillagers = () => {
    const ids = stateRef.current.units
      .filter((u) => u.factionId === 'player' && UNIT_SPECS[u.type].isGatherer)
      .map((u) => u.id);
    if (ids.length === 0) {
      showToast('Nessun Artigiano disponibile', 'info');
      return;
    }
    setBuildMode(null);
    setSpellMode(null);
    setSelectedBuildingId(null);
    setSelectedUnitIds(ids);
    soundEngine.playClick();
  };

  const state = stateRef.current;
  const player = getPlayerFaction(state);
  const pop = getFactionPop(state, player.id);
  const idleVillagersCount = getIdleVillagers(state, player.id).length;
  const warCount = state.factions.filter(
    (f) => !f.isPlayer && !f.eliminated && isAtWar(state, player.id, f.id)
  ).length;

  const selectedUnits = state.units.filter((u) => selectedUnitIds.includes(u.id));
  const selectedBuilding = selectedBuildingId
    ? state.buildings.find((b) => b.id === selectedBuildingId) ?? null
    : null;
  const latestEvent = state.events[0] ?? null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#14110E]">
      {/* Dedicated Isolated Full-Viewport WebGL Canvas Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {/* Handcrafted Top Resource & Pace Ledger */}
      <TopBar
        state={state}
        player={player}
        pop={pop}
        idleVillagersCount={idleVillagersCount}
        warCount={warCount}
        muted={muted}
        onSetTimeScale={(scale) => {
          state.timeScale = scale;
          soundEngine.playClick();
          refreshHud();
        }}
        onSelectIdleVillager={handleSelectIdleVillager}
        onOpenResearchTab={() => {
          setDockCollapsed(false);
          setDockTab('research');
        }}
        onOpenDiplomacyTab={() => {
          setDockCollapsed(false);
          setDockTab('diplomacy');
        }}
        onToggleMute={() => {
          const next = !muted;
          setMuted(next);
          soundEngine.setMuted(next);
        }}
        onSave={handleSaveManual}
        onOpenMenu={() => setShowNewGameModal(true)}
        onCenterHome={() => sceneRef.current?.focusOn(player.homeX, player.homeZ)}
        onRotateCamera={(dir) => sceneRef.current?.rotateCamera(dir)}
        onToggleTutorial={() => {
          if (state.tutorial.active) {
            state.tutorial.active = false;
          } else {
            state.tutorial.active = true;
            if (state.tutorial.step >= 5) state.tutorial.step = 0;
          }
          refreshHud();
        }}
      />

      {/* Aged-Parchment Apprenticeship Guide */}
      {!showNewGameModal && (
        <TutorialOverlay
          tutorial={state.tutorial}
          onNextStep={() => {
            advanceTutorialManual(state);
            refreshHud();
          }}
          onSkip={() => {
            skipTutorial(state);
            refreshHud();
          }}
          onQuickAction={handleTutorialQuickAction}
        />
      )}

      {/* Tactical Pause Banner & Event Strip */}
      <div className="pointer-events-none fixed top-[64px] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[92vw]">
        {state.timeScale === 0 && !showNewGameModal && state.outcome === 'playing' && (
          <div className="rounded-lg hud-frame border-[#D8A756] px-4 py-1.5 text-xs font-bold text-[#F5D68E] text-center">
            Pausa Tattica — Pianifica cantieri, professioni, ricerche e mura · Premi Spazio per riprendere
          </div>
        )}

        {toast && (
          <div
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold shadow-lg border ${
              toast.tone === 'warn'
                ? 'wax-seal'
                : toast.tone === 'good'
                  ? 'bg-[#213B28] border-[#5CA36E] text-[#DDF5E3]'
                  : 'hud-frame text-[#F6EBD4]'
            }`}
          >
            {toast.text}
          </div>
        )}

        {!toast && latestEvent && state.time - latestEvent.time < 7 && !showNewGameModal && (
          <div
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold shadow-md border ${
              latestEvent.severity === 'danger'
                ? 'wax-seal'
                : latestEvent.severity === 'warning'
                  ? 'bg-[#3D2C14] border-[#C99746] text-[#F7DFB0]'
                  : latestEvent.severity === 'success'
                    ? 'bg-[#213B28] border-[#5CA36E] text-[#DDF5E3]'
                    : 'hud-frame text-[#EFE5D1]'
            }`}
          >
            {latestEvent.message}
          </div>
        )}
      </div>

      {/* Single Unified Master-Builder Command Table (Zero Extra Gameplay Modals!) */}
      <BottomDock
        state={state}
        player={player}
        activeTab={dockTab}
        collapsed={dockCollapsed}
        buildMode={buildMode}
        spellMode={spellMode}
        selectedUnits={selectedUnits}
        selectedBuilding={selectedBuilding}
        touchOrderMode={touchOrderMode}
        diplomacyFeedback={diplomacyFeedback}
        onChangeTab={(tab) => {
          setDockTab(tab);
          if (tab !== 'build') setBuildMode(null);
          if (tab !== 'magic') setSpellMode(null);
          if (tab === 'diplomacy') setDiplomacyFeedback(null);
        }}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        onSelectBuildMode={(type) => {
          setSpellMode(null);
          setBuildMode(type);
        }}
        onSelectSpellMode={(sp) => {
          setBuildMode(null);
          setSpellMode(sp);
        }}
        onTrainUnit={handleTrainUnit}
        onAdvanceEra={handleAdvanceEra}
        onSelectAllArmy={handleSelectAllArmy}
        onSelectAllVillagers={handleSelectAllVillagers}
        onFocusUnit={(u) => {
          setSelectedBuildingId(null);
          setSelectedUnitIds([u.id]);
          sceneRef.current?.focusOn(u.x, u.z);
          soundEngine.playClick();
        }}
        onSetUnitProfession={(unitId, prof) => {
          setUnitProfession(state, unitId, prof);
          refreshHud();
        }}
        onAssignWorker={(bldId) => {
          const res = assignVillagerToBuilding(state, bldId);
          if (!res.ok && res.reason) showToast(res.reason, 'warn');
          else showToast('Artigiano assegnato alla struttura!', 'good');
          refreshHud();
        }}
        onUnassignWorker={(bldId) => {
          unassignVillagerFromBuilding(state, bldId);
          refreshHud();
        }}
        onSendBuilder={(bldId) => {
          const res = assignBuilderToBuilding(state, bldId);
          if (!res.ok && res.reason) showToast(res.reason, 'warn');
          else showToast('Costruttore inviato al cantiere!', 'good');
          refreshHud();
        }}
        onStartUpgrade={(bldId) => {
          const res = startBuildingUpgrade(state, bldId);
          if (!res.ok && res.reason) showToast(res.reason, 'warn');
          else showToast('Cantiere di perfezionamento aperto!', 'good');
          refreshHud();
        }}
        onSelectResearch={(techId) => {
          const res = selectResearchTech(state, techId);
          if (!res.ok && res.reason) showToast(res.reason, 'warn');
          else showToast('Progetto di ricerca selezionato in Accademia!', 'good');
          refreshHud();
        }}
        onSendGift={(fid) => {
          const res = sendDiplomaticGift(state, fid);
          setDiplomacyFeedback(
            res.ok
              ? 'Dono inviato! Le relazioni sono migliorate.'
              : res.reason ?? 'Azione non riuscita'
          );
          refreshHud();
        }}
        onProposePeaceOrTrade={(fid) => {
          const res = proposePeaceOrTrade(state, fid);
          setDiplomacyFeedback(res.message);
          refreshHud();
        }}
        onDeclareWar={(fid) => {
          declareWar(state, player.id, fid);
          setDiplomacyFeedback('Guerra dichiarata! Prepara le mura e la guardia.');
          refreshHud();
        }}
        onLocateFaction={(x, z) => sceneRef.current?.focusOn(x, z)}
        onToggleTouchOrderMode={() => setTouchOrderMode((v) => !v)}
        onDemolishBuilding={(id) => {
          if (demolishBuilding(state, player.id, id)) {
            setSelectedBuildingId(null);
            showToast('Struttura demolita (+50% materiali recuperati)', 'info');
            refreshHud();
          }
        }}
        onClearSelection={() => {
          setSelectedUnitIds([]);
          setSelectedBuildingId(null);
        }}
      />

      {/* Cartography Minimap with Fog of War */}
      <Minimap
        state={state}
        onFocusTile={(x, z) => sceneRef.current?.focusOn(x, z)}
      />

      {/* Initial Setup Overlay */}
      {showNewGameModal && (
        <NewGameModal
          initialConfig={state.config}
          hasSave={savedExists}
          canDismiss={state.time > 0}
          onStartGame={handleStartNewGame}
          onLoadSave={handleLoadSave}
          onClose={() => {
            state.timeScale = 1;
            setShowNewGameModal(false);
            refreshHud();
          }}
        />
      )}

      {/* Match Outcome Summary */}
      {!dismissedOutcome && state.outcome !== 'playing' && (
        <OutcomeModal
          state={state}
          player={player}
          onNewGame={() => {
            setDismissedOutcome(true);
            setShowNewGameModal(true);
          }}
          onContinueExplore={() => {
            setDismissedOutcome(true);
          }}
        />
      )}
    </div>
  );
}
