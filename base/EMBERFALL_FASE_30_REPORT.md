# EMBERFALL — Report fase 30
## Progressività, verticalità e collaudo della Foresta

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 30 integrata e collaudata in browser su `http://emberfall.local`. Il Mondo 2 non è stato creato. In attesa di approvazione.

L’autore aveva già estratto lo ZIP nella root. Non è stata eseguita una seconda estrazione, copia o spostamento. I file del pacchetto non sono stati sovrascritti.

---

## 1. File letti

- `base/EMBERFALL_FASE_30_PROGRESSIVITA_VERTICALITA.md`
- `PLAYTEST.md`
- `base/EMBERFALL_FASE_29_1_REPORT.md`
- `js/levels/ForestVerticality.js`
- `assets/worlds/forest/levels/vertical-ascent.json`
- `tools/validate-forest-verticality.mjs`
- `assets/worlds/forest/story/forest-10-story.json`

Tutti e cinque i file nuovi del pacchetto erano presenti.

---

## 2. File modificati

| File | Modifica |
|---|---|
| `js/worlds/catalog.js` | Import `withForestVerticality` (`?v=f30`) e `compileForestLevel` (`?v=f23`). Registrazione decorata di forest-01 … forest-09. `levels.register(forest10)` invariato. |
| `js/core/Game.js` | Avvio da `this.levels.first(DEFAULT_WORLD_ID)`. Rimosso il bypass di `forest01`. Import catalogo `?v=f30`. |
| `js/main.js` | Cache-bust `Game.js?v=f30`. |
| `index.html` | Cache-bust `main.js?v=f30`. |
| `js/levels/ForestVerticality.js` | Dopo la decorazione, le piante legate a `flame02` o vicine al vecchio santuario salgono sulla piattaforma rialzata, clampate su `middleTop.width`. |
| `tests/forest-verticality.test.js` | Nuova suite di regressione sul catalogo runtime. |
| `tests/run.js` | Aggiunta la suite `forest-verticality`. |
| `base/EMBERFALL_GAME_DESIGN.md` | Vincolo permanente: 4 mondi × 10 schemi, progressione, percorsi orizzontali e verticali, boss al 10, frammenti narrativi. |
| `README.md` | Stato fase 30, verticalità runtime, validatore. |

Non modificati: geometrie originali `forest01.js` … `forest10.js`, mappe, salvataggi, sprite, fisica, boss, audio. Forest-10 resta l’arena 960×540 con Guardiano animato e proiettili senza linee predittive.

---

## 3. Correzioni durante l’integrazione

1. **Catalogo runtime.** `Game` consegnava ancora un avvio diretto. Ora ogni avvio, replay e avanzamento passa dal catalogo decorato.
2. **Piante del santuario rialzato.** Il clamp usava `middleTop.w`; le piattaforme compilate espongono `width`. Corretto, altrimenti le lightvine restavano alla quota precedente.
3. **Test di identità forest-10.** Il catalogo importa `forest10.js?v=f29`, il test importa il modulo senza query. Il confronto è su `schemeId` e portale, non sull’identità dell’oggetto.
4. **Playtest, non bug di gioco.** Un bot in pagina aveva usato `ember.onGround` invece di `ember.grounded` e `platform.width` invece di `w`. I salti non partivano. Corretto solo lo script di collaudo.

Nessuna modifica alla fisica globale, alla gravità, al salto o ai danni.

---

## 4. Misure runtime effettive

Valori letti dal catalogo dopo `withForestVerticality`. Larghezza massima 8180. Forest-10 invariato.

| Schema | Larghezza | Salita | Appoggi | Larghezza min | Portale | flame02 |
|---|---:|---:|---:|---:|---|---|
| forest-01 | 4760 | +120 | 2 | 200 | 4580 / 440 | 2110 / 560 (originale) |
| forest-02 | 5610 | +180 | 3 | 165 | 5397.5 / 380 | **2400 / 500** checkpoint 2321 / 464 |
| forest-03 | 5860 | +240 | 4 | 150 | 5700 / 480 | 1700 / 445 (già in quota) |
| forest-04 | 6060 | +300 | 5 | 135 | 5835 / 300 | **2755 / 480** checkpoint 2661 / 444 |
| forest-05 | 6050 | +360 | 6 | 125 | 5812.5 / 320 | 1790 / 520 (già in quota) |
| forest-06 | 6470 | +420 | 7 | 120 | 6275 / 260 | **2160 / 560** checkpoint 2076 / 524 |
| forest-07 | 6780 | +460 | 8 | 110 | 6540 / 240 | 1970 / 510 (già in quota) |
| forest-08 | 7380 | +500 | 8 | 105 | 7150 / 160 | **2975 / 480** checkpoint 2896 / 444 |
| forest-09 | 8180 | +530 | 8 | 100 | 7945 / 150 | **1755 / 490** checkpoint 1681 / 454 |
| forest-10 | 960 | — | — | — | 865 / 435 su `g01` | un santuario `guardian-heart` |

