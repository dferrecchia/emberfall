# EMBERFALL — Fase 27: 1-8, La Selva Spezzata

## 1. Estrazione manuale (autore)

Estrarre lo ZIP direttamente in `D:\work\emberfall`, non in una sottocartella dello stesso nome dello ZIP. Le cartelle base, assets, js e tools devono essere unite alle omonime già esistenti. Il pacchetto contiene otto file nuovi, non sostituisce quelli precedenti. Verificare che `D:\work\emberfall\assets\worlds\forest\levels\forest-08.json` esista. Poi aprire il progetto in Cursor e incollare il prompt breve in fondo.

## 2. Scopo e direzione artistica

**Mondo 1 — Foresta dei Sussurri, schema 1-8 di 10.** Difficoltà 4/5 come da mappa V2 attuale. La vecchia fase 18 prevedeva sette schemi: è un documento storico, superato dalla decisione dell'autore di fare 4 mondi × 10 schemi. Il boss della foresta sarà 1-10, NON 1-8. Non sviluppare ora 1-9, 1-10 o altri mondi.

Dopo l'esplorazione di 1-7, la selva si spezza in profondi dislivelli, radici troncate e sentieri interrotti. Richiede tempismo e salti di precisione, ma continua nello stesso pack forest, palette, fondali parallax, animazioni originali, radici, cristalli, vegetazione e mostri. Non introdurre meccaniche nuove: le piattaforme mobili esistevano già in 1-3, i ponti fragili in 1-4. Ora si combinano nello stesso schema, con vie stabili inferiori. Niente nuova valuta, texture runtime, boss, potere, input, spine a sorpresa, sigilli o porte. Le immagini del pacchetto sono il concept artistico e il fondale illustrato del ricordo, non asset per collisioni o terreno.

| Dato | Valore |
|---|---:|
| World / viewport (px logici) | 6900 × 920 / 960 × 540 |
| Partenza | Scintilla, 50 luce |
| Fiammelle obbligatorie | 4, tutte su sponde permanenti |
| Piattaforme | 6 solidi, 15 one-way statiche (8 di recupero + 7 rami), 2 mobili |
| Ponti fragili | 2, supporti solo dal manifest interattivi |
| Nemici | 9 (6 terrestri, 3 volanti) |
| Raccolta | 52 pickup standard, valore nominale totale 910 |
| Vegetazione animata | 42 elementi del pack forest, 4 lightvine |
| Finale | portale fisico 22.1, Ricordo 08, nessun boss |

### Sei sezioni di gioco

| Tratta | Obiettivo | Geometria / dettaglio |
|---|---|---|
| x 0–1350 — Il ponte delle radici | S1 x850/y660; primo ponte fragile | Gap 1050–1350 (300 px), bridgeA x1200/y660 scale 1.0, ramo r01 a y730 sottostante. |
| x 1350–2790 — Il vuoto tra gli alberi | Aspetta e sali sulla prima piattaforma mobile | Gap 2350–2790 (440 px), moverA x2400→2630, y645, width 120, periodo 5.6 s, easing sinusoidale; r02a/y720, r02b/y730 come percorso inferiore. |
| x 2790–4060 — La corteccia spezzata | S2 x3000/y660; secondo ponte fragile | Gap 3750–4060 (310 px), bridgeB x3905/y660 scale 1.05, r03 a y725 sotto. |
| x 4060–5480 — Il passo sospeso | S3 x4280/y660; seconda piattaforma mobile | Gap 5000–5480 (480 px), moverB x5050→5310, y645, width 120, periodo 6.2 s, r04a/y720, r04b/y735 sotto. |
| x 5480–6370 — Gli ultimi gradini | S4 x5770/y660 | Gap 6070–6370 (300 px), due pietre permanenti r05a/y700 e r05b/y720, ultimi salti di precisione senza nemici. |
| x 6370–6900 — Oltre la selva | Portale x6750/y660 | Ultimo tratto tranquillo, nessun nemico, nessun boss. |

### Ponti e piattaforme mobili: usare esclusivamente le implementazioni originali

