# EMBERFALL — Report fase 22
## Mondo 1, schema 1-3: Le chiome danzanti

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 22 integrata e collaudata. Sono giocabili `forest-01`, `forest-02` e `forest-03`. `forest-04`…`forest-10` restano nodi pianificati. Il boss resta previsto soltanto su 1-10. Ricordi runtime: `forest-memory-01`, `forest-memory-02` e `forest-memory-03`. Fase 23 non iniziata.

**Test automatici prima dell’integrazione (dopo l’estrazione dei file fase 22):** `node tests/run.js` → suite precedenti in gran parte OK; `interlude`, `map` e `forest02` fallite perché i file `forest-03` / `forest-memory-03` erano già presenti mentre gli assert attendevano la loro assenza. Baseline fase 21: 18 suite, 120 test.  
**Test automatici dopo l’integrazione:** `node tests/run.js` → 20 suite, 135 test, tutti OK.  
**Validatore:** `node assets/worlds/forest/levels/validate-forest-03.cjs --engine-root .` → PASS static only + PASS engine contract.

---

## 1. File già presenti (nessuna estrazione ZIP)

L’autore aveva già copiato documenti e asset. Non è stata eseguita estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_22_LAYOUT_E_PROMPT.md` | presente, 16508 byte |
| `base/forest-03-mockup.png` | solo reference |
| `assets/worlds/forest/levels/forest-03.json` | layout 5400×900, invariato |
| `assets/worlds/forest/levels/validate-forest-03.cjs` | eseguito, non ha modificato dati |
| `assets/worlds/forest/story/forest-03-story.json` | cue non bloccanti |
| `assets/worlds/forest/story/interludes/forest-memory-03/manifest.json` | schemaVersion 1 |
| `assets/worlds/forest/story/interludes/forest-memory-03/darkened-horizon.png` | fondale intermezzo |
| `js/levels/forest03.js` | modulo fornito, solo cache-bust `f22` |

Validatore statico: 150 entità univoche, 32 supporti, 2 mover, 12 nemici, 50 pickup, 4 luci, 72 valutazioni salto bidirezionali, margine minimo 48 px, 21 supporti principali raggiungibili, ricarica 100, luce principale 825, opzionale 215.  
Contratto engine: compilatore, collider statici, estremi/ritorno mover, 4 respawn geometrici, camera Y 360 → 58,8. Non sostituisce il playtest browser.

---

## 2. Codice

### Schema runtime
- `js/levels/compileForestLevel.js`: riusato, non riscritto.
- `js/levels/forest03.js`: importa `forest-03.json` e `compileForestLevel`, `next: null`, hint di percorso. Solo query `?v=f22`.
- `js/levels/forest02.js`: `next = { worldId:'forest', schemeId:'forest-03' }`. Layout, sigillo, ponte, spine e testi di 1-2 non toccati.
- `js/levels/forest01.js`: invariato, `next` già verso `forest-02`.

Geometria compilata osservata in partita: 6 solidi, 24 one-way, 2 wall, 2 mover (`moverA`, `moverB`) separati. Nessun collider statico duplicato per i mover.

### Campagna e mappa
- `js/worlds/forest/world.js`: `schemes: ['forest-01','forest-02','forest-03']`. Mappa V2, pack e palette invariati.
- `js/worlds/catalog.js`: registra i tre moduli veri.
- `js/systems/InterludeRegistry.js`: aggiunge `forest-memory-03` (`afterScheme: forest-03`, `plannedNextScheme: forest-04`). Nessun ricordo 04+.
- `js/systems/Audio.js`: mix per fiammelle interpolato su `lit/total`, senza `min(3)` fisso. I livelli a 3 santuari restano sugli stage 0/1/2/3; 1-3 usa 0/4…4/4.
- `js/core/Game.js`: `setLitTotal` e `setWorldLit(..., { total: flames.length })` su load/start/respawn/avanzamento.
- Cache bust `?v=f22` su `index.html`, `main.js`, `Game.js`, catalogo, mondo, registry, intro, audio.
- Campagna `emberfall.campaign` schemaVersion 1 invariata; nessun reset del salvataggio reale.

### File aggiunti
- `tests/forest03.test.js`, `base/EMBERFALL_FASE_22_REPORT.md`

### File modificati
- `js/levels/forest02.js`, `js/levels/forest03.js`, `js/worlds/catalog.js`, `js/worlds/forest/world.js`, `js/systems/InterludeRegistry.js`, `js/systems/Audio.js`, `js/core/Game.js`, `js/main.js`, `index.html`
- `tests/map.test.js`, `tests/interlude.test.js`, `tests/menu.test.js`, `tests/hud.test.js`, `tests/audio.test.js`, `tests/parallax.test.js`, `tests/forest02.test.js`, `tests/run.js`, `README.md`, `assets/shared/story/LORE_EMBERFALL.md`

JSON di layout 01/02/03, mockup, PNG mappa V2, memory-01/02, fisica, sprite e compilatore non modificati.

---

## 3. Controlli statici e test

- Runtime forest-03 allineato al JSON: spawn piedi 120,720 → hitbox 106,684; mondo 5400×900; 4 santuari; portale 5310 su g06; mover A x1855→2120 y445 periodo 5,4 s; mover B x4460→4635 y500 periodo 4,8 s.
- Checkpoint piedi: S1 g02, S2 crownA y445, S3 crownB y390, S4 crownC y500. Nessun checkpoint su mover.
- Energia iniziale 50; HUD 0/4…4/4; illuminazione a 4 step. forest-01 e forest-02 restano a 3 santuari.
- Fixture isolate: 03 mancante resta non avviabile; 04–10 e memory-04+ restano assenti; catena, flag falsi, ciclo, storage, memory-01/02 invariati.
- Registry tre ricordi; unlock memory-03 solo dopo vittoria 1-3; `plannedNextScheme` forest-04 non avvia un livello futuro.
- Asset HTTP: JSON/story/manifest/PNG/modulo 03 → 200; memory-04 → 404.

Conteggio suite dopo integrazione: energy 10, combat 7, progression 5, sanctuary 4, tileset 9, worlds 5, vegetation 12, parallax 4, vfx 4, hud 6, interactives 9, checkpoint-portal 8, menu 4, audio 4, story 6, interlude 9, map 8, forest02 7, forest03 10, input 4.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local/?v=f22`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache.

