# EMBERFALL — Report fase 28
## Mondo 1, schema 1-9: Il Cuore Corrotto

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 28 integrata e collaudata. Sono giocabili `forest-01` … `forest-09`. `forest-10` resta un nodo pianificato. Il boss resta previsto soltanto su 1-10. Ricordi runtime: `forest-memory-01` … `forest-memory-09`. Fase 29 non iniziata.

**Test automatici dopo l’integrazione:** `node tests/run.js` → 26 suite, 213 test, tutti OK.  
**Validatore:** `node tools/validate-forest-09.mjs` → **82 checks passed**; 52 traversate statiche bidirezionali a 60 Hz (52 salti, 0 step-off); 2 traversate sul ponte; 2 traversate mobili e 1 ciclo completo di trasporto rider; margine orizzontale nominale minimo 48.0 px.

---

## 1. File già presenti (estrazione manuale dell’autore)

L’autore aveva già estratto lo ZIP nella root `D:\work\emberfall`. Non è stata eseguita una seconda estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_28_LAYOUT_E_PROMPT.md` | letto per intero |
| `base/forest-09-mockup.png` | solo reference, non importato come fondale né come texture runtime |
| `assets/worlds/forest/levels/forest-09.json` | layout 7700×960, invariato |
| `assets/worlds/forest/story/forest-09-story.json` | cue non bloccanti |
| `assets/worlds/forest/story/interludes/forest-memory-09/manifest.json` | schemaVersion 1, 18 s |
| `assets/worlds/forest/story/interludes/forest-memory-09/living-heart.png` | fondale intermezzo 1672×941 |
| `assets/worlds/forest/decorations/corruption/corrupted-roots.png` | PNG RGBA 1536×1024, solo forest-09 |
| `js/render/ForestCorruptionRenderer.js` | renderer fornito, non riscritto |
| `js/levels/forest09.js` | modulo fornito, `difficulty: 4`, `synthesis` / `lightPuzzles` / `corruptionRoots`, `next: null` |
| `tools/validate-forest-09.mjs` | eseguito, non ha modificato dati |

Il JSON di layout, il mockup, PNG mappa V2, fisica, sprite, portale 22.1, mappa viva 22.2, pozze 23, tempio 24, combatStaging 25, exploration 26 e precision 27 non sono stati riscritti.

### HTTP su `http://emberfall.local`

Controlli ripetuti senza cambiare URL, senza localhost e senza riavviare Laragon/Apache.

| Risorsa | HTTP |
|---|---|
| `http://emberfall.local/` | 200 |
| `forest-09.json` | 200 |
| `ForestCorruptionRenderer.js` | 200 |
| `corrupted-roots.png` | 200 |
| `forest-09-story.json` | 200 |
| `forest-memory-09/manifest.json` e `living-heart.png` | 200 |
| `js/levels/forest09.js` | 200 |
| `forest-10.json` | 404 (atteso, schema non registrato) |

Le suite `forest03`…`forest09` hanno eseguito `fetch` su `http://emberfall.local` e sono passate.

---

## 2. Codice

### Schema runtime
- `js/levels/compileForestLevel.js`: riusato, non riscritto.
- `js/levels/forest09.js`: importa `forest-09.json` e `compileForestLevel`, esporta `difficulty: 4`, `synthesis`, `lightPuzzles`, `corruptionRoots`, `next: null`. Query `?v=f28`.
- `js/levels/forest08.js`: `next = { worldId:'forest', schemeId:'forest-09' }`. `difficulty: 4` e `precision` conservati.
- `js/levels/forest01.js` … `forest07.js`: invariati.

Geometria compilata osservata in partita: 6 solidi, 17 one-way statiche, 1 mover, 1 ponte fragile, 1 gruppo di spine, 1 sigillo + 1 gate, 4 santuari a terra, 58 pickup, 10 terrestri + 5 volanti, 44 piante, 5 radici corrotte decorative, portale 7540/680. Nessun boss. Nessuna pozza, nessun arco di tempio. Marker di mira attivi su 05 e 09; arco tempio solo su 05.