- Questione importante: il ponte non è un collider statico dentro `layout.platforms`. Usare `InteractiveSystem` e `fragile-bridge` già compilato. Supporto centrale reale dal manifest x −103 / larghezza 206 × scale, one-way; gli estremi sono terreno vero (niente supporti invisibili). Quando Ember vi atterra si avvia warning per 0.72s, supporto attivo fino al frame 8, disattivazione esattamente sul frame 9 della collapse, particelle/audio già implementati, stato broken fino al reset previsto dal motore. Camminare velocemente e saltare verso l'altra sponda, oppure lasciarsi cadere sull'appoggio stabile sotto: entrambe le possibilità sono verificate con input reali a 60Hz. Il ponte non si rigenera sotto ai piedi. Gli appoggi inferiori rimangono permanenti e tutti i 4 santuari sono raggiungibili anche con entrambi i ponti rotti.
- Mover A e B usano `movingOneWay` di compileForestLevel.js, asset `mobile_wood`, `createMover/updateMover` con movimento orizzontale sinusoidale e `carryRider/snapRider` nel loop Game già esistente. Rispettare l'ordine: update mover -> sincronizza collisioni -> carryRider -> movimento reale Ember -> snapRider -> interattivi -> sincronizza collisioni. Non creare una seconda copia del collider o una piattaforma statica sopra/sotto il tragitto (oltre agli appoggi deliberati). Nessuna timer per sprite, teletrasporto, trascinamento indipendente da fisica, accelerazione brusca, o aggancio quando il personaggio è sotto o non grounded. I due mover restano entro i rispettivi gap. Attendere sulle sponde, salire vicino alla partenza, restare a bordo, saltare all'arrivo. Il tragitto inferiore è sempre percorribile alternativamente.
- `precision.crossings` contiene metadati di progetto per le cinque fenditure, sponde, zone di attesa, ID del meccanismo e catene di recupero verificabili: è **solo reference**, non una nuova logica gameplay/UI. Sia i ponti che i mover sono opzionali per il completamento: le otto piattaforme inferiori sono una sfida di precisione vera, non invisibile o invulnerabile. Le sponde hanno 100px o più senza pattuglie vicino ai gap; 7 rami facoltativi sulle sponde permettono anche di aggirare i pochi mostri. Mai mettere checkpoint, santuari, pickup o vegetazione da raccogliere su superfici mobili o fragili; il compiler non lega pickup statici ai mover.
- S1 g01 x850/y660, checkpoint x790; S2 g03 x3000/y660, checkpoint x2950; S3 g04 x4280/y660, checkpoint x4210; S4 g05 x5770/y660, checkpoint x5700. Tutti sicuri e statici, 4 lightvine collegate. Se manca una fiammella, percorso reversibile anche dopo crollo, senza ponte o mover obbligatorio. Camera normale; l'utente può fallire un salto e spegnersi secondo logica esistente, ma la caduta al centro dei ponti è testata per atterrare sul ramo inferiore senza morte. Non promettere che ogni caduta nel vuoto sia innocua.

## 3. File del pacchetto (tutti nuovi)

- `base/EMBERFALL_FASE_27_LAYOUT_E_PROMPT.md`
- `base/forest-08-mockup.png` — concept 2172 × 724; solo reference artistica, non texture runtime e non geometria.
- `assets/worlds/forest/levels/forest-08.json` — layout canonico, coordinate piedi/base a terra, centro per volanti/pickup, top-left per piattaforme.
- `assets/worlds/forest/story/forest-08-story.json` — arrivo, 4 cue, uscita.
- `assets/worlds/forest/story/interludes/forest-memory-08/manifest.json`
- `assets/worlds/forest/story/interludes/forest-memory-08/distant-heartbeat.png` — sfondo originale 1672 × 941, niente Ember incorporato; sovrapponi sprite reale.
- `js/levels/forest08.js` — compilatore comune, difficulty 4, precision solo reference, next null.
- `tools/validate-forest-08.mjs` — validatore offline e installato.