Campagna reale all’avvio: `forest-01` e `forest-02` completati, memory-01 e memory-02 viste, `introSeen: true`, `reducedMotion: true`, volumi 62% / 74%. Non azzerata.

| Prova | Esito |
|---|---|
| Gioca → mappa | OK: 1-1 e 1-2 completati, 1-3 disponibile, 1-4…1-10 non disponibili |
| Nodo 1-3 | OK: titolo «Le chiome danzanti», 4 santuari, Gioca |
| Avvio 1-3 | OK: 0/4, energia 50, spawn piedi 720, camera Y 360, cue «Le chiome danzanti», 2 mover, HUD 0/4 |
| Santuario 1 | OK: 1/4, checkpoint a terra, respawn piedi 720 su g02, 1/4 conservato, energia 50 |
| Salita A | OK: a01…a04 fino a crownA y445, camera Y 360 → 114 |
| Santuario 2 | OK: 2/4, checkpoint in quota, respawn su crownA piedi 445, grounded, non sospeso |
| Mover A | OK: `riding: moverA`, piedi 445, offset costante ~72 px, carry lungo la traversata, atterraggio crownB y390, camera Y 59 |
| Caduta / recupero | OK: salto mancato da mover A atterra su b01 y665; risalita b01…b05 → crownB |
| Via statica | OK: senza obbligo di mover, b01…b05 e c01…c03 collegano i santuari |
| Santuario 3 | OK: 3/4, checkpoint crownB, respawn piedi 390, camera Y 59, nessuna fascia vuota |
| Luce saltata | OK: S3 lasciato spento dopo mover A; ritorno da checkpoint 2, risalita statica, S3 acceso |
| Visibilità x2980 | OK: e07 Ombretto, e08 Guscio, e09 Pipistrello in camera, animator presenti |
| Santuario 4 | OK: 4/4, portale `unlocking` → `open`, checkpoint crownC, HUD 4/4 |
| Checkpoint 4 | OK: morte nel varco g04–g05, respawn crownC piedi 500, 4/4 e portale aperto conservati |
| Mover B | OK: imbarco da crownC, `riding: moverB`, piedi 500, offset stabile, atterraggio d01 |
| Bypass B | OK: da g05 a g06 sul terreno, portale raggiungibile senza mover B |
| Portale 1-3 | OK: chiuso fino a 4/4; attraversamento reale dopo le quattro luci |
| Memory-03 autoplay | OK: «L'orizzonte spento», beat «Dall'alto…», Ember Scintilla a sinistra; secondo beat «Oltre le chiome…» |
| Completamento 1-3 | OK: Mappa / Rigioca / Rivedi ricordo / Menu; nessun Prossimo schema; frase 03 |
| Mappa dopo 1-3 | OK: `3 / 10`, 1-3 completato con 4 santuari, 1-4 ispezionabile, Gioca disabilitato |
| Rivedi ricordo / Salta | OK: replay da mappa, Salta torna alla mappa; replay 1-3 non riavvia il ricordo già visto |
| Energia / attacchi | OK: X e mega usati in run; a energia 0 `attacksEnabled: false`, HUD 0/100, C/X senza carica |
| Replay 1-1 | OK: HUD 0/3, spawn piedi 560, 1 mover originale, layout 1-1 invariato |
| Replay 1-2 | OK: HUD 0/3, percorso basso 3/3, portale, frase 02 |
| Prossimo schema 1-2 | OK: pulsante presente, avvio 1-3 a 0/4, energia 50, due mover |
| `canStart('forest-04')` | OK: rifiutato anche con 01+02+03 completati |
| Doppio click Rigioca 1-3 | OK: una sola sessione, 0/4, spawn iniziale |
| Asset HTTP | OK: story 03, manifest/PNG memory-03, JSON e modulo 03 → 200 |
| Settings / campagna | OK: volumi e reduced motion invariati; memory-01/02 conservate; memory-03 sbloccata e vista |

