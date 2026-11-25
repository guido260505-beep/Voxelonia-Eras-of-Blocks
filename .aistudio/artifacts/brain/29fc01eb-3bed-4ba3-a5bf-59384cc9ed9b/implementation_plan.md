# Voxelonia: Ere a Blocchi

Un gioco strategico-gestionale PvE in stile **voxel 3D cartoon** con visuale isometrica a blocchi, dove costruisci ed evolvi il tuo villaggio attraverso **4 ere storiche e futuristiche** su una mappa generata proceduralmente, affrontando e negoziando con civiltà rivali controllate dal computer in **tempo reale con pausa tattica**.

---

## Decisioni Confermate & Punti Chiave

> [!IMPORTANT]
> Le scelte emerse durante la fase di progettazione sono state integrate nell'architettura del gioco. Conferma il piano per avviare la realizzazione oppure indica eventuali modifiche prima di iniziare.

- **Stile Visivo Confermato**: **Voxel 3D vivace a cubetti stile mattoncini** — diorama tridimensionale luminoso in proiezione isometrica ortografica, con modelli composti da blocchi colorati, ombre morbide e terreno naturale circondato dal mare.
- **Ritmo di Gioco Confermato**: **Gestionale in tempo reale con pausa tattica** — simulazione continua con controlli di velocità (`Pausa`, `1x`, `2x`); durante la pausa tattica puoi pianificare edifici, impartire ordini alle unità e gestire la diplomazia senza pressione.
- **Progressione Confermata**: **4 Ere** — *Era della Pietra*, *Era del Bronzo*, *Era del Medioevo* ed *Era del Futuro*, con evoluzione visiva degli edifici e sblocco progressivo di nuove strutture e unità.
- **Avversari PvE Confermati**: **Civiltà rivali autonome** (2–3 fazioni AI) che raccolgono risorse, costruiscono, avanzano nelle ere, negoziano tramite diplomazia e lanciano attacchi contro il tuo villaggio, configurabili su **3 livelli di difficoltà** (*Facile*, *Normale*, *Difficile*).
- **Titolo Proposto (Default)**: *Voxelonia: Ere a Blocchi* — modificabile in qualsiasi momento su richiesta.

---

## 1. Panoramica & Concept di Gioco

### Cosa Fa il Gioco
*Voxelonia* combina l'accessibilità immediata di un gestionale a blocchi con la profondità tattica di uno strategico in tempo reale pausabile. Ogni partita genera una nuova isola voxel ricca di foreste, cave di pietra, giacimenti d'oro e pianure fertili. Parti con un piccolo Municipio dell'Era della Pietra e pochi abitanti; raccogliendo risorse espandi il villaggio, avanzi fino all'Era del Futuro e decidi se prevalere con la forza militare, la supremazia tecnologica o alleanze strategiche contro le civiltà rivali controllate dal computer.

### Pubblico e Piattaforma
Pensato per giocatori di gestionali e strategici PvE su **desktop (mouse e tastiera)** e **dispositivi touch (tablet/mobile)**. L'architettura web-native (WebGL 3D + interfaccia responsiva) gira istantaneamente nel browser con salvataggio locale e separa la simulazione dal rendering così da poter essere impacchettata in futuro per **Steam** (via Tauri/Electron) e **App Store** (via Capacitor).

### Valore Distintivo
- **Leggibilità da "2D a blocchi" con profondità 3D reale**: telecamera ortografica isometrica con rotazione a scatti di 90°, zoom fluido e pan naturale.
- **Pausa tattica autentica**: controlli il ritmo in ogni momento, passando dalla gestione rilassata del villaggio alla difesa tattica contro un'incursione nemica.
- **Mondo vivo e reattivo**: le fazioni AI non sono statiche — crescono visivamente sulla mappa, evolvono le proprie architetture al cambio d'era e reagiscono alle tue mosse diplomatiche e militari.

---

## 2. Esperienza Utente & Design Visivo

