# EMBERFALL — Report fase 24
## Mondo 1, schema 1-5: Il tempio dimenticato

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 24 integrata e collaudata. Sono giocabili `forest-01`, `forest-02`, `forest-03`, `forest-04` e `forest-05`. `forest-06`…`forest-10` restano nodi pianificati. Il boss resta previsto soltanto su 1-10. Ricordi runtime: `forest-memory-01` … `forest-memory-05`. Fase 25 non iniziata.

**Test automatici dopo l’integrazione:** `node tests/run.js` → 22 suite, 164 test, tutti OK.  
**Validatore:** `node tools/validate-forest-05.mjs` → **89 checks passed**; 64 salti bidirezionali; margine orizzontale nominale minimo 38.0 px.

---

## 1. File già presenti (nessuna estrazione ZIP)

L’autore aveva già copiato documenti e asset nella root. Non è stata eseguita estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_24_LAYOUT_E_PROMPT.md` | letto per intero |
| `base/forest-05-mockup.png` | solo reference, non importato come fondale |
| `assets/worlds/forest/levels/forest-05.json` | layout 5580×900, invariato |
| `assets/worlds/forest/story/forest-05-story.json` | cue non bloccanti |
| `assets/worlds/forest/story/interludes/forest-memory-05/manifest.json` | schemaVersion 1, 17 s |
| `assets/worlds/forest/story/interludes/forest-memory-05/ancient-guardians.png` | fondale intermezzo |
| `assets/worlds/forest/decorations/temple/ancient-arch.png` | sprite RGBA 1254×1254 |
| `js/levels/forest05.js` | modulo fornito, `difficulty: 3`, `next: null`, cache-bust `f24` |
| `js/render/ForestTempleRenderer.js` | rovine e incisioni di mira, usato così com’è |
| `tools/validate-forest-05.mjs` | eseguito, non ha modificato dati |

Il JSON di layout, il mockup, PNG mappa V2, fisica, sprite, portale 22.1, mappa viva 22.2 e pozze 23 non sono stati riscritti.

### Report 23 e HTTP

`base/EMBERFALL_FASE_23_REPORT.md` era presente in ambiente Cursor: fase 23 collaudata, campagna 4/10, `forest-05` allora non registrato. Il prompt di fase 24 segnalava report mancante e `fetch failed` verso `emberfall.local` da un altro ambiente. Qui il dominio ha risposto. I controlli HTTP sono stati ripetuti senza cambiare URL, senza localhost e senza riavviare Laragon/Apache.

| Risorsa | HTTP |
|---|---|
| `http://emberfall.local/` | 200 |
| `forest-04.json` / `forest-05.json` | 200 / 200 |
| `forest-06.json` | 404 (atteso, schema non registrato) |
| `ancient-arch.png` | 200 |
| `forest-memory-05/manifest.json` e `ancient-guardians.png` | 200 |
| `forest-05-story.json` | 200 |
| moduli `forest05.js`, `ForestTempleRenderer.js`, `Game.js?v=f24` | 200 |

Le suite `forest03`, `forest04` e `forest05` hanno eseguito `fetch` su `http://emberfall.local` e sono passate. Nessun `fetch failed` in questa sessione.

Baseline prima dell’integrazione: `node tests/run.js` falliva perché i file 05 estratti esistevano mentre il catalogo attendeva ancora l’assenza di memory-05 / forest-05. Dopo la registrazione le suite sono state aggiornate solo sugli assert di catalogo effettivo.

---

## 2. Codice

### Schema runtime
- `js/levels/compileForestLevel.js`: riusato, non riscritto.
- `js/levels/forest05.js`: importa `forest-05.json` e `compileForestLevel`, esporta `templeRuins`, `lightPuzzles`, `difficulty: 3`, `next: null`. Query `?v=f24`.
- `js/levels/forest04.js`: `next = { worldId:'forest', schemeId:'forest-05' }`. `difficulty: 2` e `visualPools` conservati.
- `js/levels/forest01.js`, `forest02.js`, `forest03.js`: invariati.

