# EMBERFALL — Report fase 21
## Mondo 1, schema 1-2: Il labirinto delle radici

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 21 integrata e collaudata. Sono giocabili `forest-01` e `forest-02`. `forest-03`…`forest-10` restano nodi pianificati. Il boss resta previsto soltanto su 1-10. Ricordi runtime: `forest-memory-01` e `forest-memory-02`. Fase 22 non iniziata.

**Test automatici prima dell’integrazione (dopo l’estrazione dei file fase 21):** `node tests/run.js` → 15 suite OK; `interlude` e `map` fallite perché i file `forest-02` / `forest-memory-02` erano già presenti mentre gli assert attendevano la loro assenza. Baseline fase 20 V2: 17 suite, 113 test.  
**Test automatici dopo l’integrazione:** `node tests/run.js` → 18 suite, 120 test, tutti OK.  
**Validatore:** `node assets/worlds/forest/levels/validate-forest-02.cjs` → PASS static only.

---

## 1. File già presenti (nessuna estrazione ZIP)

L’autore aveva già copiato documenti e asset. Non è stata eseguita estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_21_LAYOUT_E_PROMPT.md` | presente, 17212 byte |
| `base/forest-02-mockup.png` | 1774×887, solo reference |
| `assets/worlds/forest/levels/forest-02.json` | layout 5160×720, invariato |
| `assets/worlds/forest/levels/validate-forest-02.cjs` | eseguito, non ha modificato dati |
| `assets/worlds/forest/story/forest-02-story.json` | cue non bloccanti |
| `assets/worlds/forest/story/interludes/forest-memory-02/manifest.json` | schemaVersion 1 |
| `assets/worlds/forest/story/interludes/forest-memory-02/memories-of-light.png` | 1672×941 |

Validatore: 118 entità univoche, 21 piattaforme, 10 nemici, 38 pickup, 3 santuari, 31 link valutati, margine geometrico nominale minimo 38 px, ricarica mega 100, luce percorso basso 525, opzionale 275.

---

## 2. Codice

### Schema runtime
- `js/levels/compileForestLevel.js`: compilatore riusabile JSON → forma runtime forest. Coordinate da layout (`item.x`, `support.y`, `gateId` / `linkedSigilId`). Nessun `SIGIL_X` / `SIGIL_SHELF_X` di forest-01. Mover assenti → array vuoti, senza dereferenziare `undefined.render`.
- `js/levels/forest02.js`: importa `forest-02.json`, `next: null`, hint di percorso.
- `js/levels/forest01.js`: invariato salvo `next = { worldId:'forest', schemeId:'forest-02' }`. Geometria, sigillo 1036, ponte, mover, testi, IA e pickup di 1-1 non toccati. Il loader verificato di forest-01 non è stato sostituito dal compilatore.

### Campagna e mappa
- `js/worlds/forest/world.js`: `schemes: ['forest-01','forest-02']`. Mappa V2, pack e palette invariati.
- `js/worlds/catalog.js`: registra i due moduli veri.
- `js/systems/InterludeRegistry.js`: aggiunge `forest-memory-02` (`afterScheme: forest-02`, `plannedNextScheme: forest-03`). Nessun ricordo 03+.
- `js/core/Game.js`: `IntroOverlay.loadStories` usa i binding reali del catalogo. Cue 02 arrivano a `levelStoryFor('forest-02')`.
- Cache bust `?v=f21` su `index.html`, `main.js`, `Game.js`, catalogo, mondo, registry, intro.
- Campagna `emberfall.campaign` schemaVersion 1 invariata; nessun reset del salvataggio reale.

### File aggiunti
- `js/levels/compileForestLevel.js`, `js/levels/forest02.js`, `tests/forest02.test.js`, `base/EMBERFALL_FASE_21_REPORT.md`

### File modificati
- `js/levels/forest01.js`, `js/worlds/catalog.js`, `js/worlds/forest/world.js`, `js/systems/InterludeRegistry.js`, `js/core/Game.js`, `js/main.js`, `index.html`
- `tests/map.test.js`, `tests/interlude.test.js`, `tests/menu.test.js`, `tests/worlds.test.js`, `tests/run.js`, `README.md`

JSON di layout, mockup, PNG mappa V2 e memory-01 non modificati.

---

## 3. Controlli statici e test

- Runtime forest-02 allineato al JSON: spawn piedi 120,560 → hitbox 106,524; 8 solidi + 13 one-way; sigillo (1146,485) su `sigilShelf`; varco (1304,455); portale 5030 su g08; movers/mechanisms vuoti; nessun ponte fragile.
- Pickup fuori dai solidi; checkpoint piedi (855/2320/4750, 560); safeZone senza pattuglie/hazard.
- Energia iniziale 50; stato energia 0 rappresentabile; attacchi disabilitati sotto `minAttack`.
- Fixture isolate: 02 mancante resta non avviabile; 03–10 e memory-03+ restano assenti; catena, flag falsi, ciclo, storage corrotto/futuro, memory-01 invariato.
- Registry due ricordi; unlock memory-02 solo dopo vittoria 1-2; `plannedNextScheme` non avvia forest-03.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local/?v=f21`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache.

Campagna reale all’avvio: `forest-01` completato, memory-01 vista, `introSeen: true`, `reducedMotion: true`, volumi 62% / 74%. Non azzerata.