All’avvio `startingEnergy` è 50. Nessun cambio di CONFIG. JSON 03 non ritoccato: salti, mover e checkpoint sono risultati giocabili in browser.

Le run automatiche di collaudo hanno richiesto più tentativi sui varchi e sull’imbarco dei mover; una prima partita umana resta nell’ordine dei 4–5 minuti di design, non cronometrata a mano. Difficoltà osservata: sopra 1-2 per camera verticale, tre checkpoint in quota e timing delle pedane; cadute recuperabili da r01/r02 e dai gradini. Pickup abbondanti: in una run l’energia è salita oltre 200 senza rendere obbligatorio il combattimento. Nessuna variazione JSON proposta.

Screenshot di collaudo: respawn S1, S2 in quota, respawn S2, crownB 3/4, respawn S3, gruppo nemici x2980, S4 e mover B, respawn S4, atterraggio mover A, d01 dopo mover B, energia 0, mappa 3/10, replay 1-1 HUD 0/3, replay 1-2 HUD 0/3, Prossimo schema verso 1-3.

---

## 5. Conferme richieste

- forest-01, forest-02 e forest-03 registrati e collegati alla mappa/progressione.
- 1-3 locked su profilo nuovo (test fixture); sulla campagna reale, già vincitrice di 1-1 e 1-2, 1-3 era disponibile subito.
- 1-4…1-10 planned, non avviabili. Nessun forest-04 fittizio.
- Memory-03 solo dopo vittoria 1-3 e portale. Memory-01 e memory-02 invariate.
- Quattro santuari, tre checkpoint in quota, due mover, camera Y, HUD 0/4.
- JSON fornito non modificato. Nessun cambio globale di fisica, costi o sprite.
- Fase 23 non iniziata.

---

## 6. Limiti e prove residue

- Il fallback menu a elenco non è stato aperto come lista: «Seleziona schema» apre la mappa V2, come nelle fasi 20–21. I test automatici coprono i tre schemi reali.
- Audio verificato come sessione forest attiva, mix 4 step e volumi settings; non è stato riascoltato ogni singolo cue in isolamento.
- Reduced motion utente già attivo; zoom/particelle del ricordo seguono il player esistente.
- Tempi 4–5 minuti prima partita restano obiettivo di design, non misura umana.
- Nuova campagna e fallback asset sono coperti dalle fixture automatiche, non da un reset del salvataggio reale.
- forest-04 e il boss non sono stati avviati.

**Fase 22 in attesa di conferma prima della fase 23.**
