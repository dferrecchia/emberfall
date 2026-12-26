# EMBERFALL — Report fase 27
## Mondo 1, schema 1-8: La Selva Spezzata

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 27 integrata e collaudata. Sono giocabili `forest-01` … `forest-08`. `forest-09` e `forest-10` restano nodi pianificati. Il boss resta previsto soltanto su 1-10. Ricordi runtime: `forest-memory-01` … `forest-memory-08`. Fase 28 non iniziata.

**Test automatici dopo l’integrazione:** `node tests/run.js` → 25 suite, 198 test, tutti OK.  
**Validatore:** `node tools/validate-forest-08.mjs` → **71 checks passed**; 46 traversate statiche bidirezionali a 60 Hz (46 salti, 0 step-off); 4 traversate sui ponti; 4 traversate mobili; 2 cicli completi di trasporto rider; margine orizzontale nominale minimo 50.5 px.

---

## 1. File già presenti (estrazione manuale dell’autore)

L’autore aveva già estratto lo ZIP nella root `D:\work\emberfall`. Non è stata eseguita una seconda estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_27_LAYOUT_E_PROMPT.md` | letto per intero |
| `base/forest-08-mockup.png` | solo reference, non importato come fondale né come texture runtime |
| `assets/worlds/forest/levels/forest-08.json` | layout 6900×920, invariato |
| `assets/worlds/forest/story/forest-08-story.json` | cue non bloccanti |
| `assets/worlds/forest/story/interludes/forest-memory-08/manifest.json` | schemaVersion 1, 17 s |
| `assets/worlds/forest/story/interludes/forest-memory-08/distant-heartbeat.png` | fondale intermezzo 1672×941 |
| `js/levels/forest08.js` | modulo fornito, `difficulty: 4`, `precision` solo reference, `next: null` |
| `tools/validate-forest-08.mjs` | eseguito, non ha modificato dati |

Il JSON di layout, il mockup, PNG mappa V2, fisica, sprite, portale 22.1, mappa viva 22.2, pozze 23, tempio 24, combatStaging 25 ed exploration 26 non sono stati riscritti.

### HTTP su `http://emberfall.local`

Controlli ripetuti senza cambiare URL, senza localhost e senza riavviare Laragon/Apache.

| Risorsa | HTTP |
|---|---|
| `http://emberfall.local/` | 200 |
| `forest-08.json` | 200 |
| `forest-09.json` | 404 (atteso, schema non registrato) |
| `forest-memory-08/manifest.json` e `distant-heartbeat.png` | 200 |
| `forest-08-story.json` | 200 |
| moduli `forest08.js?v=f27` | 200 |

Le suite `forest03`, `forest04`, `forest05`, `forest07` e `forest08` hanno eseguito `fetch` su `http://emberfall.local` e sono passate.

---

## 2. Codice

### Schema runtime
- `js/levels/compileForestLevel.js`: riusato, non riscritto.
- `js/levels/forest08.js`: importa `forest-08.json` e `compileForestLevel`, esporta `difficulty: 4`, `precision: layout.precision`, `next: null`. Query `?v=f27`.
- `js/levels/forest07.js`: `next = { worldId:'forest', schemeId:'forest-08' }`. `difficulty: 3` ed `exploration` conservati.
- `js/levels/forest01.js` … `forest06.js`: invariati.

Geometria compilata osservata in partita: 6 solidi, 15 one-way statiche (8 di recupero + 7 rami), 2 mover, 2 ponti fragili dal manifest interattivi, 4 santuari a terra, 52 pickup, 6 terrestri + 3 volanti, 42 piante, portale 6750/660. Nessun boss. Nessuna pozza, nessun arco di tempio, nessun combatStaging su 1-8.

### Campagna e mappa
- `js/worlds/forest/world.js`: `schemes` = `forest-01` … `forest-08`.
- `js/worlds/catalog.js`: registra gli otto moduli veri.
- `js/systems/InterludeRegistry.js`: aggiunge `forest-memory-08` (`afterScheme: forest-08`, `plannedNextScheme: forest-09`). Nessun ricordo 09+.
- Cache bust `?v=f27` su `index.html` → `main.js` → `Game.js` / catalogo → mondo, `forest07`, `forest08`, registry. CSS 22.1/22.2 e query portale/pozze/tempio conservati.
- Campagna `emberfall.campaign` schemaVersion 1: il salvataggio reale non è stato azzerato. Dopo la vittoria reale di 1-8 contiene `forest-01`…`forest-08` e memory-01…08.

