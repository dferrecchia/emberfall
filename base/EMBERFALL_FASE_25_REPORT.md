# EMBERFALL — Report fase 25
## Mondo 1, schema 1-6: Il Sentiero delle Ombre

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 25 integrata e collaudata. Sono giocabili `forest-01` … `forest-06`. `forest-07`…`forest-10` restano nodi pianificati. Il boss resta previsto soltanto su 1-10. Ricordi runtime: `forest-memory-01` … `forest-memory-06`. Fase 26 non iniziata.

**Test automatici dopo l’integrazione:** `node tests/run.js` → 23 suite, 175 test, tutti OK.  
**Validatore:** `node tools/validate-forest-06.mjs` → **78 checks passed**; 60 salti bidirezionali; margine orizzontale nominale minimo 38.0 px.

---

## 1. File già presenti (nessuna estrazione ZIP)

L’autore aveva già copiato documenti e asset nella root. Non è stata eseguita estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_25_LAYOUT_E_PROMPT.md` | letto per intero |
| `base/forest-06-mockup.png` | solo reference, non importato come fondale né come ponte |
| `assets/worlds/forest/levels/forest-06.json` | layout 6000×900, invariato |
| `assets/worlds/forest/story/forest-06-story.json` | cue non bloccanti |
| `assets/worlds/forest/story/interludes/forest-memory-06/manifest.json` | schemaVersion 1, 16 s |
| `assets/worlds/forest/story/interludes/forest-memory-06/forgotten-trail.png` | fondale intermezzo 1672×941 |
| `js/levels/forest06.js` | modulo fornito, `difficulty: 3`, `next: null`, `combatStaging` solo reference |
| `tools/validate-forest-06.mjs` | eseguito, non ha modificato dati |

Il JSON di layout, il mockup, PNG mappa V2, fisica, sprite, portale 22.1, mappa viva 22.2, pozze 23 e tempio 24 non sono stati riscritti.

### HTTP su `http://emberfall.local`

Controlli ripetuti senza cambiare URL, senza localhost e senza riavviare Laragon/Apache.

| Risorsa | HTTP |
|---|---|
| `http://emberfall.local/` | 200 |
| `forest-06.json` | 200 |
| `forest-07.json` | 404 (atteso, schema non registrato) |
| `forest-memory-06/manifest.json` e `forgotten-trail.png` | 200 |
| `forest-06-story.json` | 200 |
| moduli `forest06.js?v=f25`, `Game.js?v=f25`, `catalog.js?v=f25` | 200 |

Le suite `forest03`, `forest04`, `forest05` e `forest06` hanno eseguito `fetch` su `http://emberfall.local` e sono passate.

---

## 2. Codice

### Schema runtime
- `js/levels/compileForestLevel.js`: riusato, non riscritto.
- `js/levels/forest06.js`: importa `forest-06.json` e `compileForestLevel`, esporta `difficulty: 3`, `combatStaging: layout.staging`, `next: null`. Query `?v=f25`.
- `js/levels/forest05.js`: `next = { worldId:'forest', schemeId:'forest-06' }`. `difficulty: 3`, `templeRuins`, `lightPuzzles` e hint conservati.
- `js/levels/forest01.js` … `forest04.js`: invariati.

Geometria compilata osservata in partita: 6 solidi, 20 one-way, 4 santuari a terra, 48 pickup, 11 terrestri + 6 volanti, 33 piante, portale 5850/680. Nessun boss. Nessuna pozza e nessun arco di tempio su 1-6.

### Campagna e mappa
- `js/worlds/forest/world.js`: `schemes` = `forest-01` … `forest-06`.
- `js/worlds/catalog.js`: registra i sei moduli veri.
- `js/systems/InterludeRegistry.js`: aggiunge `forest-memory-06` (`afterScheme: forest-06`, `plannedNextScheme: forest-07`). Nessun ricordo 07+.
- Cache bust `?v=f25` su `index.html` → `main.js` → `Game.js` / catalogo → mondo, `forest05`, `forest06`, registry. CSS 22.1/22.2 e query portale/pozze/tempio conservati.
- Campagna `emberfall.campaign` schemaVersion 1 invariata; salvataggio reale non azzerato.

