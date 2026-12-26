# EMBERFALL — Report fase 20 V2
## Revisione mappa a 10 nodi e struttura 4 mondi × 10 schemi

Versione 2.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 20 V2 integrata e collaudata. La mappa attiva è quella a dieci nodi (`map-v2.json` + `forest-map-v2.png`). Solo `forest-01` è registrato e avviabile. `forest-02`…`forest-10` restano nodi pianificati, non disponibili. Il boss è previsto soltanto su 1-10. Nessuno schema nuovo, nessun ricordo runtime oltre `forest-memory-01`. Fase 21 non iniziata.

**Test automatici prima dell’integrazione:** `node tests/run.js` → 17 suite, 113 test, tutti OK.  
**Test automatici dopo l’integrazione:** `node tests/run.js` → 17 suite, 113 test, tutti OK.

---

## 1. File già presenti (nessuna estrazione ZIP)

L’autore aveva già copiato documenti e asset V2. Non è stata eseguita estrazione, copia o spostamento. I file V1 restano in cartella e non sono più il flusso attivo.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_20_V2_4_MONDI_MAPPA_E_PROMPT.md` | presente |
| `base/forest-storyboard-06-08.png` | 1086×1448, solo reference |
| `assets/worlds/forest/map/forest-map-v2.png` | 1672×941 |
| `assets/worlds/forest/map/map-v2.json` | schemaVersion 1, contentVersion 2, 10 nodi, 9 route |
| `assets/worlds/forest/map/forest-map-nodes.png` | 1536×1024, RGBA, riusato |
| `assets/worlds/forest/map/forest-map.png` | V1 conservata, non attiva |
| `assets/worlds/forest/map/map.json` | V1 conservata, non attiva |

Il catalogo continua a registrare soltanto `forest-01`; `forest01.next` resta `null`. Non esistono `forest-02.json`…`forest-10`, né manifest runtime per i ricordi 02–09. I mondi 2–4 non hanno catalogo, mappa o asset.

---

## 2. Codice

### Path e contratto mappa
- `js/core/AssetPaths.js`: manifesto attivo `map-v2.json`; contratto `worldMapContract` con `expectedNodeCount` 10 e path relativi senza traversal.
- `js/worlds/forest/world.js`: metadati mappa del pack (`map-v2.json`, 10 nodi, mondo 1).
- Se V2 manca o non è valida, il fallback resta il menu a elenco reale. Nessun ritorno automatico alla mappa a sette nodi.

### Modello dati
- `js/worlds/WorldMapModel.js`: politica 10 nodi / 9 route, data-driven dal contratto. Validazione di ordine ID, numeri `1-1`…`1-10`, un solo boss in posizione finale, prerequisito precedente, assenza di cicli, route coerenti.
- Un ID non registrato vince su qualsiasi flag campagna: non diventa disponibile e non si avvia.
- `forest-07` è la Radura Perduta, non un boss. Il frame boss è solo su `forest-10`.

### Schermata
- `js/render/WorldMap.js`: conteggio dinamico dal model (`1 / 10 completati` sulla campagna reale). Probe sul manifesto V2. Atlas V1, Ember Scintilla idle 0–3, reduced motion, particelle e contain-fit invariati.
- Medaglia `nodeVisualSize` 58; hit area 58×58 a 960×540 e 49×49 sul viewport di collaudo (~810×456), entrambe ≥ 44 px.
- Etichette `1-1`…`1-10` in DOM. Pannello inferiore non copre i nodi 1-1, 1-5, 1-9 né le label. Titolo, progresso e marker 1-10 restano leggibili.

### Progressione
- `js/worlds/LevelManager.js`: `canStart` richiede registrazione e completamento di tutti gli schemi canonici precedenti (`01`…`N-1`), indipendentemente dal renderer. Uno schema isolato o con catena incompleta non parte nemmeno dal fallback menu.
- `js/core/Game.js`: apertura mappa, fallback, vittoria, replay ricordo e `startScheme` / `advanceToNextScheme` restano protetti. La sola vittoria di forest-01 non rende disponibile 1-10 e non sblocca ricordi futuri.

### Storia e documenti
- `InterludeRegistry` resta solo `forest-memory-01`. `memoryAfter` nel manifesto V2 è relazione di progetto.
- Revisione narrativa aggiunta in `assets/shared/story/LORE_EMBERFALL.md` e in `README.md`. GDD, master design 18, report 19 e report 20 V1 restano storico.

### File modificati
- `js/core/AssetPaths.js`, `js/worlds/WorldMapModel.js`, `js/render/WorldMap.js`, `js/worlds/LevelManager.js`
- `js/worlds/forest/world.js`, `js/worlds/catalog.js`, `js/core/Game.js`, `js/render/Menu.js`, `js/main.js`
- `index.html`, `css/world-map.css`, `tests/map.test.js`, `README.md`, `assets/shared/story/LORE_EMBERFALL.md`

### File aggiunti
- `base/EMBERFALL_FASE_20_V2_REPORT.md`

Fisica, Ember, santuari, forest-01, prologo e ricordo 01 non sono stati riscritti. Campagna `emberfall.campaign` schemaVersion 1 invariata; nessun reset.

---

## 3. Test automatici (suite `map`, 8 test aggiornati)

- Asset V2 presenti, V1 archiviata, catalogo invariato, path attivo `map-v2.json`, niente traversal.
- Manifesto V2: 10 ID, 9 route, coordinate di progetto, pivot atlas, boss solo 1-10, 1-7 non boss. Manifesto incompleto, V1, coordinate fuori range, boss anticipato e ciclo rifiutati.
- Contain-fit e allineamento nodi, incluso 1-10.
- Fixture: nuovo viaggio → solo 01; 01 completo → 02 e 10 ancora planned; 02 registrato locked/available; catena fino a 09; boss 10 solo se registrato e 01–09 completati; 10 isolato e salto 01→03 rifiutati; flag campagna su ID non registrato ignorato.
- Progresso runtime: 10 nodi, titolo e 3 santuari da forest-01, 1/10 dopo vittoria, 1-10 non disponibile, ricordi futuri non rivedibili.
- `LevelManager` reale e fixture sequenziali; fallback menu un solo schema; Game protetto.
- Campagna v1, persistenza, reset dati di test senza toccare settings, storage corrotto/futuro/assente.
- Renderer: contratto mondo, conteggio dinamico, Ember shared, reduced motion, registro ricordi invariato.

Le fixture con forest-02…10 registrati restano nei test e non entrano nel catalogo reale.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache.

La campagna reale era già `forest-01` completato, ricordo visto, `introSeen: true`, `reducedMotion: true`, volumi 62% / 74%. Non è stata azzerata.

| Prova | Esito |
|---|---|
| Gioca dal menu | OK: apre la mappa V2, 10 nodi, conteggio `1 / 10 completati` |
| Seleziona schema | OK: apre la stessa mappa a 10 nodi |
| Fondale e atlas | OK: `forest-map-v2.png`, medaglie dall’atlas V1, fondale non deformato |
| Nodo 1-1 | OK: medaglia completed, titolo runtime «Il risveglio della foresta», 3 santuari, Rigioca, Rivedi ricordo |
| Nodi 1-2…1-10 | OK: ispezionabili, «Non ancora disponibile», Gioca disabilitato, nessun ricordo futuro |
| Nodo 1-7 | OK: «La Radura Perduta», non boss |
| Nodo 1-10 | OK: «Il Guardiano della Foresta», medaglia boss, non disponibile |
| Hit area | OK: 58×58 a 960×540; 49×49 sul viewport del pannello; nessuna sovrapposizione col pannello per 1-1 / 1-5 / 1-9 |
| Allineamento | OK: medaglie sulle piazzole; label 1-10 leggibile; alcuni tratti restano dietro le fronde come da composizione |
| Tastiera | OK: frecce da 1-1 a 1-10, ESC torna al menu |
| Doppio click su 1-2 | OK: resta in mappa |
| `startScheme('forest-02'|'forest-07'|'forest-10')` e `advanceToNextScheme` | OK: rifiutati, stato resta `map` |
| Ember | OK: Scintilla su 1-1; ispezionare 1-10 non cambia `selectedSchemeId` né la posizione di Ember |
| Reduced motion | OK: settings utente `reducedMotion: true`; clock mappa fermo |
| Rivedi ricordo dalla mappa | OK: intermezzo fase 19; Salta ricordo torna alla mappa |
| Rigioca da mappa | OK: forest-01, energia 50, HUD visibile, niente prologo forzato |
| Pausa | OK: P / blur porta in pausa; Riprendi disponibile |
| Vittoria reale 3/3 + portale | OK: Schema completato, Mappa foresta / Rigioca / Rivedi ricordo / Menu principale, nessun Prossimo schema |
| Mappa dopo vittoria | OK: 1-1 completato, 1-2…1-10 ancora non disponibili, sentiero verso 1-2 spento, 1-10 non sbloccato |
| Refresh | OK: campagna e settings conservati; catalogo solo forest-01 |
| Asset | OK: map-v2.json, fondale V2, atlas, V1 archiviata, Ember, CSS/JS mappa HTTP 200 |
| Opzioni | OK: volumi e reduced motion invariati; «Azzera progressi» presente; non eseguito |

Durante la mappa: HUD nascosto, input di combattimento spento. Il ricordo 01 era già visto, quindi dopo la seconda vittoria non è ripartito in automatico; Rivedi ricordo resta disponibile.

---

## 5. Conferme richieste

- Solo `forest-01` è giocabile. `forest-02`…`forest-10` non sono registrati.
- 1-10 non è disponibile dopo la sola vittoria di 1-1.
- Boss esclusivamente su 1-10; 1-7 è schema normale.
- Progressi, ricordo 01, `selectedSchemeId`, `introSeen` e settings conservati.
- Fallback menu previsto se gli asset V2 non sono validi; la mappa a sette nodi non è il default.
- Fase 21 non iniziata.

---

## 6. Limiti e azioni residue

- I nodi 1-2…1-10 resteranno «Non ancora disponibile» finché i rispettivi schemi non saranno registrati nelle fasi successive.
- Santuari e difficoltà dei nodi futuri restano baseline di design; in scheda non compaiono conteggi finti.
- Alcuni tratti di sentiero passano dietro le fronde, come previsto dal fondale V2.
- I ricordi 02–09 e l’epilogo non hanno fondali runtime.
- Mondi 2–4: nomi, pack e mappe da approvare dopo il Mondo 1.
- Il reset campagna è disponibile in Opzioni con conferma; non è stato collaudato sulla campagna reale.
- Il boss 1-10 non è stato progettato né reso accessibile.

**Fase 20 V2 in attesa di conferma prima della fase 21.**