### Campagna e mappa
- `js/worlds/forest/world.js`: `schemes` = `forest-01` … `forest-09`; descrittore locale `corruptionDecor` con chiave `forest-corruption-roots-09`.
- `js/worlds/catalog.js`: registra i nove moduli veri.
- `js/systems/InterludeRegistry.js`: aggiunge `forest-memory-09` (`afterScheme: forest-09`, `plannedNextScheme: forest-10`). Nessun ricordo 10 né epilogo.
- `js/core/AssetManager.js`: loader opzionale `_loadWorldCorruptionDecor`; `_clearWorldAssets` rimuove solo `forest-corruption-roots-09`.
- `js/core/Game.js`: dopo `drawBackground` e prima di `drawPlatforms`, `drawForestCorruption` solo se `schemeId === 'forest-09'`. Nessun collider, nessun timer nuovo.
- Cache bust `?v=f28` su `index.html` → `main.js` → `Game.js` / catalogo → mondo, `forest08`, `forest09`, registry, AssetManager, renderer corruzione.
- Campagna `emberfall.campaign` schemaVersion 1: il salvataggio reale non è stato azzerato. All’avvio del collaudo 1-9: `forest-01`…`forest-08` completati, memory-01…08 viste. Dopo la vittoria reale di 1-9: 01…09 e memory-01…09.

### File aggiunti
- `tests/forest09.test.js`, `base/EMBERFALL_FASE_28_REPORT.md`

### File modificati
- `js/levels/forest08.js`, `js/worlds/catalog.js`, `js/worlds/forest/world.js`, `js/systems/InterludeRegistry.js`, `js/core/AssetManager.js`, `js/core/Game.js`, `js/main.js`, `index.html`
- `tests/map.test.js`, `tests/interlude.test.js`, `tests/menu.test.js`, `tests/forest02.test.js` … `tests/forest08.test.js`, `tests/run.js`, `tools/validate-forest-06.mjs`, `tools/validate-forest-07.mjs`, `tools/validate-forest-08.mjs`, `README.md`, `assets/shared/story/LORE_EMBERFALL.md`

Gli assert di registro incompleto, prerequisiti falsi, campagna non valida e livelli futuri non registrati sono rimasti. Sono state aggiornate solo le affermazioni obsolete su catalogo reale, numero schemi/memorie, 1-9, `forest08.next`, HTTP 09 presente e 10 assente. Le fixture mappa dei validatori 04, 05 e 06 continuano a registrare solo 4, 5 o 6 schemi.

CONFIG, fisica, input, collisioni, costi, energia, AI, animatori, hitbox, combattimento, drop, parallax, mappa V2, UI, audio e salvataggi non sono stati alterati. JSON di layout non modificato. Renderer della corruzione non riscritto.

---

## 3. Controlli statici e test