### File aggiunti
- `tests/forest06.test.js`, `base/EMBERFALL_FASE_25_REPORT.md`

### File modificati
- `js/levels/forest05.js`, `js/worlds/catalog.js`, `js/worlds/forest/world.js`, `js/systems/InterludeRegistry.js`, `js/core/Game.js`, `js/main.js`, `index.html`
- `tests/map.test.js`, `tests/interlude.test.js`, `tests/menu.test.js`, `tests/forest02.test.js`, `tests/forest03.test.js`, `tests/forest04.test.js`, `tests/forest05.test.js`, `tests/run.js`, `tools/validate-forest-05.mjs` (assert del modulo installato: `forest05.next.schemeId === 'forest-06'`), `README.md`, `assets/shared/story/LORE_EMBERFALL.md`

Gli assert di registro incompleto, prerequisiti falsi, campagna non valida e livelli futuri non registrati sono rimasti. Sono state aggiornate solo le affermazioni obsolete su catalogo reale, numero schemi/memorie, 1-6, `forest05.next`, HTTP 06 presente e 07 assente. Le fixture mappa dei validatori 04 e 05 continuano a registrare solo 4 o 5 schemi, quindi lì 1-5 / 1-6 restano planned.

CONFIG, fisica, input, collisioni, costi, energia, AI, animatori, hitbox, combattimento, drop, AssetManager, renderer, parallax, mappa V2, UI, audio e salvataggi non sono stati alterati.

---

## 3. Controlli statici e test

- Runtime forest-06 allineato al JSON: spawn piedi 120/680; mondo 6000×900; 4 santuari; HUD 0/4; energia iniziale 50; difficoltà 3.
- Checkpoint: S1 x1100, S2 x2080, S3 x3340, S4 x5190, tutti a terra, respawn sicuri.
- Quattro situazioni di combattimento di reference: X breve, X ~1 s, C, mega a 2 s. `combatStaging` non influenza il gameplay.
- Bypass: santuari e uscita raggiungibili sul grafo statico senza attacchi.
- Fixture isolate: 06 locked su profilo nuovo e senza 05; 07 assente anche con 01–06 completati; `forest06.next` null; registry incompleto e prerequisiti falsi restano coperti.
- Memory-06 si sblocca solo dopo vittoria 1-6; `plannedNextScheme` forest-07 non avvia un livello futuro.
- Portale 22.1: geometria fisica, contatto a terra, assorbimento. Mappa viva 22.2 invariata. Pozze solo su forest-04. Tempio e puzzle solo su forest-05.

Conteggio suite dopo integrazione: energy 10, combat 7, progression 5, sanctuary 4, tileset 9, worlds 5, vegetation 12, parallax 4, vfx 4, hud 6, interactives 9, checkpoint-portal 11, menu 4, audio 4, story 6, interlude 9, map 8, forest02 7, forest03 10, forest04 13, forest05 13, forest06 11, input 4.

Validatori rieseguiti: `validate-forest-05.mjs` 89; `validate-forest-04.mjs` 83; `validate-portal-entry-motion.mjs` 41 (schemi 01–03, come in origine); `validate-world-map-life.mjs` 57. Il calcolo geometrico non sostituisce il playtest.