### File aggiunti
- `tests/forest08.test.js`, `base/EMBERFALL_FASE_27_REPORT.md`

### File modificati
- `js/levels/forest07.js`, `js/worlds/catalog.js`, `js/worlds/forest/world.js`, `js/systems/InterludeRegistry.js`, `js/core/Game.js`, `js/main.js`, `index.html`
- `tests/map.test.js`, `tests/interlude.test.js`, `tests/menu.test.js`, `tests/forest02.test.js`, `tests/forest03.test.js`, `tests/forest04.test.js`, `tests/forest05.test.js`, `tests/forest06.test.js`, `tests/forest07.test.js`, `tests/run.js`, `tools/validate-forest-06.mjs`, `tools/validate-forest-07.mjs`, `README.md`, `assets/shared/story/LORE_EMBERFALL.md`

Gli assert di registro incompleto, prerequisiti falsi, campagna non valida e livelli futuri non registrati sono rimasti. Sono state aggiornate solo le affermazioni obsolete su catalogo reale, numero schemi/memorie, 1-8, `forest07.next`, HTTP 08 presente e 09 assente. Le fixture mappa dei validatori 04, 05 e 06 continuano a registrare solo 4, 5 o 6 schemi.

CONFIG, fisica, input, collisioni, costi, energia, AI, animatori, hitbox, combattimento, drop, AssetManager, renderer, parallax, mappa V2, UI, audio e salvataggi non sono stati alterati. JSON di layout non modificato.

---

## 3. Controlli statici e test

- Runtime forest-08 allineato al JSON: spawn piedi 120/660; mondo 6900×920; 4 santuari; HUD 0/4; energia iniziale 50; difficoltà 4.
- Checkpoint: S1 x790, S2 x2950, S3 x4210, S4 x5700. Respawn osservati: S2 2950/660 energia 50 ponti intatti; S4 5700/660 energia 50, 4/4, ponti intatti, portale ancora aperto.
- Ponti: supporto solo dal manifest; warning; frame 8 attivo; frame 9 rimozione; reset a checkpoint/replay.
- Mover: `movingOneWay`, `createMover/updateMover`, `carryRider/snapRider`. Periodo misurato in browser su moverB: 6.200 s.
- Fixture isolate: 08 locked senza 07; 09 assente anche con 01–08 completati; `forest08.next` null; registry incompleto e prerequisiti falsi restano coperti.
- Memory-08 si sblocca solo dopo vittoria 1-8; `plannedNextScheme` forest-09 non avvia un livello futuro.
- Portale 22.1: geometria fisica, contatto a terra, assorbimento. Mappa viva 22.2 invariata. Pozze solo su forest-04. Tempio e puzzle solo su forest-05. CombatStaging solo su forest-06. Exploration solo su forest-07.

Conteggio suite dopo integrazione: energy 10, combat 7, progression 5, sanctuary 4, tileset 9, worlds 5, vegetation 12, parallax 4, vfx 4, hud 6, interactives 9, checkpoint-portal 11, menu 4, audio 4, story 6, interlude 9, map 8, forest02 7, forest03 10, forest04 13, forest05 13, forest06 11, forest07 11, forest08 12, input 4.

Validatori rieseguiti: `validate-forest-07.mjs` 78; `validate-forest-06.mjs` 78; `validate-forest-05.mjs` 89; `validate-forest-04.mjs` 83; `validate-portal-entry-motion.mjs` 41 (schemi 01–03, come in origine); `validate-world-map-life.mjs` 57. Il calcolo geometrico non sostituisce il playtest.

