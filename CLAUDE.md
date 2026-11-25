# Istruzioni per Claude — Voxelonia

- Rispondi in italiano.
- Questo repo è l'unica fonte del codice: non si modifica più in Google AI Studio.
- Visione e stile: `docs/art-direction.md`. Prompt e registro immagini: `docs/flow-prompts.md`.
- Immagini con Google Flow (browser integrato), risparmiando crediti:
  un output per generazione, modificare invece di rigenerare, usare il frame di stile
  approvato come riferimento, niente video fino al trailer, annotare ogni generazione nel
  registro. Chiedere conferma prima di una serie di generazioni.
- UI: testi e layout in CSS; da Flow solo cornici, icone, ritratti, illustrazioni.
- Il progetto è agli inizi: proporre, mostrare il risultato e far scegliere all'utente
  prima di decisioni grandi.
- Prima di ogni commit: `npm run lint` e `npm run build` devono passare.
