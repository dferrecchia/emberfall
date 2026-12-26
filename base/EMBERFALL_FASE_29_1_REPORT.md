# EMBERFALL — Report fase 29.1
## Guardiano vivo, senza linee di mira

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 29.1 integrata e collaudata in browser. Il Mondo 2 non è stato creato. In attesa di approvazione prima della fase 30.

**Test automatici dopo l’integrazione:** `node tests/run.js` → 27 suite, 226 test, tutti OK (`forest10`: 13).  
**Validatore moto:** `node tools/validate-guardian-motion.mjs` → **19 checks OK**.  
**Validatore base 10:** `node tools/validate-forest-10.mjs` → **22 checks OK**.

L’approvazione estetica resta all’utente. Questo report descrive misure, stati e osservazione dinamica; non dichiara il Guardiano “approvato” visivamente.

---

## 1. File già presenti (estrazione manuale dell’autore)

L’autore aveva già estratto lo ZIP nella root `D:\work\emberfall`. Non è stata eseguita una seconda estrazione, copia o spostamento. I PNG e i moduli nuovi non sono stati riscritti.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_29_1_ANIMAZIONE_GUARDIANO.md` | letto per intero |
| `assets/worlds/forest/bosses/guardian/rig/body-atlas.png` | PNG RGBA 1536×1024, caricato in partita |
| `assets/worlds/forest/bosses/guardian/rig/limbs-atlas.png` | PNG RGBA 1312×1199, caricato in partita |
| `js/bosses/ForestGuardianMotion.js` | moto e ancoraggi, non riscritto |
| `js/bosses/ForestGuardianAnimatedAdapter.js` | adapter animato, non riscritto |
| `js/render/ForestGuardianRigRenderer.js` | renderer rig, non riscritto |
| `tools/validate-guardian-motion.mjs` | eseguito prima e dopo l’integrazione |
| `tools/guardian-motion-preview.html` | anteprima separata, non usata come collaudo di gioco |
| `js/bosses/ForestGuardian.js` | FSM originale, invariata, resta legacy/test |
| `js/bosses/ForestGuardianAdapter.js` | legacy, non usato in partita |
| `js/render/ForestGuardianRenderer.js` | legacy, non disegnato in partita |
| `guardian-poses.png` / `guardian-extra.png` | legacy, non caricati a runtime |

`AGENTS.md` non è presente. Sono stati letti `PLAYTEST.md` e il report della fase 29.

### HTTP su `http://emberfall.local`

Controlli senza cambiare URL, senza localhost e senza riavviare Laragon/Apache.

| Risorsa | HTTP |
|---|---|
| `http://emberfall.local/` | 200 |
| `js/main.js?v=f291` | 200 |
| `js/core/Game.js?v=f291` | 200 |
| `ForestGuardianAnimatedAdapter.js?v=f291` | 200 |
| `ForestGuardianMotion.js?v=f291` | 200 |
| `ForestGuardianRigRenderer.js?v=f291` | 200 |
| `rig/body-atlas.png` | 200 |
| `rig/limbs-atlas.png` | 200 |
| `forest-10.json` | 200 |
| `forest-10-story.json` | 404 (atteso: lo schema non ha cue JSON di livello) |

In pagina `game.guardian.motion` esiste. Gli atlanti runtime sono `forest-guardian-rig-body` 1536×1024 e `forest-guardian-rig-limbs` 1312×1199. Le chiavi legacy `forest-guardian-poses` e `forest-guardian-extra` non risultano caricate.

---

## 2. Codice

### Integrazione
- `js/worlds/forest/world.js`: `guardianPack.poses/extra` restano metadati legacy; aggiunti `rigBody` e `rigLimbs`.
- `js/core/AssetManager.js`: `_loadWorldGuardianPack` carica e attende solo i due atlanti rig. `_clearWorldAssets` rimuove anche `forest-guardian-rig-body` e `forest-guardian-rig-limbs`, oltre alle chiavi legacy.
- `js/core/Game.js`: import dell’adapter animato, del boundary dinamico e del renderer rig, con alias per i punti di aggancio fase 29. Loading/restart usano la nuova factory. `_syncPlatforms` usa `guardianBoundary` ora dinamico. Il loop playing resta `updateForestGuardian(this, dt)`. Corpo, hazard e HUD usano solo il nuovo renderer. Luci cuore/bocca da `this.guardian.core` e `this.guardian.mouth`.
- Cache `?v=f291` su `index.html` → `main.js` → `Game.js` / `AssetManager` / `catalog` / `world.js`. Restano `?v=f29` i file non modificati (`ForestGuardian.js`, adapter/renderer legacy, `forest10.js`, `WorldRenderer.js`, registry).
- `tests/forest10.test.js`: factory e update dal nuovo adapter, boundary dal modulo motion, `_syncPlatforms` nel mock, verifiche di camminata, core/mouth dinamici, chiavi rig, assenza raggi, assenza boss sugli altri schemi. Restano i test puri della FSM originale e gli atlanti vecchi come regressione.