Nessun `setInterval` nei moduli JS: gli sprite restano sugli animator esistenti.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local/?v=f27`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache. Salvataggio reale non azzerato. Ember non è stato teletrasportato al portale.

Campagna reale all’avvio del collaudo 1-8: `forest-01`…`forest-07` completati, memory-01…07 viste. A fine collaudo la campagna è 8/10, memory-08 sbloccata e vista. Impostazioni utente: musica 62%, effetti 74%, `reducedMotion: true` ripristinato dopo una prova a moto pieno.

| Prova | Dove | Esito |
|---|---|---|
| Mappa dopo 7/10 | browser | OK: 1-8 disponibile, 4 santuari, Difficoltà 4, 1-9 e 1-10 non avviabili |
| Avvio 1-8 da mappa | browser | OK: Scintilla, energia 50, HUD 0/4, 9 nemici, 42 piante, 52 pickup, ponti intatti, mover vivi, portale locked |
| Idle / corsa / salto / caduta / atterraggio | browser | OK: pose originali campionate; pack foresta, parallax, vegetazione e pickup della stessa foresta |
| S1 | browser | OK: acceso 1/4; checkpoint x790 |
| bridgeA attraversamento rapido | browser | OK: warning, passaggio prima del crollo, sbarco su g02 |
| bridgeA crollo sul centro | browser | OK: warning a x1197.2 piedi 660; supporto ancora attivo a `animTime` 0.05; rimosso a 0.083 (frame 9); caduta reale su r01 x1197.2 piedi 730; stato broken. Screenshot `f27-replay-r01-collapse.png` |
| Ritorno a ponte A rotto | browser | OK: r01 ↔ g02 ↔ g01 |
| moverA | browser | OK: attesa in sponda, imbarco grounded, trasporto, sbarco su g03, ritorno |
| Percorso inferiore r02a / r02b | browser | OK: g03 → r02b x2720 piedi 730; r02b → r02a x2562.8 piedi 720; ritorno r02a → r02b → g03 x2860.3 piedi 660. Screenshot `f27-r02a-lower.png`, `f27-r02b-lower.png` |
| S2 | browser | OK: acceso 2/4; respawn 2950/660, energia 50, ponti ricostruiti |
| bridgeB attraversamento rapido | browser | OK: warning, salto a x3931, supporto rimosso in volo, atterraggio g04 x4119.2 piedi 660, ponte broken. Screenshot `f27-bridgeB-fast-cross.png` |
| bridgeB crollo sul centro | browser | OK: warning a x3903 piedi 660; ultimo supporto attivo `animTime` 0.05; primo inattivo 0.083; atterraggio r03 x3903 piedi 725. Entrambi i ponti broken. Screenshot `f27-replay-r03-both-broken.png` |
| Ritorno a ponte B rotto | browser | OK: g04 → r03 x3996.5; r03 → g03 x3689.8; g03 → r03 → g04 x4119.2 |
| S3 | browser | OK: acceso 3/4, cue «Un bagliore pulsava tra le radici più profonde.» |
| moverB | browser | OK: imbarco a x5074.6, riding `moverB`, offset relativo costante 83.8 px, sbarco g05 x5562 piedi 660; ritorno g05 → g04 x4948.1, offset costante 70.1 px. Periodo misurato 6.200 s tra due minimi x5050.07 |
| Percorso inferiore r04a / r04b | browser | OK: r04a x5060.7 piedi 720; r04b x5271.5 piedi 735; sbarco g05. Screenshot `f27-r04a-lower.png`, `f27-r04b-lower.png` |
| S4 | browser | OK: acceso 4/4; respawn 5700/660 |
| Gradini r05a / r05b | browser | OK: g05 → r05a x6125.5 piedi 700 → r05b x6240.5 piedi 720 → g06 x6370.8 piedi 660; ritorno g06 → r05b → r05a → g05 x6056.5. Screenshot `f27-g06-portal-open.png` |
| Portale locked | browser | OK: `portalState: locked` a 0/4, 1/4, 2/4 e 3/4. A 3/4 su g05 il portale restava locked |
| Ingresso 22.1 | browser | OK: con 4/4 camminata reale fino a x6750, stati `entering` → `fading` → `interlude`, posa idle di assorbimento, nessuna vittoria doppia |
| Memory-08 | browser | OK: autoplay dopo prima vittoria, titolo «Il battito lontano», «Sotto il silenzio delle radici, qualcosa continuava a battere.» poi «Ember si avvicinò alla sua origine.», Ember idle sul fondale, skip, replay da vittoria e da mappa. Manifest 8+9 s. Screenshot `f27-memory08-start.png` |
| Vittoria 1-8 | browser | OK: 4/4, nessun Prossimo schema; mappa 8/10; 1-9 Gioca disabilitato. Screenshot `f27-map-8-of-10.png` |
| Replay 1-8 | browser | OK: spawn 120/660, energia 50, HUD 0/4, 9 nemici, 52 pickup, ponti intatti, portale locked. Screenshot `f27-replay-spawn.png` |
| Percorso inferiore senza attacchi e ponti crollati | browser | OK: replay con crollo A su r01, r02a/r02b, crollo B su r03, r04a/r04b, gradini, portale. Nessun X/C. Completamento senza autoplay del ricordo già visto |
| Replay 1-3 | browser | OK: mover originali periodo 5.4 e 4.8, energia 50, 0/4. Screenshot `f27-replay-forest03.png` |
| Replay 1-4 | browser | OK: 2 ponti, 4 gruppi di spine, 2 `visualPools`, difficoltà 2. Screenshot `f27-replay-forest04.png` |
| Replay 1-5 | browser | OK: 3 sigilli, 3 varchi, 3 `lightPuzzles`, 4 `templeRuins`, 0 pozze. Screenshot `f27-replay-forest05.png` |
| Replay 1-6 | browser | OK: 17 nemici, `combatStaging` presente, 0 pozze, nessun tempio. Screenshot `f27-replay-forest06.png` |
| Replay 1-7 | browser | OK: 11 nemici, `exploration` presente, `next` forest-08. Screenshot `f27-replay-forest07.png` |
| Mappa animata / salvataggi | browser | OK: 8/10, 1-9 e 1-10 «Non ancora disponibile», campagna 01–08 e memory-01–08 persistenti |
| Reduced motion | browser | OK: impostazione utente già attiva; prova a moto pieno (`reducedMotion: false`) su 1-3 e ritorno a `true` |
| Rete | browser | OK: 212 risorse caricate, nessuna con status ≥400; `forest-09` non richiesto |

Le run di collaudo hanno richiesto più tentativi su alcuni salti di precisione: primo attraversamento di bridgeA troppo lento; camminata da g02 verso r02a; salto da r02b che atterrava sul mover; salto tardi su bridgeB; gradini r05 con tenuta troppo corta o troppo lunga; contatto con nemici su g02. Recupero da checkpoint o riavvio schema. Layout JSON non modificato. Nessuna variazione di salto, velocità, danno o costi globali.

Screenshot di collaudo: spawn replay, r01 dopo crollo, r02a/r02b, bridgeB, r03 a ponti rotti, r04a/r04b, g05 dopo moverB, g06 con portale aperto, memory-08, mappa 8/10, replay 03/04/05/06/07.

---

## 5. Conferme richieste

- forest-01…forest-08 registrati e collegati alla mappa/progressione.
- 1-8 locked su profilo senza 1-7 (test fixture); sulla campagna reale, già vincitrice di 1-1…1-7, 1-8 era disponibile.
- 1-9 e 1-10 planned, non avviabili. Nessun forest-09 fittizio. `forest08.next` resta `null`.
- Memory-08 solo dopo vittoria 1-8 e portale. Memory-01…07 invariate.
- Due ponti e due mover riusano i sistemi originali. Gli otto appoggi inferiori restano percorribili a ponti rotti.
- Portale 22.1, mappa viva 22.2, pozze 23, tempio 24, combatStaging 25 ed exploration 26 conservati.
- JSON fornito non modificato. Nessun cambio globale di fisica, costi o sprite.
- Nessun boss, nessun bioma nuovo, nessuna fase 28.

---

## 6. Limiti e prove residue

- Il validatore 22.1 continua a elencare solo forest-01…03, come nel collaudo precedente; l’ingresso fisico 1-8 è stato verificato in browser.
- I validatori 04, 05 e 06, nelle fixture mappa con registro incompleto, continuano a vedere gli schemi successivi come planned; i moduli installati asseriscono la catena reale fino a forest-08.
- Il periodo 5.6 s di moverA è verificato dal validatore e dal trasporto in browser; la misura cronometrica in pagina è stata fatta su moverB (6.200 s).
- Il portale è risultato locked a 0/4…3/4. Il salto sopra S4 accende comunque la fiammella per raggio di raccolta, quindi non è stata fatta una sosta sul portale stesso a 3/4.
- La durata piena di 17 s del ricordo è quella del manifest. In pagina entrambe le didascalie e lo skip sono stati osservati; una misura partita dopo il click UI ha contato 13.83 s residui, coerente con i 17 s totali una volta inclusa la latenza del click.
- Il percorso senza attacchi non ha tenuto l’energia a zero: i pickup restano raccoglibili e hanno fatto evolvere Ember fino a Nova.
- Audio verificato come sessione forest attiva; non è stato riascoltato ogni singolo cue in isolamento.
- Reduced motion utente già attivo durante gran parte del collaudo; una prova a moto pieno è stata eseguita e l’impostazione originale è stata ripristinata.
- Tempi di prima partita restano obiettivo di design, non misura umana.
- Nuova campagna e fallback asset sono coperti dalle fixture automatiche, non da un reset del salvataggio reale.
- Listener console non installato dall’inizio sessione: dichiarata l’assenza di 404 sulle risorse caricate, non un dump completo della console.
- forest-09 e il boss non sono stati avviati.

**Fase 27 in attesa di conferma prima della fase 28.**
