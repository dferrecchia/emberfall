# EMBERFALL — Report fase 23
## Mondo 1, schema 1-4: La palude delle ombre

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 23 integrata e collaudata. Sono giocabili `forest-01`, `forest-02`, `forest-03` e `forest-04`. `forest-05`…`forest-10` restano nodi pianificati. Il boss resta previsto soltanto su 1-10. Ricordi runtime: `forest-memory-01`, `forest-memory-02`, `forest-memory-03` e `forest-memory-04`. Fase 24 non iniziata.

**Test automatici dopo l’integrazione:** `node tests/run.js` → 21 suite, 151 test, tutti OK.  
**Validatore:** `node tools/validate-forest-04.mjs` → **83 checks passed**; 64 salti bidirezionali; margine orizzontale nominale minimo 38.0 px.

---

## 1. File già presenti (nessuna estrazione ZIP)

L’autore aveva già copiato documenti e asset nella root. Non è stata eseguita estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_23_LAYOUT_E_PROMPT.md` | letto per intero |
| `base/forest-04-mockup.png` | solo reference, non importato come fondale |
| `assets/worlds/forest/levels/forest-04.json` | layout 5600×800, invariato |
| `assets/worlds/forest/story/forest-04-story.json` | cue non bloccanti |
| `assets/worlds/forest/story/interludes/forest-memory-04/manifest.json` | schemaVersion 1 |
| `assets/worlds/forest/story/interludes/forest-memory-04/reflection-in-shadow.png` | fondale intermezzo 1672×941 |
| `js/levels/forest04.js` | modulo fornito, `next: null`, cache-bust `f23` |
| `js/render/ForestPoolRenderer.js` | renderer decorativo usato così com’è |
| `tools/validate-forest-04.mjs` | eseguito, non ha modificato dati |

Il JSON di layout, il mockup, PNG mappa V2, fisica, sprite, portale 22.1 e mappa viva 22.2 non sono stati riscritti.

---

## 2. Codice

### Schema runtime
- `js/levels/compileForestLevel.js`: riusato, non riscritto.
- `js/levels/forest04.js`: importa `forest-04.json` e `compileForestLevel`, esporta `visualPools`, `difficulty: 2`, `next: null`. Query `?v=f23`.
- `js/levels/forest03.js`: `next = { worldId:'forest', schemeId:'forest-04' }`. Layout, mover e testi di 1-3 non toccati.
- `js/levels/forest01.js` e `forest02.js`: invariati.

Geometria compilata osservata in partita: 7 solidi, 19 one-way, 2 ponti fragili (`bridgeA` x1465, `bridgeB` x3385), 4 spine (`spikesA/B/C/D`, fasi 0.15 / 1.82 / 0.92 / 2.35), recuperi `r01`/`r02` a y665, 4 santuari, 41 pickup, portale 5450/600 su g07 scala 0.74. Nessun collider duplicato per i ponti. Nessun collider per le pozze.

### Pozze decorative
- `js/core/Game.js`: importa `drawForestPools` e, solo se `schemeId === 'forest-04'`, disegna le due pozze subito dopo `drawPlatforms` e prima di `drawForeground`. Un solo passaggio visuale, tempo di gioco, `globalLight`, `reducedFx`, culling. Nessun RAF indipendente, nessuna tileCache, nessuna regola di nuoto o drenaggio.

### Campagna e mappa
- `js/worlds/forest/world.js`: `schemes: ['forest-01','forest-02','forest-03','forest-04']`. Pack, palette e mappa V2 invariati.
- `js/worlds/catalog.js`: registra i quattro moduli veri.
- `js/systems/InterludeRegistry.js`: aggiunge `forest-memory-04` (`afterScheme: forest-04`, `plannedNextScheme: forest-05`). Nessun ricordo 05+.
- Cache bust `?v=f23` su `index.html` → `main.js` → `Game.js` / catalogo → mondo, `forest03`, `forest04`, registry. CSS 22.1/22.2 (`world-map.css?v=select1`, `world-map-life.css?v=maplife2`) e query portale `f221`/`f221b` conservati.
- Campagna `emberfall.campaign` schemaVersion 1 invariata; salvataggio reale non azzerato.

### File aggiunti
- `tests/forest04.test.js`, `base/EMBERFALL_FASE_23_REPORT.md`

### File modificati
- `js/levels/forest03.js`, `js/levels/forest04.js`, `js/worlds/catalog.js`, `js/worlds/forest/world.js`, `js/systems/InterludeRegistry.js`, `js/core/Game.js`, `js/main.js`, `index.html`
- `tests/map.test.js`, `tests/interlude.test.js`, `tests/menu.test.js`, `tests/forest02.test.js`, `tests/forest03.test.js`, `tests/checkpoint-portal.test.js`, `tests/run.js`, `README.md`, `assets/shared/story/LORE_EMBERFALL.md`

Gli assert di registro incompleto, prerequisiti falsi, campagna non valida e livelli futuri non registrati sono rimasti. Sono state aggiornate solo le affermazioni obsolete su catalogo reale, numero schemi/memorie, 1-4 e `forest03.next`.

---

## 3. Controlli statici e test

- Runtime forest-04 allineato al JSON: spawn piedi 120,600 → hitbox 106,564; mondo 5600×800; 4 santuari; HUD 0/4; energia iniziale 50; camera terra y260.
- Checkpoint piedi: S1 g02 x1015, S2 g04 x2635, S3 g05 x3585, S4 g06 x4810. Tutti a terra.
- Riserva 50 a x2795 dopo la seconda fiammella, non spostata.
- Fixture isolate: 04 locked su profilo nuovo e senza 03; 05 assente anche con 01–04 completati; `forest04.next` null; registry incompleto e prerequisiti falsi restano coperti.
- Memory-04 si sblocca solo dopo vittoria 1-4; `plannedNextScheme` forest-05 non avvia un livello futuro.
- Pozze: culling, reducedMotion statico, nessuno schema precedente espone `visualPools`.
- Portale 22.1: geometria fisica, contatto a terra, assorbimento e alpha zero sul modello reale.

Conteggio suite dopo integrazione: energy 10, combat 7, progression 5, sanctuary 4, tileset 9, worlds 5, vegetation 12, parallax 4, vfx 4, hud 6, interactives 9, checkpoint-portal 11, menu 4, audio 4, story 6, interlude 9, map 8, forest02 7, forest03 10, forest04 13, input 4.

Validatore: 32 collegamenti statici, 64 direzioni, ponti warning/crollo frame 9, spine con preavviso innocuo, recupero con entrambi i ponti assenti, portale fisico, pozze solo nei varchi sotto i rami. Il calcolo geometrico non sostituisce il playtest.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local/?v=f23`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache. Salvataggio reale non azzerato.

