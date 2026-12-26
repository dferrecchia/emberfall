# EMBERFALL — Report fase 22.2
## La mappa viva

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 22.2 integrata e collaudata sulla mappa V2 esistente. Progressione, coordinate dei dieci nodi, salvataggi, schemi `forest-01`/`forest-02`/`forest-03` e intervento 22.1 sul portale restano invariati. Fase 23 non iniziata.

**Report fase 22.1:** presente (`base/EMBERFALL_FASE_22_1_PORTALE_REPORT.md`). Questa fase non lo sostituisce e non modifica il sistema portale.

**Test automatici dopo l’integrazione:** `node tools/validate-world-map-life.mjs` → **57 checks passed**. `node tests/run.js` → 20 suite, 138 test, tutti OK. Rieseguiti anche dopo la correzione CSS del layout stretto: stessi esiti.

---

## 1. File già presenti (nessuna estrazione ZIP)

L’autore aveva già estratto il pacchetto nella root. Non è stata eseguita estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_22_2_MAPPA_VIVA_E_PROMPT.md` | letto per intero |
| `js/render/WorldMapLife.js` | modulo usato così com’è |
| `js/render/WorldMapSkin.js` | modulo usato così com’è |
| `css/world-map-life.css` | caricato dopo `world-map.css`; una correzione di hit-test, sotto |
| `tools/validate-world-map-life.mjs` | eseguito, non modifica file |

Fondale `forest-map-v2.png`, atlante medaglioni, `map-v2.json`, `WorldMapModel.js`, catalogo, versione salvataggio e moduli portale non sono stati riscritti.

---

## 2. Codice

### Integrazione
- `js/render/WorldMap.js`: importa `WorldMapLife` e `WorldMapSkin` con `?v=maplife1`. Una sola istanza `this.life` nel costruttore, conservata tra hide/show. `mountMapSkin` dopo l’assegnazione di `this.ui`. `syncMapSkin` in fondo a `_syncPanel`. `life.sync(this.progress, this.clock)` in `show()` e `setProgress()`. Listener e RAF non si accumulano se `show()` viene richiamato a mappa già visibile.
- Layer canvas, ordine finale: fondale, `_drawLighting`, `drawEnvironment`, `drawRoutes` (sostituisce il vecchio `_drawRoutes`), particelle ambientali, `drawNodeAura` + medaglione, `drawSelection`, Ember idle. Rimosso soltanto il vecchio alone in `_drawMedal`. Conservati pivot/frame atlante, indicazione boss, `hide()`, `_schedule()`, `_frame()`, `_handleVisibility()`, `setReducedMotion()`.
- `PARTICLE_CAP` da 36 a 20; le particelle residue non sono più foglie, per non duplicare le foglie del modulo vita.
- Layout: misura `.wm-panel.getBoundingClientRect()` solo in `_layout()` (apertura, resize, selezione). Se un hit target basso interseca il pannello, `containFit(cssW, availableHeight, imgW, imgH)` con lo stesso `_fit` per canvas, nodi, medaglioni ed Ember. Hit minimo 44 px.
- `index.html`: link `css/world-map-life.css?v=maplife2` dopo `world-map.css`. Cache `maplife1` su `main.js` e sull’import di `WorldMap.js` in `Game.js`. I bust del portale (`f221` / `f221b`) restano sui file 22.1.

### Correzione di integrazione
A 480×270 la barra `.wm-top` copriva i nodi alti. In `world-map-life.css` la barra e l’heading hanno `pointer-events: none`; `Indietro` resta cliccabile. Il titolo non copre i medaglioni. A 480×270 i semi possono avvicinarsi geometricamente al hit di 1-3, ma il click arriva al nodo (`elementFromPoint` → `forest-03`).

### File modificati
- `js/render/WorldMap.js`
- `js/core/Game.js` (solo import/cache della mappa)
- `js/main.js`
- `index.html`
- `css/world-map-life.css`
- `tests/map.test.js` (assert di integrazione nello check renderer esistente)

### File aggiunti
- `base/EMBERFALL_FASE_22_2_MAPPA_REPORT.md`

---

## 3. Controlli statici e test

Validatore: 45 geometrie di route su 5 risoluzioni, progressione reale/fixture, reveal solo sul nuovo tratto, reset mondo, reduced motion statico, Canvas bilanciato, selezione locked/planned senza orbita oro, crop atlante, mount DOM unico.

`map` resta a 8 test; lo check renderer ora verifica anche CSS vita, moduli, `drawRoutes`/`drawEnvironment`/`drawNodeAura`/`mountMapSkin`/`syncMapSkin` e assenza del vecchio alone.

`WorldMapModel.js`, manifesto V2, coordinate nodi, `CAMPAIGN_SCHEMA_VERSION` e file portale non modificati.

---

## 4. Playtest browser

URL: `http://emberfall.local/?v=maplife2`. Server non riavviato. Salvataggio reale non azzerato.

