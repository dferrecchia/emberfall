# EMBERFALL — Report fase 29
## Mondo 1, schema 1-10: Il Guardiano della Foresta

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 29 integrata e collaudata in browser. Sono giocabili `forest-01` … `forest-10`. Il Mondo 2 non è stato creato. L’epilogo `forest-epilogue` ha `plannedNextScheme: null`.

**Test automatici dopo l’integrazione:** `node tests/run.js` → 27 suite, 224 test, tutti OK.  
**Validatore:** `node tools/validate-forest-10.mjs` → **22 checks OK**.

---

## 1. File già presenti (estrazione manuale dell’autore)

L’autore aveva già estratto lo ZIP nella root `D:\work\emberfall`. Non è stata eseguita una seconda estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_29_LAYOUT_E_PROMPT.md` | letto per intero |
| `assets/worlds/forest/bosses/guardian/guardian-poses.png` | PNG RGBA 1536×1024, caricato in partita |
| `assets/worlds/forest/bosses/guardian/guardian-extra.png` | PNG RGBA 1536×1024, caricato in partita |
| `assets/worlds/forest/levels/forest-10.json` | layout arena 960×540, non riscritto |
| `assets/worlds/forest/story/interludes/forest-epilogue/manifest.json` | 22 s, 3 scene |
| `assets/worlds/forest/story/interludes/forest-epilogue/forest-awakening.png` | fondale epilogo |
| `js/bosses/ForestGuardian.js` | FSM fornita, non riscritta |
| `js/bosses/ForestGuardianAdapter.js` | adapter fornito, non riscritto |
| `js/render/ForestGuardianRenderer.js` | renderer fornito, non riscritto |
| `js/levels/forest10.js` | modulo fornito, `next: null` |
| `tools/validate-forest-10.mjs` | eseguito prima e dopo l’integrazione |

`AGENTS.md` non è presente. Sono stati letti `PLAYTEST.md` e il report della fase 28.

### HTTP su `http://emberfall.local`

Controlli ripetuti senza cambiare URL, senza localhost e senza riavviare Laragon/Apache.

| Risorsa | HTTP |
|---|---|
| `http://emberfall.local/` | 200 |
| `forest-10.json` | 200 |
| `guardian-poses.png` | 200 |
| `guardian-extra.png` | 200 |
| `forest-epilogue/manifest.json` | 200 |
| `forest-awakening.png` | 200 |
| `js/core/Game.js?v=f29` | 200 |
| `forest-10-story.json` | 404 (atteso: lo schema non ha cue JSON di livello) |

In pagina le risorse `?v=f29` del boss, degli atlanti e dell’epilogo sono 200. L’unica risposta ≥400 osservata è `forest-10-story.json` 404; `loadStories` tratta il file assente come `null` e la partita resta giocabile.

---

## 2. Codice

### Schema runtime
- `js/levels/forest10.js`: riusato, `next: null`.
- `js/levels/forest09.js`: `next = { worldId:'forest', schemeId:'forest-10' }`. Query `?v=f29`.
- `js/worlds/catalog.js`: registra `forest10` dopo `forest09`.
- `js/worlds/forest/world.js`: `schemes` include `forest-10`; `bosses: ['forest-guardian']`; `guardianPack` con le due PNG.
- `js/systems/InterludeRegistry.js`: aggiunge `forest-epilogue` (`afterScheme: forest-10`, `plannedNextScheme: null`). I ricordi 01–09 restano.
- `assets/worlds/forest/map/map-v2.json`: `forest-10.flames` da `null` a `1`. Coordinate, rotte, `boss: true`, difficoltà 5 e prerequisito `forest-09` invariati.
- `js/core/AssetManager.js`: `_loadWorldGuardianPack` in `loadWorld`; `_clearWorldAssets` rimuove `forest-guardian-poses` e `forest-guardian-extra`.
- `js/render/WorldRenderer.js`: il fallback piattaforme ignora `type: bossWard`.
- Cache bust `?v=f29` su `index.html` → `main.js` → `Game.js` / catalogo / mondo / `forest09` / `forest10` / adapter / renderer / registry / AssetManager.