Non sono stati modificati layout JSON, fisica di Ember, costi X/C, tre fasi, riserva, santuario, portale, epilogo. I moduli nuovi forniti non sono stati riscritti.

### File modificati
- `js/worlds/forest/world.js`, `js/worlds/catalog.js`
- `js/core/AssetManager.js`, `js/core/Game.js`, `js/main.js`, `index.html`
- `tests/forest10.test.js`

### File aggiunti in questa fase
- `base/EMBERFALL_FASE_29_1_REPORT.md`
- screenshot di collaudo in `base/fase29-1-playtest/`

---

## 3. Controlli statici e test

Validatore moto pre-integrazione: 19/19.  
Validatore moto post-integrazione: 19/19.  
Validatore 10: 22/22.

`node tests/run.js`: energy 10, combat 7, progression 5, sanctuary 4, tileset 9, worlds 5, vegetation 12, parallax 4, vfx 4, hud 6, interactives 9, checkpoint-portal 11, menu 4, audio 4, story 6, interlude 9, map 8, forest02 7, forest03 10, forest04 13, forest05 13, forest06 11, forest07 11, forest08 12, forest09 15, forest10 13, input 4.

Validatori rieseguiti: forest-04 83; forest-05 89; forest-06 78; forest-07 78; forest-08 71; forest-09 82; forest-10 22; portal-entry-motion 41; world-map-life 57; guardian-motion 19.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local/?v=f291`. Stessa scheda/origine. Nessun `Page.reload` via CDP, nessun localhost, nessun riavvio Laragon/Apache. Salvataggio reale non azzerato. Ember non è stato teletrasportato e gli HP del boss non sono stati impostati a 0. Nessuna chiamata di vittoria artificiale.

Campagna reale all’avvio: 10/10, epilogo già visto. Impostazioni utente: musica 62%, effetti 74%, `reducedMotion: true`. Il moto pieno è stato attivato solo per la prova dedicata, poi `reducedMotion` è stato ripristinato a `true`.

La vittoria è stata ottenuta con eventi tastiera verso `Input` (KeyA/KeyD/Space/KeyC), saltando su p02 e colpendo il cuore esposto.

L’animazione è stata osservata in partita per più secondi, non con un solo fotogramma: campionamento ~80 ms per oltre 8 s a `reducedMotion: true` e per oltre 12 s a moto pieno.

### Misure di moto (replay 1-10, tentativo nuovo)

| Grandezza | reducedMotion true | moto pieno |
|---|---|---|
| Spawn | x748, 50 energia, 12 HP, fase 1, intro | x748, 50 energia, 12 HP, fase 1 |
| x min / max | 600 / 753.57 | 600 / 753.58 |
| Corsa utile | 153.57 px (≥125 richiesti) | 153.57 px |
| Distanza cumulata | 327.31 px | 327.58 px |
| Core x | 600.00 … 753.93 | 599.17 … 753.94 |
| Mouth x | 528.94 … 692.61 | 526.60 … 692.52 |
| Apertura bocca max | 0.936 | 0.938 |
| Sollevamento piede | 27.3 px (y 423 → 395.67) | 28.8 px |
| Telegraph in FSM | sempre 0 | sempre 0 |

Durante l’osservazione a effetti ridotti il renderer restava attivo anche a walk basso: testa, gomiti e cuore continuavano a muoversi. A moto pieno, su 96 campioni quasi fermi, il core Y variava di 19.0 px.

Campioni in moto (reducedMotion):
- attacco: x734.75, core 734.72/321.65, mouth 664.96/222.04, open 0.438, ward x671.75
- esposizione: x710, core 710/330.87, cuore dorato visibile
- rain windup: x745.96, 3 `impactSpots` a y431, `telegraphs.length === 0`

### Prove

| Prova | Dove | Esito |
|---|---|---|
| Mappa 10/10 | browser | OK: 10/10, 1-10 completato, nessun nodo Mondo 2. Screenshot `f291-map-10-of-10.png` |
| Ingresso replay | browser | OK: spawn 71/399, energia 50, 12 HP, fase 1, x748, `motion` presente, atlanti rig caricati, ward dinamico, fiammella spenta. Screenshot `f291-spawn-reduced.png` |
| Camminata reducedMotion | browser | OK: oltre 8.7 s, corsa 153.57 px, piedi/gomiti/testa articolati, HUD fase 1/3. Screenshot `f291-walk-reduced-t3.png` |
| Seme senza linea di mira | browser | OK: proiettile reale, `telegraphs` 0, nessuna colonna né linea ward. Screenshot `f291-seed-flight-reduced.png` |
| Bocca aperta / ventaglio | browser | OK: fase 2, `head.open` 0.908, 3 semi appena usciti dalla bocca (~681/215), nessun raggio. Screenshot `f291-fan-mouth-open.png` |
| Roller | browser | OK in FSM/browser: windup roller senza telegraph; sfera a terra visibile in `f291-rain-shadows.png` durante la run |
| Pioggia fase 3 | browser | OK: ombre ellittiche localizzate a terra, nessuna colonna a tutta altezza. Screenshot `f291-fight-mid.png` |
| Cuore esposto in moto | browser | OK: cuore dorato segue x710 dopo il ritiro; HUD «CUORE ESPOSTO». Screenshot `f291-c-miss-ground.png` |
| C da terra | browser | OK: piedi 435, x512.8, facing 1, energia 206→148 (costo C 40 più un seme da 18), HP 10 invariati. Screenshot `f291-c-miss-ground.png` |
| C da p02 | browser | OK: piedi 360, x509, facing 1, costo 40 (282→242), HP 12→10. Screenshot `f291-c-from-p02.png` |
| Body collider | browser | OK: Ember right 563.98 ≤ ward x565.88; ward passato da ~671 a 537 mentre il boss arretrava; nessuna linea verticale; fiammella spenta. Screenshot `f291-ward-block.png` |
| Pausa | browser | OK: dopo 6.1 s clock, elapsed, x, core, mouth e seme a 132.16/395.83 invariati. Screenshot `f291-pause.png` |
| Moto pieno | browser | OK: `reducedMotion: false` per 12.9 s, stessa corsa 153.57 px, bocca 0.938, piede sollevato 28.8 px. Screenshot `f291-full-motion-spawn.png`, `f291-full-motion-walk.png`. Impostazione poi ripristinata |
| Morte / riavvio | browser | OK: morte in fase 1; «Riavvia schema»; HP 12, fase 1, energia 50, pickup resettati, ward presente, x già in cammino da spawn nuovo. Screenshot `f291-death.png`, `f291-reset-after-death.png` |
| Vittoria reale | browser | OK: C da p02 attraverso le tre fasi fino a HP 0, nessun oneshot |
| Liberazione | browser | OK: stage `freed`, gold 1, ward rimosso, 0 proiettili, HUD «Guardiano liberato». Idle: clock +3.65 s, testa spostata di 1.60 px, x fermo a 747. Screenshot `f291-liberation-or-fight.png` |
| Santuario 1/1 e portale | browser | OK: fiammella accesa, `portalOpen true`, stato `entering`, poi `levelComplete` 1/1 |
| Epilogo | browser | OK: replay da mappa, `mode` interlude, titolo «La foresta ricorda». Screenshot `f291-epilogue-replay.png` |
| Persistenza mappa | browser | OK: dopo il collaudo ancora 10/10. Screenshot `f291-map-after-playtest.png` |
| Replay 1-9 / 1-5 / 1-1 | browser | OK: `guardian === null`, nessun ward, nessun HUD boss. 1-9: 15 nemici, 44 piante, 4 fiammelle. 1-5: 10 nemici, 4 fiammelle. 1-1: 9 nemici, 3 fiammelle. Screenshot `f291-replay-09-no-boss.png`, `f291-replay-05-no-boss.png`, `f291-replay-01-no-boss.png` |
| Console / rete | browser | OK: nessun errore di gioco. Unico ≥400: `forest-10-story.json` 404, già noto |

Osservazione visiva durante i secondi di moto: il corpo cambia appoggio, le gambe si piegano, il busto avanza e arretra, la bocca si apre in carica/sparo, il cuore esposto resta sul busto. Non sono comparse linee di puntamento, colonne luminose né la vecchia linea verticale del ward. Restano glow locale in bocca/mani/piede e le piccole ombre dei semi in caduta.

---

## 5. Conferme richieste

- Rig 2D articolato attivo in partita, non il vecchio scambio di pose intere.
- Camminata, articolazioni, bocca, rinculo/postura e idle presenti anche con `reducedMotion: true`.
- Cuore, bocca, origine spari e collider seguono `motion` / `guardianRigPose`.
- Tre fasi, 12 HP, un colpo per esposizione, C da p02, riserva, liberazione, santuario 1/1, portale fisico, epilogo: invariati.
- Mappa Foresta 10/10. Nessun Mondo 2.
- Vecchi moduli/PNG conservati per test, non usati nel renderer di gioco.

---

## 6. Limiti e problemi osservati

- `forest-10-story.json` risponde 404. Non esiste un file cue di livello; la partita non si blocca.
- Gli screenshot di santuario e ingresso portale non sono stati salvati come file distinti: Ember ha attraversato fiammella e portale nello stesso tratto di cammino. Gli stati misurati restano fiammella accesa, portale `entering`, `levelComplete` 1/1.
- Durante una run di cattura, uno script di collaudo in pagina ha prodotto `ReferenceError: seed is not defined`. Non è un errore del gioco; è stato corretto e i controlli successivi sono puliti.
- Il giudizio estetico finale (cuciture, silhouette, leggibilità) spetta all’utente.

**Fase 29.1 in attesa di conferma. Mondo 2 non iniziato.**
