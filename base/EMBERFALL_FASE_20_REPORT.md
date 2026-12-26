# EMBERFALL — Report fase 20
## Mappa interattiva della Foresta dei Sussurri

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 20 integrata e collaudata. La mappa illustrata è giocabile come schermata di navigazione. Solo `forest-01` è registrato e avviabile. `forest-02`…`forest-07` restano nodi pianificati, non disponibili. Nessun boss, nessuno schema nuovo.

**Test automatici prima dell’integrazione:** `node tests/run.js` → 16 suite, 105 test, tutti OK.  
**Test automatici dopo l’integrazione:** `node tests/run.js` → 17 suite, 113 test, tutti OK.

---

## 1. File già presenti (nessuna estrazione ZIP)

L’autore aveva già copiato documenti e asset. Non è stata eseguita estrazione, copia o spostamento. Verifica:

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_20_MAPPA_E_PROMPT.md` | presente |
| `assets/worlds/forest/map/forest-map.png` | 1672×941 |
| `assets/worlds/forest/map/forest-map-nodes.png` | 1536×1024, RGBA |
| `assets/worlds/forest/map/map.json` | schemaVersion 1, 7 nodi, 6 route |

L’anteprima HTML del pacchetto non è stata importata nel runtime. Ember resta lo sprite shared `ember-scintilla.png`. Il catalogo continua a registrare soltanto `forest-01`; `forest01.next` resta `null`.

---

## 2. Codice

### Modello dati
- `js/worlds/WorldMapModel.js`: validazione manifesto, contain-fit 1672:941, stati `planned` / `locked` / `available` / `completed`, autorizzazione di lancio, illuminazione delle tratte.
- Un ID non registrato vince su qualsiasi flag campagna: non diventa disponibile e non si avvia.
- I santuari in scheda arrivano dal livello registrato, non dal piano. Per i nodi futuri non si mostrano conteggi finti.

### Schermata
- `js/render/WorldMap.js` + `css/world-map.css` + host `#world-map`.
- Fondale originale, medaglie dall’atlas con rect/pivot del manifesto, etichette DOM `1-1`…`1-7`.
- Ember Scintilla idle 0–3 a 6 fps, ancorato al nodo raggiungibile. L’ispezione di un nodo futuro non sposta Ember e non altera `selectedSchemeId`.
- Overlay di attenuazione sulle aree non raggiunte, bagliore ambra sui nodi completati, sentieri tratteggiati neutri. Una tratta si illumina solo se la destinazione è registrata e accessibile: dopo la vittoria di forest-01 il sentiero verso 1-2 resta spento.
- Particelle leggere con tetto 36, delta time stabile, RAF sospeso a schermata nascosta o `document.hidden`.
- `settings.reducedMotion` e `prefers-reduced-motion`: niente pulse/percorso animato, Ember sul primo frame idle, particelle ferme.

### Integrazione
- `js/core/AssetPaths.js`: `map` sul pack mondo, caricamento su richiesta.
- `js/worlds/LevelManager.js`: `canStart`, `next()` restituisce `null` se lo schema successivo non è registrato, senza throw.
- `js/core/Game.js`: stato `map` fuori dal gameplay; `startScheme` / `advanceToNextScheme` rifiutano schemi pianificati o bloccati anche fuori dal pulsante.
- Menu: **Gioca** e **Seleziona schema** aprono la mappa; se gli asset mancano, Gioca avvia il primo schema reale e Seleziona schema torna all’elenco.
- Vittoria: schermata completamento con **Mappa foresta**, **Rigioca**, **Rivedi ricordo**, **Menu principale**. Nessun «Prossimo schema».
- Replay ricordo dalla mappa torna alla mappa. Skip/fine naturale restano quelli della fase 19 quando il ricordo parte dalla vittoria.
- Campagna `emberfall.campaign` v1 invariata. Reset esplicito in Opzioni con conferma; non eseguito sulla campagna reale durante i test. Impostazioni preservate.

### File aggiunti
- `js/worlds/WorldMapModel.js`
- `js/render/WorldMap.js`
- `css/world-map.css`
- `tests/map.test.js`
- `base/EMBERFALL_FASE_20_REPORT.md`

### File modificati
- `js/core/Game.js`, `js/core/AssetPaths.js`, `js/worlds/LevelManager.js`, `js/worlds/catalog.js`, `js/worlds/forest/world.js`
- `js/systems/Campaign.js`, `js/render/Menu.js`, `js/main.js`, `index.html`, `css/game.css`
- `assets/shared/menu/menu.js`
- `tests/run.js`, `tests/menu.test.js`, `README.md`

