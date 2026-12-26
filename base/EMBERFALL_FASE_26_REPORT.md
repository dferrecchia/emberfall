# EMBERFALL — Report fase 26
## Mondo 1, schema 1-7: La Radura Perduta

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 26 integrata e collaudata. Sono giocabili `forest-01` … `forest-07`. `forest-08`…`forest-10` restano nodi pianificati. Il boss resta previsto soltanto su 1-10. Ricordi runtime: `forest-memory-01` … `forest-memory-07`. Fase 27 non iniziata.

**Test automatici dopo l’integrazione:** `node tests/run.js` → 24 suite, 186 test, tutti OK.  
**Validatore:** `node tools/validate-forest-07.mjs` → **78 checks passed**; 64 traversate bidirezionali a 60 Hz (63 salti, 1 step-off); margine orizzontale nominale minimo 58.0 px.

---

## 1. File già presenti (estrazione manuale dell’autore)

L’autore aveva già estratto lo ZIP nella root `D:\work\emberfall`. Non è stata eseguita una seconda estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_26_LAYOUT_E_PROMPT.md` | letto per intero |
| `base/forest-07-mockup.png` | solo reference, non importato come fondale né come texture runtime |
| `assets/worlds/forest/levels/forest-07.json` | layout 6300×960, invariato |
| `assets/worlds/forest/story/forest-07-story.json` | cue non bloccanti |
| `assets/worlds/forest/story/interludes/forest-memory-07/manifest.json` | schemaVersion 1, 17 s |
| `assets/worlds/forest/story/interludes/forest-memory-07/remembering-glade.png` | fondale intermezzo 1672×941 |
| `js/levels/forest07.js` | modulo fornito, `difficulty: 3`, `exploration` solo reference, `next: null` |
| `tools/validate-forest-07.mjs` | eseguito, non ha modificato dati |

Il JSON di layout, il mockup, PNG mappa V2, fisica, sprite, portale 22.1, mappa viva 22.2, pozze 23, tempio 24 e combatStaging 25 non sono stati riscritti.

### HTTP su `http://emberfall.local`

Controlli ripetuti senza cambiare URL, senza localhost e senza riavviare Laragon/Apache.

| Risorsa | HTTP |
|---|---|
| `http://emberfall.local/` | 200 |
| `forest-07.json` | 200 |
| `forest-08.json` | 404 (atteso, schema non registrato) |
| `forest-memory-07/manifest.json` e `remembering-glade.png` | 200 |
| `forest-07-story.json` | 200 |
| moduli `forest07.js`, `main.js?v=f26` | 200 |

Le suite `forest03`, `forest04`, `forest05` e `forest07` hanno eseguito `fetch` su `http://emberfall.local` e sono passate.

---

## 2. Codice

### Schema runtime
- `js/levels/compileForestLevel.js`: riusato, non riscritto.
- `js/levels/forest07.js`: importa `forest-07.json` e `compileForestLevel`, esporta `difficulty: 3`, `exploration: layout.exploration`, `next: null`. Query `?v=f26`.
- `js/levels/forest06.js`: `next = { worldId:'forest', schemeId:'forest-07' }`. `difficulty: 3` e `combatStaging` conservati.
- `js/levels/forest01.js` … `forest05.js`: invariati.

Geometria compilata osservata in partita: 5 solidi, 25 one-way, 4 santuari (S1/S4 a terra, S2/S3 in quota), 54 pickup, 7 terrestri + 4 volanti, 44 piante, portale 6140/700. Nessun boss. Nessuna pozza e nessun arco di tempio su 1-7.

### Campagna e mappa
- `js/worlds/forest/world.js`: `schemes` = `forest-01` … `forest-07`.
- `js/worlds/catalog.js`: registra i sette moduli veri.
- `js/systems/InterludeRegistry.js`: aggiunge `forest-memory-07` (`afterScheme: forest-07`, `plannedNextScheme: forest-08`). Nessun ricordo 08+.
- Cache bust `?v=f26` su `index.html` → `main.js` → `Game.js` / catalogo → mondo, `forest06`, `forest07`, registry. CSS 22.1/22.2 e query portale/pozze/tempio conservati.
- Campagna `emberfall.campaign` schemaVersion 1 invariata; salvataggio reale non azzerato.