Geometria compilata osservata in partita: 5 solidi, 24 one-way, 3 sigilli / 3 varchi indipendenti, 4 santuari, 43 pickup, 7 terrestri + 3 volanti, portale 5430/680 su g05 scala 0.74. Nessun collider per gli archi decorativi. I varchi restano solo sulle gallerie; il suolo sotto A/B/C resta aperto.

### Tempio decorativo
- `js/worlds/forest/world.js`: `schemes` include `forest-05`; descrittore `templeDecor` locale al mondo forest.
- `js/core/AssetManager.js`: `_loadWorldTempleDecor` opzionale in `loadWorld`; `_loadImage` esistente; nessun flag di readiness globale; `_clearWorldAssets` rimuove `forest-temple-ancient-arch`.
- `js/core/Game.js`: `drawForestTempleRuins` dopo `drawBackground` e prima di `drawPlatforms`, solo se `schemeId === 'forest-05'`. `drawTempleAimMarks` dopo piattaforme/pozze e prima di `drawForeground`. Le pozze restano solo su forest-04. Crop `[44,84,1170,1084]`, culling, reducedMotion, nessun RAF extra.

### Campagna e mappa
- `js/worlds/catalog.js`: registra i cinque moduli veri.
- `js/systems/InterludeRegistry.js`: aggiunge `forest-memory-05` (`afterScheme: forest-05`, `plannedNextScheme: forest-06`). Nessun ricordo 06+.
- Cache bust `?v=f24` su `index.html` → `main.js` → `Game.js` / catalogo → mondo, `forest04`, `forest05`, registry, AssetManager. CSS 22.1/22.2 (`world-map.css?v=select1`, `world-map-life.css?v=maplife2`) e query portale `f221`/`f221b` conservati. Renderer pozze `?v=f23` conservato.
- Campagna `emberfall.campaign` schemaVersion 1 invariata; salvataggio reale non azzerato.

### File aggiunti
- `tests/forest05.test.js`, `base/EMBERFALL_FASE_24_REPORT.md`

### File modificati
- `js/levels/forest04.js`, `js/worlds/catalog.js`, `js/worlds/forest/world.js`, `js/systems/InterludeRegistry.js`, `js/core/Game.js`, `js/core/AssetManager.js`, `js/main.js`, `index.html`
- `tests/map.test.js`, `tests/interlude.test.js`, `tests/menu.test.js`, `tests/forest02.test.js`, `tests/forest03.test.js`, `tests/forest04.test.js`, `tests/checkpoint-portal.test.js`, `tests/run.js`, `tools/validate-forest-04.mjs` (assert del modulo installato: `forest04.next.schemeId === 'forest-05'`), `README.md`, `assets/shared/story/LORE_EMBERFALL.md`

Gli assert di registro incompleto, prerequisiti falsi, campagna non valida e livelli futuri non registrati sono rimasti. Sono state aggiornate solo le affermazioni obsolete su catalogo reale, numero schemi/memorie, 1-5, `forest04.next`, HTTP 05 presente e 06 assente.

---

## 3. Controlli statici e test

- Runtime forest-05 allineato al JSON: spawn piedi 120/680; mondo 5580×900; 4 santuari; HUD 0/4; energia iniziale 50; difficoltà 3.
- Checkpoint: S1 terra x817, S2 quota x1752 / piedi 520, S3 quota x2375 / piedi 550, S4 terra x4880.
- Tre coppie indipendenti: sigilA→gateA, sigilB→gateB, sigilC→gateC. C costa 40, lunghezza 720, larghezza 28.
- Fallback a porte chiuse: suolo sotto gate A; `g02→bRight1→bRight2→bReward`; `g03→cL1→cL2→cReward`.
- Gruppo x3520: riserva 25+50+25; rami `d01`…`d05` per il bypass alto.
- Fixture isolate: 05 locked su profilo nuovo e senza 04; 06 assente anche con 01–05 completati; `forest05.next` null; registry incompleto e prerequisiti falsi restano coperti.
- Memory-05 si sblocca solo dopo vittoria 1-5; `plannedNextScheme` forest-06 non avvia un livello futuro.
- Archi: culling, reducedMotion, nessuno schema 01..04 espone `templeRuins`. Asset opzionale: se manca, il livello resta giocabile.
- Portale 22.1: geometria fisica, contatto a terra, assorbimento. Mappa viva 22.2 invariata.

