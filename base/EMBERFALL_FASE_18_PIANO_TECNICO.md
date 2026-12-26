# EMBERFALL — Fase 18
## Piano tecnico del Mondo 1: Foresta dei Sussurri

Versione 1.0 — 24 dicembre 2026  
Progetto: `D:\work\emberfall`  
Documento di revisione tecnica. Integra `base/EMBERFALL_FASE_18_MASTER_DESIGN_FORESTA.md` e il GDD; non li sostituisce.

**Stato:** fase 18 documentale. Nessun livello nuovo registrato, nessun asset spostato, nessun valore di fisica o bilanciamento modificato. forest-01 e i suoi asset restano inalterati.

**Fonti lette:** `base/EMBERFALL_GAME_DESIGN.md`, `base/EMBERFALL_FASE_18_MASTER_DESIGN_FORESTA.md`, `PLAYTEST.md`, più ispezione del repository reale.

**Test automatici eseguiti in questa fase:** `node tests/run.js` → 15 suite, tutte OK (energy 10, combat 7, progression 5, sanctuary 4, tileset 9, worlds 5, vegetation 11, parallax 4, vfx 4, hud 6, interactives 9, checkpoint-portal 8, menu 4, audio 4, story 6). Nessun playtest browser: un controllo documentale non sostituisce il collaudo su `http://emberfall.local`.

---

## 1. Stato effettivo attuale

Il gioco è un platform 2D HTML5 Canvas, moduli ES, canvas logico 960×540. È giocabile un solo schema: **forest-01**, titolo runtime **«Il risveglio della foresta»**, mondo 4320×720, 3 santuari, portale, 9 nemici, 35 frammenti. `forest01.next` è `null`. Il catalogo registra solo questo schema.

Flusso attuale:

1. Menu condiviso (`assets/shared/menu/`).
2. Alla prima partita di forest-01, prologo `assets/shared/story/` (25,5 s), flag `introSeen` in `emberfall.settings`.
3. Gameplay: Scintilla, energia 50, onda X, raggio C, santuari per sovrapposizione (il tasto E del GDD non è nel motore attuale).
4. Completamento idempotente (`completeOnce`) → schermata «Schema completato» con frase di forest-01. Nessun pulsante «Prossimo schema», perché `next` è assente.
5. `completedSchemes` vive solo in memoria di sessione. Ricaricare la pagina azzera i completamenti. Le impostazioni e `introSeen` persistono.

Il GDD originale descriveva un solo schema MVP per la Foresta. Il master design della fase 18 estende il mondo a sette schemi, un boss finale e intermezzi. Questa estensione è compatibile con l’architettura multi-mondo già presente, a patto di generalizzare catalogo, caricamento asset per schema, narrazione, salvataggi e mappa nelle fasi successive.

### 1.1 File coinvolti (sola lettura in fase 18)

| Ruolo | File | Stato rilevato |
|---|---|---|
| Catalogo | `js/worlds/catalog.js` | Registra mondo `forest` e solo `forest01`. |
| Mondo | `js/worlds/forest/world.js` | `schemes: ['forest-01']`, `firstScheme: 'forest-01'`, `bosses: []`. Pacchetti tileset, nemici, parallax, portale, interattivi, vegetazione puntano alle cartelle forest attuali. |
| Level Manager | `js/worlds/LevelManager.js` | Registra per `worldId/schemeId`. `menuEntries` elenca solo schemi registrati; oggi `available` e `unlocked` sono sempre `true`. `next()` chiama `get()` e **lancia** se lo schema successivo non è registrato. |
| World Manager | `js/worlds/WorldManager.js` | Carica gli asset esclusivi del mondo attivo. Nessun cambio di pacchetto per schema. |
| Layout | `assets/worlds/forest/levels/forest-01.json` + `js/levels/forest01.js` | JSON di progetto; il modulo JS converte coordinate (piedi a terra, centro per volanti/pickup, top-left piattaforme). Contiene correzioni locali (`SIGIL_X`, `SIGIL_SHELF_X`) specifiche di forest-01. |
| Progressione run | `js/systems/Progression.js` | Conta fiammelle uniche; il portale si apre quando `litCount >= requiredCount`. Indipendente dal numero 3. |
| Game | `js/core/Game.js` | Motore unico. Narrazione legata a `schemeId === 'forest-01'`. Completamento usa `completeOnce`, `completedSchemes`, `_nextPlayableScheme()`. Energia di inizio schema da `LevelManager.startingEnergy`. Respawn da checkpoint ripristina energia iniziale (50) e conserva i santuari accesi nel run. |
| HUD | `js/render/HUD.js`, `assets/shared/ui/hud.js` | Icone individuali se `1 ≤ totalFlames ≤ 6`; oltre 6 passa al conteggio. 4 fiammelle sono già nel modello dati; la presentazione a 4 icone non è ancora collaudata visivamente. |
| Menu | `js/render/Menu.js`, `assets/shared/menu/menu.js` | La skin già distingue Non disponibile / Bloccato / Completato / Disponibile e mostra «Prossimo schema» solo se il successivo è `available && unlocked`. Il Level Manager oggi non usa quei flag. |
| LevelStory | `js/systems/LevelStory.js` | Cue non bloccanti, data-driven. Il file è generico; il binding in `Game._bindLevelStory` e il caricamento in `IntroOverlay.loadStories` sono hard-coded su forest-01. |
| Intro | `js/render/Intro.js` | Carica `intro.json` e `forest-01-story.json`. Il prologo resta legato a forest-01. |
| AssetManager | `js/core/AssetManager.js` | Carica i pack shared una volta, poi un solo pack mondo (tileset, nemici, vegetazione, interattivi, fondali, portale). Nessun path `story` o `levels`. Nessun caricamento per schema. |
| AssetPaths | `js/core/AssetPaths.js` | Shared: ember, pickups, sanctuaries, effects, vfx, checkpoint, ui, menu, audio, story. Mondo: tiles, vegetation, backgrounds, enemies, interactives, portals, audio. Manca `story` e `levels` nel helper mondo; oggi i path narrativi sono scritti a mano. |
| Settings | `js/systems/Settings.js` | Unica persistenza: `emberfall.settings` (`music`, `effects`, `reducedMotion`, `introSeen`). Nessun salvataggio campagna. |
| Fisica | `js/config.js`, `js/core/Physics.js`, `js/entities/Ember.js`, `js/core/Camera.js` | Valori GDD confermati. Camera segue X e Y, clampata al mondo. Coyote 0,1 s, jump buffer 0,12 s. |
| Meccaniche forest | vegetazione, interattivi, portale, checkpoint, mover | Riusabili. Vedi sezione 5. |