La salita cresce in modo strettamente crescente; la larghezza minima degli appoggi diminuisce. Il portale è fisico, in cima, e si apre solo a fiammelle complete.

---

## 5. Test automatici

Eseguiti dopo l’integrazione e di nuovo a fine collaudo.

| Comando | Esito |
|---|---|
| `node tools/validate-forest-verticality.mjs` | PASS: 9 ascese, 5 santuari rialzati, 62 salti reali consecutivi, boss preservato |
| `node tests/run.js` | Tutte le suite OK, inclusa `forest-verticality: 4 test` |
| `node tools/validate-forest-04.mjs` | 83 checks |
| `node tools/validate-forest-05.mjs` | OK |
| `node tools/validate-forest-06.mjs` | OK |
| `node tools/validate-forest-07.mjs` | OK |
| `node tools/validate-forest-08.mjs` | OK |
| `node tools/validate-forest-09.mjs` | 82 checks |
| `node tools/validate-forest-10.mjs` | 22 checks |
| `node tools/validate-guardian-motion.mjs` | 19 checks |
| `node tools/validate-portal-entry-motion.mjs` | 41 checks |
| `node tools/validate-world-map-life.mjs` | 57 checks |

I test delle geometrie originali restano come baseline. La suite nuova verifica il catalogo effettivo: 9 livelli con `verticality`, boss invariato, ID/ordine 01–10, prerequisiti mappa, progressione di altezza e precisione, nessun portale a terra attivo, stesse fiammelle, apertura e avanzamento.

HTTP su `http://emberfall.local` (nessun altro host, nessun riavvio Apache/Laragon):

- `/` 200
- `js/worlds/catalog.js?v=f30` 200
- `js/levels/ForestVerticality.js?v=f30` 200
- `assets/worlds/forest/levels/vertical-ascent.json` 200
- `assets/worlds/forest/story/forest-10-story.json` 200
- `js/main.js?v=f30` 200
- `js/core/Game.js?v=f30` 200

Nessuna risorsa `emberfall.local` con status ≥ 400 nella sessione. Console di gioco: nessun errore raccolto.

---

## 6. Playtest reale

URL unico: `http://emberfall.local/?v=f30`. Stessa scheda, stessa origine. Nessun `Page.reload`. Salvataggi non cancellati. Campagna già 10/10: collaudo in replay da mappa e da «Prossimo schema».

Il completamento è autentico: fiammelle accese in partita, portale aperto, Ember entra fisicamente nel vortice con l’animazione esistente (`entering` → `levelComplete`). Non è stato usato un completamento forzato.

### 6.1 Dieci schemi

| Schema | Esito | Note misurate |
|---|---|---|
| 1-1 | 3/3 e portale in quota | Salita +120, portale 4580/440. Replay finale: 3/3, `sawClimb`, `levelComplete`, FPS 57. Checkpoint flame01: respawn con fiammella ancora accesa. |
| 1-2 | 3/3 e portale in quota | flame02 accesa a 2400/500. Ingresso portale piedi ~377 / portale y 380. |
| 1-3 | 4/4 e portale in quota | Esplorazione in chioma. Camera Y 72 in salita. Portale alto visibile, suolo sicuro sotto. |
| 1-4 | 4/4 e portale in quota | flame02 a y 480. Forma Nova osservata. FPS ~57. |
| 1-5 | 4/4 e portale in quota | Sigillo B e varco B aperti col raggio. flame02 checkpoint 1738/484. Salita 6 appoggi, camera Y 0 in cima, `entering`, 4/4. FPS 56–58. |
| 1-6 | 4/4 e portale in quota | flame02 rialzata accesa: piedi 593, fiammella 2160/560, checkpoint 2076/524. Luce 0.25 → 0.40 → 0.55 → 0.70. 7 appoggi, `entering`. |
| 1-7 | 4/4 e portale in quota | flame02 in quota 1970/510, checkpoint 1906/474. Morte di prova: respawn 1906/474, fiammella resta accesa, luce 0.55. flame03 checkpoint 3231/464. 8 appoggi, `entering`. |
| 1-8 | 4/4 e portale in quota | flame02 rialzata 2975/480, checkpoint 2896/444. Respawn di prova sulla stessa quota, fiammella ancora accesa. 8 appoggi, `entering`. FPS 56–57. |
| 1-9 | 4/4 e portale in quota | flame02 rialzata 1755/490, piedi 492, checkpoint 1681/454. Dopo 4/4 Ember ha superato il vecchio bordo (~x 7813) a terra: stato ancora `playing`, `completeOnce` falso, portale solo a 7945/150. Poi salita 8 appoggi, `entering`. FPS 56–57 in salita. |
| 1-10 | Guardiano liberato, 1/1, portale | Arena 960×540, `verticality` assente, portale 865/435. Tre fasi, HP a 0, `freed`, cuore acceso, `entering`, `levelComplete`. Nessuna linea predittiva (`sawLines` falso; telegraph senza path). FPS 57 durante il boss. |

