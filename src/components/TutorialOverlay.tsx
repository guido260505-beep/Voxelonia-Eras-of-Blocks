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
    title: '1. Your Town & the Slow Pace',
    body: 'The blue Town Hall with the gold frieze is your capital. Move with W/A/S/D or by dragging the map, and use 0.5x or Pause (Space) at the top to plan at your leisure.',
    actionLabel: 'Center on Town',
  },
  {
    title: '2. Trades & Manual Gathering',
    body: 'Every Artisan has a name, portrait and trade! Select an Artisan, pick their profession in the panel at the bottom left, then right-click Forests, Fields or Rocks.',
    actionLabel: 'Select Artisan',
  },
  {
    title: '3. Construction Sites Built by Workers',
    body: 'Every building starts as a construction site (scaffolding at 0%): only Artisans on site can raise and upgrade it! Open Build and place a Lumber Camp or an Academy.',
    actionLabel: 'Open Build',
  },
  {
    title: '4. Research Academy & Intermediate Steps',
    body: 'Build the Research Academy and assign a Scholar: only by studying the intermediate technologies can you improve your town and unlock the Bronze Age.',
    actionLabel: 'Open Research Tab',
  },
  {
    title: '5. Draw Walls & Explore the Fog',
    body: 'Use "Defensive Walls" in Build, dragging the cursor to trace continuous city walls, and send your Scout into the fog to discover lands and rival civilizations!',
    actionLabel: 'Draw Walls',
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
            Apprenticeship ({tutorial.step + 1}/{STEPS.length})
          </span>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="text-[11px] font-semibold text-[#6F5A3E] hover:text-[#2C2115] flex items-center gap-0.5 cursor-pointer"
          title="Close guide"
        >
          <span>Skip</span>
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
          <span>{tutorial.step === STEPS.length - 1 ? 'Finish' : 'Next'}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
