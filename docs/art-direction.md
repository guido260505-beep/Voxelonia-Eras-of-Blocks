# Direzione artistica — Voxelonia

Documento vivo: ogni scelta visiva approvata finisce qui, così le immagini di Flow
e il rendering 3D restano coerenti.

## Idea in una frase

Un diorama a blocchi **credibile**: forme a voxel, ma luce, materiali e colori di un
paesaggio reale. Calmo, ampio, con aria e profondità. Non giocattolo, non cartoon.

## Frame di riferimento approvato

![Frame di stile](../src/assets/concept/01-style-frame-valley-village.jpg)

`src/assets/concept/01-style-frame-valley-village.jpg`: va allegato come riferimento a ogni
nuova generazione in Flow ed è l'obiettivo del rendering 3D. Cosa riprodurre:

- terreno a **gradoni di un voxel** che seguono le curve di livello (colline morbide fatte di scalini);
- fiume ampio e calmo con riflessi, sponde a gradoni;
- tetti di paglia chiari, pareti in legno e intonaco blu-grigio, palizzata di pali appuntiti;
- campi arati scuri in parcelle, sentieri di terra battuta;
- abeti a blocchi molto fitti sulle creste, montagne lontane sfumate nella foschia;
- luce bassa e calda da dietro (controluce), cielo pallido, ombre lunghe e morbide;
- abitanti piccoli ma leggibili, uno stendardo rosso come unico accento saturo.

### Frame di combattimento approvato

![Battaglia](../src/assets/concept/02-battle-clash.jpg)

`src/assets/concept/02-battle-clash.jpg`: obiettivo per il combattimento animato. Da riprodurre:
linea di lancieri compatta con scudi tondi, carica nemica che si infrange sulla linea,
**schegge di voxel** che esplodono all'impatto, frecce in volo ad arco dagli arcieri sul
gradone più alto, stendardi con il colore della tribù, nessun sangue.

> I frame 01 e 02 sono **direzioni generali**, non asset del gioco. Ogni personaggio,
> edificio e oggetto si rigenera poi singolarmente (vedi "Pipeline degli asset").

## Pipeline degli asset (un PNG per ogni cosa)

Ogni elemento del gioco ha il suo PNG dedicato, generato e approvato uno per uno.
Se uno non viene bene si rigenera solo quello.

1. **Generazione in Flow**, sempre con il frame 01 allegato come riferimento di stile:
   - unità e personaggi: scheda con vista **frontale, laterale e posteriore** affiancate,
     ortografiche, stessa scala, sfondo pieno uniforme;
   - edifici: vista frontale + laterale (+ isometrica come controllo), sfondo pieno;
   - icone, ritratti, elementi di interfaccia: singolo oggetto o griglia, sfondo pieno.
2. **Scontorno**: la scheda scelta si salva in `art/sheets/`, poi
   `python tools/sheet_to_png.py <scheda> <cartella> <nomi,separati,da,virgola>` toglie il
   verde e salva una PNG trasparente per ogni parte, da sinistra a destra
   (es. `src/assets/units/spearman-red/front.png`). Le prove scartate vanno in `art/raw/`
   (non versionata).
3. **Uso nel gioco**:
   - interfaccia (icone, ritratti, cornici): il PNG si usa così com'è;
   - unità ed edifici: il PNG è il **progetto** del modello 3D. Dalle viste frontale e
     laterale si ricava il modello a voxel (sagoma + colori), che poi si anima in codice
     (camminata, colpo, parata, morte che si sbriciola in voxel).
     Comando: `python tools/png_to_voxels.py art/sheets/<unità>.rig.json`. Il file `.rig.json`
     dice dove stanno testa, busto, braccia e gambe nella griglia della vista frontale e
     produce `model.json` accanto ai PNG. Il colore della tribù (i rossi decisi di fascia e
     scudo) viene sostituito in automatico, quindi basta una scheda per tutte le tribù.
   - prova: `npm run dev` e apri http://localhost:3000/lab.html (laboratorio con terreno,
     luce, vetrina delle animazioni e una battaglia di prova).
