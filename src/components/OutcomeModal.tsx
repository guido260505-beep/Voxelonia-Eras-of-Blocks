import { RotateCcw, Trophy, XCircle } from 'lucide-react';
import { ERA_SPECS, Faction, GameState } from '../game/types';

interface OutcomeModalProps {
  state: GameState;
  player: Faction;
  onNewGame: () => void;
  onContinueExplore: () => void;
}

export function OutcomeModal({
  state,
  player,
  onNewGame,
  onContinueExplore,
}: OutcomeModalProps) {
  if (state.outcome === 'playing') return null;

  const isVictory =
    state.outcome === 'victory_conquest' || state.outcome === 'victory_nexus';
  const minutes = Math.floor(state.time / 60);
  const seconds = Math.floor(state.time % 60);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-md rounded-2xl hud-frame p-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl hud-plate">
          {isVictory ? (
            <Trophy className="w-7 h-7 text-amber-400" />
          ) : (
            <XCircle className="w-7 h-7 text-rose-400" />
          )}
        </div>

        <h2 className="font-display text-2xl font-bold text-[#F7F1E1]">
          {state.outcome === 'victory_nexus'
            ? 'Vittoria Tecno-Magica!'
            : state.outcome === 'victory_conquest'
              ? 'Vittoria per Conquista!'
              : 'Villaggio Caduto'}
        </h2>
        <p className="text-sm text-[#C8BFA9] mt-1.5">
          {state.outcome === 'victory_nexus'
            ? 'Hai guidato il tuo villaggio fino all’Era del Futuro e completato il Nexus supremo.'
            : state.outcome === 'victory_conquest'
              ? 'Tutte le civiltà rivali del continente sono state sconfitte dal tuo esercito.'
              : 'Il tuo Municipio è stato distrutto. Riorganizza strategia, difese e magia per la rivincita!'}
        </p>

        <div className="grid grid-cols-2 gap-2.5 my-5 text-left">
          <div className="rounded-xl hud-plate p-3">
            <div className="text-[11px] text-[#ACA490]">Era Raggiunta</div>
            <div className="text-sm font-bold text-amber-300 mt-0.5">
              {ERA_SPECS[player.era].name}
            </div>
          </div>
          <div className="rounded-xl hud-plate p-3">
            <div className="text-[11px] text-[#ACA490]">Durata Partita</div>
            <div className="text-sm font-mono-num font-bold text-white mt-0.5">
              {minutes}m {seconds.toString().padStart(2, '0')}s
            </div>
          </div>
          <div className="rounded-xl hud-plate p-3">
            <div className="text-[11px] text-[#ACA490]">Edifici & Incantesimi</div>
            <div className="text-sm font-mono-num font-bold text-purple-300 mt-0.5">
              {state.stats.buildingsBuilt} / {state.stats.spellsCast}
            </div>
          </div>
          <div className="rounded-xl hud-plate p-3">
            <div className="text-[11px] text-[#ACA490]">Nemici Sconfitti</div>
            <div className="text-sm font-mono-num font-bold text-sky-300 mt-0.5">
              {state.stats.enemiesDefeated}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onNewGame}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl hud-btn-brass font-bold text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Nuova Partita</span>
          </button>
          {isVictory && (
            <button
              type="button"
              onClick={onContinueExplore}
              className="px-4 py-2.5 rounded-xl hud-plate text-[#F4EFE3] font-semibold text-sm cursor-pointer"
            >
              Osserva Mondo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