### 1.2 Gap rispetto al master design

| Tema | Oggi | Serve in seguito |
|---|---|---|
| Sette schemi | Solo forest-01 registrato e giocabile | Registrare ciascuno schema solo nella fase che lo implementa davvero. |
| Disponibilità vs piano | Il catalogo non ha una roadmap runtime. Gli schemi registrati sono tutti sbloccati. | Separare elenco pianificato, elenco registrato/giocabile e tabella di sblocco. |
| `next` | `null` su forest-01; test `worlds` e `menu` lo verificano | Impostare `next` solo quando lo schema successivo è registrato. Rendere `LevelManager.next` tollerante (restituire `null` se manca) prima di collegare catene. |
| Persistenza campagna | Solo sessione | Salvataggio versionato distinto dalle impostazioni (fase 19/20). |
| Intermezzi | Assenti. Esistono prologo e caption in-partita. | Player cinematico separato (fase 19). |
| Narrazione per schema | Hard-code forest-01 | Caricare `*-story.json` per `schemeId`, senza togliere intro e cue esistenti. |
| Pack visivi per bioma | Un tileset, un parallax, una palette per tutto il mondo forest | Varianti per schema, riusando lo stile forest, senza spostare gli asset attuali. |
| HUD 4 santuari | Logica pronta fino a 6 icone; collaudo visivo fatto su 3 | Verifica layout a 960×540 prima di dichiarare forest-03+ pronti. |
| Mappa | Menu a elenco di schemi registrati | Schermata mappa in fase 20. |
| Boss | `bosses: []` | Solo fase 26. |

### 1.3 Componenti già riutilizzabili

Motore, input, fisica, camera, energia, combattimento, lighting, particelle, VFX, HUD, menu, audio shared, Ember e quattro forme, pickup, santuari, checkpoint/aura, portale forest, quattro Umbrae, vegetazione (incluso fungo elastico, rovi, pianta fotosensibile, viticcio), interattivi (ponte fragile, spine, sigillo, varco), piattaforme mobili sinusoidali, one-way, `carryRider`/`snapRider`, LevelStory come cue in-partita, Progression, Checkpoint, Intro del prologo.

Convenzioni da preservare: coordinate JSON, `startingEnergy` 50, reset forma a ogni schema, drop nemici solo bonus (`dropChance` 0,28, `maxDrops` 6), santuari obbligatori, portale chiuso finché tutte le fiammelle non sono accese.

### 1.4 Rischi architetturali

1. **`LevelManager.next` lancia** se `next.schemeId` non è registrato. `Game._completeScheme` chiama `_nextPlayableScheme()` → `levels.next()`. Un `next` verso uno schema solo pianificato romperebbe il completamento. Oggi forest-01 ha `next: null`, quindi il rischio è futuro.
2. **`forestWorld.schemes` e `LevelManager.schemes` possono divergere.** `menuEntries` salta gli ID elencati nel mondo ma non registrati: corretto per non inventare livelli, insufficiente per mostrare nodi «pianificati ma non disponibili».
3. **Asset mondo unici.** `AssetManager.loadWorld` carica un tileset, un parallax e una palette. I biomi 1-2…1-6 richiedono un selettore di pack per schema, con fallback al pack forest-01, senza clonare il motore.
4. **Parallax ignora `camera.y`.** `ParallaxSystem._drawLayer` scorre solo su `camera.x`. forest-01 ha altezza 720 (scroll verticale 180 px). forest-03 propone 1100–1350 px: senza parallasse verticale i fondali resteranno fermi mentre il terreno sale.
5. **`forest01.js` non è un loader generico.** Contiene conversioni e due aggiustamenti di coordinate del sigillo. Per forest-02 conviene estrarre helper comuni solo se riducono duplicazione, senza riscrivere forest-01.
6. **`completedSchemes` non è salvato.** Un intermezzo o uno sblocco basati solo sulla sessione si perdono al refresh.
7. **Respawn riporta l’energia a 50**, non all’energia del momento del checkpoint. I nuovi layout devono restare completabili da Scintilla 50 dopo ogni santuario, come già richiesto dal master design.
8. **Sigillo/varco persistono al respawn** (`resetTransient` non resetta `beam-switch` e `linked-gate`). I puzzle obbligatori devono restare risolvibili dopo morte, oppure resettarsi in modo esplicito e sicuro.
9. **Hard-code narrativo.** Generalizzare senza spezzare il prologo di forest-01 e la frase finale esistente.

---

## 2. Matrice 1-1 — 1-7

Quantità e difficoltà dei nuovi schemi restano baseline da playtest. forest-01 non si riallinea a numeri nuovi.

