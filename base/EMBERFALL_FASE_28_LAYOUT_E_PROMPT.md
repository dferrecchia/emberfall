# EMBERFALL — Fase 28: 1-9, Il Cuore Corrotto

## 1. Estrazione manuale (autore)

Estrarre lo ZIP direttamente in `D:\work\emberfall`, non in una sottocartella dello stesso nome dello ZIP. Le cartelle base, assets, js e tools devono essere unite alle omonime già esistenti. Il pacchetto contiene dieci file nuovi, non sostituisce quelli precedenti. Verificare che `D:\work\emberfall\assets\worlds\forest\levels\forest-09.json` esista. Poi aprire il progetto in Cursor e incollare il prompt breve in fondo.

## 2. Scopo e direzione artistica

**Mondo 1 — Foresta dei Sussurri, schema 1-9 di 10.** Difficoltà 4/5 come da mappa V2. È l'ultimo schema normale prima del Guardiano. La vecchia fase 18 prevedeva sette schemi: è un documento storico, superato dalla decisione dell'autore di fare 4 mondi × 10 schemi. Il boss è esclusivamente 1-10, NON 1-9. Non sviluppare ora 1-10, altri mondi o epilogo.

Sintesi delle lezioni del primo mondo: scegliere il costo di X, allineare C, usare la mega onda soltanto quando utile, leggere avvisi di pericolo, saltare su appoggi fragili e mobili, trovare una riserva in quota, accendere fiammelle e portale. Mondo ancora riconoscibile, stessa palette eterea/cartoon, parallax, creature, frame, vegetazione e suoni del pack forest. Una nuova decorazione locale di radici corrotte con venature violacee suggerisce che Ember si sta avvicinando all'albero millenario. È **sfondo non interattivo**, non un nemico, un ostacolo, una nuova ambientazione o un boss.

| Dato | Valore |
|---|---:|
| World / viewport (px logici) | 7700 × 960 / 960 × 540 |
| Partenza | Scintilla, 50 luce |
| Fiammelle obbligatorie | 4, su sponde permanenti |
| Piattaforme | 6 solidi, 17 one-way statiche, 1 mobile |
| Meccanismi | 1 ponte fragile, 1 trappola spine, 1 sigillo + 1 gate opzionali |
| Nemici | 15 (10 terrestri, 5 volanti), tutti del pack forest |
| Raccolta | 58 pickup standard, valore nominale totale 1065 |
| Vegetazione animata | 44 elementi del pack forest, 4 lightvine |
| Radici corrotte | 5 istanze decorative di un unico PNG trasparente |
| Finale | portale fisico 22.1, Ricordo 09, nessun boss |

### Sei sezioni di gioco

| Tratta | Obiettivo | Geometria / dettaglio |
|---|---|---|
| x 0–1480 — Le radici in ombra | Onda caricata, S1 x970/y680; ponte fragile | Riserva 50 (x255,330), reference x450/y680, X ~1s costa 45 e raggio 185 per e01–e03. Rami a01–a03; ponte x1330, gap 1180–1480, r01 a y750. |
| x 1480–2770 — Le spine del silenzio | S2 x1660/y680; spine temporizzate | Spikes x2050, scale .48, bypass u01 x1945–2160/y610. A terra attendere ciclo, alternativa senza attacco passando sopra. Varco 100 px. |
| x 2770–4460 — Il sigillo dell'albero | C dal ripiano, S3 x3830/y680; mover | Riserva 50 x2810/2990, stand x3200/y620 verso destra, sigillo x3365/y680, gate x3465/y620, piattaforme pStand/pGate/pReward, premio 50 luce. Passaggio a terra sempre aperto, premio raggiungibile anche da terra. Gap 4020–4460, mover 4070→4300/y665, width120, periodo 5.8 s; r02a/y740, r02b/y750 sotto. |
| x 4460–5930 — L'ultimo corridoio | Raggio contro ombre allineate | Riserva 50 x4505/4565. Reference x4650/y680, C verso destra: e06,e07,e08, e09 vola fuori fascio, e15 è oltre la portata. Rami alternativi b01–b04. |
| x 5930–7140 — Il cuore in ombra | Mega onda o rami, S4 x6815/y680 | Riserva 100 (25+50+25 a x6110/6170/6230); reference x6320/y680, facing destra. Carica 2s costa 80: e10–e14 nella viewport, e12 fuori raggio 270, e15 dietro e fuori viewport. Rami c01–c03. |
| x 7140–7700 — La soglia del Guardiano | Portale x7540/y680 | Tratto finale senza nemici. Attraversamento fisico con 4/4; memoria 09. Non avviare alcuna arena o combattimento boss. |