- Runtime forest-09 allineato al JSON: spawn piedi 120/680; mondo 7700×960; 4 santuari; HUD 0/4; energia iniziale 50; difficoltà 4.
- Checkpoint: S1 x910, S2 x1600, S3 x3770, S4 x6750. Respawn osservati: S1 910/680 energia 50 ponte intatto; S3 3770/680 energia 50, gate ancora aperto; S4 6750/680 energia 50, 4/4, portale aperto.
- Ponte: supporto solo dal manifest; warning 0.72 s; frame 8 attivo; frame 9 rimozione; caduta al centro su r01; reset a checkpoint/replay.
- Spine: warning senza hazard; danno 15 in fase extended; bypass u01 nei due sensi.
- Sigillo/gate: C da terra e C verso sinistra non attivano; C da pStand verso destra costa 40, apre gateA, collider rimosso in opening (`animTime` 0.70, frame 11); persistente dopo checkpoint; chiuso al replay.
- Mover: `movingOneWay`, `createMover/updateMover`, `carryRider/snapRider`. Estremi osservati 4070 e 4300, periodo di progetto 5.8 s. Trasporto senza slip nei due sensi. Percorso inferiore r02a/r02b percorribile.
- Corruzione: 5 istanze, PNG caricato, disegno solo su forest-09, dietro il terreno, reducedMotion già attivo nelle impostazioni utente. Fallback non persistente: PNG rimosso dalla mappa immagini, schema ancora `playing`, asset poi ripristinato.
- Fixture isolate: 09 locked senza 08; 10 assente anche con 01–09 completati; `forest09.next` null; registry incompleto e prerequisiti falsi restano coperti.
- Memory-09 si sblocca solo dopo vittoria 1-9; `plannedNextScheme` forest-10 non avvia un livello futuro.
- Portale 22.1: geometria fisica, contatto a terra, assorbimento. Mappa viva 22.2 invariata. Pozze solo su forest-04. Tempio e puzzle solo su forest-05. CombatStaging solo su forest-06. Exploration solo su forest-07. Precision solo su forest-08.

Conteggio suite dopo integrazione: energy 10, combat 7, progression 5, sanctuary 4, tileset 9, worlds 5, vegetation 12, parallax 4, vfx 4, hud 6, interactives 9, checkpoint-portal 11, menu 4, audio 4, story 6, interlude 9, map 8, forest02 7, forest03 10, forest04 13, forest05 13, forest06 11, forest07 11, forest08 12, forest09 15, input 4.

Validatori rieseguiti: `validate-forest-08.mjs` 71; `validate-forest-07.mjs` 78; `validate-forest-06.mjs` 78; `validate-forest-05.mjs` 89; `validate-forest-04.mjs` 83; `validate-portal-entry-motion.mjs` 41 (schemi 01–03, come in origine); `validate-world-map-life.mjs` 57. Il calcolo geometrico non sostituisce il playtest.