## 4. Integrazione (Cursor)

Leggere `base/EMBERFALL_FASE_26_REPORT.md` e `PLAYTEST.md`. Il report conferma 1-7 vinto, 24 suite/186 test OK e 78 controlli installati del validatore. Non riscrivere il motore né alterare la progressione precedente.

1. In `js/worlds/forest/world.js` aggiungere `forest-08` a schemes: l'elenco deve essere 01..08. In `js/worlds/catalog.js` importare `forest08` da `../levels/forest08.js?v=f27` e registrarlo. In `js/levels/forest07.js` cambiare **solo** next da null a `{ worldId: 'forest', schemeId: 'forest-08' }`, lasciando difficulty 3 ed exploration. Conservare tutti i precedenti next, metadati tempio, pozze, puzzle e combattimento. forest08.next = null; nessun Prossimo schema fittizio.
2. Registrare `forest-memory-08` in `js/systems/InterludeRegistry.js` con `worldId:'forest', afterScheme:'forest-08', plannedNextScheme:'forest-09', manifest:worldInterludeManifestPath('forest','forest-memory-08')`. Il plannedNextScheme è solo metadato. Verificare che LevelStory carichi il nuovo story JSON e che il ricordo abbia autoplay solo dopo la prima vera vittoria, skip, replay da mappa. Ricordo 08 **Il battito lontano**, 8+9 s, due inquadrature morbide: «Sotto il silenzio delle radici, qualcosa continuava a battere.» / «Ember si avvicinò alla sua origine.» Ember idle sovrapposto a x.26 y.685, motes, zoom dolce, sottotitoli chiari, audio originale, nessuna voce. Rispettare reducedMotion.
3. Riutilizzare compileForestLevel.js e le pipeline già esistenti. Niente nuovo renderer, niente nuovi sprite: il mockup è reference visiva (rappresenta divaricazioni e meccanismi in modo illustrativo, non in scala). La geometria reale sta nel JSON. Mantieni i 4 stati luminosi di Ember, idle, corsa, salto, caduta, atterraggio, carica X, C, mega, retrocessione, dissolvenze, maschere sprite, particelle, audio e animazioni dei ponti. Gli appoggi fragili e mover hanno manifest/scale/periodi locali forniti, non cambiare asset globali o tempi di altri livelli. Rispetta reducedMotion e disegno del collider anche a 960×540. In caso di discordanza visiva tra sprite e superficie, regolare solo istanza locale/asset della stessa foresta, conservando collisione reale e annotando. Non fingere una piattaforma visibile dove non c'è appoggio. Non disegnare la fessura o il ponte statico del concept sopra al meccanismo reale.
4. Mappa V2 invariata in coordinate, dimensioni, 10 nodi, 4 mondi. Dopo 01..07 realmente completati 1-8 diventa avviabile e il percorso concluso animato; con sole 01..06 è locked; dopo vera vittoria 1-8, 8/10, memory08 rivedibile, 1-9..1-10 planned/non avviabili. Preservare fasi 22.1 (ingresso portale), 22.2 (mappa viva), 23 (pozze solo 04), 24 (temple decor e puzzle solo 05), 25 (combatStaging 06), 26 (exploration 07), tutta la campagna e salvataggi. Aggiornare cache bust dei moduli modificati lungo catena index/main/Game/catalog/world/forest07/registry senza alterare logica.
5. Non modificare CONFIG, fisica, input, collisioni, costi, energia, AI, animatori, hitbox, Game combat, drop, AssetManager, renderer, parallax, mappa V2, UI, audio o salvataggi salvo cambiamento strettamente necessario, motivato e verificato; l'intero livello è compatibile con dati e meccanismi originali. Niente nuovi asset per altri mondi. L'energia parte da 50, tutti i meccanismi X/C, downgrade, danno, reset e respawn sono immutati. Non accelerare Ember o allungare il salto per semplificare i test. Niente vittoria per numero di ponti attraversati, mover usati o nemici uccisi.

## 5. Verifiche e regressioni