### Regole da proteggere

- I cinque varchi sono 300, 100, 440, 100 e 100 px. Il ponte e il mover hanno percorsi inferiori permanenti già verificati con input reali a 60Hz. Ponte usa InteractiveSystem, supporto solo dal manifest, warning 0.72s, frame 8 ancora attivo, frame 9 disabilitato, caduta al centro sul ramo r01, reset secondo motore; niente collider doppio. Mover usa compileMover, createMover/updateMover, carryRider/snapRider, periodo 5.8s sinusoidale, nessuna duplicazione del supporto. Non cambiare fisica o frame dei meccanismi. Nessun pickup o checkpoint su elementi mobili/fragili.
- Spine: danno soltanto mentre visibilmente emerge/estese/retract secondo animazione originale. u01 è one-way permanente 70 px sopra il terreno; verifica hazard massimo sotto la superficie. Salire da x1900 a x2000 e da x2205 a x2105 a piedi y680, poi scendere dalla parte opposta. Validato su sette offset di fase in entrambi i sensi. Non imporre energia o attacco; evitare invulnerabilità gratuita.
- Sigillo: copia delle regole della fase 24, non dell'asset tempio decorativo: sigilA (x3365 su g03) e gateA (x3465 su pGate) hanno collegamento univoco. Beam reale `beamRect`, `clipBeamByWalls`, `tryBeam`, costo originale 40; colpo confermato apre SOLO gateA, collider rimosso frame 11. Da terra, lato sbagliato o direzione sbagliata non attiva. Il premio 50 luce è una deviazione facoltativa, raggiungibile anche da terra, non il prezzo per avanzare. Il percorso a terra sotto gate è sempre libero; niente gate in prossimità checkpoint. Reset globale/respawn secondo la fase 24, apertura persistente nel run a checkpoint.
- Onda e mega: tutte le statistiche esistenti; stance e targetIds nel JSON sono reference per verifica, non script per uccidere. Costi e hitbox originali; a carica piena bersagli reali in viewport, non su intero mondo. L'onda di downgrade opzionale resta quella del motore (raggio 110) e non duplica drop. Nessun avversario obbligatorio per vittoria. A 0 luce C/X non emessi; santuari e portale raggiungibili tramite percorsi indipendenti dai meccanismi e senza attacchi, ma il danno normale rimane. I pickup possono riportare energia, non dare riserve infinite.
- S1 g01 x970/y680, checkpoint x910; S2 g02 x1660/y680, checkpoint x1600; S3 g03 x3830/y680, checkpoint x3770; S4 g05 x6815/y680, checkpoint x6750. Tutti su terra permanente e 4 lightvine. L'illuminazione globale cresce per ogni fiammella come sempre. L'ultimo tratto è pacifico e reversibile se ne manca una.

## 3. File del pacchetto (tutti nuovi)

