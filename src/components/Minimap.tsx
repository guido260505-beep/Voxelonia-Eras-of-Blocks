import { useEffect, useRef } from 'react';
import { getFogAt } from '../game/simulation';
import { GameState, Tile } from '../game/types';

interface MinimapProps {
  state: GameState;
  onFocusTile: (x: number, z: number) => void;
}

const BIOME_HEX: Record<Tile['biome'], string> = {
  water: '#1B6691',
  sand: '#D4B776',
  grass: '#4C9A48',
  forest: '#2C6F30',
  rock: '#74808F',
  gold: '#EAB308',
  fertile: '#7CC048',
  crystal: '#A855F7',
};

export function Minimap({ state, onFocusTile }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const cellW = size / state.width;
    const cellH = size / state.height;

    ctx.fillStyle = '#0E141F';
    ctx.fillRect(0, 0, size, size);

    // Draw terrain masked by real Fog of War!
    for (let i = 0; i < state.tiles.length; i++) {
      const f = state.fog[i] ?? 0;
      if (f === 0) continue; // Unexplored remains dark mystic mist
      const t = state.tiles[i];
      ctx.fillStyle = BIOME_HEX[t.biome];
      ctx.fillRect(t.x * cellW, t.z * cellH, Math.ceil(cellW), Math.ceil(cellH));

      if (f === 1) {
        ctx.fillStyle = 'rgba(10, 15, 24, 0.5)';
        ctx.fillRect(t.x * cellW, t.z * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    // Draw buildings (only visible if player's or explored)
    for (const b of state.buildings) {
      if (b.factionId !== 'player' && getFogAt(state, b.x, b.z) === 0) continue;
      const faction = state.factions.find((f) => f.id === b.factionId);
      ctx.fillStyle = faction?.color ?? '#FFFFFF';
      const pad = b.type === 'town_hall' ? 2 : 1;
      ctx.fillRect(
        b.x * cellW - pad,
        b.z * cellH - pad,
        Math.max(3.5, cellW + pad * 2),
        Math.max(3.5, cellH + pad * 2)
      );
      if (b.type === 'town_hall') {
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(
          b.x * cellW - pad,
          b.z * cellH - pad,
          Math.max(3.5, cellW + pad * 2),
          Math.max(3.5, cellH + pad * 2)
        );
      }
    }

    // Draw units (enemy units only visible in active vision!)
    for (const u of state.units) {
      if (u.factionId !== 'player' && getFogAt(state, u.x, u.z) !== 2) continue;
      const faction = state.factions.find((f) => f.id === u.factionId);
      ctx.fillStyle = faction?.accentColor ?? '#FFFFFF';
      ctx.fillRect(u.x * cellW - 1, u.z * cellH - 1, 2.6, 2.6);
    }
  }, [state, state.time, state.buildings.length, state.units.length, state.stats.tilesExplored]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const nz = (e.clientY - rect.top) / rect.height;
    onFocusTile(nx * state.width, nz * state.height);
  };

  const exploredPct = Math.min(
    100,
    Math.round((state.stats.tilesExplored / (state.width * state.height)) * 100)
  );

  return (
    <div className="pointer-events-auto fixed bottom-2.5 right-2.5 z-20 hidden lg:flex flex-col rounded-xl hud-frame p-2">
      <div className="flex items-center justify-between px-0.5 pb-1.5 text-[11px] font-bold text-[#E5D9BF]">
        <span>Carta del Mondo</span>
        <span className="font-mono-num text-amber-300">{exploredPct}%</span>
      </div>
      <canvas
        ref={canvasRef}
        width={152}
        height={152}
        onClick={handleClick}
        className="w-[152px] h-[152px] rounded-lg cursor-crosshair border border-amber-200/25"
        title="Clicca per spostare la visuale sulla mappa"
      />
    </div>
  );
}