### File aggiunti
- `tests/forest07.test.js`, `base/EMBERFALL_FASE_26_REPORT.md`

### File modificati
- `js/levels/forest06.js`, `js/worlds/catalog.js`, `js/worlds/forest/world.js`, `js/systems/InterludeRegistry.js`, `js/core/Game.js`, `js/main.js`, `index.html`
- `tests/map.test.js`, `tests/interlude.test.js`, `tests/menu.test.js`, `tests/forest02.test.js`, `tests/forest03.test.js`, `tests/forest04.test.js`, `tests/forest05.test.js`, `tests/forest06.test.js`, `tests/run.js`, `tools/validate-forest-06.mjs` (assert del modulo installato: `forest06.next.schemeId === 'forest-07'`), `README.md`, `assets/shared/story/LORE_EMBERFALL.md`

Gli assert di registro incompleto, prerequisiti falsi, campagna non valida e livelli futuri non registrati sono rimasti. Sono state aggiornate solo le affermazioni obsolete su catalogo reale, numero schemi/memorie, 1-7, `forest06.next`, HTTP 07 presente e 08 assente. Le fixture mappa dei validatori 04, 05 e 06 continuano a registrare solo 4, 5 o 6 schemi, quindi lì 1-6 / 1-7 restano planned.

CONFIG, fisica, input, collisioni, costi, energia, AI, animatori, hitbox, combattimento, drop, AssetManager, renderer, parallax, mappa V2, UI, audio e salvataggi non sono stati alterati.

---

## 3. Controlli statici e test

- Runtime forest-07 allineato al JSON: spawn piedi 120/700; mondo 6300×960; 4 santuari; HUD 0/4; energia iniziale 50; difficoltà 3.
- Checkpoint: S1 x840, S2 x1920/y510, S3 x3245/y500, S4 x4960. Respawn osservati: S1 826,664; S2 1906,474 / x1920 piedi 510; S3 3231,464 / x3245 piedi 500; S4 4946,664 / x4960 piedi 700.
- Quattro depositi facoltativi da 75: cache01 a03, cache02 b09, cache03 c08, cache04 d03. `exploration` non influenza vittoria o salvataggio.
- Bypass: santuari e uscita raggiungibili senza attacchi e senza raccogliere gli 8 pickup delle cache.
- Fixture isolate: 07 locked senza 06; 08 assente anche con 01–07 completati; `forest07.next` null; registry incompleto e prerequisiti falsi restano coperti.
- Memory-07 si sblocca solo dopo vittoria 1-7; `plannedNextScheme` forest-08 non avvia un livello futuro.
- Portale 22.1: geometria fisica, contatto a terra, assorbimento. Mappa viva 22.2 invariata. Pozze solo su forest-04. Tempio e puzzle solo su forest-05. CombatStaging solo su forest-06.

Conteggio suite dopo integrazione: energy 10, combat 7, progression 5, sanctuary 4, tileset 9, worlds 5, vegetation 12, parallax 4, vfx 4, hud 6, interactives 9, checkpoint-portal 11, menu 4, audio 4, story 6, interlude 9, map 8, forest02 7, forest03 10, forest04 13, forest05 13, forest06 11, forest07 11, input 4.

Validatori rieseguiti: `validate-forest-06.mjs` 78; `validate-forest-05.mjs` 89; `validate-forest-04.mjs` 83; `validate-portal-entry-motion.mjs` 41 (schemi 01–03, come in origine); `validate-world-map-life.mjs` 57. Il calcolo geometrico non sostituisce il playtest.