| ID | N. | Titolo | Funzione | Santuari | Diff. | Stato runtime | Meccanica nuova | Nemici previsti | Dipende da |
|---|---|---|---|---:|---:|---|---|---|---|
| forest-01 | 1-1 | Il Risveglio (runtime: «Il risveglio della foresta») | Tutorial e primo combattimento | 3 esistenti | 1/5 | **Giocabile, da non toccare** | Già presenti: salto, onda, raggio, mega, rovi, ponte, spine, mover, sigillo opzionale | Ombretto, Guscio, Pipistrello, Spettro (9 incontri) | — |
| forest-02 | 1-2 | Il Labirinto delle Radici | Esplorazione, biforcazioni | 3 | 2/5 | Pianificato, non registrato | Biforcazioni riconvergenti; riuso rovi/fungo/sigillo | Ombretto, Guscio; primi Pipistrelli in cavità (8–12 incontri distribuiti) | Fase 19 (ricordo 01), fase 20 (mappa/sblocco), pack visivo 1-2 |
| forest-03 | 1-3 | Le Chiome Danzanti | Verticalità, tempismo, volanti | 4 | 2/5 | Pianificato | Piattaforme mobili/oscillanti; camera verticale | Pipistrello, Spettro; pochi Ombretti | Completamento 1-2; parallasse Y; HUD 4 icone |
| forest-04 | 1-4 | La Palude delle Ombre | Energia e cicli | 4 | 3/5 | Pianificato | Nebbia assorbente delimitata; piattaforme che affondano | Spettro, Pipistrello, Guscio a terra | Prototipo meccaniche in fase 23; SFX avviso |
| forest-05 | 1-5 | Il Tempio Dimenticato | Raggio e sigilli | 4 | 4/5 | Pianificato | Puzzle di luce su sigilli/porte esistenti | Guscio, Ombretto, Spettro | Riserva ≥40 prima di ogni raggio obbligatorio; stati cristallo se introdotti |
| forest-06 | 1-6 | Il Cuore Corrotto | Sintesi | 4 | 4/5 | Pianificato | Combinazioni; nessuna nuova regola di comando | Famiglia forest completa; varianti corrotte solo se leggibili | Tutte le meccaniche 1-2…1-5 approvate |
| forest-07 | 1-7 | Il Guardiano della Foresta | Boss unico | Da definire in fase 26 | 5/5 | Pianificato, **non progettare ora** | Arena e fasi del Guardiano | Boss | Fase 26; nessun prototipo in 18–25 |

Flusso narrativo pianificato: 1-1 → ricordo 01 → 1-2 → ricordo 02 → 1-3 → ricordo 03 → 1-4 → ricordo 04 → 1-5 → ricordo 05 → 1-6 → ricordo 06 → 1-7 → epilogo. Un nodo successivo diventa selezionabile solo se registrato e sbloccato.

Dimensioni indicative (da validare, non da convertire ora in JSON):

| Schema | Master design | Nota motore |
|---|---|---|
| 1-1 | 4320×720 già in uso | Invariato |
| 1-2 | 4800–5500 × 760–920 | Camera Y già funzionante; parallasse Y consigliata |
| 1-3 | 4400–5100 × 1100–1350 | Parallasse Y e lettura camera obbligatori |
| 1-4 | 5200–5900 × 800–950 | Zone di nebbia in coordinate mondo |
| 1-5 | 4900–5600 × 850–1000 | Camere leggibili, muri `blocksBeam` |
| 1-6 | 5600–6400 × 880–1050 | Sintesi; nessun boss |
| 1-7 | Da definire in fase 26 | Non dimensionare ora |

---

## 3. Inventario asset

Nessun file è stato spostato. Gli asset shared non vanno duplicati sotto `forest`. I pacchetti forest attuali restano il look approvato di 1-1 e il riuso di base per gli schemi successivi, finché un bioma non richiede tavole nuove.

### 3.1 Asset condivisi presenti (`assets/shared/`)

| Cartella | Contenuto verificato | Riuso |
|---|---|---|
| `sprites/ember/` | 4 tavole V2 + `sprites.json` (idle, corsa, salto, carica, raggio, onda, danno, spegnimento) | Tutti gli schemi. Palette Ember invariata. |
| `sprites/pickups/` | scintilla, nucleo, cristallo + manifest | Tutti gli schemi |
| `sprites/sanctuaries/` | `sanctuary.png` + manifest (dormant/ignition/active) | Tutti gli schemi |
| `vfx/` | magic-atlas, particle-atlas, `vfx.json`, `ember-vfx.js` | Tutti gli schemi |
| `vfx/checkpoint/` | aura 16 frame | Tutti gli schemi |
| `ui/` | HUD pannelli, icone, skin | Tutti gli schemi; verificare 4 icone |
| `menu/` | logo, pannelli, `menu-forest.png` (solo scena menu) | Menu; la mappa futura non deve riciclare `menu-forest.png` come fondale di gameplay |
| `audio/` | musica menu, SFX shared, stinger vittoria/sconfitta | Tutti gli schemi |
| `story/` | prologo: 3 illustrazioni, `intro.json`, player, lore | Solo intro mondo / prima partita forest-01. Non sostituisce i ricordi 01–06. |
| `effects/` | solo README | Nessun runtime attuale |

### 3.2 Asset esclusivi Foresta presenti (`assets/worlds/forest/`)