Nessun `setInterval` nei moduli JS: gli sprite restano sugli animator esistenti.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local/?v=f28`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache. Salvataggio reale non azzerato. Ember non è stato teletrasportato al portale.

Campagna reale all’avvio del collaudo 1-9: `forest-01`…`forest-08` completati, memory-01…08 viste. Impostazioni utente: musica 62%, effetti 74%, `reducedMotion: true`. A fine collaudo la campagna è 9/10, memory-09 sbloccata e vista.

| Prova | Dove | Esito |
|---|---|---|
| Mappa dopo 8/10 | browser | OK: 1-9 disponibile, 4 santuari, Difficoltà 4, 1-10 «Non ancora disponibile», percorso 08–09 illuminato. Screenshot `f28-map-1-9-available.png` |
| Avvio 1-9 da mappa | browser | OK: Scintilla, energia 50, HUD 0/4, 15 nemici, 44 piante, 58 pickup, ponte intatto, gate chiuso, portale locked, asset corruzione caricato. Screenshot `f28-spawn-forest09.png` |
| Idle / corsa / salto / caduta / atterraggio / carica | browser | OK: pose originali; pack foresta, parallax, vegetazione e pickup della stessa foresta; radici scure dietro il terreno |
| Onda X da x450 | browser | OK: carica reale 1.067 s, posa charge, e01–e03 eliminati, energia dopo 72. Screenshot `f28-charged-wave.png`, `f28-after-charged-wave.png` |
| S1 | browser | OK: acceso 1/4; checkpoint x910; `globalLight` ~0.40. Screenshot `f28-s1-checkpoint-respawn.png` |
| Ponte attraversamento rapido | browser | OK: warning a x1220.5 supporto attivo; collapse a x1389.2 supporto ancora attivo; frame 9 osservato; salto a x1396.8; sbarco g02 x1584.7 piedi 680; ponte broken. Screenshot `f28-bridge-broken-now.png` |
| Ritorno a ponte rotto | browser | OK: g02 → r01 x1389.2 piedi 750 → g01 x1117 piedi 680. Screenshot `f28-return-broken-bridge.png` |
| Reset checkpoint | browser | OK: morte nel pozzo, respawn S1 910/680, energia 50, ponte di nuovo intact |
| Crollo al centro | browser | OK: sosta x1331.7 piedi 680; warning e collapse con supporto; frame 8/9; atterraggio r01 x1331.7 piedi 750. Screenshot `f28-bridge-center-collapse-r01.png` |
| S2 | browser | OK: acceso 2/4; checkpoint x1600; cue «Sotto la corteccia, la notte sembrava respirare.» Screenshot `f28-s2-checkpoint.png` |
| Spine | browser | OK: attesa a x1895; warning con 0 hazard e nessuna perdita di energia; extended con 3 hazard y632.96 sotto u01 y610; danno reale 85→70 a x2002.5. Screenshot `f28-spikes-extended.png` |
| Bypass u01 | browser | OK: andata montaggio u01 x2067.7 piedi 610 e sbarco g02; ritorno montaggio u01 x2040.8 piedi 610; nessun X/C. Screenshot `f28-u01-bypass.png` |
| Varco g02→g03 | browser | OK: sbarco g03 x2826.7 piedi 680; ritorno g02 x2608.2 piedi 680 |
| C da terra | browser | OK: da x3263.7 piedi 680, costo 40, sigillo ancora spento, gate chiuso. Target sigillo cy −81.4. Screenshot `f28-sigil-ground-miss.png` |
| C direzione opposta | browser | OK: facing −1, costo 40, sigillo spento, gate chiuso |
| Bypass gate chiuso e premio | browser | OK: passaggio a terra x3520.5 piedi 680 con gate closed; premio l28 raccolto da terra, energia 95→170 |
| C da pStand | browser | OK: x3236.3 piedi 620 facing destra, costo 40 (180→140), sigillo active, gate opening poi open, block rimosso a 762 ms. Screenshot `f28-sigil-gate-open.png` |
| Energia insufficiente | browser | OK: C ripetuti 140→100→60→20; a 20 C non emesso, energia invariata |
| Passaggio alto a gate aperto | browser | OK: pGate/pReward x3520 piedi 620 |
| S3 | browser | OK: acceso 3/4; checkpoint x3770; `globalLight` ~0.63. Screenshot `f28-s3-checkpoint.png` |
| Persistenza gate | browser | OK: dopo morte nel varco mover e respawn S3, sigillo ancora active, gate open, block inattivo; ponte ricostruito |
| Mover andata | browser | OK: estremi 4070–4300; imbarco x4172.7 piedi 665; trasporto 0 slip; sbarco g04 x4552.9 piedi 680 |
| Mover ritorno | browser | OK: imbarco x4311.4 piedi 665; 0 slip; sbarco g03 x3947.9 piedi 680 |
| Percorso inferiore r02a/r02b | browser | OK: r02a x4103.5 piedi 740; r02b x4383.3 piedi 750; g04 x4529 piedi 680. Screenshot `f28-g04-after-lower-path.png` |
| Raggio C verso sinistra da x4650 | browser | OK: costo 40 (70→30), e06/e07/e08/e09/e15 vivi |
| Raggio C verso destra da x4650 | browser | OK: stand x4667 piedi 680, costo 40 (55→15), beam x4681 y645.12 w720 h28; e06/e07/e08 eliminati; e09 volante vivo y476.6; e15 vivo x5593. Screenshot `f28-beam-after-hits.png` |
| Bypass b01–b04 | browser | OK: b01 x4839.5/625, b02 x5008.2/610, b03 x5207.5/625, b04 x5391.5/625, ritorno a terra, nessun X/C. Screenshot `f28-bypass-b02.png`, `f28-bypass-b03.png` |
| Viewport mega a x6320 | browser | OK: e10–e14 in vista, e15 fuori vista (camera x6001, e15 x5542). Screenshot `f28-mega-viewport-6320.png` |
| Onda 1.5 s | browser | OK: carica 1.517 s, costo 66 (196→130); e11/e12/e13 eliminati; e10, e14, e15 vivi. Il gruppo intero non è stato raggiunto |
| Mega 2 s | browser | OK: carica 2.000 s, posa charge, costo 80 (130→50), `shock.mega true`, raggio ~701; e10 ed e14 eliminati; e15 vivo; drop invariati (`drop-e03`, `drop-e05`). Screenshot `f28-after-mega.png` |
| Limite carica <80 | browser | OK: a energia 50, `chargeCap` 1.137 s, carica massima osservata 1.137 s |
| Downgrade | browser | OK: dopo mega, Brace → Scintilla, energia 50 |
| Energia 0 | browser | OK: dopo l’onda a cap, energia 0, `attacksEnabled false`; C e X rifiutati, toast «Luce insufficiente». Screenshot `f28-energy-zero.png` |
| Ripristino da pickup | browser | OK: primo pickup riporta energia 10 a x6564.5; S4 raggiunto senza X/C |
| S4 | browser | OK: acceso 4/4; checkpoint x6750; `globalLight` 0.85; respawn 6750/680. Screenshot `f28-s4-4of4.png` |
| Portale locked | browser | OK: `portal: locked` a 0/4, 1/4, 2/4 e 3/4 |
| Ingresso 22.1 | browser | OK: con 4/4 fasi `approach` → `absorb` → `arrived`, piedi 7540, stato `entering` poi `interlude`, nessuna vittoria doppia |
| Memory-09 | browser | OK: autoplay dopo prima vittoria, titolo «Un cuore ancora vivo», «Nel profondo, il silenzio sembrava respirare.» poi «Nel cuore di quella creatura batteva ancora una scintilla.», Ember idle sul fondale, skip, replay da mappa (`mode: replay`). Manifest 8+10 s. Screenshot `f28-memory-09.png`, `f28-memory-09-second.png` |
| Vittoria 1-9 | browser | OK: 4/4; mappa 9/10; 1-10 Gioca disabilitato. Screenshot `f28-map-9-of-10.png` |
| Replay 1-9 | browser | OK: spawn 120/680, energia 50, HUD 0/4, 15 nemici, 58 pickup, ponte intatto, gate chiuso, portale locked. Screenshot `f28-replay-09-spawn.png` |
| Replay 1-3 | browser | OK: 2 mover, nessuna `corruptionRoots`. Screenshot `f28-replay-03-no-roots.png` |
| Replay 1-4 | browser | OK: 2 ponti, 2 `visualPools`, nessuna radice corrotta. Screenshot `f28-replay-04-no-roots.png` |
| Replay 1-5 | browser | OK: 3 sigilli, 4 `templeRuins`, nessuna radice corrotta. Screenshot `f28-replay-05-temple-no-roots.png` |
| Replay 1-6 | browser | OK: 17 nemici, nessun tempio, nessuna radice corrotta |
| Replay 1-7 | browser | OK: 11 nemici, `next` forest-08, nessuna radice corrotta |
| Replay 1-8 | browser | OK: 2 ponti, 2 mover, `next` forest-09, nessuna radice corrotta. Screenshot `f28-replay-08-no-roots.png` |
| Mappa animata / salvataggi | browser | OK: 9/10, 1-10 «Non ancora disponibile», campagna 01–09 e memory-01–09 persistenti. Screenshot `f28-map-after-playtest.png` |
| Reduced motion | browser | OK: impostazione utente già attiva; pulse statico previsto dal renderer |
| Fallback PNG | browser | OK: chiave `forest-corruption-roots-09` tolta in modo non persistente, schema ancora playing, asset ripristinato |
| Rete | browser | OK: 211 risorse caricate, nessuna con status ≥400; `forest-10` non richiesto in pagina; curl 10 = 404 |

Le run di collaudo hanno richiesto più tentativi su alcuni salti: primo attraversamento del ponte senza salto, caduta oltre r01; salto da r02a troppo lungo; alcuni hop sui rami b01–b04 con direzione tenuta troppo a lungo; ritorno da g06 verso S4 caduto nel varco. Recupero da checkpoint. Layout JSON non modificato. Nessuna variazione di salto, velocità, danno o costi globali.

Screenshot di collaudo: mappa 1-9, spawn, onda caricata, S1, ponte rotto, ritorno, crollo su r01, S2, spine, u01, sigillo da terra, gate aperto, S3, g04, raggio, bypass b02/b03, viewport mega, dopo mega, energia 0, S4, memory-09, mappa 9/10, replay 09/03/04/05/08.

---

## 5. Conferme richieste

- forest-01…forest-09 registrati e collegati alla mappa/progressione.
- 1-9 locked su profilo senza 1-8 (test fixture); sulla campagna reale, già vincitrice di 1-1…1-8, 1-9 era disponibile.
- 1-10 planned, non avviabile. Nessun forest-10 fittizio. `forest09.next` resta `null`.
- Memory-09 solo dopo vittoria 1-9 e portale. Memory-01…08 invariate.
- Ponte, spine, sigillo/gate e mover riusano i sistemi originali. I percorsi inferiori restano percorribili a ponte rotto e mover non obbligatorio.
- Radici corrotte solo decorative, solo su forest-09, senza collisioni.
- Portale 22.1, mappa viva 22.2, pozze 23, tempio 24, combatStaging 25, exploration 26 e precision 27 conservati.
- JSON fornito non modificato. Nessun cambio globale di fisica, costi o sprite.
- Nessun boss, nessun bioma nuovo, nessuna fase 29.

---

## 6. Limiti e prove residue

- Il validatore 22.1 continua a elencare solo forest-01…03, come nel collaudo precedente; l’ingresso fisico 1-9 è stato verificato in browser.
- I validatori 04, 05 e 06, nelle fixture mappa con registro incompleto, continuano a vedere gli schemi successivi come planned; i moduli installati asseriscono la catena reale fino a forest-09.
- Il periodo 5.8 s del mover è verificato dal validatore e dagli estremi 4070/4300 in browser; non è stata ripetuta una misura cronometrica indipendente in pagina.
- Il portale è risultato locked a 0/4…3/4. Non è stata fatta una sosta sul portale stesso a 3/4.
- La durata piena di 18 s del ricordo è quella del manifest. In pagina entrambe le didascalie, lo skip e il replay sono stati osservati.
- La mega onda è stata rilasciata dopo l’onda da 1.5 s: e10 ed e14 erano i superstiti reali in viewport; e11–e13 erano già caduti. Prima dell’onda da 1.5 s, e10–e14 erano tutti in vista ed e15 fuori.
- L’onda da 1.5 s ha eliminato e12 anche se la distanza iniziale era >270 px: le pattuglie si erano mosse. e10, e14 ed e15 sono rimasti vivi, quindi il gruppo intero non è stato raggiunto.
- Il percorso senza attacchi fino a 4/4 è stato fatto dopo l’azzeramento reale dell’energia; i pickup hanno poi ripristinato la luce, come previsto.
- Audio verificato come sessione forest attiva; non è stato riascoltato ogni singolo cue in isolamento.
- Reduced motion utente già attivo durante tutto il collaudo; non è stata ripetuta una prova a moto pieno in questa fase.
- Listener console non installato dall’inizio sessione: dichiarata l’assenza di 404 sulle risorse caricate, non un dump completo della console.
- forest-10 e il boss non sono stati avviati.

**Fase 28 in attesa di conferma prima della fase 29.**
