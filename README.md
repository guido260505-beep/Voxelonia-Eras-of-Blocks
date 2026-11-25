# Voxelonia: Ere a Blocchi

Strategico-gestionale a voxel con mappa vasta, più tribù, progressione lenta attraverso le ere,
automazione e combattimento animato. Obiettivo: pubblicazione su Steam.

## Avvio in locale

Requisiti: Node.js 22+.

```powershell
npm install
npm run dev
```

Il gioco gira su http://localhost:3000; il laboratorio (terreno, luce, unità voxel animate,
battaglia di prova) su http://localhost:3000/lab.html.

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run dev` | Server di sviluppo con ricaricamento automatico |
| `npm run build` | Build di produzione in `dist/` |
| `npm run lint` | Controllo dei tipi TypeScript |

## Struttura

- `src/game/` — simulazione, generazione mappa, pathfinding, rendering Three.js
- `src/components/` — interfaccia React
- `src/assets/` — immagini (ritratti, concept, texture)
- `docs/` — direzione artistica, libreria di prompt per Google Flow, design di gioco

## Workflow

- Il codice si modifica solo qui (Claude Code + git), non più in AI Studio.
- Le immagini si generano con Google Flow seguendo `docs/art-direction.md`;
  i file scelti vanno in `src/assets/` e i prompt usati in `docs/flow-prompts.md`.