| Cartella | Contenuto verificato | Note |
|---|---|---|
| `tiles/` | `terrain.png`, `platforms.png`, `tileset.json` (24 moduli: terreno, isole, radici, pietre, ponti, `mobile_wood`, `leaf_platform`) | Look 1-1. Riuso parziale; 1-2/1-5/1-6 chiedono moduli nuovi. |
| `backgrounds/` | sky, far-trees, mid-trees, foreground + `parallax.json` (1774×887, scale coverHeight, mirror-x) | Un solo set. Ogni bioma nuovo richiede almeno lontano/intermedio/vicino. |
| `enemies/` | ombretto, guscio, pipistrello, spettro + `sprites.json` (idle/move/special/hurt/defeat) | Famiglia comune del mondo. Nessuna specie nuova obbligatoria. |
| `vegetation/` | 4 atlanti, 8 specie, 126 frame | Riuso interno forest. Varianti corrotte/acquatiche da produrre dove il master le chiede. |
| `interactives/` | ponte, spine, sigillo, varco + manifest 64 frame | Base puzzle 1-5. Stati extra (cristallo spento/carica/attivo) solo se approvati. |
| `portals/` | `forest-portal.png` 24 frame | Riuso del portale di mondo, salvo variante narrativa approvata. |
| `audio/` | theme, ambience, 9 SFX interattivi/santuario/portale/ponte/spine | Riuso; SFX nuovi per nebbia, affondo, ricordi. |
| `story/` | solo `forest-01-story.json` | Cue in-partita 1-1. Conservare testi e frase finale. |
| `levels/` | solo `forest-01.json` (+ README, validatore, verifica geometrica) | `forest-02.json`…`forest-07.json` solo nella fase che implementa lo schema. |

Non esistono oggi: `forest-02`…`forest-07`, cartelle `backgrounds/forest-0N/`, ricordi illustrati, mappa, sprite boss, nebbia di gameplay, piattaforme affondanti, riflettori di raggio.

### 3.3 Convenzione destinazioni future (proposta, nessuna modifica ora)

Tenere i file attuali dove sono. I nuovi pacchetti di schema stanno in sottocartelle della categoria forest, senza copiare gli shared:

```text
assets/worlds/forest/tiles/forest-02/          (e 03…06 se servono moduli nuovi)
assets/worlds/forest/backgrounds/forest-02/    parallax.json + 3 fondali minimi
assets/worlds/forest/vegetation/forest-02/     solo specie nuove; altrimenti riuso vegetazione/
assets/worlds/forest/interactives/forest-04/   piattaforme affondanti, se distinte dal ponte
assets/worlds/forest/interactives/forest-05/   cristalli/sigilli extra, se approvati
assets/worlds/forest/story/forest-02-story.json
assets/worlds/forest/story/memories/forest-memory-01/   fondale + eventuale manifest
assets/worlds/forest/story/memories/forest-epilogue/
assets/worlds/forest/levels/forest-02.json     solo in fase 21
assets/worlds/forest/audio/forest-02/          solo se il bioma ha ambience propria
assets/worlds/forest/enemies/                 riuso; varianti corrotte in enemies/corrupted/ solo se approvate
assets/worlds/forest/boss/                    solo fase 26
```

`js/core/AssetPaths.js` in una fase futura potrà esporre `story` e `levels` sul pack mondo. Non ora.

### 3.4 Inventario per schema (riuso / da produrre)

Legenda: **R** = riuso presente; **P** = da produrre nella fase dello schema; **V** = variante da valutare, non obbligatoria in fase 18; **—** = non pertinente.

| Voce | 1-1 | 1-2 | 1-3 | 1-4 | 1-5 | 1-6 | 1-7 |
|---|---|---|---|---|---|---|---|
| Ember, pickup, santuari, VFX, HUD, checkpoint | R | R | R | R | R | R | R |
| Portale forest | R | R | R | R | R | R | V |
| Umbrae 4 specie | R | R | R | R | R | R | — |
| Tileset 1-1 | R | R parziale + **P** radici/caverna, crepe, raccordi | R parziale + **P** rami modulari, ponti sospesi | R parziale + **P** acqua/limo, bordi, isole | R parziale + **P** pietra, colonne, archi, mosaici | R parziale + **P** radici/rovi corrotti | **P** arena (fase 26) |
| Parallax 1-1 | R | **P** cavità / ambra | **P** cielo / chioma | **P** palude / riflessi | **P** tempio nella foresta | **P** cuore pulsante | **P** contrasto finale |
| Vegetazione attuale | R | R + **P** radici sospese, cristalli ambra | R + **P** foglie/piattaforme flessibili | R + **P** funghi acquatici | R + rami sulle rovine | **P** vegetazione corrotta | V |
| Interattivi attuali | R | R (rovi, fungo, sigillo, ponte) | R mover; **P** oscillanti se il legno attuale non basta | **P** piattaforme affondanti | R sigillo/varco + **V** cristalli | R combinati | — |
| Audio forest | R | R + V ambiente | R + V | R + **P** avviso nebbia / affondo | R + V rune | R + V | **P** fase 26 |
| Story in-partita | R `forest-01-story.json` | **P** `forest-02-story.json` | **P** | **P** | **P** | **P** | **P** |
| Ricordo / fondale cinematico | — (intro shared resta) | **P** memory-01 dopo 1-1; fondale 1-2 in fase 21 | **P** memory-02; fondale 1-3 | **P** memory-03; fondale 1-4 | **P** memory-04; affresco | **P** memory-05; fondale pre-boss | **P** memory-06 + epilogo in fase 26 |
| Layout JSON | R | **P** fase 21 | **P** 22 | **P** 23 | **P** 24 | **P** 25 | **P** 26 |
| Boss sprite/VFX/audio | — | — | — | — | — | — | **P** fase 26 |

I fondali cinematici dei ricordi sono contenuto della fase 19 (storyboard) e delle fasi di schema; in fase 18 si elencano soltanto.

---

## 4. Catalogo, disponibilità, salvataggi, mappa, intermezzi

### 4.1 Il catalogo oggi

`createCatalog` registra mondo e livelli realmente importati. `LevelManager.menuEntries`:

- parte da `world.schemes`;
- include solo ID presenti in `this.schemes`;
- imposta sempre `available: true`, `unlocked: true`;
- marca `completed` solo dal `Set` di sessione.

Quindi il catalogo **distingue già «registrato» da «inesistente»** (i test verificano che `forest-02` non compaia). **Non distingue** ancora:

- pianificato ma non implementato;
- implementato ma bloccato dalla campagna;
- implementato, sbloccato, non completato;
- completato.

