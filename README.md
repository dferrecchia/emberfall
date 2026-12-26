# EMBERFALL

Platform 2D a scorrimento laterale. Ember, l'ultima scintilla vivente, deve riaccendere le fiammelle della **Foresta dei Sussurri**.

Lingua dell'interfaccia: italiano. Stack: HTML5, CSS, JavaScript ES modules, Canvas 2D.

## Avvio

I moduli ES richiedono un server HTTP statico. Con Laragon già avviato apri:

[http://emberfall.local](http://emberfall.local)

In alternativa, dalla cartella del progetto:

```bash
python -m http.server 8000
```

Poi apri [http://localhost:8000](http://localhost:8000). Oppure: `npx --yes serve -l 8000`.

Il gioco, una volta caricati i file, non dipende da servizi remoti.

## Comandi

| Tasto | Azione |
|---|---|
| A / D oppure frecce | Movimento |
| Spazio oppure freccia su | Salto |
| X (premi, tieni, rilascia) | Carica e rilascia l'onda di luce |
| C | Raggio solare |
| P oppure Esc | Pausa |

## Obiettivo

Raccogli frammenti di luce, gestisci i quattro livelli luminosi, elimina o evita le Umbrae e riaccendi le fiammelle dello schema (3 in 1-1 e 1-2, 4 in 1-3, 1-4, 1-5, 1-6, 1-7, 1-8 e 1-9, 1 in 1-10 dopo aver liberato il Guardiano). Il portale si apre solo a schema completo.

La luce è l'unica risorsa: sale con i frammenti, scende con attacchi e danni. A energia zero Ember può ancora muoversi e raccogliere, ma non attaccare.

## Test automatici

```bash
node tests/run.js
```

Coprono regole energetiche, combattimento, progressione delle fiammelle, animazione dei santuari, tileset, mondi, vegetazione, interattivi e trappole della foresta, fondali parallax, VFX magici condivisi, HUD della luce, checkpoint, portale di fine schema, menu condiviso, audio, prologo narrativo, ricordi forest-memory-01, forest-memory-02, forest-memory-03, forest-memory-04, forest-memory-05, forest-memory-06, forest-memory-07, forest-memory-08 e forest-memory-09, epilogo forest-epilogue, mappa interattiva a dieci nodi della Foresta dei Sussurri, layout runtime di forest-02, forest-03, forest-04, forest-05, forest-06, forest-07, forest-08, forest-09 e forest-10, e verticalità runtime del catalogo (`forest-verticality`).

## Configurazione

I valori di bilanciamento sono in [`js/config.js`](js/config.js): fisica, energia, onda, raggio, danni, illuminazione, audio.

I layout runtime sono in [`js/levels/forest01.js`](js/levels/forest01.js), [`js/levels/forest02.js`](js/levels/forest02.js), [`js/levels/forest03.js`](js/levels/forest03.js), [`js/levels/forest04.js`](js/levels/forest04.js), [`js/levels/forest05.js`](js/levels/forest05.js), [`js/levels/forest06.js`](js/levels/forest06.js), [`js/levels/forest07.js`](js/levels/forest07.js), [`js/levels/forest08.js`](js/levels/forest08.js), [`js/levels/forest09.js`](js/levels/forest09.js) e [`js/levels/forest10.js`](js/levels/forest10.js). Mondi e schemi si registrano in [`js/worlds/catalog.js`](js/worlds/catalog.js); i nemici passano dal registro in [`js/enemies/EnemyRegistry.js`](js/enemies/EnemyRegistry.js). La vegetazione e gli interattivi di ogni mondo si caricano solo con quel mondo; le istanze (posizione, tipo, luce, rimbalzo, danno, collegamenti sigillo-varco) stanno nei dati dello schema.

## Implementato (MVP)

- Menu principale animato, selezione schema, comandi, opzioni, pausa, spegnimento e completamento da `assets/shared/menu/` (logo e cornici condivisi; `menu-forest.png` solo per la scena del menu)
- Movimento, salto, coyote time, jump buffer, camera, collisioni
- Quattro livelli luminosi, raccolta, retrocessione con onda automatica
- Onda caricabile, mega onda a carica piena, raggio direzionale
- Ombretto, Guscio, Pipistrello, Spettro con sprite animate da `assets/worlds/forest/enemies/`
- Santuari della luce da `assets/shared/sprites/sanctuaries/` (dormant, ignition, active), checkpoint con aura condivisa, luminosità globale, portale della Foresta dei Sussurri
- HUD condiviso della luce da `assets/shared/ui/` (`hud.json`, atlanti, skin DOM): medaglione della forma, barra del livello, fiammelle, carica dell'onda, raggio, pausa e feedback
- Particelle, lighting, audio sintetizzato
- Sprite V2 di Ember da `assets/shared/sprites/ember/` (`sprites.json`, schema 2): idle animato, corsa, salto/caduta, carica, raggio, onda, danno, spegnimento e quattro forme luminose
- Architettura multi-mondo: asset condivisi in `assets/shared/`, asset della Foresta dei Sussurri in `assets/worlds/forest/`
- Vegetazione animata della Foresta dei Sussurri da `assets/worlds/forest/vegetation/` (`vegetazione.json`, 126 fotogrammi): fiori, funghi, felci, rampicanti, funghi elastici, foglie fotosensibili, rovi e viticci. I rampicanti sospesi restano attaccati a rami o piattaforme. I rovi d'ombra cadono se colpiti dall'onda di luce o dal raggio di Ember
- Fondali in parallasse della Foresta dei Sussurri da `assets/worlds/forest/backgrounds/` (`parallax.json`): cielo, alberi lontani, alberi medi e primo piano, con ripetizione a specchio, nebbia, pulviscolo e illuminazione ambientale legata alle fiammelle accese
- Effetti magici VFX condivisi da tutti i mondi in `assets/shared/vfx/` (`vfx.json`, atlanti e `ember-vfx.js`): carica, onda, mega onda, raggio, evoluzione, retrocessione, dissoluzione e feedback. Il renderer è solo grafico e riceve raggi, tempi e carica dal motore
- Interattivi e trappole della Foresta dei Sussurri da `assets/worlds/forest/interactives/` (`interactives.json`, 64 fotogrammi): ponte di corteccia fragile, spine d'ombra retrattili, sigillo di luce e varco di radici. Le state machine sono condivisibili; le grafiche restano esclusive della foresta. Il ponte cede dopo l'atterraggio, le spine feriscono solo dopo il preavviso viola, il sigillo si attiva con il raggio senza costi extra e senza contare come fiammella, il varco apre un percorso opzionale.
- Checkpoint e portale di fine schema: aura condivisa in `assets/shared/vfx/checkpoint/` (16 fotogrammi) e portale esclusivo della foresta in `assets/worlds/forest/portals/` (24 fotogrammi). Ogni fiammella accesa registra un checkpoint sicuro una sola volta; il portale resta chiuso fino all'ultima fiammella, poi si apre e lo schema si completa solo attraversandolo.
- Prologo animato e lore: alla prima nuova partita di forest-01 parte `assets/shared/story/` (3 fondali, sprite Scintilla reale, 25,5 s). Il flag `introSeen` sta nel salvataggio impostazioni. Da Opzioni si può rivedere l'introduzione senza resettare i progressi. I messaggi di forest-01 arrivano da `assets/worlds/forest/story/forest-01-story.json` sugli eventi reali di ingresso, accensione e completamento.
- Ricordo `forest-memory-01`: dopo la vittoria reale di forest-01 (3/3 e portale) parte l'intermezzo «Il sussurro delle radici» (2 beat, 14 s, fondale in `assets/worlds/forest/story/interludes/forest-memory-01/`). Pausa, Avanti e Salta ricordo restano disponibili. Il completamento e i ricordi visti stanno in `emberfall.campaign`, distinti dalle impostazioni. Dalla schermata di vittoria si può rivedere un ricordo già sbloccato. Dopo 1-1, Prossimo schema porta a forest-02.
- Schema forest-02 «Il labirinto delle radici»: secondo schema giocabile della Foresta dei Sussurri, layout `assets/worlds/forest/levels/forest-02.json`, 3 santuari, due bivi riconvergenti, sigillo/varco opzionali, spine con bypass. Si sblocca solo dopo la vittoria reale di forest-01. Cue in-partita da `forest-02-story.json`.
- Ricordo `forest-memory-02`: dopo la vittoria reale di forest-02 parte «Memorie di luce» (2 beat, 15 s). Dopo 1-2, Prossimo schema porta a forest-03.
- Schema forest-03 «Le chiome danzanti»: terzo schema giocabile della Foresta dei Sussurri, layout `assets/worlds/forest/levels/forest-03.json`, 4 santuari di cui tre in quota, due piattaforme mobili e camera verticale. Si sblocca solo dopo le vittorie reali di forest-01 e forest-02. Cue in-partita da `forest-03-story.json`.
- Ricordo `forest-memory-03`: dopo la vittoria reale di forest-03 (4/4 e portale) parte «L'orizzonte spento» (2 beat, 16 s, fondale in `assets/worlds/forest/story/interludes/forest-memory-03/`). Dopo 1-3, Prossimo schema porta a forest-04.
- Schema forest-04 «La palude delle ombre»: quarto schema giocabile della Foresta dei Sussurri, stessa ambientazione, layout `assets/worlds/forest/levels/forest-04.json`, 4 santuari a terra, due ponti fragili con rami di recupero, quattro gruppi di spine temporizzate con bypass, pozze decorative animate. Si sblocca solo dopo le vittorie reali di forest-01, forest-02 e forest-03. Cue in-partita da `forest-04-story.json`. Dopo 1-4, Prossimo schema porta a forest-05.
- Ricordo `forest-memory-04`: dopo la vittoria reale di forest-04 (4/4 e portale) parte «Il riflesso» (2 beat, 16 s, fondale in `assets/worlds/forest/story/interludes/forest-memory-04/`). Dopo 1-4, Prossimo schema porta a forest-05.
- Schema forest-05 «Il tempio dimenticato»: quinto schema giocabile della Foresta dei Sussurri, stessa ambientazione, layout `assets/worlds/forest/levels/forest-05.json`, 4 santuari (due a terra e due in quota), tre enigmi di luce con sigilli e varchi già esistenti, percorsi alternativi a energia zero, archi decorativi del tempio. Si sblocca solo dopo le vittorie reali di forest-01, forest-02, forest-03 e forest-04. Cue in-partita da `forest-05-story.json`. Dopo 1-5, Prossimo schema porta a forest-06.
- Ricordo `forest-memory-05`: dopo la vittoria reale di forest-05 (4/4 e portale) parte «Gli antichi custodi» (2 beat, 17 s, fondale in `assets/worlds/forest/story/interludes/forest-memory-05/`). Dopo 1-5, Prossimo schema porta a forest-06.
- Schema forest-06 «Il Sentiero delle Ombre»: sesto schema giocabile della Foresta dei Sussurri, stessa ambientazione, layout `assets/worlds/forest/levels/forest-06.json`, 4 santuari a terra, 17 nemici, percorsi alternativi senza attacchi. Si sblocca solo dopo le vittorie reali di forest-01, forest-02, forest-03, forest-04 e forest-05. Cue in-partita da `forest-06-story.json`. Dopo 1-6, Prossimo schema porta a forest-07.
- Ricordo `forest-memory-06`: dopo la vittoria reale di forest-06 (4/4 e portale) parte «La traccia dimenticata» (2 beat, 16 s, fondale in `assets/worlds/forest/story/interludes/forest-memory-06/`). Dopo 1-6, Prossimo schema porta a forest-07.
- Schema forest-07 «La Radura Perduta»: settimo schema giocabile della Foresta dei Sussurri, stessa ambientazione, layout `assets/worlds/forest/levels/forest-07.json`, 4 santuari (due a terra e due in quota), quattro depositi luminosi facoltativi, 11 nemici, percorsi esplorativi senza attacchi obbligatori. Si sblocca solo dopo le vittorie reali di forest-01, forest-02, forest-03, forest-04, forest-05 e forest-06. Cue in-partita da `forest-07-story.json`. Dopo 1-7, Prossimo schema porta a forest-08.
- Ricordo `forest-memory-07`: dopo la vittoria reale di forest-07 (4/4 e portale) parte «La radura che ricorda» (2 beat, 17 s, fondale in `assets/worlds/forest/story/interludes/forest-memory-07/`). Dopo 1-7, Prossimo schema porta a forest-08.
- Schema forest-08 «La Selva Spezzata»: ottavo schema giocabile della Foresta dei Sussurri, stessa ambientazione, layout `assets/worlds/forest/levels/forest-08.json`, 4 santuari a terra, due ponti fragili, due piattaforme mobili, otto appoggi inferiori di recupero, 9 nemici, 42 piante. Si sblocca solo dopo le vittorie reali di forest-01, forest-02, forest-03, forest-04, forest-05, forest-06 e forest-07. Cue in-partita da `forest-08-story.json`. Dopo 1-8, Prossimo schema porta a forest-09.
- Ricordo `forest-memory-08`: dopo la vittoria reale di forest-08 (4/4 e portale) parte «Il battito lontano» (2 beat, 17 s, fondale in `assets/worlds/forest/story/interludes/forest-memory-08/`). Dopo 1-8, Prossimo schema porta a forest-09.
- Schema forest-09 «Il Cuore Corrotto»: nono schema giocabile della Foresta dei Sussurri, stessa ambientazione, layout `assets/worlds/forest/levels/forest-09.json`, 4 santuari a terra, ponte fragile, spine temporizzate, sigillo e varco opzionali, piattaforma mobile, percorsi inferiori, 15 nemici, 44 piante, radici corrotte decorative solo in questo schema. Si sblocca solo dopo le vittorie reali di forest-01 … forest-08. Cue in-partita da `forest-09-story.json`. Dopo 1-9, Prossimo schema porta a forest-10.
- Ricordo `forest-memory-09`: dopo la vittoria reale di forest-09 (4/4 e portale) parte «Un cuore ancora vivo» (2 beat, 18 s, fondale in `assets/worlds/forest/story/interludes/forest-memory-09/`). Dopo 1-9, Prossimo schema porta a forest-10.
- Schema forest-10 «Il Guardiano della Foresta»: boss conclusivo del Mondo 1, arena 960×540, layout `assets/worlds/forest/levels/forest-10.json`, un santuario, due rami, Guardiano originale con tre fasi. Si sblocca solo dopo le vittorie reali di forest-01 … forest-09. `next` resta `null`.
- Epilogo `forest-epilogue`: dopo la vittoria reale di forest-10 (Guardiano liberato, 1/1 e portale) parte «La foresta ricorda» (3 beat, 22 s, fondale in `assets/worlds/forest/story/interludes/forest-epilogue/`).
- Mappa interattiva della Foresta dei Sussurri da `assets/worlds/forest/map/map-v2.json` e `forest-map-v2.png`: dieci nodi (1-1…1-10), medaglie dall’atlas condiviso, Ember Scintilla, illuminazione progressiva e ricordi sbloccati. forest-01 … forest-10 sono avviabili in catena. Il boss è solo su 1-10. La mappa V1 a sette nodi resta archiviata e non è il flusso attivo. Se gli asset V2 mancano, il menu a elenco resta il fallback, senza tornare alla mappa a sette nodi.

La campagna è pianificata in quattro mondi da dieci schemi ciascuno (nove schemi normali e boss al decimo). Ogni mondo userà un solo pack di ambientazione. I mondi 2–4 non hanno ancora nome definitivo, catalogo, mappa o asset runtime.

Fase 30: gli schemi forest-01 … forest-09 usano il layout runtime `js/levels/ForestVerticality.js` e `assets/worlds/forest/levels/vertical-ascent.json`. Il catalogo consegna le versioni decorate; forest-10 resta l’arena originale del Guardiano. Verifica: `node tools/validate-forest-verticality.mjs`.

## Non incluso (FUTURO)

Mondi 2–4, nemici avanzati, puzzle di riflessione del raggio, controller/touch.

I mockup in `base/` restano riferimenti visivi. Ember usa le quattro tavole V2 in `assets/shared/sprites/ember/` (`ember-scintilla.png`, `ember-brace.png`, `ember-fiamma.png`, `ember-nova.png`) con i rettangoli e i pivot di `sprites.json`. Il controller di animazione sceglie la tavola dal livello di luce corrente. Le Umbrae usano le tavole in `assets/worlds/forest/enemies/` con stati idle, move, special, hurt e defeat. I santuari usano `assets/shared/sprites/sanctuaries/sanctuary.png` con i 30 fotogrammi, i pivot e i `lightAnchor` di `sprites.json`. I frammenti di luce stanno in `assets/shared/sprites/pickups/`. Tileset e piattaforme della foresta stanno in `assets/worlds/forest/tiles/`. La vegetazione animata sta in `assets/worlds/forest/vegetation/`. Gli interattivi e le trappole della foresta stanno in `assets/worlds/forest/interactives/`. I fondali parallax della foresta stanno in `assets/worlds/forest/backgrounds/`. Gli effetti magici condivisi stanno in `assets/shared/vfx/`. L'HUD condiviso sta in `assets/shared/ui/`. Il menu principale e le schermate di gioco stanno in `assets/shared/menu/`; il fondale `menu-forest.png` appartiene solo alla scena del menu e non sostituisce i parallax di gioco.

## Struttura

```text
index.html
css/game.css
js/main.js
js/config.js
js/core/
js/entities/
js/systems/
js/render/
js/levels/forest01.js
js/levels/forest02.js
js/levels/forest03.js
js/levels/forest04.js
js/levels/forest05.js
js/levels/forest06.js
js/levels/forest07.js
js/levels/forest08.js
js/levels/forest09.js
js/levels/compileForestLevel.js
js/worlds/
js/enemies/
js/vegetation/
js/interactives/
js/portals/
assets/shared/
assets/shared/vfx/
assets/shared/vfx/checkpoint/
assets/shared/ui/
assets/shared/menu/
assets/shared/story/
assets/worlds/forest/
assets/worlds/forest/map/
assets/worlds/forest/story/
assets/worlds/forest/interactives/
assets/worlds/forest/portals/
tests/
base/                  specifica e mockup
```