Nessun `setInterval` nei moduli JS: gli sprite restano sugli animator esistenti.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local/?v=f25`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache. Salvataggio reale non azzerato. Ember non è stato teletrasportato al portale.

Campagna reale all’avvio del collaudo 1-6: `forest-01`…`forest-05` completati, memory-01…05 viste, `reducedMotion: true`. A fine collaudo la campagna è 6/10, memory-06 sbloccata e vista, stesse impostazioni.

| Prova | Dove | Esito |
|---|---|---|
| Mappa dopo 5/10 | browser | OK: 1-6 disponibile, 4 santuari, Difficoltà 3, 1-7 Gioca disabilitato |
| Avvio 1-6 da mappa | browser | OK: energia 50, HUD 0/4, pack foresta, 17 nemici con animator, 33 piante, 48 pickup, portale locked |
| Idle / corsa / animazioni | browser | OK: idle e corsa campionati a frame successivi; nemici e vegetazione originali; `reducedMotion` utente già attivo |
| X breve | browser | OK sul bersaglio: a x388 e01 muore, e02 resta vivo. Costo osservato 95→83 (12), perché la pressione di 50 ms interpola oltre il tap istantaneo da 10. e02 è morto più tardi camminando, non per quel tap |
| X caricato ~1 s | browser | OK: da x1515 HUD «50% · 45 luce», e03/e04/e05 morti. Energia 213→167 (46) per hold di 1000 ms leggermente oltre 1,00 s; HUD di retrocessione Fiamma→Brace |
| C da x2351 | browser | OK: energia 287→247, e06/e07/e08 morti, e09 volante vivo |
| C direzione contraria | browser | OK: costo 40, e09 ancora vivo; e06/e07/e08 già morti restano morti |
| Mega 2 s | browser | OK: x3665.8, carica 2.00, HUD «100% · 80 luce», energia 372→292, e10–e14 morti, e15 vivo a x4653 fuori camera x3332.6 w960. HUD «Retrocessione» Nova→Fiamma |
| Onda 1,5 s vs mega | browser | OK: da x3662, carica 1.50, HUD «74% · 65 luce», energia 400→335. Morti e10/e11/e13; e12 (distanza 360.8) e e14 (511.2) vivi; e15 fuori vista vivo. Mega successiva da x3654, HUD «100% · 80 luce», energia 335→255: e12 morto a distanza 368 oltre il raggio 270; e14 vivo a x4151, sul bordo destro della viewport |
| Carica limitata se energia &lt;80 | browser, fixture non persistente | OK: energia 70, hold 2,1 s, `chargeTime` 1.68, HUD «84% · 70 luce». Rilascio: energia 0, nessun nemico in raggio dallo spawn. Campagna invariata |
| Downgrade | browser | OK parziale: dopo X caricato e dopo mega compare «Retrocessione». Nel percorso senza X/C, collisione con e05 200→188, soglia Fiamma, onda di downgrade uccide e05. ID pickup senza duplicati dopo mega+downgrade. Un tentativo successivo di downgrade da contatto è stato interrotto: i pickup hanno riportato Nova e la corsa è caduta nel varco g04→g05 |
| Energia zero | browser, fixture non persistente | OK: X, C e hold rifiutati, energia resta 0, campagna invariata. Con energia 0 una collisione può spegnere Ember: dopo il rilascio a 70 luce, una caduta nel primo varco ha mostrato «La scintilla si è spenta» |
| Percorso senza attacchi | browser | OK fino a 4/4: cinque zone attraversate senza X/C, con rami; S4 a x5190.5, 16 nemici vivi, solo e05 morto per downgrade da collisione. Energia non è rimasta a 0 perché i pickup restano raccoglibili. Sulla stessa run, dopo S4, è stata eseguita la fixture di carica a 70: il rilascio ha speso 70 e ucciso e16. Poi ultimo salto e ingresso fisico `entering` a x5819.2, vittoria 4/4. L’ingresso al portale di quella run non è quindi una chiusura senza alcun attacco |
| Checkpoint S1–S4 | browser | OK: HUD 1/4…4/4; respawn S4 x5130 y680, energia 50, portale ancora aperto |
| Portale locked / ingresso 22.1 | browser | OK: chiuso a 3/4 anche a x5084; con 4/4 attraversamento reale, stato `entering`, nessuna vittoria doppia |
| Memory-06 | browser | OK: autoplay dopo prima vittoria, «Qualcuno aveva lasciato la propria luce lungo quei sentieri.» poi «Ember seguì il ricordo fino a una radura nascosta.», skip; replay dalla mappa; ricordi 01–05 conservati. Reduced motion già attivo |
| Vittoria 1-6 | browser | OK: nessun Prossimo schema; mappa 6/10; 1-7…1-10 non avviabili |
| Replay 1-6 | browser | OK: 50, HUD 0/4, 48 pickup, portale locked |
| Replay 1-4 | browser | OK: 2 pozze runtime, `pool01` visibile a x1324, nessun tempio, difficoltà 2, `next` forest-05 |
| Replay 1-5 | browser | OK: arco e sigillo visibili, 3 puzzle, 0 pozze, `next` forest-06, difficoltà 3 |
| Mappa animata / salvataggi | browser | OK: 6/10, percorso 1-5→1-6 acceso, campagna 01–06 e memory-01–06 persistenti |
| Rete | browser | OK: nessuna risorsa caricata con status ≥400; `forest-07.json` resta 404 |

Le run di collaudo hanno richiesto più tentativi su alcuni varchi (cadute su g01→g02, g03→g04, g04→g05). Recupero da checkpoint o riavvio schema; layout JSON non modificato. Salti e bypass sono risultati giocabili in browser. Nessuna variazione di salto, velocità, danno o costi globali.

Screenshot di collaudo: menu, mappa 5/10, spawn 06, X breve, S1, X caricato, raggio C, mega onda, S4/portale, caduta in varco, memory-06, mappa 6/10, replay 06, S4 senza attacchi, vittoria senza Prossimo schema, carica limitata 70, onda 1,5 s, mega dopo 1,5 s, replay 04 spawn/pozza, replay 05 spawn.

---

## 5. Conferme richieste

- forest-01…forest-06 registrati e collegati alla mappa/progressione.
- 1-6 locked su profilo nuovo (test fixture); sulla campagna reale, già vincitrice di 1-1…1-5, 1-6 era disponibile subito.
- 1-7…1-10 planned, non avviabili. Nessun forest-07 fittizio. `forest06.next` resta `null`.
- Memory-06 solo dopo vittoria 1-6 e portale. Memory-01…05 invariate.
- Quattro santuari raggiungibili anche senza attacchi.
- Quattro situazioni di combattimento con costi originali; mega solo sui nemici inquadrati.
- Portale 22.1, mappa viva 22.2, pozze 23 e tempio 24 conservati.
- JSON fornito non modificato. Nessun cambio globale di fisica, costi o sprite.
- Nessun boss, nessun bioma nuovo, nessuna fase 26.

---

## 6. Limiti e prove residue

- Il validatore 22.1 continua a elencare solo forest-01…03, come nel collaudo precedente; l’ingresso fisico 1-6 è stato verificato in browser.
- I validatori 04 e 05, nelle fixture mappa con registro incompleto, continuano a vedere 1-5 / 1-6 come planned; i moduli installati asseriscono `next` forest-05 e forest-06.
- Il costo X breve osservato è 12 e il costo X ~1 s osservato è 46, per interpolazione del hold di test; gli HUD di carica mostravano 10/45 come da CONFIG.
- Il percorso senza attacchi non ha tenuto l’energia a zero: i pickup restano raccoglibili. L’azzeramento runtime è stato usato solo come fixture non persistente.
- Dopo S4 senza X/C, la fixture di carica limitata ha rilasciato un’onda e ucciso e16 prima dell’ingresso al portale. Non è stata rifatta una chiusura completa del portale senza alcun attacco dopo quella fixture.
- Un downgrade da contatto dopo la prova 1,5 s non è stato completato: raccolta pickup e caduta nel varco. Restano le retrocessioni osservate dopo X caricato, dopo mega, e la morte di e05 per downgrade da collisione.
- Sulla seconda mega di confronto e14 è rimasto vivo sul bordo della viewport; la prima mega di combattimento aveva ucciso e10–e14 con e15 fuori schermo. Posizioni e camera sono quelle misurate, senza bersagli forzati.
- Audio verificato come sessione forest attiva; non è stato riascoltato ogni singolo cue in isolamento.
- Reduced motion utente già attivo; marker e mondo seguono la politica reale di quella modalità.
- Tempi di prima partita restano obiettivo di design, non misura umana.
- Nuova campagna e fallback asset sono coperti dalle fixture automatiche, non da un reset del salvataggio reale.
- Listener console non installato dall’inizio sessione: dichiarata l’assenza di 404 sulle risorse caricate, non un dump completo della console.
- `js/levels/forest05.js` continua a importare il JSON con `?v=f24`; il catalogo carica il modulo con `?v=f25`.
- forest-07 e il boss non sono stati avviati.

**Fase 25 in attesa di conferma prima della fase 26.**