Difficoltà percepita: 1–2 restano introduttivi (appoggi larghi, salita breve). 3–4 chiedono chiome e cambi di quota. 5–6 mescolano enigmi/combattimento e salite più lunghe. 7–8 chiedono precisione e gestione della luce. 9 è la sintesi più stretta (appoggi da 100 px, +530). 10 è solo il Guardiano.

Durante l’esplorazione i santuari alti di 1-3, 1-5 e 1-7 e quelli rialzati di 1-2/04/06/08/09 obbligano a salire prima del finale. La salita di uscita è ulteriore e obbligatoria.

### 6.2 Portali, checkpoint, suolo

- I nove portali nuovi sono in cima. L’ingresso è fisico, con animazione di Ember nel vortice.
- Su 1-9, a schema completo, il vecchio suolo oltre il bordo originale non chiude lo schema.
- Checkpoint rialzati verificati con respawn su 1-7 e 1-8; 1-6 ha registrato il checkpoint in quota all’accensione.
- Caduta nella zona finale: suolo continuo visibile sotto le salite di 1-5, 1-6, 1-7, 1-8, 1-9.

### 6.3 Mappa, ricordi, salvataggi

- Mappa: **10 / 10 completati**, nodi 1-1 … 1-10 tutti «Completato».
- Epilogo rivisto da «Rivedi ricordo»: «La foresta ricorda», testo del Guardiano, skip disponibile.
- `emberfall.campaign` resta con i dieci schemi, i nove ricordi e l’epilogo. Nessun reset.

### 6.4 Luce, attacchi, FX, FPS

- Forme osservate: Scintilla (avvio 1-10), Brace, Fiamma (1-8), Nova (1-4, 1-5, 1-7, 1-9).
- Raggio C: 50 → 10 (costo 40).
- Onda X: emessa in combattimento e sul Guardiano.
- Mega onda: carica 1.97 s da 120 energia, rilascio, energia 41, HUD «Onda 97% · 78 luce».
- Energia zero: `attacksEnabled` falso, Ember si è mosso da x 896 a x 988.
- FX ridotti (`reducedMotion: true`) per la maggior parte del collaudo; FX completi attivati su 1-1 e poi ripristinati.
- FPS campionati ~56–58 su 1-1, 1-5, 1-9 (salita) e 1-10 (boss).

### 6.5 Grafica

Le salite usano radici, pietre e rami della foresta. Hint non invasivi: «Sali sui rami verso il portale». HUD e camera seguono la quota. Nessun taglio evidente del portale in cima negli screenshot di 1-5, 1-8 e 1-9. Nessun asset di altri mondi.

---

## 7. Problemi e limiti

- Il collaudo in browser è stato assistito da input tastiera sintetici in pagina (`KeyboardEvent` verso `Input`). Non sostituisce una partita umana, ma ha attraversato collisioni, checkpoint, portali e boss reali.
- Su 1-5 il bot ha usato il percorso a terra dopo il terzo santuario; i tre enigmi restano nel livello. Il varco B è stato aperto col raggio.
- Su 1-7 la salita a flame02 ha richiesto gli appoggi originali b01→b04; un salto unico da terra non arriva, come previsto dalla fisica.
- Gli screenshot restano nella cartella temporanea di Cursor, non copiati in `base/`.
- L’approvazione estetica della verticalità spetta all’utente.
- I nomi dei mondi 2–4 nel GDD restano provvisori.

---

## 8. Documenti aggiornati

- `base/EMBERFALL_GAME_DESIGN.md`: vincolo permanente 4×10, progressione, verticalità in tutto il livello, boss al decimo, frammenti narrativi.
- `README.md`: fase 30 e validatore.

**Fase 30 in attesa di conferma. Mondo 2 non iniziato.**
