# Diario di lavoro

## 2026-11-26 — stato a fine sessione

**Fatto (tutto nel laboratorio, `npm run dev` → http://localhost:3000/lab.html):**
- Frame di stile (villaggio) e frame di battaglia scelti in Flow.
- Unità voxel animate ricavate dalle schede Flow: lanciere, arciere (tiro con braccia
  puntate su arco e corda), fanteria pesante (spada + scudo a torre), cavallo + cavaliere
  (passo, galoppo, carica). Colore di tribù automatico (rosso → blu).
- Casa del villaggio su piazzole di terreno spianate.
- Strumenti: `tools/sheet_to_png.py` (scontorno), `tools/png_to_voxels.py` (modello 3D a parti).

**Da decidere alla ripresa:**
1. Altri edifici (caserma, fattoria, granaio, palizzata) oppure
2. portare terreno, luce e unità nuove nel gioco vero (che usa ancora i vecchi modelli).

**Note aperte:**
- Modelli degli edifici pesanti (la casa è 1,4 MB): serve un formato più compatto.
- Pareti in ombra con il sole in controluce: regolare la luce.
- Nuca dell'arciere: il nodo della fascia sembra un piccolo viso.
- Flow: immagini 0 crediti, video 24 crediti l'uno (720p, 8 s). Lasciare il pannello su Immagine.