Campagna reale all’avvio del collaudo 1-4: `forest-01`…`forest-03` completati, memory-01…03 viste, `introSeen: true`, `reducedMotion: true`, volumi 62% / 74%. A fine collaudo la campagna è 4/10, memory-04 sbloccata e vista, stesse impostazioni.

| Prova | Dove | Esito |
|---|---|---|
| Mappa dopo 3/10 | browser | OK: 1-4 disponibile, 4 santuari, Difficoltà 2, tratto 1-3→1-4 acceso, 1-5…1-10 non avviabili, Gioca 1-5 disabilitato |
| Avvio 1-4 da mappa | browser | OK: energia 50, HUD 0/4, pack foresta, cue «La palude delle ombre», 2 ponti, 4 spine, 2 pozze, portale locked, 41 pickup |
| Santuari 1/4…4/4 | browser | OK: luci a terra, checkpoint sicuri, HUD progressivo |
| Bridge A | browser | OK: warning, crollo, caduta su r01 piedi ~629, risalita, salto inverso senza teletrasporto |
| Bridge B | browser | OK: stesso ciclo su r02; con entrambi i ponti rotti il percorso resta percorribile |
| Pozze | browser | OK: solo visuali sotto i rami; nessun appoggio, danno o drenaggio; Ember resta sul ramo |
| Spine A/B/C/D | browser | OK: preavviso, fase retratta/estesa; attraversamento a terra di A in finestra retratta senza danno; bypass statici usati |
| Energia zero | browser, fixture non persistente | OK: movimento e salto restano; X/C a 0 non attaccano; i santuari non richiedono attacchi |
| Attacchi facoltativi | browser | OK: con energia, X/C su nemici esistenti |
| Checkpoint 1–4 | browser | OK: respawn CP1 x1001, CP2 x2621, CP3 x3571, CP4 x4796 (hitbox; piedi sui checkpoint JSON) |
| Portale locked | browser | OK: chiuso fino a 4/4 |
| Ingresso fisico 22.1 | browser, runtime CDP | OK: approach, `entering`, assorbimento, fade, `completeOnce` una volta |
| Memory-04 | browser | OK: autoplay dopo vittoria, due beat, Ember Scintilla sul ripiano, skip e replay dalla mappa |
| Vittoria 1-4 | browser | OK: Mappa / Rigioca / Rivedi ricordo / Menu; nessun Prossimo schema; frase «Una piccola luce tremolava ancora nel riflesso.» |
| Mappa dopo 1-4 | browser | OK: `4 / 10`, 1-4 completato, 1-5 pianificato, tratto 04→05 spento |
| Replay 1-4 | browser | OK: 50, HUD 0/4, ponti ricostruiti, 41 pickup |
| Replay 1-1 / 1-2 / 1-3 | browser | OK: schemi integri, nessuna pozza fuori da 1-4 |
| Prossimo schema 1-3 | browser | OK: 1-3 rigiocato fino al portale; compare Prossimo schema; doppio click avvia una sola run 1-4 a 0/4, energia 50, ponti intatti |
| Pausa | browser | OK: Riprendi / Ricomincia / Menu |
| Reduced motion | browser | OK: impostazione utente già attiva conservata; renderer pozze in posa statica |
| Audio | browser | OK: sessione forest dello stesso mondo; volumi invariati |
| Console / rete | browser | OK: nessun errore runtime; JSON/story/manifest/PNG/moduli 04 → 200. `forest-05.json` resta assente (404 atteso, schema non registrato) |