La skin menu saprebbe già mostrare «Non disponibile» e «Bloccato» se ricevesse quei flag.

### 4.2 Soluzione data-driven proposta (non implementare in fase 18)

Tre fonti separate:

1. **`PlayableCatalog`** — ciò che `catalog.js` + `LevelManager` fanno oggi: solo schemi con modulo runtime e layout reale. Unica lista da cui `startScheme` può partire.
2. **`WorldRoadmap`** — dati di piano, ad esempio `assets/worlds/forest/roadmap.json` o `js/worlds/forest/roadmap.js`, con ID, titolo breve, ordine, ricordo associato, `implemented: false` finché lo schema non è registrato. La mappa (fase 20) legge questa fonte per disegnare nodi futuri come non disponibili.
3. **`CampaignSave`** — stato persistente del giocatore, distinto da `emberfall.settings`.

Regole:

- `available` = schema presente in PlayableCatalog.
- `unlocked` = available AND (è `firstScheme` OR il precedente giocabile è completato nel save).
- Un ID in roadmap con `implemented: false` non entra in `LevelManager`, non riceve `next`, non lancia il motore.
- `forest01.next` resta `null` finché forest-02 non è registrato.
- Completare 1-1 salva `completedSchemes` anche se 1-2 non è ancora giocabile; lo sblocco si applica quando 1-2 diventa available.

Forma proposta del salvataggio (fase 19/20, chiave nuova, es. `emberfall.campaign`):

```json
{
  "version": 1,
  "completedSchemes": ["forest-01"],
  "unlockedSchemes": ["forest-01"],
  "memoriesUnlocked": ["forest-memory-01"],
  "memoriesSeen": [],
  "selectedSchemeId": "forest-01",
  "updatedAt": 0
}
```

Migrazione: se la chiave manca, campagna nuova con solo `forest-01` sbloccato. Se `introSeen` è già true, non resettarlo. Storage assente o pieno: giocare in sessione, senza crash, come già fa `Settings.js`. «Rigioca» azzera il run, non la campagna. Nuova campagna / ripristino solo con azione esplicita e conferma. Non mescolare `introSeen` dentro il save campagna senza migrazione.

`LevelManager.next` andrà reso sicuro: se lo schema successivo non è registrato, restituire `null` invece di lanciare. Da fare nella fase che introduce il primo `next`, con test.

### 4.3 Intermezzi (specifica per fase 19, non implementare ora)

Separare tre layer:

| Layer | Oggi | Futuro |
|---|---|---|
| Prologo | `IntroOverlay` + `intro.json` | Invariato; solo forest-01 / prima partita |
| Cue in-partita | `LevelStory` + caption | Un JSON per schema; stesso player non bloccante |
| Ricordo inter-schema | Assente | Player dedicato, stato proprio (`memory` / cinematic), fuori dal gameplay |

Flusso proposto al completamento:

1. Attraversamento portale con tutte le fiammelle → `completeOnce`.
2. Salvare completamento e sblocco del successivo **disponibile** prima dell’intermezzo.
3. Primo completamento: schermata di successo già esistente, poi ricordo (ordine da fissare nello storyboard). Continua / Salta.
4. Rigiocare uno schema non forza un ricordo già visto; dalla mappa si può rivedere dopo la scoperta.
5. Durante il ricordo: input di combattimento spento, niente drain/danno, audio di combattimento fermo.
6. Asset cinematici mancanti: restare sulla schermata di completamento attuale, senza fondali finti spacciati per definitivi.
7. Refresh a metà transizione: completamento già salvato; ritorno alla mappa/menu; ricordo eventualmente ancora «non visto».

`Game._bindLevelStory` dovrà risolvere lo story file da `schemeId` (`forest-01` continua a usare il JSON attuale). Il prologo non va rimosso.

### 4.4 Mappa (fase 20)

Sostituisce o affianca l’elenco «Schemi» del menu. Nodi da roadmap; giocabilità da catalogo + save. Nessun link a schema non registrato. Titolo breve in mappa solo se approvato; forest-01 conserva «Il risveglio della foresta» in codice e testi esistenti.

---

## 5. Meccaniche: presenti, da riusare, mancanti

### 5.1 Già implementate — riusare

| Meccanica | Dove | Note di riuso |
|---|---|---|
| Movimento, salto, coyote, jump buffer | Ember, Physics, CONFIG | Non ritoccare in fase 18 |
| Onda, mega, raggio, retrocessione | Combat, LightEnergy, Game | Nessun tasto nuovo |
| Quattro forme, pickup, cap 400 | LightEnergy | Ogni schema riparte da 50 |
| Santuari, checkpoint, lighting progressivo | Flame, Progression, Lighting | Interazione attuale: sovrapposizione, non tasto E |
| Portale | PortalSystem | Apertura solo a fiammelle complete |
| Ombretto, Guscio, Pipistrello, Spettro | EnemyRegistry, forestEnemies | IA pattuglia; Spettro attraversa muri |
| Fungo elastico | VegetationSystem, impulso -640 | Estende il salto; da misurare in playtest, non assunto come standard |
| Rovi d’ombra | Vegetazione, danno 10 | Onda o raggio li dissolve |
| Pianta fotosensibile, viticcio | Vegetazione | Decorativi / porte di luce già in 1-1 |
| Ponte fragile | InteractiveSystem | Recupero sotto; respawn resetta il ponte |
| Spine a ciclo | InteractiveSystem | Preavviso; danno 15 |
| Sigillo + varco | InteractiveSystem | Raggio sul disco; costo = costo del raggio (40); non conta come fiammella |
| Piattaforma mobile | ForestTileset `createMover` / `updateMover` | Moto sinusoidale origine→destinazione; one-way; `carryRider` |
| One-way | Physics | Atterraggio dall’alto |
| Muri `blocksBeam` | forest01 bordi mondo | Utili nei puzzle 1-5 |
| Caduta fuori mondo | `ember.y > world.height + 40` | Recupero via morte/checkpoint |
| Pausa, blur, morte, completamento | Game | Gli intermezzi dovranno congelare come la pausa |