- `base/EMBERFALL_FASE_28_LAYOUT_E_PROMPT.md`
- `base/forest-09-mockup.png` — concept 2172 × 724; solo reference artistica, non texture runtime e non geometria.
- `assets/worlds/forest/levels/forest-09.json` — layout canonico, coordinate piedi/base a terra, centro per volanti/pickup, top-left per piattaforme.
- `assets/worlds/forest/story/forest-09-story.json` — arrivo, 4 cue, uscita.
- `assets/worlds/forest/story/interludes/forest-memory-09/manifest.json`
- `assets/worlds/forest/story/interludes/forest-memory-09/living-heart.png` — sfondo originale 1672 × 941, niente Ember incorporato; sovrapponi sprite reale.
- `assets/worlds/forest/decorations/corruption/corrupted-roots.png` — originale RGBA 1536 × 1024, trasparenza verificata, solo forest-09.
- `js/render/ForestCorruptionRenderer.js` — renderer visivo locale, culling, alpha/pulse con tempo già esistente, reducedMotion, nessuna collisione.
- `js/levels/forest09.js` — compilatore comune, difficulty 4, synthesis/lightPuzzles/corruptionRoots, next null.
- `tools/validate-forest-09.mjs` — validatore offline e installato.

## 4. Integrazione (Cursor)

Leggere `base/EMBERFALL_FASE_27_REPORT.md` e `PLAYTEST.md`. Il report conferma 1-8 vinto, 25 suite/198 test OK e 71 controlli installati del validatore. Non riscrivere il motore né alterare la progressione precedente.

### Catalogo, storia e mappa

1. In `js/worlds/forest/world.js` aggiungere `forest-09` a schemes: l'elenco deve essere 01..09. In `js/worlds/catalog.js` importare `forest09` da `../levels/forest09.js?v=f28` e registrarlo. In `js/levels/forest08.js` cambiare **solo** next da null a `{ worldId: 'forest', schemeId: 'forest-09' }`, lasciando difficulty 4 e precision. Conservare tutti i precedenti next e metadati. forest09.next = null; nessun Prossimo schema fittizio.
2. Registrare `forest-memory-09` in `js/systems/InterludeRegistry.js` con `worldId:'forest', afterScheme:'forest-09', plannedNextScheme:'forest-10', manifest:worldInterludeManifestPath('forest','forest-memory-09')`. Il plannedNextScheme è solo metadato. LevelStory carica story JSON; ricordo autoplay solo dopo la prima vera vittoria, skip, replay da mappa. Ricordo 09 **Un cuore ancora vivo**, 8+10 s, due inquadrature morbide: «Nel profondo, il silenzio sembrava respirare.» / «Nel cuore di quella creatura batteva ancora una scintilla.» Ember idle sovrapposto a x.26 y.685, motes, zoom dolce, sottotitoli chiari, audio originale, nessuna voce. Nessuna figura del Guardiano, nessuna creazione di epilogo. Rispettare reducedMotion.
3. Mappa V2 invariata in coordinate, dimensioni, 10 nodi, 4 mondi. Dopo 01..08 realmente completati 1-9 diventa avviabile e il percorso concluso animato; con sole 01..07 è locked; dopo vera vittoria 1-9, 9/10, memory09 rivedibile, 1-10 resta planned/non avviabile (anche se mappa mostra il boss). Preservare fasi 22.1,22.2,23,24,25,26,27, tutta la campagna e salvataggi. Cache bust dei moduli modificati lungo catena index/main/Game/catalog/world/forest08/registry/AssetManager. Aggiornare README e LORE correnti solo dopo collaudo; non riscrivere documenti storici.

### Decorazione locale originale — integrazione specifica

Il renderer fornito non va riscritto. Il PNG ha alpha reale; campione alpha >=35 x20..1516 y164..884, campione 68424/98304 pixel alpha0, angoli alpha0. Crop sorgente (0,140,1536,780), base visibile y884, leggero margine sotto terreno dovuto alla trasparenza e layering. Non alterare file o sprite globali. Cinque istanze con fase/pivot/flip/opacità locali in `layout.corruptionRoots`. **Non sono piattaforme calpestabili**: disegnare dopo parallax e prima terreno, con opacità attenuata, mai sopra Ember, nemici, pickup, fiammelle, sigillo, gate o HUD. Il pulse violaceo è lieve e si affievolisce con globalLight, statico con reducedMotion. Zero timer, zero nuove particelle obbligatorie, zero collider, zero gameplay. Se un'istanza sembra calpestabile o copre un elemento, riduci opacità o sposta SOLO decorazione, non creare collider.

