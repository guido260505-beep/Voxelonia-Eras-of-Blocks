import {
  BookOpen,
  FastForward,
  Flag,
  HelpCircle,
  Home,
  Menu,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ERA_SPECS, Faction, GameState, TECH_SPECS } from '../game/types';

interface TopBarProps {
  state: GameState;
  player: Faction;
  pop: { used: number; cap: number };
  idleVillagersCount: number;
  warCount: number;
  muted: boolean;
  onSetTimeScale: (scale: 0 | 0.5 | 1 | 2) => void;
  onSelectIdleVillager: () => void;
  onOpenResearchTab: () => void;
  onOpenDiplomacyTab: () => void;
  onToggleMute: () => void;
  onSave: () => void;
  onOpenMenu: () => void;
  onCenterHome: () => void;
  onRotateCamera: (dir: -1 | 1) => void;
  onToggleTutorial: () => void;
}

export function TopBar({
  state,
  player,
  pop,
  idleVillagersCount,
  warCount,
  muted,
  onSetTimeScale,
  onSelectIdleVillager,
  onOpenResearchTab,
  onOpenDiplomacyTab,
  onToggleMute,
  onSave,
  onOpenMenu,
  onCenterHome,
  onRotateCamera,
  onToggleTutorial,
}: TopBarProps) {
  const era = ERA_SPECS[player.era];
  const isPaused = state.timeScale === 0;
  const activeTech = player.activeTechId ? TECH_SPECS[player.activeTechId] : null;
  const techPct = activeTech
    ? Math.min(100, Math.round((player.activeTechProgress / activeTech.researchCost) * 100))
    : 0;

  return (
    <header className="pointer-events-auto fixed top-2.5 left-2.5 right-2.5 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl hud-frame px-3 py-1.5">
      {/* Zone 1: Village Identity + Material Resource Ledger */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 min-w-0">
        <button
          type="button"
          onClick={onCenterHome}
          className="flex items-center gap-2 rounded-lg hud-plate px-2.5 py-1 hover:border-[#C99746] transition-colors cursor-pointer shrink-0"
          title="Centra sul tuo Municipio (C)"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2B5B9E] border border-[#DFB56A] shadow-inner">
            <Home className="w-3.5 h-3.5 text-[#F6EBD4]" />
          </span>
          <div className="text-left leading-tight">
            <div className="font-display text-xs font-bold text-[#F6EBD4] whitespace-nowrap">
              {state.architecture.projectName || 'Il Tuo Borgo'}
            </div>
            <div className="text-[10px] font-semibold text-[#D8A756] whitespace-nowrap">
              Era {player.era}: {era.shortName}
            </div>
          </div>
        </button>

        {/* Tactile Material Ledger */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <div
            className="flex items-center gap-1.5 rounded-md bg-[#16120F] border border-[#4B3D2A] px-2 py-1 whitespace-nowrap"
            title="Legno — Foreste o Falegnameria con Boscaioli"
          >
            <span className="inline-block w-2.5 h-2.5 rounded-xs bg-[#8F5B2D] border border-[#D4A76A]/50" />
            <span className="text-[#B6A78E] text-[11px]">Legno</span>
            <span className="font-mono-num font-semibold text-[#F6EBD4]">
              {Math.floor(player.resources.wood)}
            </span>
          </div>

          <div
            className="flex items-center gap-1.5 rounded-md bg-[#16120F] border border-[#4B3D2A] px-2 py-1 whitespace-nowrap"
            title="Cibo — Campi fertili o Fattoria con Contadini"
          >
            <span className="inline-block w-2.5 h-2.5 rounded-xs bg-[#CA9428] border border-[#F5D68A]/50" />
            <span className="text-[#B6A78E] text-[11px]">Cibo</span>
            <span className="font-mono-num font-semibold text-[#F6EBD4]">
              {Math.floor(player.resources.food)}
            </span>
          </div>

          <div
            className="flex items-center gap-1.5 rounded-md bg-[#16120F] border border-[#4B3D2A] px-2 py-1 whitespace-nowrap"
            title="Pietra — Rocce o Miniera con Minatori"
          >
            <span className="inline-block w-2.5 h-2.5 rounded-xs bg-[#8893A0] border border-slate-200/40" />
            <span className="text-[#B6A78E] text-[11px]">Pietra</span>
            <span className="font-mono-num font-semibold text-[#F6EBD4]">
              {Math.floor(player.resources.stone)}
            </span>
          </div>

          <div
            className="flex items-center gap-1.5 rounded-md bg-[#16120F] border border-[#4B3D2A] px-2 py-1 whitespace-nowrap"
            title="Oro — Giacimenti, Miniere o Mercato"
          >
            <span className="inline-block w-2.5 h-2.5 rounded-xs bg-[#D99B26] border border-amber-100/60" />
            <span className="text-[#B6A78E] text-[11px]">Oro</span>
            <span className="font-mono-num font-semibold text-[#E8B858]">
              {Math.floor(player.resources.gold)}
            </span>
          </div>

          <div
            className="flex items-center gap-1.5 rounded-md bg-[#1D1624] border border-[#5D4278] px-2 py-1 whitespace-nowrap"
            title="Mana Arcano — Cristalli o Santuario con Mistici"
          >
            <Sparkles className="w-3 h-3 text-[#C49CF5]" />
            <span className="text-[#C5B2D9] text-[11px]">Mana</span>
            <span className="font-mono-num font-semibold text-[#E3CEFA]">
              {Math.floor(player.resources.mana)}
            </span>
          </div>

          {/* Population & Idle Artisans */}
          <button
            type="button"
            onClick={onSelectIdleVillager}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              idleVillagersCount > 0
                ? 'bg-[#3C2B16] border-[#C99746] text-[#F5D68E] hover:bg-[#4D381C]'
                : 'bg-[#16120F] border-[#4B3D2A] text-[#D8CBB3] hover:border-[#8F7347]'
            }`}
            title="Clicca per selezionare un Artigiano libero"
          >
            <Users className="w-3.5 h-3.5 text-[#D8A756]" />
            <span className="font-mono-num">
              {pop.used}/{pop.cap}
            </span>
            {idleVillagersCount > 0 && (
              <>
                <span aria-hidden="true" className="text-[#9E7B44]">
                  ·
                </span>
                <span className="text-[#F5C663]">{idleVillagersCount} liberi</span>
              </>
            )}
          </button>

          {/* Compact Active Research Ledger Pill-Free Indicator */}
          <button
            type="button"
            onClick={onOpenResearchTab}
            className="hidden md:flex items-center gap-1.5 rounded-md bg-[#171A21] border border-[#475A78] px-2.5 py-1 text-xs font-semibold text-[#CBD9ED] hover:border-[#789CD0] transition-colors cursor-pointer whitespace-nowrap"
            title="Apri la scheda Ricerca nel Tavolo di Comando"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#8AB4F8]" />
            <span className="max-w-[130px] truncate">
              {activeTech ? activeTech.name : 'Scegli Ricerca'}
            </span>
            {activeTech && (
              <span className="font-mono-num text-[11px] text-[#E8B858]">{techPct}%</span>
            )}
          </button>
        </div>
      </div>

      {/* Zone 2: Contemplative Time Controls (Pausa / 0.5x / 1x / 2x) + Utility */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          className="flex items-center rounded-lg bg-[#14110E] p-0.5 border border-[#4B3D2A]"
          role="group"
          aria-label="Ritmo simulazione e pausa tattica"
        >
          <button
            type="button"
            onClick={() => onSetTimeScale(0)}
            className={`flex items-center gap-1 px-2 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isPaused ? 'hud-btn-brass' : 'text-[#BFB29C] hover:text-white hover:bg-white/5'
            }`}
            title="Pausa Tattica (Spazio)"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Pausa</span>
          </button>
          <button
            type="button"
            onClick={() => onSetTimeScale(0.5)}
            className={`px-2 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              state.timeScale === 0.5
                ? 'bg-[#3C5F8C] text-[#F6EBD4]'
                : 'text-[#BFB29C] hover:text-white hover:bg-white/5'
            }`}
            title="Ritmo Lento e Contemplativo (0.5x)"
          >
            0.5x
          </button>
          <button
            type="button"
            onClick={() => onSetTimeScale(1)}
            className={`flex items-center gap-1 px-2 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              state.timeScale === 1
                ? 'bg-[#3C5F8C] text-[#F6EBD4]'
                : 'text-[#BFB29C] hover:text-white hover:bg-white/5'
            }`}
            title="Ritmo Normale (1x)"
          >
            <Play className="w-3 h-3" />
            <span>1x</span>
          </button>
          <button
            type="button"
            onClick={() => onSetTimeScale(2)}
            className={`flex items-center gap-1 px-2 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              state.timeScale === 2
                ? 'bg-[#3C5F8C] text-[#F6EBD4]'
                : 'text-[#BFB29C] hover:text-white hover:bg-white/5'
            }`}
            title="Velocità Rapida (2x)"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>2x</span>
          </button>
        </div>

        <div className="hidden xl:flex items-center gap-1">
          <button
            type="button"
            onClick={() => onRotateCamera(-1)}
            className="p-2 rounded-lg hud-plate text-[#CFC3AE] hover:text-white cursor-pointer"
            title="Ruota visuale a sinistra (Q)"
            aria-label="Ruota visuale a sinistra"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRotateCamera(1)}
            className="p-2 rounded-lg hud-plate text-[#CFC3AE] hover:text-white cursor-pointer"
            title="Ruota visuale a destra (E)"
            aria-label="Ruota visuale a destra"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {warCount > 0 && (
          <button
            type="button"
            onClick={onOpenDiplomacyTab}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg wax-seal whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Guerra ({warCount})</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTutorial}
          className="p-2 rounded-lg hud-plate text-[#DFB56A] hover:text-white cursor-pointer"
          title="Guida del Capomastro"
          aria-label="Guida del Capomastro"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="p-2 rounded-lg hud-plate text-[#CFC3AE] hover:text-white cursor-pointer"
          title={muted ? 'Attiva Audio' : 'Silenzia Audio'}
          aria-label={muted ? 'Attiva Audio' : 'Silenzia Audio'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onSave}
          className="p-2 rounded-lg hud-plate text-[#CFC3AE] hover:text-white cursor-pointer"
          title="Salva Partita"
          aria-label="Salva Partita"
        >
          <Save className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenMenu}
          className="p-2 rounded-lg hud-plate text-[#CFC3AE] hover:text-white cursor-pointer"
          title="Menu & Nuova Partita"
          aria-label="Menu e Nuova Partita"
        >
          <Menu className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