### Game.js
- `loadLevel` imposta `this.guardian = guardianForLevel(level)` prima di `_syncPlatforms`.
- `_syncPlatforms` aggiunge `guardianBoundary`.
- `_releaseWave` chiama `hitWave` solo dopo costo e `_applyEnergy`, non sul downgrade.
- `_resolvePendingBeam` chiama `hitBeam` una volta sul raggio già ritagliato.
- Loop playing: `updateForestGuardian` dopo nemici/hazard e prima delle fiammelle; resync piattaforme quando `freed` diventa true.
- Fiammella e portale restano fail-closed finché `boss.required && !guardian.freed`. Toast `Libera il Guardiano`.
- `_beginEntering` e `_completeScheme` rifiutano l’avanzamento se il Guardiano non è libero.
- Respawn in arena non liberata riavvia lo schema.
- Render: corpo prima delle piattaforme, luci cuore/volto, hazard dopo lighting, HUD una volta.

Il boss non entra in `EnemyRegistry` né in `this.enemies`. Fisica, costi X/C, sprite Ember e renderer precedenti non sono stati riscritti. JSON di layout non modificato.

### File aggiunti
- `tests/forest10.test.js`
- `base/EMBERFALL_FASE_29_REPORT.md`
- screenshot di collaudo in `base/fase29-playtest/`

### File modificati
- `js/worlds/catalog.js`, `js/worlds/forest/world.js`, `js/levels/forest09.js`, `assets/worlds/forest/map/map-v2.json`
- `js/systems/InterludeRegistry.js`, `js/core/AssetManager.js`, `js/render/WorldRenderer.js`
- `js/core/Game.js`, `js/main.js`, `index.html`
- `tests/run.js`, `tests/forest03.test.js` … `tests/forest09.test.js`, `tests/map.test.js`, `tests/menu.test.js`, `tests/interlude.test.js`
- `tools/validate-forest-06.mjs` … `tools/validate-forest-09.mjs`
- `README.md`, `assets/shared/story/LORE_EMBERFALL.md`

Le fixture di registro incompleto restano. Sono state aggiornate solo le affermazioni obsolete su forest-10 assente/planned/404.

---

## 3. Controlli statici e test

Validatore pre-integrazione: 22/22.  
Validatore post-integrazione: 22/22.

`node tests/run.js`: energy 10, combat 7, progression 5, sanctuary 4, tileset 9, worlds 5, vegetation 12, parallax 4, vfx 4, hud 6, interactives 9, checkpoint-portal 11, menu 4, audio 4, story 6, interlude 9, map 8, forest02 7, forest03 10, forest04 13, forest05 13, forest06 11, forest07 11, forest08 12, forest09 15, forest10 11, input 4.

Validatori rieseguiti: forest-04 83; forest-05 89; forest-06 78; forest-07 78; forest-08 71; forest-09 82; forest-10 22; portal-entry-motion 41; world-map-life 57.