In `js/worlds/forest/world.js` aggiungere un descrittore locale, ad es.:

```js
corruptionDecor: {
  worldId: 'forest',
  roots: {
    key: 'forest-corruption-roots-09',
    file: 'assets/worlds/forest/decorations/corruption/corrupted-roots.png',
  },
},
```

In AssetManager, opzionale `_loadWorldCorruptionDecor(world)` nei Promise di loadWorld(world), con guard descrittore e worldId (stesso modello _loadWorldTempleDecor); chiama `await this._loadImage(pack.roots.key, pack.roots.file)` usando key e file validi; nessun flag critico di readiness. In _clearWorldAssets() rimuovere soltanto chiave `forest-corruption-roots-09` per questa decorazione. Caricare una volta per sessione del mondo, non per frame. Se PNG manca o dimensioni non corrispondono, renderer omette arte e la progressione funziona.

In Game.js importa:

```js
import { CORRUPTION_KEY, drawForestCorruption } from '../render/ForestCorruptionRenderer.js?v=f28';
```

Dopo `this.world.drawBackground(...)` e **prima** drawPlatforms, senza modificare la condizione del tempio 05:

```js
if (this.level?.schemeId === 'forest-09') {
  drawForestCorruption(ctx, camera, this.level.corruptionRoots,
    this.assets.get(CORRUPTION_KEY), {
      time: this.time, globalLight: light, reducedMotion: this.reducedFx,
      viewW: CONFIG.canvas.width, viewH: CONFIG.canvas.height,
    });
}
```

Per indicare corretta direzione del raggio riutilizzare `drawTempleAimMarks` già importato per 05: **soltanto** la condizione del passaggio dei marker dopo drawPlatforms può diventare `this.level?.schemeId === 'forest-05' || this.level?.schemeId === 'forest-09'`, con stessi parametri (lightPuzzles, interactives.items, time, reducedFx, camera/viewport). Non disegnare arco tempio in 09. Le incisioni sono discrete, opzionali; non limitare artificiosamente il raggio allo stand. Sigillo reale deve essere sempre visibile. Nessun'altra modifica a renderer o codice globale.

### Motore e animazioni

Riutilizzare compileForestLevel.js e le pipeline attuali, nessuna copia di meccanismi. Mantenere i 4 stati luminosi di Ember, idle, corsa, salto, caduta, atterraggio, carica X, C, mega, retrocessione, morte, dissolvenze, maschere sprite, particelle, audio, animazioni bridge/mover/spine/sigillo/gate. Non cambiare asset globali o tempi di altri livelli. Il mockup è reference visiva (composizione illustrativa, non mappa o sprite), non usarlo in runtime. Non modificare CONFIG, fisica, input, collisioni, costi, energia, AI, animatori, hitbox, Game combat, drop, parallax, mappa V2, UI, audio o salvataggi salvo cambiamento strettamente necessario, motivato e verificato; le uniche integrazioni visive richieste sono loader locale/renderer/marker sopra. Nessun boss, nuovo mondo o nuova valuta. Il gioco rimane HTML5 Canvas e JS come oggi.

## 5. Verifiche e regressioni

Eseguire `node tools/validate-forest-09.mjs` nel progetto installato e `node tests/run.js`. Prima dell'installazione: **80 check offline passati** con il vero motore da D:, 52 percorsi statici orientati realmente eseguiti con `Ember.update` a 60Hz (52 salti, margine nominale minimo 48 px), 2 traversate ponte, 2 mover e 1 ciclo completo rider, frame 9/caduta/reset, salite sopra le spine su 7 fasi per verso, sigillo corretto/errato/gate clip/frame11/reset/bypass a terra, tre gruppi di combattimento con target reali a campionamento delle pattuglie, check RGBA/render/culling/reducedMotion, checkpoint, porta/mappa/racconto. Riproduce l'ordine di Game per fisica e sistemi interattivi, verifica hazard sulle spine, ma non simula tutti i danni da nemici né il rendering completo in browser. Dopo installazione si aggiungono 2 check sul modulo/registrazione (82 totali previsti, non dichiarare passati senza eseguirli).