Conteggio suite dopo integrazione: energy 10, combat 7, progression 5, sanctuary 4, tileset 9, worlds 5, vegetation 12, parallax 4, vfx 4, hud 6, interactives 9, checkpoint-portal 11, menu 4, audio 4, story 6, interlude 9, map 8, forest02 7, forest03 10, forest04 13, forest05 13, input 4.

Validatori rieseguiti: `validate-forest-04.mjs` 83; `validate-portal-entry-motion.mjs` 41 (schemi 01–03, come in origine); `validate-world-map-life.mjs` 57. Il calcolo geometrico non sostituisce il playtest.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local/?v=f24`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache. Salvataggio reale non azzerato. Ember non è stato teletrasportato al portale.

Campagna reale all’avvio del collaudo 1-5: `forest-01`…`forest-04` completati, memory-01…04 viste, `introSeen: true`, `reducedMotion: true`. A fine collaudo la campagna è 5/10, memory-05 sbloccata e vista, stesse impostazioni.

| Prova | Dove | Esito |
|---|---|---|
| Mappa dopo 4/10 | browser | OK: 1-5 disponibile, 4 santuari, Difficoltà 3, tratto 1-4→1-5 acceso, 1-6…1-10 non avviabili |
| Avvio 1-5 da mappa | browser | OK: energia 50, HUD 0/4, pack foresta, arco trasparente, 3 sigilli, 3 varchi chiusi, portale locked, 43 pickup |
| Puzzle A | browser | OK: C da terra manca il disco (costo 40, sigillo inattivo); C dal ripiano verso destra accende il sigillo e apre gate A; attraversamento e ritorno; via a terra sotto il varco |
| C con energia &lt;40 | browser | OK: nessun attacco; S1 raggiungibile senza aprire gate A |
| Puzzle B | browser | OK: salita da sinistra, C verso destra, gate B aperto, S2 in quota |
| Clip B lato sbagliato | browser | OK: da bReward x1753 piedi 520, sguardo a sinistra, C costa 40, sigillo B inattivo, gate B chiuso |
| Fallback B chiuso | browser | OK: `bRight1`/`bRight2` fino a S2 con gate B chiuso |
| Puzzle C | browser | OK: mira da destra, C verso sinistra, gate C aperto, S3 in quota |
| Clip C lato sbagliato | browser | OK: da cReward x2480 piedi 550, sguardo a destra, C 100→60, sigillo C inattivo, gate C chiuso |
| Fallback C chiuso | browser | OK: da sinistra `cL1`/`cL2`/`cReward` fino a S3 con gate C chiuso |
| Gruppo custodi | browser | OK: C da x3520 colpisce e06/e07/e08; e09 volante indipendente; percorso alto d01–d05 senza uccidere il gruppo |
| Energia zero | browser, fixture non persistente | OK: C/X a 0 non attaccano; movimento e salto restano; S1–S4 accesi con i tre varchi ancora chiusi; portale unlocking→open; campagna invariata |
| Checkpoint S2 / S3 | browser | OK: respawn S2 x1738 y484 piedi 520; S3 x2361 y514 piedi 550; varchi già aperti restano aperti; replay/resetAll richiude tutto |
| Santuari 1/4…4/4 | browser | OK: HUD progressivo, 4/4 apre il portale |
| Portale locked / ingresso 22.1 | browser | OK: chiuso fino a 4/4; ingresso fisico `entering`; nessuna vittoria doppia |
| Memory-05 | browser | OK: autoplay dopo vittoria, due beat, skip; replay dalla mappa; ricordi 01–04 conservati |
| Vittoria 1-5 | browser | OK: nessun Prossimo schema; mappa 5/10 |
| Replay 1-5 | browser | OK: 50, HUD 0/4, 43 pickup, sigilli inattivi, tre varchi chiusi, portale locked |
| Replay 1-4 | browser | OK: pozze ancora visibili solo su 1-4; `next` runtime forest-05; nessun arco/tempio disegnato; difficoltà 2 |
| 1-6 | browser | OK: nodo selezionabile come planned, pulsante Gioca disabilitato |
| Reduced motion | browser | OK: impostazione utente già attiva conservata; marker statici secondo renderer |
| Console / rete | browser | OK: nessun errore runtime né 404 imprevisto sulle risorse caricate; `forest-06.json` resta 404 |

Le run di collaudo hanno richiesto più tentativi su alcuni varchi (cadute intorno a x2078, x2161 e sul ritorno da g03). Recupero da checkpoint; layout JSON non modificato. Salti, fallback e bypass sono risultati giocabili in browser. Nessuna variazione di salto, velocità, danno o costi globali.

Screenshot di collaudo: menu, mappa 4/10, mappa 1-5 disponibile, spawn 05, sigillo A prima/dopo, gate A aperto, S1, sigillo B prima/dopo, S2, morte in varco, respawn S2, sigillo C prima/dopo, S3, respawn S3, gruppo nemici, S4, portale aperto, ingresso portale, memory-05, vittoria 05, mappa 5/10, replay memory-05, fallback sotto gate A, fallback S2 a gate B chiuso, fallback S3 a gate C chiuso, clip C, clip B, 4/4 a energia zero, pozze 1-4.

---

## 5. Conferme richieste

- forest-01…forest-05 registrati e collegati alla mappa/progressione.
- 1-5 locked su profilo nuovo (test fixture); sulla campagna reale, già vincitrice di 1-1…1-4, 1-5 era disponibile subito.
- 1-6…1-10 planned, non avviabili. Nessun forest-06 fittizio. `forest05.next` resta `null`.
- Memory-05 solo dopo vittoria 1-5 e portale. Memory-01…04 invariate.
- Quattro santuari raggiungibili anche a energia zero, con i tre varchi chiusi.
- Tre enigmi di luce con sigilli/varchi esistenti; C da destra verso sinistra sul terzo.
- Portale 22.1, mappa viva 22.2 e pozze 23 conservati.
- JSON fornito non modificato. Nessun cambio globale di fisica, costi o sprite.
- Nessun rimbalzo, specchio, ponte nuovo, spina nuova, boss o bioma nuovo.
- Fase 25 non iniziata.

---

## 6. Limiti e prove residue

- Il validatore 22.1 continua a elencare solo forest-01…03, come nel collaudo precedente; l’ingresso fisico 1-5 è stato verificato in browser.
- Il validatore 04, nella fixture mappa con soli quattro schemi registrati, continua a vedere 1-5 come planned; il modulo installato asserisce `next` forest-05.
- Lo sprite dell’arco si carica col pack forest e resta in cache di mondo; il disegno avviene solo su forest-05. Su 1-4 non compare alcun arco di tempio.
- Audio verificato come sessione forest attiva; non è stato riascoltato ogni singolo cue in isolamento.
- Reduced motion utente già attivo; marker e mondo seguono la politica reale di quella modalità.
- Tempi di prima partita restano obiettivo di design, non misura umana.
- Nuova campagna e fallback asset sono coperti dalle fixture automatiche, non da un reset del salvataggio reale.
- Durante la fixture a energia zero l’energia runtime è stata riportata a 0 senza scrivere `emberfall.campaign`; i pickup restano raccoglibili, come da regole esistenti.
- forest-06 e il boss non sono stati avviati.

**Fase 24 in attesa di conferma prima della fase 25.**