Eseguire `node tools/validate-forest-08.mjs` (nel progetto installato) e `node tests/run.js`. Prima dell'installazione: **69 check offline passati** con il vero motore da D:, 46 percorsi statici orientati realmente eseguiti con `Ember.update` a 60Hz (46 salti, margine nominale minimo 50.5 px), 4 traversate sui ponti (entrambi e in entrambe le direzioni), 4 traversate mobili (imbarco, trasporto e sbarco in entrambe le direzioni), due cicli completi di trasporto rider, crollo frame 9 con caduta/atterraggio reale sul ramo inferiore e reset, 12s di pattuglie, checkpoint, porta/mappa/racconto. Riproduce l'ordine di Game per fisica e sistemi interattivi, ma non simula il danno durante il salto e non è un playtest browser. Dopo installazione si aggiungono 2 check sul modulo/registrazione (71 totali previsti, non dichiarare passati senza eseguirli).

Aggiungere suite `tests/forest08.test.js` in tests/run.js. Verificare entrambi i ponti: warning, frame 8 attivo, frame 9 rimozione supporto, reset, rami inferiori; entrambi mover: origine, fine, periodo sinusoidale, collisione, carry/snap, trasporto e sbarco; cinque gap reversibili senza meccanismi, aree nemici sicure, 4 fiammelle, portale, memory08, catalogo next07→08, 09 planned e HTTP. Aggiornare soltanto assert obsoleti del catalogo reale 01..07→01..08, forest07.next→08, file/recall 08 presenti e 09 assenti. Verificare forest02..07.test.js, interlude.test.js, map.test.js, menu.test.js, progression.test.js, worlds.test.js e validatore installato 07 (next 07 non più null; le sue fixture/staging rimangono coerenti). **HTTP:** tutte le prove che prima attendevano 08 404 devono verificare 08 200 e 09 404 sulla stessa origine, senza perdere la prova HTTP. Non fare replace globale dei numeri nel codice/test: le fixture per prerequisiti mancanti, registri parziali, progressi fittizi, locked, falso completamento, replay e memoria mantengono il significato. Non cancellare alcuno dei 186 test di fase 26; rieseguire validatori precedenti applicabili aggiornando solo aspettative obsolete riferite al catalogo effettivo.

### Playtest effettivo obbligatorio

Attenersi a PLAYTEST.md: sempre `http://emberfall.local` su medesima scheda e origine; mai localhost, mai Page.reload, niente riavvio Laragon/Apache, niente reset della campagna dell'utente o teletrasporto alla fine. In ogni controllo verificare URL. Se server non risponde, fermarsi e riportare esattamente il punto. Non falsificare l'esito.