Salvataggio osservato prima e dopo: `completedSchemeIds` = `forest-01`, `forest-02`, `forest-03`. Settings: `reducedMotion: true`. Nessun errore console. Asset mappa/vita/atlante: HTTP 200.

### Mappa reale 3/10
Apertura da **Seleziona schema**. Conteggio `3 / 10 completati`. Semi: 3 completed, 7 planned. Sentieri accesi solo `01→02` e `02→03`. Ember idle su 1-3. Pannello illustrato con atlante `menu-panels.png`, gemme, titolo serif, **Rigioca** e **Rivedi ricordo**.

### Fixture non persistenti
Nessuna scrittura in campagna.

| Fixture | Conteggio | Sentieri accesi | Azione |
|---|---|---|---|
| 0/10 | 0 / 10 | nessuno; 1-1 available, 1-2/1-3 locked | Gioca abilitato |
| 1/10 | 1 / 10 | solo 01→02 | Gioca su 1-2 |
| 2/10 | 2 / 10 | 01→02 e 02→03 | Gioca su 1-3 |
| 3/10 reale | 3 / 10 | 01→02 e 02→03 | Rigioca / Rivedi ricordo |
| 10/10 simulato | 10 / 10 | tutte e 9 | solo visivo; campagna resta 3 schemi |

Da 1/10 a 2/10 con `setProgress`, `life.reveals` ha registrato soltanto `forest-02>forest-03`. Il primo show da salvataggio non ha acceso tratti in ritardo: i due collegamenti già acquisiti erano subito visibili.

### Comandi
- Click su 1-4 planned: ispezionabile, **Gioca** disabled, `aria-disabled=true`, Ember resta su 1-3, selezione argento/lilla.
- Frecce: da 1-4 a 1-5.
- Focus su un nodo: seleziona quel nodo (`forest-04`).
- Tab: l’automazione del browser interno non ha spostato il focus; l’ordine nativo è Indietro → 1-1 … 1-10 → azioni.
- **Rivedi ricordo** su 1-1: intermezzo `forest-memory-01` (“Il sussurro delle radici”), poi ritorno in mappa.
- **Rigioca** su 1-1: `forest-01` in `playing`, HUD e portale visibili, RAF mappa = 0.
- Pausa → Menu principale → **Seleziona schema**: mappa di nuovo 3/10.
- **Indietro**: menu.
- **Gioca** su fixture 0/10: avvia `forest-01`; salvataggio invariato.

### Animazioni
Con moto attivo (flag runtime, settings non salvati): RAF unico già esistente, clock avanzato, due screenshot a distanza mostrano comete/scintille in posizioni diverse sul nastro dorato e idle Ember cambiato. Osservati più di 10 s di moto. Nessun nuovo timer.

### Riduci movimento e lampi
Settings `reducedMotion: true` (media di sistema `prefers-reduced-motion` era `false`): classe `wm-reduced-motion`, RAF = 0, clock fermo, hash canvas identico dopo 3 s (`1418471`). Percorso statico, cascate/foglie/comete ferme, Ember sul primo frame idle. A mappa chiusa: `running=false`, RAF = 0.

### Risoluzioni misurate

| Viewport | Fit ridotto | Hit min | Pannello vs nodi | Titolo vs nodi |
|---|---|---|---|---|
| 1280×720 | no | 77 | nessuno overlap | nessuno |
| 960×540 | sì | 45 | nessuno overlap | nessuno |
| 720×405 | sì | 44 | nessuno overlap | nessuno |
| 480×270 | sì | 44 | nessuno overlap | titolo libero; tutti i nodi raggiungibili da tastiera |

A 960×540 / 720×405 / 480×270 il fit ridotto evita che il pannello copra i medaglioni bassi; restano bande laterali sul fondale. Hit sempre ≥ 44 px. Azioni Gioca/Rigioca/Rivedi ricordo/Indietro restano visibili. Pannello 9 slice + gemme leggibile anche a 480×270.

Il riquadro browser interno non sempre cattura l’intero viewport emulato 1280×720 / 960×540; le misure DOM/canvas sono quelle della tabella. Screenshot interi disponibili sul viewport nativo della sessione e sui pannelli 720/480.

### Prestazioni
Un solo `requestAnimationFrame` della mappa. Reduced motion disegna un frame e si ferma. Chiusura mappa e ingresso in schema cancellano il RAF. Particelle ambientali ridotte a 20. Nessun errore né 404 sui file della fase.

---

## 5. Progressione e limiti

Invariati: 10 nodi e coordinate V2, 3 schemi registrati, 1-4…1-10 planned/non avviabili sul salvataggio reale, ricordi 01/02/03, portale 22.1. Il 10/10 è stato solo simulato in overlay.

Limiti residui:
- a viewport basse il contain-fit sopra il pannello riduce la mappa e lascia bande laterali;
- a 480×270 i semi possono avvicinarsi al hit di 1-3, senza bloccare click o tastiera;
- Tab non è stato verificabile con l’invio tasti del browser interno; click, frecce, focus e ordine DOM sì.

Fase 22.2 completata dopo verifica reale. In attesa di conferma prima della fase 23.
