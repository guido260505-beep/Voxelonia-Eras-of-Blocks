import { BookOpen, Dice5, Play, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { DIFFICULTY_CONFIGS, DifficultyId, GameConfig, MapSizeId, PORTRAITS } from '../game/types';

interface NewGameModalProps {
  initialConfig: GameConfig;
  hasSave: boolean;
  canDismiss: boolean;
  onStartGame: (config: GameConfig) => void;
  onLoadSave: () => void;
  onClose: () => void;
}

export function NewGameModal({
  initialConfig,
  hasSave,
  canDismiss,
  onStartGame,
  onLoadSave,
  onClose,
}: NewGameModalProps) {
  const [difficulty, setDifficulty] = useState<DifficultyId>(initialConfig.difficulty);
  const [rivalCount, setRivalCount] = useState<2 | 3>(initialConfig.rivalCount);
  const [mapSize, setMapSize] = useState<MapSizeId>(initialConfig.mapSize);
  const [seed, setSeed] = useState<number>(initialConfig.seed);
  const [enableTutorial, setEnableTutorial] = useState<boolean>(initialConfig.enableTutorial);

  const randomizeSeed = () => {
    setSeed(Math.floor(1000 + Math.random() * 89999));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0A08]/80 p-4">
      <div className="w-full max-w-xl rounded-2xl hud-frame overflow-hidden">
        {/* Handcrafted Architectural Blueprint Banner */}
        <div className="relative h-36 w-full bg-[#E9DAB8] border-b border-[#6B5638] overflow-hidden">
          <img
            src={PORTRAITS.blueprint}
            alt="Progetto architettonico su pergamena del Borgo e dell’Accademia di Voxelonia"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#191512] via-[#191512]/50 to-transparent" />
          {canDismiss && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3 right-3 p-2 rounded-lg hud-plate text-[#EFE5D1] hover:text-white cursor-pointer"
              aria-label="Torna alla partita"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="absolute bottom-3 left-5 right-5">
            <h1 className="font-display text-3xl font-bold text-[#F7EEDB] tracking-tight leading-none drop-shadow">
              Voxelonia · Ere & Mestieri
            </h1>
            <p className="text-xs text-[#E4D6BD] mt-1 leading-snug max-w-lg">
              Sviluppo lento e artigianale: guida mestieri, erigi cantieri e mura, ricerca in Accademia e progetta lo stile architettonico del tuo borgo.
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Difficulty Selector */}
          <div>
            <label className="block text-xs font-bold text-[#E5D4B3] mb-2">
              Ritmo & Difficoltà Civiltà Rivali (PvE)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['easy', 'normal', 'hard'] as DifficultyId[]).map((id) => {
                const cfg = DIFFICULTY_CONFIGS[id];
                const active = difficulty === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDifficulty(id)}
                    className={`rounded-lg p-2.5 text-left transition-colors cursor-pointer ${
                      active ? 'hud-plate-active text-white' : 'hud-plate text-[#D6C8B0]'
                    }`}
                  >
                    <div className="text-xs font-bold">{cfg.label}</div>
                    <div className="text-[11px] text-[#ACA08A] mt-0.5 leading-tight">
                      {id === 'easy'
                        ? 'Sviluppo calmo'
                        : id === 'normal'
                          ? 'Progressione graduale'
                          : 'Sfida serrata'}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#B8A990] mt-1.5">
              {DIFFICULTY_CONFIGS[difficulty].description}
            </p>
          </div>

          {/* Rivals & Continent Size */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#E5D4B3] mb-1.5">
                Civiltà Rivali
              </label>
              <div className="flex items-center gap-1 bg-[#14110E] p-1 rounded-lg border border-[#4B3D2A]">
                {([2, 3] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setRivalCount(count)}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                      rivalCount === count ? 'hud-btn-brass' : 'text-[#C8B99F] hover:text-white'
                    }`}
                  >
                    {count} Rivali
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#E5D4B3] mb-1.5">
                Estensione Continente
              </label>
              <div className="flex items-center gap-1 bg-[#14110E] p-1 rounded-lg border border-[#4B3D2A]">
                {(['large', 'epic'] as MapSizeId[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setMapSize(sz)}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                      mapSize === sz ? 'hud-btn-brass' : 'text-[#C8B99F] hover:text-white'
                    }`}
                  >
                    {sz === 'large' ? 'Grande (64×64)' : 'Epica (80×80)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Seed & Tutorial */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex items-center justify-between gap-2 rounded-lg hud-plate px-3 py-2">
              <div>
                <div className="text-[11px] font-semibold text-[#C8B99F]">Seme Territorio</div>
                <div className="text-xs font-mono-num font-bold text-[#E8B858]">#{seed}</div>
              </div>
              <button
                type="button"
                onClick={randomizeSeed}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#14110E] border border-[#4B3D2A] text-xs font-semibold text-[#F6EBD4] hover:border-[#C99746] cursor-pointer whitespace-nowrap"
              >
                <Dice5 className="w-3.5 h-3.5 text-[#E8B858]" />
                <span>Nuovo</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setEnableTutorial((v) => !v)}
              className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                enableTutorial ? 'hud-plate-active' : 'hud-plate'
              }`}
            >
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#E8B858] shrink-0" />
                <div>
                  <div className="text-xs font-bold text-[#F6EBD4]">Apprendistato Guidato</div>
                  <div className="text-[10px] text-[#BFB29C]">
                    {enableTutorial ? 'Attivo all’avvio' : 'Disattivato'}
                  </div>
                </div>
              </div>
              <span
                className={`text-[11px] font-bold ${
                  enableTutorial ? 'text-[#E8B858]' : 'text-[#7A6F5E]'
                }`}
              >
                {enableTutorial ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Start Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                onStartGame({ seed, difficulty, rivalCount, mapSize, enableTutorial })
              }
              className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-lg hud-btn-brass font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Fonda il Borgo</span>
            </button>

            {hasSave && (
              <button
                type="button"
                onClick={onLoadSave}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg hud-plate text-[#F4EFE3] hover:border-[#C99746] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 text-[#DFB56A]" />
                <span>Riprendi Salvata</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