### 5.2 Mancanti — requisito, dipendenze, test, softlock

#### A. Biforcazioni riconvergenti (1-2) — layout, non nuovo sistema

- **Requisito:** due strade che si ricongiungono; santuari obbligatori raggiungibili da entrambe; premio opzionale sul ramo alto.
- **Dipendenze:** piattaforme, fungo, rovi, sigillo già esistenti; camera; checkpoint.
- **Test:** percorso basso, percorso alto, andata/ritorno, morte sul ramo, sigillo ignorato.
- **Softlock:** sigillo obbligatorio senza 40 energia e senza bypass; ramo alto senza discesa; checkpoint sul ramo che chiude il ritorno.

#### B. Camera e parallasse verticali (1-3, utile già in 1-2)

- **Requisito:** salita leggibile, atterraggi visibili, niente salti ciechi. Parallasse che segua anche Y, con fattore < 1.
- **Dipendenze:** `Camera.follow` già gestisce Y; `ParallaxSystem` oggi no. Mondi più alti di 540.
- **Test:** salita e discesa, respawn a metà altezza, HUD non copre Ember, fondali senza bande vuote.
- **Softlock:** caduta in vano senza rete di recupero; checkpoint in cima che obbliga a rifare tutta la salita (il master chiede di evitarlo).

#### C. Piattaforme oscillanti / foglie mobili (1-3)

- **Requisito:** cicli leggibili, piazzole di attesa, one-way, trasporto del rider.
- **Dipendenze:** `createMover` copre già un’andata-ritorno sinusoidale su X/Y. Oscillazione a pendolo, foglie che si piegano, o fase di attesa **non** sono nel mover attuale.
- **Test:** salire, restare, scendere, saltare via, camera, carryRider su corsa verticale.
- **Softlock:** piattaforma che lascia Ember dentro un solido; ciclo più corto del tempo di lettura; unica via dipendente da un timer senza piazzola.

#### D. Nebbia assorbente delimitata (1-4, prototipo fase 23)

- **Requisito:** solo in aree marcate; avviso grafico e sonoro; baseline proposta 5 unità/s dopo preavviso, da testare; nessuno drain in pausa, intermezzo, invulnerabilità da respawn; a zero si continua a muoversi; bypass senza attacchi; mai drenare prima dell’unica azione obbligatoria.
- **Dipendenze:** `applyEnergyDelta`, stati Game, Lighting. Oggi esiste solo foschia estetica (`ParallaxSystem._drawFog`, palette `mist`), senza effetto sull’energia. Il GDD vieta il drain globale passivo: questa meccanica deve restare locale.
- **Test:** ingresso, preavviso, drain, uscita, pausa dentro la nebbia, morte e respawn, energia 0, bypass.
- **Softlock:** drain che porta a 0 davanti a un rovo/sigillo obbligatorio senza pickup deterministico né via asciutta.

#### E. Piattaforme che affondano (1-4)

- **Requisito:** pronta → preavviso → affondo → riemersione; supporto permanente o via alternativa. Non concatenare due timer senza margine.
- **Dipendenze:** il ponte fragile è un crollo a senso unico, non un affondo ciclico. Serve una state machine nuova (può vivere in InteractiveSystem). `sinkToFloor` attuale sistema solo il collider del ponte caduto.
- **Test:** preavviso visibile, attraversamento, attesa riemersione, respawn, via asciutta.
- **Softlock:** piattaforma affondata sotto un checkpoint; riemersione che schiaccia Ember; unica via a tempo.

#### F. Puzzle di luce / cristalli (1-5)

- **Requisito:** prima riusare sigillo e varco. Bersaglio in linea, feedback, energia o bypass. Specchi/rimbalzi solo come estensione approvata, con VFX, hitbox, reset e fonte di energia.
- **Dipendenze:** `tryBeam`, `clipBeamByWalls`, sigillo. Il raggio oggi è un segmento orizzontale; non rimbalza.
- **Test:** allineamento, muro che blocca, energia 39/40, attivazione, persistenza dopo morte, porta che si apre in vista.
- **Softlock:** sigillo obbligatorio, 0 energia, pickup già presi, nessun bypass. Il respawn a 50 mitiga solo se dopo il checkpoint esiste ancora una fonte deterministica o un bypass.

#### G. Gruppi e varianti (1-6)

- **Requisito:** combinazioni di meccaniche già apprese; 3–4 nemici in area leggibile; mega utile ma non obbligatoria; niente respawn infinito.
- **Dipendenze:** spawn da layout; i nemici già non respawnano nel run. Varianti corrotte assenti.
- **Test:** tre approcci (diretto, esplorativo, prudente); morte a metà scontro; economia.
- **Softlock:** arena chiusa senza uscita e senza energia; nemici che rientrano dopo il checkpoint in modo da svuotare la riserva.

#### H. Boss (1-7)

- Fuori perimetro fino alla fase 26. Nessun prototipo ora. Mega onda non deve eliminare il boss in un colpo, quando esisterà.

#### I. Sistemi di campagna (19–20), non di platforming

Narrazione generalizzata, player ricordi, salvataggio, mappa, sblocchi. Dipendono da completeOnce e dal catalogo. Softlock utente: completamento perso al refresh; nodo che lancia uno schema non registrato; intro di forest-01 saltata o ripetuta a ogni schema.

### 5.3 Interazione santuari

Il GDD citava il tasto E. Il motore accende al contatto con la hitbox del santuario. Il master design chiede di non alterare interazione e comportamento attuali. I nuovi schemi useranno lo stesso contatto.