Le run di collaudo automatico hanno richiesto più tentativi su alcuni varchi (cadute intorno a x2517, x4377, x5072 e sul primo varco di 1-3). Recupero da checkpoint; layout JSON non modificato. Salti, ponti, recuperi e bypass sono risultati giocabili in browser. Difficoltà osservata: sopra 1-3 per tempismo di ponti e spine, senza obbligo di attacco. Nessuna variazione di salto, velocità, danno o costi globali.

Screenshot di collaudo: menu, mappa 3/10, mappa 1-4 disponibile, spawn 04, checkpoint 1–4, warning ponte A, ponte A rotto / r01 / pozza, ponte B / r02, spine a terra, morte in varco, respawn CP3, 4/4, ricordo 04 beat 1 e beat 2 (replay), vittoria 1-4, mappa 4/10, Prossimo schema da 1-3, spawn 1-4 dopo quel passaggio, replay 1-3.

---

## 5. Conferme richieste

- forest-01…forest-04 registrati e collegati alla mappa/progressione.
- 1-4 locked su profilo nuovo (test fixture); sulla campagna reale, già vincitrice di 1-1…1-3, 1-4 era disponibile subito.
- 1-5…1-10 planned, non avviabili. Nessun forest-05 fittizio. `forest04.next` resta `null`.
- Memory-04 solo dopo vittoria 1-4 e portale. Memory-01, 02 e 03 invariate.
- Quattro santuari, due ponti, quattro spine, recuperi, bypass, pozze decorative, HUD 0/4.
- Portale 22.1 e mappa viva 22.2 conservati.
- JSON fornito non modificato. Nessun cambio globale di fisica, costi o sprite.
- Nessun nuoto, drenaggio, nebbia nuova, boss o bioma nuovo.
- Fase 24 non iniziata.

---

## 6. Limiti e prove residue

- Alcuni screenshot del cinematismo portale 1-4 sono caduti sulla schermata di vittoria: la finestra approach/absorb dura circa un secondo. L’ingresso fisico è stato osservato a runtime (`playing` → `entering` → fade → `completeOnce`). Il ricordo è documentato dagli screenshot di autoplay/replay.
- Lo screenshot `fase23-bridgeA-warning.png` mostra il ponte e la pozza; lo stato `warning` è stato letto a runtime durante la sosta sul centro.
- Audio verificato come sessione forest attiva e volumi settings; non è stato riascoltato ogni singolo cue in isolamento.
- Reduced motion utente già attivo; le pozze in quella modalità restano sul frame statico previsto dal renderer.
- Tempi di prima partita restano obiettivo di design, non misura umana.
- Nuova campagna e fallback asset sono coperti dalle fixture automatiche, non da un reset del salvataggio reale.
- forest-05 e il boss non sono stati avviati.

**Fase 23 in attesa di conferma prima della fase 24.**