- Mappa prima di giocare con 07 realmente vinto; 08 disponibile, 09 non. Per casi artificiali usare fixture non persistenti, senza scrivere sul salvataggio vero. Verificare 07 next 08 e ricordo07. Se 07 non fosse completato, non sbloccare artificialmente campagna.
- Entrare 08 dalla mappa; HUD Scintilla, energia 50 e 0/4. Valutare fluidità dell'idle, corsa, salto/caduta/atterraggio, attacchi, leggibilità delle cinque fenditure, radici e pietre stabili, parallax e camera. Controllare pivot di piante e ponte, ombre/luci, appoggi anche sotto il percorso principale. Nessun nemico sulle piattaforme dinamiche o nell'area di attesa.
- S1 e bridgeA: accensione e respawn sicuro, saltare su ponte, osservare warning/crepe e passare prima del crollo. In una seconda prova lasciare crollare con Ember sul centro, verificare caduta/atterraggio su r01 (senza teletrasporto né invulnerabilità), saltare alla sponda opposta; tornare indietro anche a ponte rotto. Prova di reset a checkpoint/replay coerente con il motore. Controllare supporto frame 8/9 tramite dati reali, non un'animazione scollegata dal collider; audio una volta, no ponte rigenerato in partita.
- moverA: aspettare su sponda, saltare su piattaforma in movimento, osservare aggancio grounded, ciclo regolare 5.6s, assenza di scivolamento/jitter, saltare sulla sponda opposta, ritorno. Prova caduta/discesa e attraversamento inferiore r02a→r02b. Il mover non deve trascinare Ember mentre è in aria o sotto di esso, non deve schiacciare o superare le sponde.
- S2 e bridgeB: ripetere percorso veloce e caduta sul ramo r03, ritorno a ponte già rotto. S3 e moverB: verificare distanza diversa e periodo 6.2s, imbarco/sbarco in entrambi i sensi, percorso basso r04a→r04b e respawn sicuro. Valutare leggibilità delle piattaforme sottostanti e dei pickup statici. Se un salto ha un problema riproducibile, correggere soltanto geometria/periodo/scale locali nel JSON, rieseguire validatore e spiegare motivazione. Non indebolire test o fisica.
- S4 e ultimi gradini: salto g05→r05a→r05b→g06 e ritorno fattibile. In prova separata, verificare anche percorso attraverso tutti gli appoggi inferiori, senza usare attacchi e con ponti crollati dove necessario. Le raccolte possono restituire energia; la prova di rifiuto X/C a energia 0 va fatta con fixture non persistente, non occorre imporre energia zero durante ogni salto. Il danno da collisione/scintilla spenta e la retrocessione automatica sono normali; non dare invulnerabilità o energia infinita. Quattro checkpoint reali, HUD 1/4..4/4 e aumento graduale dell'illuminazione.
- Portale chiuso a <4; con 4/4 attraversamento reale, posa assorbimento 22.1, nessun doppio evento. Ricordo08 17s, skip e replay, mappa 8/10 e 09 non avviabile; replay 08 riparte 50 e 0/4 con ponti intatti. Non creare 09 o boss.
- Riduzione movimento/lampi, nessun errore console o 404 imprevisto, nessun polling per sprite. Verificare replay 03/04/05/06/07 (mover originali 03, ponti/pozze 04, archi/sigilli solo 05, combattimento 06, esplorazione 07), mappa animata, salvataggi invariati. In caso di difficoltà riportare limiti reali, non dichiarare completato senza effettuare le prove necessarie.

## 6. Consegna a utente

Creare `base/EMBERFALL_FASE_27_REPORT.md`: file aggiunti/modificati, test eseguiti e loro esiti, screenshot e prove dei due ponti (warning, frame9, caduta, ramo di recupero, stato broken/reset), due mover (imbarco, trasporto, sbarco, ritorno e percorsi inferiori), gradini finali, 4 checkpoint, portale, ricordo08, mappa ed eventuali limiti o aggiustamenti. Aggiornare README e LORE correnti solo dopo verifiche. Fermarsi dopo fase 27; non procedere con 28 (1-9 Il Cuore Corrotto).

## Prompt breve da incollare in Cursor

Leggi integralmente base/EMBERFALL_FASE_27_LAYOUT_E_PROMPT.md. Ho estratto manualmente lo ZIP nella root D:\work\emberfall. Integra esclusivamente fase 27, forest-08 — La Selva Spezzata, usando JSON e file forniti. Stessa foresta, asset e animazioni fluidissime, due ponti fragili, due piattaforme mobili, otto appoggi inferiori statici, quattro fiammelle/checkpoint, nove nemici, 42 piante e nuovo ricordo 08. Riusa i sistemi già presenti; non alterare fisica o costi. Registra 08 e memoria08, collega 07→08, lascia 09 non registrato e nessun boss. Preserva mappa V2, portale fisico, salvataggi e livelli precedenti. Esegui validatore, tutte le suite aggiornando solo assert obsoleti del catalogo effettivo, e playtest reale secondo PLAYTEST.md esclusivamente su http://emberfall.local. Verifica realmente warning/crollo frame 9 e appoggi inferiori, imbarco/trasporto/sbarco dei mover, passaggio reversibile senza meccanismi obbligatori, 4 checkpoint, portale, ricordo e mappa; scrivi base/EMBERFALL_FASE_27_REPORT.md con esiti e limiti. Non procedere con fase 28.