---

## 6. Fisica del salto e dimensioni

Valori letti da `js/config.js` (invariati):

| Parametro | Valore |
|---|---|
| Canvas | 960×540 |
| moveSpeed | 230 px/s |
| gravity | 1150 px/s² |
| jumpImpulse | −460 px/s |
| maxFall | 650 px/s |
| coyoteTime | 0,1 s |
| jumpBuffer | 0,12 s |
| Ember hitbox | 28×36 |
| bounceImpulse fungo | −640 px/s |

Calcolo a velocità costante, senza margine, coyote, hitbox e ostacoli:

- tempo di salita = 460 / 1150 ≈ 0,400 s  
- apice = 460² / (2 × 1150) = **92,0 px**  
- tempo di volo a pari quota ≈ 0,800 s  
- gittata = 230 × 0,800 = **184,0 px**

Il master design riporta gli stessi 92 / 184. Coincidono con `VERIFICA_GEOMETRICA.md` di forest-01.

Fungo elastico, stesso modello: apice ≈ 640² / (2 × 1150) ≈ **178 px**, volo ≈ 1,11 s, gittata teorica ≈ 256 px. Resta un’estensione da verificare sul motore (compressione, lock 0,28 s, superficie one-way), non un nuovo standard di level design.

Coyote: 0,1 s × 230 ≈ 23 px extra in orizzontale se si salta uscendo dal bordo. Non va usato come margine di progetto.

### 6.1 Confronto con forest-01 (già collaudato)

Percorso principale: varchi da 90 px a pari quota (margine ampio rispetto a 184). Ramo alto: salite 50–55 px. Bypass spine: varco 105 px. Nessun salto principale usa il limite matematico.

### 6.2 Raccomandazioni per i nuovi layout (nessuna modifica alla fisica)

1. Percorso ordinario: varchi **≤ 110 px** a pari quota; preferibile 80–100 px come forest-01.
2. Dislivelli ordinari **< 70 px**; preferibile ≤ 55 px in salita. 70 px è già vicino all’apice 92 se si somma hitbox, bordo e camera.
3. Salite > 70 px solo con fungo, mover o gradini intermedi, dopo misura in gioco.
4. Piattaforme di atterraggio più larghe della hitbox + margine (forest-01 usa `footMargin` 18).
5. Ogni salto obbligatorio ripetibile da fermo e in corsa, visibile in camera 960×540.
6. Mondi più alti: la camera Y esiste; va verificata la parallasse. Non alzare il mondo senza rete di recupero sotto i tratti aerei.
7. Non usare coyote, jump buffer o gittata 184 come standard.
8. Adeguare il layout se il playtest diverge; non cambiare `CONFIG.physics` per far tornare un JSON.

Le altezze proposte (fino a 1350 px) sono compatibili con camera e clamp attuali. Il rischio è di lettura e di fondali, non di un limite fisico del salto.

---

## 7. Dipendenze fasi 19–27

| Fase | Consegna | Dipende da | Non deve |
|---|---|---|---|
| 18 | Questo piano | Master design, repo reale | Implementare livelli, mappa, boss, asset |
| 19 | Storyboard ricordi, player cinematico, story per ID | Completamento idempotente, Intro/LevelStory esistenti, proposta save | Registrare forest-02; togliere il prologo; mostrare fondali finti come definitivi |
| 20 | Mappa, progressione persistente, sblocchi | Roadmap separata dal catalogo; save campagna; menu `available`/`unlocked` | Rendere giocabile uno schema non registrato |
| 21 | forest-02 | 19–20; pack radici/caverna; loader layout; 3 santuari | Copiare forest-01; next verso 1-3 se 1-3 non è registrato |
| 22 | forest-03 | 1-2 completabile; parallasse Y; mover/oscillazioni; HUD 4 | Vento che altera il controllo, salvo approvazione |
| 23 | forest-04 | Prototipo nebbia e affondo; SFX avviso | Drain globale; zero energia che blocca il moto |
| 24 | forest-05 | Sigilli esistenti; economia raggio | Memoria lunga; specchi obbligatori non specificati |
| 25 | forest-06 | Meccaniche 1-2…1-5 stabili | Boss o mini-boss obbligatorio |
| 26 | forest-07, Guardiano, epilogo | 1-6; design boss ancora aperto | Anticipare HP/fasi/sprite in fasi precedenti |
| 27 | Collaudo mondo | Tutti gli schemi registrati e i ricordi | Dichiarare finito solo dai test automatici |

Ordine minimo consigliato dentro ogni fase di schema: mappa logica → verifica salti sul motore → layout JSON → pack asset reali → registrazione catalogo → `next` solo se il successivo esiste → test automatici → playtest su `http://emberfall.local` secondo `PLAYTEST.md`.

Generalizzazione narrativa (19), in sintesi:

1. Tenere `IntroOverlay` e `forest-01-story.json`.
2. Caricare lo story di schema da ID, fallback silenzioso se manca.
3. Aggiungere player ricordi con skip, reduced motion, freeze gameplay.
4. Collegare il primo completamento al ricordo, senza doppio trigger.
5. Persistenza ricordi visti/sbloccati nel save campagna (anche se la mappa arriva in 20, il save va versionato subito).

---

## 8. Ipotesi da validare, accettazione, test per schema

### 8.1 Ipotesi ancora aperte