Aggiungere suite `tests/forest09.test.js` in tests/run.js. Verificare sintesi e meccanismi reali, 4 fiammelle, portale, memory09, catalogo next08→09, boss planned e HTTP. Verificare nuovo loader/clear key, scope 09, fallback senza PNG, marker attivo solo 05/09, arco solo 05; testare renderer senza asset, alpha/culling/reduced. Aggiornare soltanto assert obsoleti del catalogo reale 01..08→01..09, forest08.next→09, file/recall 09 presenti e 10/epilogo assenti. Verificare forest02..08.test.js, interlude.test.js, map.test.js, menu.test.js, progression.test.js, worlds.test.js e validatore installato 08 (next 08 non più null; fixture/staging rimangono coerenti). **HTTP:** tutte le prove che prima attendevano 09 404 devono verificare 09 200 e 10 404 sulla stessa origine, senza perdere la prova HTTP. Nuovo PNG e renderer 200, nessun 404 imprevisto. Non fare replace globale dei numeri nel codice/test: le fixture per prerequisiti mancanti, registri parziali, progressi fittizi, locked, falso completamento, replay e memoria mantengono il significato. Non cancellare alcuno dei 198 test di fase 27; rieseguire validatori precedenti applicabili aggiornando solo aspettative obsolete riferite al catalogo effettivo.

### Playtest effettivo obbligatorio

Attenersi a PLAYTEST.md: sempre `http://emberfall.local` su medesima scheda e origine; mai localhost, mai Page.reload, niente riavvio Laragon/Apache, niente reset della campagna dell'utente o teletrasporto alla fine. In ogni controllo verificare URL. Se server non risponde, fermarsi e riportare esattamente il punto. Non falsificare l'esito.

- Mappa prima con 08 realmente vinto; 09 disponibile, 10 non. Per casi artificiali usare fixture non persistenti, senza scrivere sul salvataggio vero. Verificare 08 next 09 e ricordo08.
- Entrare 09 dalla mappa; HUD Scintilla, energia 50 e 0/4. Valutare fluidità dell'idle/corsa/salto/caduta/atterraggio/carica, grafica stessa foresta, radici scure ben distinguibili dal terreno e pulse delicato che si riduce mentre cresce globalLight. Non disegnare radici su altri livelli o sopra attori/collisioni; test riduzione movimento e fallback. Onda X ~1s da x450 con e01–e03 in portata, costo circa 45 con timing reale, oppure salire sui rami evitando attacco. Verificare che l'onda sia fluida e nessuna uccisione forzata.
- S1 e ponte: checkpoint e luce; attraversamento veloce, warning, crepe, frame8/9 supporto reale, cedimento al centro con atterraggio su r01; ritorno a ponte già rotto. Prova di reset a checkpoint/replay coerente con il motore. Audio una volta, niente rigenerazione in partita.
- S2 e spine: verificare avviso innocuo, estensione visibile e danno solo fasi previste, bypass in entrambi i sensi u01 con X/C non necessari, attesa su sponda. Valutare visual e hitbox. Varco breve g02→g03 e ritorno.
- Sigillo e gate: C dal terreno manca, C in direzione opposta o lato sbagliato non attiva; dal ripiano pStand guardando a destra, C colpisce target vero e costo 40, apertura fluida, frame11 collider, premio normale. Verificare che il passaggio a terra e il premio restino raggiungibili anche senza attivazione. Prova a energia insufficiente, bypass del gate chiuso, persistente dopo checkpoint, reset al replay.
- S3, mover: imbarco e sbarco in entrambe le direzioni, ciclo periodico 5.8s, no scivolamento/jitter/trascinamento in aria. Prova anche attraversamento inferiore r02a→r02b. Tutte le platform sono già validate: se una prova riproducibile esige correzione, modificare soltanto geometria/periodo/scale locali e documentare; niente indebolimento di fisica o test.
- Raggio C da x4650 verso destra, tre terrestri colpiti e volante escluso; test direzione contraria e costo 40. Prova bypass senza X/C lungo b01–b04. Mega da x6320 verso destra con riserva 100, X 2 s costo80, e10-e14 nella viewport reale, e15 fuori. Con onda 1.5s, raggio 270 non raggiunge l'intero gruppo. Limitazione carica se <80, downgrade originale, nessun drop duplicato. Mostrare HUD e dati reali, non hardcodare uccisione. Durante il playtest la camera e le pattuglie possono muoversi: spiegare target reali, non forzarli.
- S4, prova accesso 4/4 senza attacchi X/C e usando percorsi inferiori o in quota senza meccanismi obbligatori, su run reale; la retrocessione automatica da danno è normale. Energia 0 rifiuta input X/C su fixture non persistente, mentre pickup/luce possono ripristinarla durante una run. Verificare i 4 checkpoint reali, HUD 1/4..4/4, luce progressiva; eventuali cadute restano secondo motore.
- Portale chiuso a <4; con 4/4 attraversamento reale, posa assorbimento 22.1, nessun doppio evento. Ricordo09 18s, skip e replay, mappa 9/10 e 10 non avviabile; replay 09 riparte 50 e 0/4 con ponte intatto/gate chiuso. Non fingere boss o epilogo.
- Riduzione movimento/lampi, nessun errore console o 404 imprevisto, nessun polling per sprite. Verificare replay 03/04/05/06/07/08 (mover originali 03, ponti/pozze 04, archi/sigilli solo 05, combattimento 06, esplorazione 07, precision 08), nessuna radice corrotta in questi livelli o mappa, salvataggi invariati. In caso di difficoltà riportare limiti reali, non dichiarare completato senza le prove necessarie.