Catalogo, `forest-01`, fisica, energia, prologo e ricordo pilota non sono stati riscritti.

---

## 3. Test automatici aggiunti (suite `map`, 8 test)

- Asset mappa presenti, dimensioni originali, catalogo invariato, path relativi senza traversal.
- Manifesto: 7 ID unici ordinati, 6 route con endpoint allineati, coordinate 0..1, rect/pivot validi.
- Contain-fit e trasformazione coordinate sul rettangolo immagine.
- Fixture pure: nuovo viaggio → solo 01; 01 completo prima della registrazione di 02 → 02 ancora planned; con 02 registrato → locked senza 01, available con 01; 03 solo se registrato; boss dopo 06; flag campagna su ID non registrato ignorato.
- Progresso runtime: titolo e 3 santuari da forest-01; nodi futuri senza santuari finti; ricordo rivedibile solo se registrato e sbloccato.
- `LevelManager` rifiuta forest-02; `next` verso schema assente non lancia; Game protegge l’avvio.
- Campagna v1, persistenza, reset dati senza toccare settings, storage corrotto/futuro/assente.
- Renderer: sprite Ember shared, reduced motion, niente anteprima HTML.

Le fixture con forest-02…07 registrati restano nei test e non entrano nel catalogo reale.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache.

La campagna reale era già `forest-01` completato, ricordo visto, `introSeen: true`, `reducedMotion: true`. Non è stata azzerata.

| Prova | Esito |
|---|---|
| Gioca dal menu | OK: apre la mappa, 7 nodi, conteggio `1 / 7 completati` |
| Seleziona schema | OK: apre la mappa |
| Nodo 1-1 | OK: medaglia completed, titolo runtime «Il risveglio della foresta», 3 santuari, Rigioca, Rivedi ricordo |
| Nodi 1-2…1-7 | OK: ispezionabili, «Non ancora disponibile», Gioca disabilitato, nessun ricordo futuro |
| Hit area | OK: 54×54 px, centri sulle piazzole, nessuna sovrapposizione col pannello dopo il restringimento della scheda |
| Tastiera | OK: frecce lungo l’ordine narrativo, Invio/Spazio ispezionano, ESC torna al menu |
| Doppio click su 1-2 | OK: resta in mappa |
| `startScheme('forest-02'|'forest-07')` e `advanceToNextScheme` | OK: rifiutati, stato resta `map` |
| Ember | OK: Scintilla sopra il nodo 1-1; ispezionare 1-3 non cambia `selectedSchemeId` né la posizione di Ember |
| Reduced motion | OK: clock fermo, frame statico. Con moto riattivato in memoria il RAF avanza; settings utente ripristinati/invariati |
| Rivedi ricordo dalla mappa | OK: intermezzo fase 19; Salta ricordo torna alla mappa, non alla vittoria |
| Rigioca da mappa | OK: forest-01, niente prologo forzato, HUD visibile, audio foresta |
| Vittoria reale 3/3 + portale | OK: Schema completato, Mappa foresta / Rigioca / Rivedi ricordo / Menu principale, nessun Prossimo schema |
| Mappa dopo vittoria | OK: 1-1 completato, 1-2 ancora non disponibile, sentiero non illuminato |
| Refresh | OK: campagna e settings conservati; mappa `1 / 7`; catalogo solo forest-01 |
| Audio mappa | OK: scena menu, gameplay spento, volumi 62% / 74% invariati |
| Asset | OK: map.json, fondale, atlas, Ember, CSS/JS mappa HTTP 200; nessun 404 |
| Opzioni | OK: «Azzera progressi» presente con conferma; non eseguito |

Durante la mappa: HUD nascosto, input di combattimento spento, fisica non aggiornata.

---

## 5. Conferme richieste

- Solo `forest-01` è giocabile. `forest-02`…`forest-07` non sono registrati.
- Nessun boss, arena o schema nuovo.
- La vittoria di forest-01 non sblocca 1-2.
- Fallback menu previsto se il manifesto o le immagini mappa non sono validi.
- Fase 21 non iniziata.

---

## 6. Limiti e azioni residue

- I nodi 1-2…1-7 resteranno «Non ancora disponibile» finché i rispettivi schemi non saranno registrati nelle fasi successive.
- Lo sblocco di forest-02 avverrà alla registrazione dello schema, riusando campagna e manifesto, senza ridisegnare la mappa.
- Su viewport bassi la dialog di vittoria può scorrere: i pulsanti restano raggiungibili.
- Il reset campagna è disponibile in Opzioni con conferma; non è stato collaudato sulla campagna reale.
- Nessuna nuova musica: la mappa riusa il tema menu.

**Fase 20 in attesa di conferma prima della fase 21.**
