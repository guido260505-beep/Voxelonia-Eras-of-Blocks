import { CheckCircle2, ChevronRight, Compass, X } from 'lucide-react';
import { TutorialState } from '../game/types';

interface TutorialOverlayProps {
  tutorial: TutorialState;
  onNextStep: () => void;
  onSkip: () => void;
  onQuickAction?: (step: number) => void;
}

const STEPS = [
  {
    title: '1. Il Borgo & il Ritmo Lento',
    body: 'Il Municipio blu con il fregio d’oro è la tua capitale. Muoviti con W/A/S/D o trascinando la mappa, e usa 0.5x o Pausa (Spazio) in alto per pianificare con calma.',
    actionLabel: 'Centra sul Borgo',
  },
  {
    title: '2. Mestieri & Raccolta Manuale',
    body: 'Ogni Artigiano ha nome, ritratto e mestiere! Seleziona un Artigiano, scegli la sua professione nella scheda in basso a sinistra e fai clic destro su Foreste, Campi o Rocce.',
    actionLabel: 'Seleziona Artigiano',
  },
  {
    title: '3. Cantieri costruiti dai Lavoratori',
    body: 'Ogni edificio nasce come Cantiere (impalcatura allo 0%): solo gli Artigiani sul posto lo erigono e lo perfezionano! Apri Costruisci e posiziona una Falegnameria o un’Accademia.',
    actionLabel: 'Apri Costruisci',
  },
  {
    title: '4. Accademia di Ricerca & Step Intermedi',
    body: 'Costruisci l’Accademia di Ricerca e assegna uno Studioso: solo studiando le tecnologie intermedie potrai perfezionare il borgo e sbloccare l’Era del Bronzo.',
    actionLabel: 'Apri Scheda Ricerca',
  },
  {
    title: '5. Disegna Mura & Esplora la Nebbia',
    body: 'Usa "Mura Difensive" in Costruisci trascinando il cursore per tracciare cinte murarie continue, e manda il tuo Esploratore nella nebbia per scoprire terre e civiltà rivali!',
    actionLabel: 'Disegna Mura',
  },
];

export function TutorialOverlay({
  tutorial,
  onNextStep,
  onSkip,
  onQuickAction,
}: TutorialOverlayProps) {
  if (!tutorial.active || tutorial.step >= STEPS.length) return null;

  const current = STEPS[tutorial.step];

  return (
    <aside className="pointer-events-auto fixed top-[68px] left-2.5 z-20 w-[min(336px,90vw)] rounded-xl parchment-card p-3.5">
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#BBA06F]">
        <div className="flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-[#8B5A2B] shrink-0" />
          <span className="font-display text-sm font-bold text-[#2C2115]">
            Apprendistato ({tutorial.step + 1}/{STEPS.length})
          </span>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="text-[11px] font-semibold text-[#6F5A3E] hover:text-[#2C2115] flex items-center gap-0.5 cursor-pointer"
          title="Chiudi guida"
        >
          <span>Salta</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-1 my-2">
        {STEPS.map((_, idx) => (
          <div
            key={idx}
            className={`h-1.5 flex-1 rounded-xs transition-colors ${
              idx < tutorial.step
                ? 'bg-[#3D7A4A]'
                : idx === tutorial.step
                  ? 'bg-[#B37927]'
                  : 'bg-[#CDB994]'
            }`}
          />
        ))}
      </div>

      <h3 className="text-xs font-bold text-[#241A10] flex items-center gap-1.5">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#9C661F] shrink-0" />
        <span>{current.title}</span>
      </h3>
      <p className="text-[11px] text-[#463623] mt-1 leading-relaxed">{current.body}</p>

      <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-[#C9B288]">
        {onQuickAction && (
          <button
            type="button"
            onClick={() => onQuickAction(tutorial.step)}
            className="px-2.5 py-1.5 rounded-md parchment-inset text-[11px] font-bold text-[#2B4E7E] hover:bg-[#DFC99E] cursor-pointer whitespace-nowrap"
          >
            {current.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onNextStep}
          className="ml-auto flex items-center gap-1 px-3 py-1.5 rounded-md hud-btn-brass text-[11px] font-bold cursor-pointer whitespace-nowrap"
        >
          <span>{tutorial.step === STEPS.length - 1 ? 'Completa' : 'Avanti'}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
