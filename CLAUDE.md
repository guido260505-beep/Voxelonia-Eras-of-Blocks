# Istruzioni per Claude — Voxelonia

- Rispondi in italiano.
- Questo repo è l'unica fonte del codice: non si modifica più in Google AI Studio.
- Visione e stile: `docs/art-direction.md`. Prompt e registro immagini: `docs/flow-prompts.md`.
- Immagini con Google Flow (browser integrato), risparmiando crediti:
  le immagini costano 0 crediti sul piano PRO (varianti ×2–×4 ok per gli asset importanti),
  modificare invece di rigenerare, usare il frame di stile
  approvato come riferimento, niente video fino al trailer, annotare ogni generazione nel
  registro. Chiedere conferma prima di una serie di generazioni.
- Nel browser lavoriamo insieme: se l'utente clicca o scrive nella pagina, fermarsi,
  non annullare le sue scelte e chiedere prima di continuare.
- UI: testi e layout in CSS; da Flow solo cornici, icone, ritratti, illustrazioni.
- Il progetto è agli inizi: proporre, mostrare il risultato e far scegliere all'utente
  prima di decisioni grandi.
- Prima di ogni commit: `npm run lint` e `npm run build` devono passare.