## 6. Consegna a utente

Creare `base/EMBERFALL_FASE_28_REPORT.md`: file aggiunti/modificati, test eseguiti e loro esiti, screenshot e prove di onda/raggio/mega, spine, sigillo/gate, ponte, mover e bypass, 4 checkpoint, radici corrotte e riduzione movimento, portale, ricordo09, mappa ed eventuali limiti o aggiustamenti. Aggiornare README e LORE correnti solo dopo verifiche. Fermarsi dopo fase 28; non procedere con 29 (1-10 Il Guardiano della Foresta, da progettare separatamente).

## Prompt breve da incollare in Cursor

Leggi integralmente base/EMBERFALL_FASE_28_LAYOUT_E_PROMPT.md. Ho estratto manualmente lo ZIP nella root D:\work\emberfall. Integra esclusivamente fase 28, forest-09 — Il Cuore Corrotto, usando JSON e file forniti. Stessa foresta, asset e animazioni fluidissime, sintesi di onda caricata/raggio/mega, ponte fragile, mover, spine, sigillo e gate opzionali, percorsi alternativi senza attacchi, 4 fiammelle/checkpoint, 15 nemici, 44 piante, 5 radici corrotte solo come decorazione locale e nuovo ricordo 09. Integra il renderer della corruzione e loader secondo il documento, solo in 09, senza collider o nuovo timer. Riusa sistemi già presenti; non alterare fisica o costi. Registra 09 e memoria09, collega 08→09, lascia 10 non registrato, nessun boss/epilogo. Preserva mappa V2, portale fisico, salvataggi e livelli precedenti. Esegui validatore, tutte le suite aggiornando solo assert obsoleti del catalogo effettivo, e playtest reale secondo PLAYTEST.md esclusivamente su http://emberfall.local. Verifica realmente tutti i meccanismi, i percorsi a luce insufficiente, i gruppi di combattimento, i 4 checkpoint, la grafica locale, portale, ricordo e mappa. Scrivi base/EMBERFALL_FASE_28_REPORT.md con esiti e limiti. Non procedere con fase 29.