Il validatore 10 copre, tra l’altro: salto 60 Hz su p01/p02, C da p02 sul cuore, C da terra che manca, cuore chiuso che rifiuta onda/mega/raggio, un colpo per esposizione, tre fasi senza vittoria istantanea, ward che blocca Ember e non il raggio, riserva unica, reset, PNG, epilogo 22 s senza mondo successivo.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local/?v=f29`. Stessa scheda/origine. Nessun `Page.reload` via CDP, nessun localhost, nessun riavvio Laragon/Apache. Salvataggio reale non azzerato. Ember non è stato teletrasportato e gli HP del boss non sono stati impostati a 0.

Campagna reale all’avvio: `forest-01`…`forest-09` completati, memory-01…09 viste, 9/10. Impostazioni utente: musica 62%, effetti 74%, `reducedMotion: true`. A fine collaudo la campagna è 10/10, `forest-epilogue` sbloccato e visto. `reducedMotion` è stato spento solo per la prova a moto pieno e poi ripristinato.

La vittoria è stata ottenuta con input di tastiera verso `Input` (KeyA/KeyD/Space/KeyC), saltando su p02 e colpendo il cuore esposto. Non è stata chiamata una funzione di completamento artificiale.

| Prova | Dove | Esito |
|---|---|---|
| Mappa a 9/10 | browser | OK: 1-10 disponibile, 1 santuario, Difficoltà 5, Gioca attivo. Screenshot `f29-map-1-10-available.png` |
| Ingresso arena | browser | OK: spawn piedi 85/435, energia 50, livello 1, camera 0/0, due ripiani, 5 pickup + riserva perché energia ≤50, ward presente, fiammella spenta, portale locked, 0 nemici, 11 piante, atlanti 1536×1024 caricati. Screenshot `f29-arena-restart.png` |
| Pausa | browser | OK: clock boss, elapsed e seme a x607.40/y305.91 fermi per oltre 1.5 s. Screenshot `f29-pause-freeze.png` |
| Fase 1, seme mirato | browser | OK: un proiettile `seed`, traiettoria bloccata vx −208 / vy 73; telegraph a raggio. Screenshot canvas `canvas-seed.png` |
| Fase 2, ventaglio | browser | OK: 3 semi in volo, fase 2/3. Screenshot canvas `canvas-fan.png` |
| Fase 2/3, sfera radente | browser | OK: roller a terra; Ember ha saltato durante la run vincente. Screenshot canvas `canvas-roller.png` |
| Fase 3, pioggia | browser | OK: 3 colonne segnalate e semi in caduta. Screenshot canvas `canvas-rain.png` |
| Danno proiettile | browser | OK: fase 3, 100→74 e 74→48, danno 26; `invuln` ~0.80 s, `hurtTimer` 0.18, knockback `vx` 220 |
| Cuore esposto | browser | OK: cuore dorato, HUD «CUORE ESPOSTO · colpisci con X o C dai rami». Screenshot `f29-heart-exposed.png`, canvas `canvas-exposed.png` |
| C da terra | browser | OK: da x523 piedi 435 facing destra, costo 40, HP 12 invariati. Screenshot `f29-c-miss-ground.png` |
| C da p02 | browser | OK: piedi 360, x534.8, facing 1, HP 12→10. Screenshot `f29-after-p02-attempt.png`, `f29-fight-run.png` |
| C direzione opposta da p02 | browser | OK: piedi 360, facing −1, costo 40 (55→15), HP 9 invariati |
| X/C prima dell’esposizione | browser | OK: C in windup costo 40 (114→74), HP 12; tap X in attack, HP 12 |
| Carica X | browser | OK: posa charge, «Onda 46% · 42 luce». Screenshot `f29-charge-x.png` |
| Mega | browser | OK: carica 2.05 s, costo 80 (228→148), HP 12→10, stage stagger. Mega non uccide da sola |
| Un colpo per esposizione | browser | OK: dopo mega, C immediato costa 40 (148→108) e HP resta 10 |
| Tap X vicino al cuore | browser | OK: x644 piedi 435, esposto, HP 10→9, poi transizione di fase |
| Ward | browser | OK: camminata verso destra, x massimo 652 (680−28), ward ancora presente, fiammella spenta, portale locked, HP 12 |
| Energia 0 | browser | OK: energia 0, `attacksEnabled false`, X e C rifiutati, toast «Luce insufficiente», HP 9 invariati. Screenshot `f29-energy-zero.png` |
| Riserva | browser | OK: cristallo vero a x155, toast «Una radice libera nuova luce», al più una riserva viva (`maxAlive` 1), raccolta che riporta luce; nessun accredito diretto |
| Morte in fase 3 | browser | OK: morte con HP 3 rimasti; «Riavvia schema» senza checkpoint. Reset: HP 12, fase 1, energia 50, pickup iniziali, ward, 0 proiettili, fiammella spenta. Screenshot `f29-reset-after-phase3-death.png` |
| Vittoria reale | browser | OK: C da p02 attraverso le tre fasi (12→10→9→7→5→3→1→0), nessun oneshot. Screenshot `f29-fight-later.png` |
| Liberazione | browser | OK: 2.4 s, «La corruzione si dissolve…», posa dorata, ward rimosso solo a `freed`, 0 proiettili, boss benevolo fermo. Screenshot `f29-liberation.png`, canvas `canvas-liberating.png`, `canvas-freed.png` |
| Santuario 1/1 | browser | OK: avvicinamento fisico a x740, 1/1, portale unlocking/open. Screenshot `f29-sanctuary-lit.png` |
| Portale fisico | browser | OK: x692 → 784 → entering x818.5, sequenza 22.1. Screenshot `f29-portal-entry.png` |
| Epilogo | browser | OK: autoplay `forest-epilogue`, titolo «La foresta ricorda», tre didascalie, skip, replay da mappa (`mode: replay`). Screenshot `f29-epilogue-scene1.png`, `f29-epilogue-scene3-replay.png` |
| Mappa 10/10 | browser | OK: 10/10, 1-10 Completato, percorso illuminato, nessun nodo Mondo 2. Screenshot `f29-map-10-of-10.png` |
| Persistenza | browser | OK: reload stessa origine, campagna 01–10 e epilogo ancora visti. Screenshot `f29-map-after-reload.png` |
| Replay 1-10 | browser | OK: HP 12, fase 1, ward, pickup resettati, nessuna eredità della vittoria. Screenshot `f29-replay-10-spawn.png` |
| Replay 1-9 / 1-5 / 1-1 | browser | OK: `guardian === null`, nessun ward, nessun HUD boss. 1-9: 15 nemici, 44 piante, 4 fiammelle. 1-5: tempio, 10 nemici. 1-1: 9 nemici, 3 fiammelle. Screenshot `f29-replay-09-no-boss.png`, `f29-replay-05-no-boss.png`, `f29-replay-01-no-boss.png` |
| Reduced motion | browser | OK: impostazione utente attiva durante vittoria, epilogo e mappa; segnali essenziali visibili |
| Moto pieno | browser | OK: `reducedMotion: false`, arena, seme in volo, atlanti caricati. Screenshot `f29-full-motion-arena.png`. Impostazione poi ripristinata a `true` |
| Flora | browser | OK: 11 piante su forest-10, invariate rispetto al JSON |
| Console | browser | OK: listener errori vuoto durante il collaudo finale |

Le prime entrate in arena sono terminate con morte perché il collaudo non schivava ancora: servono come prova di danno/reset, non come difetto di spawn. La run vincente ha raccolto i cristalli, schivato semi/ventaglio/roller/pioggia e chiuso ogni esposizione con C da p02.

Screenshot di collaudo: mappa 1-10 disponibile, spawn, carica, cuore esposto, C da terra, C da p02, seme, ventaglio, roller, pioggia, liberazione, santuario, portale, epilogo, mappa 10/10, reset, replay 10/09/05/01, moto pieno.

---

## 5. Conferme richieste

- forest-01…forest-10 registrati e collegati alla mappa/progressione.
- 1-10 locked senza 1-9 (fixture); sulla campagna reale a 9/10 era disponibile.
- Boss solo su 1-10, non registrato come nemico generico.
- Tre fasi, 12 HP, un colpo per esposizione, C da p02, ward, riserva, liberazione, santuario 1/1, portale fisico, epilogo 22 s.
- Mappa Foresta 10/10. Nessun Mondo 2, nessun livello successivo fittizio.
- Schemi precedenti, fisica, costi della luce e stile grafico conservati.
- JSON e moduli boss/renderer forniti non riscritti.

---

## 6. Limiti e problemi osservati

- In fase 1 il HUD mostra «Raffica in carica · spostati» anche per il singolo seme mirato: il renderer usa quella frase per ogni pattern che non è `rain` né `roller`.
- Il toast «Una radice libera nuova luce» si sovrappone alla barra del boss.
- `forest-10-story.json` risponde 404. Non esiste un file cue di livello; la partita non si blocca.
- Il toast «Libera il Guardiano» è nel codice del portale locked. Durante il combattimento il ward impedisce di raggiungere il portale, quindi il toast non è stato visto a schermo; fiammella e portale sono rimasti inattivi fino alla liberazione.
- L’onda da 1.0 s (costo ≥45, danno 2) non è stata isolata come prova separata dalla mega. La mega ha fatto 2 HP e non ha chiuso da sola le 12.
- Il downgrade automatico non è stato catturato in un singolo fotogramma con HP del boss. Durante i cali di livello da danno («Retrocession») gli HP del Guardiano non sono scesi; gli unici cali osservati coincidono con X/C/mega pagati.
- Gli screenshot canvas (`canvas-*.png`) sono fotogrammi del canvas di gioco, senza overlay HTML dell’HUD energia. Gli screenshot browser includono HUD e menu.
- Audio verificato come sessione attiva; i singoli cue del boss non sono stati riascoltati in isolamento.
- I validatori 04–09, nelle fixture a registro incompleto, continuano a vedere gli schemi successivi come planned; i moduli installati asseriscono la catena reale fino a forest-10.

**Fase 29 in attesa di conferma prima della fase successiva. Mondo 2 non iniziato.**