Nessun `setInterval` nei moduli JS: gli sprite restano sugli animator esistenti.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local/?v=f26`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache. Salvataggio reale non azzerato. Ember non è stato teletrasportato al portale.

Campagna reale all’avvio del collaudo 1-7: `forest-01`…`forest-06` completati, memory-01…06 viste, `reducedMotion: true`. A fine collaudo la campagna è 7/10, memory-07 sbloccata e vista, stesse impostazioni.

| Prova | Dove | Esito |
|---|---|---|
| Mappa dopo 6/10 | browser | OK: 1-7 disponibile, 4 santuari, Difficoltà 3, 1-8…1-10 non avviabili |
| Avvio 1-7 da mappa | browser | OK: energia 50, HUD 0/4, pack foresta, 11 nemici con animator, 44 piante, 54 pickup, portale locked, nessuna pozza né tempio |
| Idle / corsa / salto / caduta | browser | OK: animazioni originali campionate; vegetazione e parallax della stessa foresta; `reducedMotion` utente già attivo |
| S1 e cache01 | browser | OK: salita a01→a03, raccolta l08/l09, energia 170, HUD Brace 70/100, ritorno a terra, S1 acceso. Nessun bonus oltre i pickup. Replay successivo senza cache01 |
| S2 da sinistra | browser | OK: g02→b01→b02→b03→b04, S2 acceso, checkpoint in quota. Dopo caduta/morte respawn x1920 piedi 510, energia 50 |
| S2 da destra | browser | OK: b06→b05→b04 e ritorno b04→b05→b06→g02, in entrambe le direzioni |
| b04→b03 step-off | browser | OK: discesa dal bordo verso sinistra, senza salto alto su b07 |
| cache02 | browser | OK: b07→b08→b09, piedi 325, camera y=0, l23/l24 raccolti, ritorno a b04 senza softlock |
| S3 da sinistra e da destra | browser | OK: salita sinistra c01→c04; discesa/salita destra con walk-off su c05/c06. Respawn S3 x3245 piedi 500 |
| cache03 | browser | OK: c07→c08, raccolta e ritorno a c04 |
| S4, cache04, corona | browser | OK: tratto a terra e anello d01…d05; cache04 raccolta; S4 acceso 4/4, portale aperto; respawn S4 x4960 piedi 700, portale ancora aperto |
| Ritorno g03→g02 | browser | OK: da g03 x2564 piedi 700 salto sinistro, atterraggio g02 x2364.8 piedi 700. Screenshot `f26-return-g03-g02.png` |
| Quattro varchi | browser | OK: attraversamenti avanti e almeno un ritorno reale g04→g03 e g03→g02 |
| Portale locked / ingresso 22.1 | browser | OK: chiuso a 3/4; con 4/4 attraversamento reale, stato `entering`, posa di assorbimento, nessuna vittoria doppia |
| Memory-07 | browser | OK: autoplay dopo prima vittoria, «La foresta non aveva dimenticato tutte le sue luci.» poi «Le piccole scintille gli mostrarono la via verso l’albero più antico.», skip; replay da vittoria e da mappa; ricordi 01–06 conservati. Reduced motion già attivo |
| Vittoria 1-7 | browser | OK: nessun Prossimo schema; mappa 7/10; 1-8 Gioca disabilitato |
| Replay 1-7 | browser | OK: 50, HUD 0/4, 54 pickup, portale locked |
| Percorso senza attacchi e senza cache | browser | OK: run completa senza X/C; gli 8 pickup l08/l09/l23/l24/l37/l38/l47/l48 restano vivi a fine portale. S2 da sinistra, S3 da sinistra e discesa destra, S4 a terra. Energia non è rimasta a 0 perché i pickup standard restano raccoglibili |
| Energia zero | browser, fixture non persistente | OK: X e C rifiutati, energia resta 0, campagna invariata. Con energia 0 salto g01→g02 e salita b01→b02. Una raccolta successiva ha restituito luce, come previsto |
| Replay 1-4 | browser | OK: 2 pozze runtime, `pool01` visibile, nessun tempio, difficoltà 2, `next` forest-05 |
| Replay 1-5 | browser | OK: arco e sigillo visibili, 3 puzzle, 0 pozze, `next` forest-06, difficoltà 3 |
| Replay 1-6 | browser | OK: 17 nemici, 33 piante, 48 pickup, `combatStaging` presente, 0 pozze, nessun tempio, `next` forest-07 |
| Mappa animata / salvataggi | browser | OK: 7/10, percorso 1-6→1-7 acceso, campagna 01–07 e memory-01–07 persistenti |
| Rete | browser | OK: nessuna risorsa caricata con status ≥400; `forest-08` non richiesto |

Le run di collaudo hanno richiesto più tentativi su alcuni varchi e rami (atterraggi su c06, cadute nei varchi, un salto alto da b03 a b07). Recupero da checkpoint o riavvio schema; layout JSON non modificato. Salti e bypass sono risultati giocabili in browser. Nessuna variazione di salto, velocità, danno o costi globali.

Screenshot di collaudo: ritorno g03→g02, ingresso portale, memory-07, vittoria senza Prossimo schema, mappa 7/10, replay 07 spawn, S2/S3/S4 senza cache, salita in quota dopo fixture a energia zero, replay 04 pozza, replay 05 spawn, replay 06 spawn.

---

## 5. Conferme richieste

- forest-01…forest-07 registrati e collegati alla mappa/progressione.
- 1-7 locked su profilo nuovo (test fixture); sulla campagna reale, già vincitrice di 1-1…1-6, 1-7 era disponibile subito.
- 1-8…1-10 planned, non avviabili. Nessun forest-08 fittizio. `forest07.next` resta `null`.
- Memory-07 solo dopo vittoria 1-7 e portale. Memory-01…06 invariate.
- Quattro santuari raggiungibili anche senza attacchi; i due in quota da entrambi i lati.
- Quattro depositi facoltativi; completamento possibile senza raccoglierli.
- Portale 22.1, mappa viva 22.2, pozze 23, tempio 24 e combatStaging 25 conservati.
- JSON fornito non modificato. Nessun cambio globale di fisica, costi o sprite.
- Nessun boss, nessun bioma nuovo, nessuna fase 27.

---

## 6. Limiti e prove residue

- Il validatore 22.1 continua a elencare solo forest-01…03, come nel collaudo precedente; l’ingresso fisico 1-7 è stato verificato in browser.
- I validatori 04, 05 e 06, nelle fixture mappa con registro incompleto, continuano a vedere 1-6 / 1-7 come planned; i moduli installati asseriscono `next` forest-06 e forest-07.
- Il percorso senza attacchi non ha tenuto l’energia a zero: i pickup restano raccoglibili. L’azzeramento runtime è stato usato solo come fixture non persistente.
- Sulla run senza cache, un walk-off troppo lungo da c06 è caduto nel varco g03→g04; respawn S3 e discesa corretta su g03. Non è un passaggio inevitabilmente letale.
- Il ritorno g04→g03 a volte atterra su c06; da lì si scende a g03. Il ritorno richiesto g03→g02 è stato eseguito a terra.
- Audio verificato come sessione forest attiva; non è stato riascoltato ogni singolo cue in isolamento.
- Reduced motion utente già attivo; marker e mondo seguono la politica reale di quella modalità.
- Tempi di prima partita restano obiettivo di design, non misura umana.
- Nuova campagna e fallback asset sono coperti dalle fixture automatiche, non da un reset del salvataggio reale.
- Listener console non installato dall’inizio sessione: dichiarata l’assenza di 404 sulle risorse caricate, non un dump completo della console.
- `js/levels/forest06.js` continua a importare il JSON con `?v=f25`; il catalogo carica il modulo con `?v=f26`.
- forest-08 e il boss non sono stati avviati.

**Fase 26 in attesa di conferma prima della fase 27.**