- 3 santuari in 1-2 e 4 da 1-3 a 1-6: baseline, non vincolo su forest-01.
- Difficoltà 2/5–5/5: da playtest, non da formula.
- 8–12 incontri in 1-2: densità, non spawn simultanei.
- Drain nebbia 5 unità/s: solo punto di partenza della fase 23.
- Durata ricordi 10–20 s ed epilogo 25–40 s: da approvare in fase 19.
- HUD a 4 icone Ember nel pannello obiettivo (~277 px): da vedere a 960×540.
- Palette per schema: direzione artistica, non sostituzione degli sprite Ember.
- Titoli brevi in mappa: da approvare; i titoli runtime lunghi restano.
- Riuso del portale forest in tutti gli schemi: ragionevole, da confermare in art direction.
- Parallasse Y: necessaria per 1-3; utile prima.
- Loader layout condiviso: da introdurre in fase 21 senza riscrivere `forest01.js`.

### 8.2 Criteri comuni (ogni schema nuovo, fasi 21–26)

1. Mappa logica di sezioni, ostacoli, checkpoint, rifornimenti, percorsi, coordinate.
2. Salti misurati sul motore; recupero dopo caduta; nessun softlock dopo morte o pickup consumati.
3. Tre approcci di playtest: diretto, esplorazione, prudente con errori. Registrare energia, forme, danni, morti, attacchi, durata.
4. Frame time, input, pivot, VFX, audio; nessuna riduzione indiscriminata della qualità.
5. Santuari al buio e illuminati; portale chiuso/aperto; completamento reale; schema successivo che parte da Scintilla 50.
6. Menu/mappa: incompleto bloccato, sblocco corretto, rigioca che non cancella la campagna, intermezzo e skip.
7. `node tests/run.js` più test nuovi pertinenti. Playtest solo su `http://emberfall.local`. Non dichiarare finito uno schema solo dai test automatici.
8. Asset o meccanica mancante: dichiararlo. Nessun placeholder pubblico.

### 8.3 Criteri e test per schema

**1-1 forest-01**  
Accettazione: resta com’è. Titolo lungo invariato. 3 santuari, `next: null` finché 1-2 non è registrato. Test esistenti worlds/progression/story/menu devono continuare a passare. Nessun riallineamento a 4 fiammelle.

**1-2 forest-02**  
Accettazione: due strade riconvergenti; 3 santuari obbligatori da entrambe; sigillo opzionale con riserva o irrilevanza; Pipistrelli in cavità; 8–12 incontri distribuiti; pack visivo radici/ambra reale.  
Test: basso/alto; ritorno; morte sul ramo; energia dopo checkpoint; HUD 3; portale; avvio a Scintilla.

**1-3 forest-03**  
Accettazione: salita a terrazze, 4 santuari, mover/oscillazioni con piazzole, rete di recupero, camera senza salti ciechi, parallasse verticale.  
Test: fisica one-way e carryRider; caduta e rete; respawn a metà senza rifare tutta la salita; HUD 4 icone; Pipistrelli/Spettri in atterraggio.

**1-4 forest-04**  
Accettazione: nebbia solo in zone marcate, con preavviso; bypass; piattaforme affondanti con via asciutta; 4 santuari; pickup deterministici dopo il secondo.  
Test: drain/pausa/respawn/zero energia; timer non concatenati; nessun kill obbligatorio dentro la nebbia.

**1-5 forest-05**  
Accettazione: dimostrazione sicura del sigillo; porta con effetto visibile immediato; raggio allineato; ≥40 energia o bypass prima di ogni raggio obbligatorio; 4 santuari.  
Test: energia 0/39/40; muro blocksBeam; persistenza sigillo; cristallo solo se specificato.

**1-6 forest-06**  
Accettazione: sintesi senza comandi nuovi; 4 santuari; gruppi leggibili; mega non obbligatoria; nessun boss.  
Test: tre approcci; economia prima dello scontro; percorsi alto/basso; nebbia/sigillo solo come richiamo controllato.

**1-7 forest-07**  
Accettazione in fase 18: non progettato, non implementato. Criteri di combattimento rinviati alla fase 26.

### 8.4 Test automatici da aggiungere nelle fasi future (non ora)

- Catalogo: schema in roadmap ma non registrato → non avviabile.
- `next` verso ID assente → `null`, completamento comunque mostrato.
- Save campagna: migrazione, storage assente, rigioca che non azzera gli sblocchi.
- Story: forest-01 invariato; altro ID carica il proprio JSON.
- HUD: `totalFlames === 4` produce 4 icone.
- Meccaniche 23–24: drain locale, affondo, eventuale riflessione.

I test attuali da non rompere: `forest01.next === null`, un solo schema in menu, 3 fiammelle, titolo «Il risveglio della foresta», intro forest-01.

---

## 9. Conferma di non intervento su forest-01

In questa fase 18:

- `assets/worlds/forest/levels/forest-01.json` non è stato modificato.
- `js/levels/forest01.js` non è stato modificato.
- Titolo runtime «Il risveglio della foresta» e frase «Non era l’ultima luce. Era quella che poteva riaccendere le altre.» restano quelli attuali.
- Asset shared e forest elencati sopra non sono stati spostati, rigenerati o sostituiti.
- Runtime, fisica, collisioni, VFX, audio, menu, HUD, salvataggio impostazioni: invariati.
- Nessun `forest-02.json`…`forest-07.json`, nessuno schema vuoto, nessun `next` nuovo.
- Boss non progettato e non prototipato.
- Server e URL di playtest non toccati.

L’unico file prodotto è questo piano: `base/EMBERFALL_FASE_18_PIANO_TECNICO.md`.

---

## 10. Esito fase 18

Master design confrontato con il repository. Il motore attuale può ospitare sette schemi nello stesso `worldId` forest, riusando Ember, Umbrae, santuari, portale e gran parte delle meccaniche di 1-1. Mancano: schemi 1-2…1-7, pack visivi di bioma, ricordi, save campagna, mappa, distinzione pianificato/giocabile/bloccato, parallasse verticale, nebbia di gameplay, piattaforme affondanti, eventuali oscillazioni/puzzle avanzati, boss.

Prossimo passo: **fase 19 solo dopo conferma dell’autore.**