4. **Registro**: ogni asset ha una riga in `docs/flow-prompts.md` con prompt, esito e file.

Perché 3D e non immagini 2D animate: con i modelli voxel un'unità si muove in tutte le
direzioni, si anima e cambia colore di tribù senza generare decine di immagini per ogni
posa e direzione, che con l'AI non resterebbero mai coerenti tra loro.

## Pilastri visivi

1. **Voxel piccoli, mondo grande.** Le unità sono fatte di tanti cubetti (circa 8×8×16),
   non di 3 blocchi. Il terreno ha dislivelli veri: colline, scogliere, valli, fiumi.
2. **Luce realistica.** Sole basso e caldo, ombre morbide, occlusione ambientale negli
   angoli, nebbia atmosferica in lontananza, ciclo giorno/notte.
3. **Materiali opachi.** Legno, pietra, terra, tessuto: niente plastica lucida.
   Leggere variazioni di colore tra un cubetto e l'altro.
4. **Palette naturale e smorzata.** I colori saturi sono riservati a ciò che conta:
   stendardi delle tribù, selezione, pericolo.
5. **Leggibilità strategica.** Anche da lontano si distingue chi è chi: silhouette
   chiare e colore della tribù su stendardi e scudi.

## Palette di base

| Ruolo | Colore | Note |
|---|---|---|
| Erba | `#6B7F3A` → `#8A9A4B` | verde oliva, mai verde acido |
| Terra | `#7A5C3E` | strade e campi arati |
| Pietra | `#8C8A82` | grigio caldo |
| Legno | `#6E4A2E` | |
| Acqua bassa / profonda | `#4F7F86` / `#24485A` | |
| Neve | `#E8ECEF` | leggermente azzurrata |
| Luce del sole | `#FFE3B8` | |
| Ombre | `#2E3A4A` | ombre fredde bluastre |

Colori delle tribù (stendardi, scudi, tetti principali): rosso mattone `#A63D2F`,
blu fiordaliso `#3E5C9A`, ocra `#C08A2E`, verde bosco `#2F6B4F`,
viola prugna `#6A3E6E`, bianco osso `#D8CFC0`.

## Interfaccia

- Tono: **cartografo / archivio di una spedizione**. Pergamena scura, cuoio, ottone brunito,
  inchiostro. Elegante e sobria, non fantasy pesante.
- L'interfaccia occupa poco schermo: barre sottili, pannelli che si aprono solo quando servono.
- Testi, numeri e layout si costruiscono in codice (CSS), **mai** dentro le immagini generate.
  Da Flow prendiamo solo: cornici e texture, icone, ritratti, illustrazioni, sfondi di menu.
- Font: un serif per i titoli (es. *Cormorant Garamond*), un sans leggibile per i dati
  (es. *Inter*).

## Cosa generiamo con Flow e come lo usiamo

| Tipo | Uso nel gioco | Formato |
|---|---|---|
| Concept / frame chiave | Obiettivo visivo da riprodurre col 3D | 16:9 |
| Schede unità/edifici (vista frontale e laterale) | Riferimento per costruire i modelli voxel in codice | 16:9 o 1:1 |
| Icone (risorse, tecnologie, comandi) | Diretto nell'interfaccia | 1:1, griglia su sfondo pieno |
| Ritratti | Pannello unità, diplomazia | 1:1 o 3:4 |
| Illustrazioni di era, schermata di caricamento | Diretto | 16:9 |
| Texture (pergamena, cuoio) | Sfondi dei pannelli | 1:1 |

Le immagini non diventano modelli 3D da sole: i modelli voxel li costruisco io in codice,
usando le schede come riferimento.

## Riferimenti di atmosfera (solo umore, nessuna copia)

Fotografia di paesaggi all'alba e al tramonto, plastici e diorami da museo, miniature
tilt-shift, cartografia storica e atlanti illustrati.