| Prova | Esito |
|---|---|
| Gioca → mappa | OK: 1-1 completato, 1-2 disponibile, 1-3…1-10 non disponibili, `1 / 10` |
| Nodo 1-2 | OK: titolo runtime «Il labirinto delle radici», 3 santuari, Gioca |
| Avvio 1-2 | OK: schema forest-02, 0/3, spawn, cue «Il labirinto delle radici», HUD, sprite/animazioni forest |
| Percorso basso | OK: 3/3, rovi saltati, spine a tempo, portale aperto |
| Percorso basso senza attacchi | OK: run completa 0/3→3/3, nessun C/X, rovi attraversati o saltati, spine in finestra retratta, portale attraversato, energia finale 400 |
| Santuario 1 / 2 / 3 | OK: accensione, checkpoint, illuminazione 1/3 → 2/3 → 3/3, cue 02 |
| Caduta prima del checkpoint | OK: morte, solo Riavvia schema |
| Caduta dopo santuario 1 | OK: Riprova da checkpoint, piedi checkpoint, energia 50, 1/3 conservato |
| Ramo alto 1 | OK: fungo bounce01, atterraggio u01/u02 |
| Sigillo / varco | OK: da u02, C verso sinistra, energia 75→35, sigillo attivo, varco aperto, attraversamento |
| Rientro a terra | OK: caduta da u02 su g03 |
| Energia / attacchi | OK: a 7 unità e poi a 0 `attacksEnabled: false`; morte a energia 0 prima del checkpoint |
| Ramo alto 2 | OK: fungo bounce02, piattaforme u06–u10, volanti, ritorno a terra |
| Portale 1-2 | OK: trigger a sinistra del portale, attraversamento reale |
| Memory-02 autoplay | OK: «Memorie di luce», caption 1, Ember Scintilla, fondale nuovo |
| Avanti / fine | OK: secondo beat, poi Schema completato |
| Completamento 1-2 | OK: Mappa / Rigioca / Rivedi ricordo / Menu; nessun Prossimo schema; frase 02 |
| Mappa dopo 1-2 | OK: `2 / 10`, 1-2 completato, 1-3 ispezionabile, Gioca disabilitato |
| Rivedi ricordo / Salta | OK: replay da mappa, Salta torna alla mappa |
| `startScheme('forest-03')` / advance | OK: rifiutati, resta in mappa |
| Doppio click 1-2 | OK: resta in mappa, nodo selezionato |
| Replay 1-1 | OK: layout 4320, 9 nemici, 1 mover, cue 01, geometria invariata |
| Vittoria 1-1 e Prossimo schema | OK: pulsante presente, `nextLevelId: forest-02`, avvio 1-2 a 0/3 |
| Asset HTTP | OK: story 02, manifest/PNG memory-02, JSON e moduli 02 → 200 |
| Settings / campagna | OK: volumi e reduced motion invariati; memory-01 conservata; memory-02 sbloccata e vista |

All’avvio `startingEnergy` è 50; l’HUD può mostrare 60 subito dopo lo spawn perché il magnete esistente raccoglie `l01` (10) a raggio 52. Nessun cambio di CONFIG.

Prima run 1-2 completata in circa 2 minuti di percorrenza automatica sul percorso basso, più il tempo di ingresso portale. La run senza attacchi ha richiesto circa 40 s di percorrenza più i respawn di collaudo. Durata umana alla prima partita non cronometrata a mano. Difficoltà osservata: poco sopra 1-1, bivi facoltativi, varchi 100–110 px saltabili. Nessuna modifica al JSON.

Screenshot di collaudo: mappa 1-2 disponibile, spawn 1-2, portale 3/3, memory-02, checkpoint santuario 1, ramo alto / sigillo, santuario 2, ramo alto 2, mappa 2/10, replay 1-1, Prossimo schema verso 1-2, energia 0, portale aperto dopo run senza attacchi, completamento senza Prossimo schema.

---

## 5. Conferme richieste

- forest-01 e forest-02 registrati e collegati alla mappa/progressione.
- 1-2 locked su profilo nuovo (test fixture); sulla campagna reale, già vincitrice di 1-1, 1-2 era disponibile subito.
- 1-3…1-10 planned, non avviabili. Nessun forest-03 fittizio.
- Memory-02 solo dopo vittoria 1-2. Memory-01 invariata.
- JSON fornito non modificato. Nessun cambio globale di fisica, costi o sprite.
- Fase 22 non iniziata.

---

## 6. Limiti e prove residue

- Il fallback menu a elenco non è stato aperto in browser: «Seleziona schema» apre la mappa V2, come in fase 20. I test automatici coprono le due voci reali.
- Il gruppo mega a x2940 è stato attraversato sul percorso basso senza attacchi; la visibilità simultanea in camera dei quattro nemici non è stata misurata frame-by-frame.
- Audio verificato come sessione forest attiva e volumi settings; non è stato riascoltato ogni singolo cue in isolamento.
- Reduced motion utente già attivo; zoom/particelle del ricordo seguono il player esistente.
- Tempi 3–4 minuti prima partita restano obiettivo di design, non misura umana.
- forest-03 e il boss non sono stati avviati.

**Fase 21 in attesa di conferma prima della fase 22.**