### Flussi Principali del Giocatore
1. **Schermata Iniziale & Configurazione Partita**: Visuale viva sul mondo voxel generato sullo sfondo, con modale compatto per scegliere **Difficoltà** (*Facile*, *Normale*, *Difficile*), **Numero di Rivali** (2 o 3), **Dimensione Mappa** e un pulsante *Genera Nuovo Seme* (oppure *Continua Partita Salvata* se presente un salvataggio locale).
2. **Ciclo Gestionale & Costruzione**: Selezioni un edificio dal **Dock Inferiore** (es. Capanna, Taglialegna, Fattoria, Miniera, Caserma, Torre, Mercato), vedi l'anteprima fantasma voxel agganciata alla griglia (verde se costruibile, rossa se occupata/acqua) e posizioni la struttura con un clic/tap. Gli abitanti raccolgono risorse in tempo reale e gli edifici producono bonus costanti.
3. **Avanzamento di Era**: Quando raggiungi le risorse richieste, il pulsante **Avanza Era** nel dock sblocca il salto generazionale (*Pietra → Bronzo → Medioevo → Futuro*), aggiornando l'aspetto voxel del Municipio, il tema degli edifici e le unità addestrabili.
4. **Tattica, Combattimento & Diplomazia**:
   - Clic/tap su unità (o selezione rapida dell'esercito) e clic destro/tap sul bersaglio per muovere, difendere o attaccare unità ed edifici rivali — anche durante la **Pausa Tattica** (gli ordini vengono visualizzati come indicatori sul terreno e partono appena riprendi il tempo).
   - Apertura del **Pannello Diplomazia** per controllare il livello di relazione con ciascuna civiltà AI, l'era attuale dei rivali, inviare doni d'oro, proporre pace/trattati commerciali o dichiarare guerra.
5. **Vittoria & Rigiocabilità**: Vittoria per **Conquista** (tutti i Municipi rivali caduti) o **Supremazia Futuristica** (costruzione del *Nexus del Futuro* nell'Era 4), oppure sconfitta se il tuo Municipio viene distrutto, con riepilogo statistiche e riavvio immediato su una nuova mappa procedurale.

### Identità Visiva & Tema
- **Direzione Estetica**: **Diorama Voxel Cartoon "Toy-Brick"** — blocchi dai volumi netti, colori saturi ma armoniosi, contrasto caldo/freddo tra luce solare dorata e ombre celesti, e un mare blu brillante che circonda l'isola sfumando nella foschia dell'orizzonte (nessun bordo artificiale sospeso nel vuoto).
- **Palette Cromatica & Atmosfera**:
  - *Ambiente 3D*: Prati verde smeraldo (`#58B957` / `#4BA34A`), terra sabbiosa (`#E6C687`), pietra ardesia (`#7E8A97`), oceano ceruleo (`#2B8CBE`), fazioni ben distinguibili (Giocatore Blu Reale `#2563EB`, Rivale Cremisi `#DC2626`, Rivale Ambra `#D97706`, Rivale Viola `#7C3AED`).
  - *Interfaccia HUD* (superfici solide/semi-opache ad alto contrasto, senza filtri `backdrop-blur` pesanti sul WebGL):
    - `--background`: `#141923` (ardesia scuro solido per i pannelli HUD, contrasto netto sul diorama luminoso)
    - `--surface`: `#1E2534` (card interne e pulsanti del dock)
    - `--border`: `rgba(255, 255, 255, 0.12)` (bordi sottili definiti)
    - `--primary`: `#F59E0B` (oro ambrato per azioni primarie, avanzamento era e stato attivo)
    - `--accent`: `#38BDF8` (azzurro nitido per selezioni e indicatori tattici)
    - `--foreground`: `#F8FAFC` / `--muted`: `#94A3B8`
- **Tipografia & Gerarchia**:
  - *Display & Titoli*: `Fredoka` (tondeggiante, giocosa, perfetta per un titolo cartoon a blocchi senza risultare infantile).
  - *UI & Testi*: `Plus Jakarta Sans` (nitida, geometrica, altissima leggibilità anche a dimensioni compatte).
  - *Risorse & Contatori*: `JetBrains Mono` con `tabular-nums` per evitare salti numerici mentre legno, cibo, pietra e oro crescono in tempo reale.
- **Layout & Disciplina Spaziale (Zero Occlusione del Viewport 3D)**:
  - **100% Centro Libero**: Nessun pannello laterale fisso che copre il villaggio.
  - **Barra Superiore Compatta**: Risorse in tempo reale (Legno, Cibo, Pietra, Oro, Popolazione), indicatore dell'Era corrente, controlli temporali (`Pausa` / `1x` / `2x`) e comandi essenziali (`Diplomazia`, `Audio`, `Salva/Menu`).
  - **Dock Inferiore Collassabile**: Raggruppa le schede **Costruisci**, **Addestra**, **Ere** e l'ispettore contestuale dell'unità/edificio selezionato, con pulsante di chiusura rapida per ammirare il diorama a schermo intero.
  - **Minimappa Tattica Discreta** in basso a destra (collassabile su schermi piccoli) per localizzare istantaneamente i villaggi rivali e gli attacchi in corso.

### Feedback Interattivo & Movimento
- **Modelli Voxel Compositi (3–12 parti)**: Ogni edificio, albero, miniera e unità è assemblato da più blocchi distinti con variazioni di ruvidità e scala; nessun singolo cubo anonimo.
- **Animazioni Vive**: Oscillazione elastica (squash & stretch) alla posa degli edifici, saltelli ritmici delle unità in marcia, proiettili voxel (frecce, massi, fasci energetici) durante gli scontri, particelle di legna/oro/scintille e barre salute visibili solo quando un'unità è ferita o selezionata.
- **Audio Procedurale (Web Audio API)**: Effetti sintetizzati localmente (posa mattoncino, raccolta, marcia, combattimento, fanfara di cambio era, avviso incursione) senza dipendenze esterne, disattivabili con un clic.

---

## 3. Decisioni di Prodotto & Compromessi

### 1. Proiezione 3D Ortografica Isometrica con Three.js
- **Scelta**: Usare un motore 3D reale (`Three.js`) con `OrthographicCamera` posizionata in vista isometrica e geometrie voxel istanziate (`InstancedMesh` per il terreno e la vegetazione, gruppi compositi per edifici e unità).
- **Perché**: Restituisce esattamente l'effetto "mondo 3D ma leggibile come un 2D a blocchi" richiesto, garantendo 60 FPS fluidi, ombre reali, rotazione della visuale a 4 angolazioni e compatibilità nativa sia desktop sia mobile (inclusa protezione automatica per WebGL software).
- **Alternative scartate**: Un canvas 2D isometrico con sprite disegnati a mano avrebbe impedito la rotazione della telecamera, limitato l'illuminazione dinamica e reso rigide le animazioni delle 4 ere.

### 2. Simulazione Disaccoppiata dal Rendering (RTS + Pausa Tattica)
- **Scelta**: Separare completamente lo stato di gioco (griglia, risorse, pathfinding A*, coda di produzione, IA delle fazioni, diplomazia) dal layer grafico 3D e dall'interfaccia React.
- **Perché**: Rende la pausa tattica istantanea e priva di bug (basta fermare l'avanzamento del clock di simulazione mantenendo attivi telecamera, raycasting e impartizione ordini), facilita il salvataggio JSON locale e prepara la base per un eventuale porting nativo Steam/App Store.
- **Alternative scartate**: Gestire la logica direttamente negli hook React avrebbe causato cali di prestazioni e ricalcoli inutili durante le battaglie con decine di unità.

### 3. Intelligenza Artificiale delle Civiltà Rivali Basata su Personalità & Difficoltà
- **Scelta**: Ogni civiltà AI esegue un ciclo decisionale periodico (Economia → Espansione → Cambio Era → Reclutamento → Diplomazia/Incursione) modulato da un profilo (Aggressivo, Commerciante, Equilibrato) e dal moltiplicatore di difficoltà selezionato.
- **Perché**: Produce rivali credibili e leggibili: li vedi davvero espandere il loro villaggio a blocchi sulla mappa, passare dal legno alla pietra fino ai moduli futuristici, offrirti tregue o lanciare raid quando sei vulnerabile.
- **Alternative scartate**: Ondate nemiche generate dal nulla ai bordi della mappa avrebbero eliminato il senso di competizione tra civiltà vive.

### 4. Persistenza Locale (`localStorage`) + Prontezza Cross-Platform
- **Scelta**: Salvataggio completo dello stato della partita (seme mappa, edifici, unità, ere, relazioni AI) in `localStorage` con auto-salvataggio periodico e salvataggio manuale.
- **Perché**: Offre un'esperienza single-player PvE immediata, offline-friendly e senza necessità di login o server esterni, coerente con un gioco indie da Steam o App Store.

---

## 4. Architettura Tecnica & Strategia Dati *(Riferimento Tecnico)*

### Diagramma dell'Architettura e dei Componenti

```
┌───────────────────────────────────────────────────────────────────────────┐
│                         INTERFACCIA GIOCATORE (React HUD)                 │
│  ┌──────────────────────┐  ┌────────────────────────┐  ┌───────────────┐  │
│  │ Barra Risorse & Tempo│  │ Modali (Nuova Partita, │  │ Minimappa &   │  │
│  │ (Pausa / 1x / 2x)    │  │ Diplomazia, Fine Gioco)│  │ Notifiche PvE │  │
│  └──────────┬───────────┘  └───────────┬────────────┘  └───────┬───────┘  │
│             └──────────────────────────┼───────────────────────┘          │
│                                        ▼                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │ Dock Inferiore Collassabile (Costruisci | Addestra | Ere | Dettagli)│  │
│  └─────────────────────────────────────┬───────────────────────────────┘  │
└────────────────────────────────────────┼──────────────────────────────────┘
                                         │ Azioni / Snapshot Stato (throttled)
                                         ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                    MOTORE DI SIMULAZIONE PURO (TypeScript)                │
│  ┌─────────────────┐  ┌────────────────────┐  ┌────────────────────────┐  │
│  │ Generatore Mappa│  │ Gestore Economia,  │  │ Cervello Civiltà AI    │  │
│  │ Procedurale     │  │ Ere (1→4) &        │  │ (Economia, Espansione, │  │
│  │ (Biomi & Ris.)  │  │ Combattimento/A*   │  │ Diplomazia, Raid PvE)  │  │
│  └────────┬────────┘  └─────────┬──────────┘  └───────────┬────────────┘  │
│           └─────────────────────┴─────────────────────────┘               │
│                                 │ Stato del Mondo & Persistenza Locale    │
└─────────────────────────────────┼─────────────────────────────────────────┘
                                  │ Sincronizzazione 60 FPS
                                  ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                     MOTORE GRAFICO 3D & AUDIO (Three.js)                  │
│  ┌──────────────────────┐  ┌───────────────────────┐  ┌────────────────┐  │
│  │ Terreno Voxel        │  │ Fabbrica Modelli Voxel│  │ Telecamera Iso │  │
│  │ (InstancedMesh +     │  │ (Edifici & Unità per  │  │ Raycaster Grid │  │
│  │ Mare & Nebbia)       │  │ 4 Ere + Proiettili)   │  │ & Web Audio FX │  │
│  └──────────────────────┘  └───────────────────────┘  └────────────────┘  │
└───────────────────────────────────────────────────────────────────────────┘
```

### Modello Dati & Stato
- **Mappa (`WorldMap`)**: Griglia bidimensionale di celle voxel (`x, z`, quota `elevation`, bioma `water | sand | grass | forest | rock | gold | fertile`, risorsa residua, occupazione edificio).
- **Fazioni (`Faction`)**: Identificativo (Giocatore o AI 1–3), nome, colore bandiera, personalità AI, livello di era (`1..4`), riserve (`wood, food, stone, gold`), limite popolazione e relazioni diplomatiche (`-100..+100`, stato `war | hostile | neutral | peace | trade`).
- **Edifici (`Building`)**: Tipo (Municipio, Capanna, Taglialegna, Fattoria, Miniera, Caserma, Torre Difensiva, Mercato, Nexus Futuro), proprietario, coordinate griglia, punti vita, livello d'era visivo, timer produzione/attacco.
- **Unità (`Unit`)**: Tipo (Abitante, Guerriero, Lanciere, Arciere, Cavaliere, Catapulta, Mech, Drone), proprietario, posizione continua `(x, z)`, percorso attivo, stato (`idle | moving | gathering | attacking`), bersaglio, punti vita e cooldown attacco.
- **Stato Partita (`GameState`)**: Seme mappa, difficoltà, velocità simulazione (`0` pausa tattica, `1`, `2`), timer partita, registro eventi brevi (es. incursione in arrivo, avanzamento era rivale) ed esito (`playing | victory | defeat`).

### Mappatura Interazioni & Gestori di Stato
- **Pausa Tattica & Velocità**: Premere `Spazio` o i pulsanti `Pausa / 1x / 2x` imposta `timeScale`; con `timeScale = 0` il loop di simulazione si congela mentre il raycasting 3D e le azioni UI restano pienamente operativi.
- **Modalità Costruzione**: Cliccando una voce in *Costruisci*, lo stato UI attiva il cursore fantasma 3D sulla cella puntata; al clic/tap valido vengono scalate le risorse, creato l'edificio nella griglia, aggiornato il mesh 3D con animazione elastica e riprodotto il suono di posa.
- **Selezione & Ordini Unità**: Clic sinistro/tap su un'unità (o trascinamento/pulsante *Seleziona Esercito*) evidenzia l'anello tattico ai piedi del modello; clic destro (o tap in modalità ordine su touch) assegna destinazione di marcia, nodo risorsa da raccogliere o bersaglio nemico da attaccare tramite pathfinding su griglia.
- **Avanzamento di Era**: Verificate le soglie di risorse nel pannello *Ere*, il clic su *Avanza Era* scala i costi, incrementa `faction.era`, aggiorna i modelli voxel del villaggio e abilita subito edifici e unità della nuova epoca.
- **Diplomazia**: Dal modale *Diplomazia*, le azioni *Invia Dono*, *Proponi Pace/Commercio* e *Dichiara Guerra* modificano immediatamente la matrice relazionale; le fazioni AI valutano l'offerta in base a difficoltà, personalità e forza militare relativa, aggiornando il loro comportamento tattico.
- **Telecamera & Accessibilità**: Pan con WASD/frecce o trascinamento, zoom con rotella/pinch, rotazione isometrica a 90° (`Q`/`E` o pulsanti HUD), centra sul Municipio (`H`) e clic sulla minimappa per spostare istantaneamente la visuale.
