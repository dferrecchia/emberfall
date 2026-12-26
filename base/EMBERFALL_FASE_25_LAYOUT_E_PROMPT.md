# EMBERFALL — Fase 25: 1-6, Il Sentiero delle Ombre

## 1. Installazione manuale (utente)

Estrarre lo ZIP direttamente in `D:\work\emberfall`, **non** in una nuova sottocartella dello stesso nome dello ZIP. Le cartelle base, assets, js e tools devono essere unite alle omonime già esistenti. Non rimuovere o sostituire i file precedenti: l'archivio contiene otto file nuovi. Verificare che `D:\work\emberfall\assets\worlds\forest\levels\forest-06.json` esista. Poi aprire il progetto in Cursor e incollare il prompt breve in fondo.

## 2. Direzione artistica e gameplay

Sesto dei dieci schemi del Mondo 1, **Foresta dei Sussurri**. Difficoltà 3/5 come da mappa V2. Stessa identità eterea/cartoon, colori, radici, foresta, parallax, nemici, vegetazione animata e VFX delle fasi precedenti. Nessuna nuova ambientazione, nessun boss, nessuna nuova meccanica di attacco. Il mockup `base/forest-06-mockup.png` è *solo* un riferimento artistico, contiene una rappresentazione illustrativa di un ponte e una diversa composizione: non è una mappa, non importarlo come texture, non ricostruire il ponte. La geometria reale è il JSON.

| Dato | Valore |
|---|---|
| World logico / viewport | 6000 × 900 / 960 × 540 |
| Partenza | Scintilla, 50 luce |
| Fiammelle obbligatorie | 4, tutte con checkpoint statici |
| Piattaforme | 6 sezioni di terra + 20 radici/pietre one-way opzionali |
| Nemici | 17 (11 terrestri, 6 volanti); tutti già del pack forest |
| Luce | 48 oggetti, valore nominale totale 850 (non tutto in una sola barra) |
| Vegetazione | 33 decorazioni esistenti, di cui 4 lightvine legate ai santuari |
| Finale | portale fisico 22.1, Ricordo 06, nessun boss (solo 1-10) |

### Progressione lungo il sentiero

1. x 0–960: due ombre separate; pressione breve di X, 10 luce, raggio 75. A x385 piedi y680, e01 in portata, e02 fuori portata. Alternativa: saltare sui rami statici.
2. x 960–1960: S1 a x1100. Due terrestri e un pipistrello attorno a x1510; riserva 50 a x1220/1290 (prima del gruppo). Carica X circa 1 s, costo 45, raggio 185. Può colpire e03/e04/e05 da x1510. Non imporre carica o uccisioni: salta o passa nel momento utile.
3. x 1960–3210: S2 a x2080. Riserva 50 a x2230/2280, stand illustrativo x2350 guardando a destra. C costa 40, fascio lungo 720 e largo 28 colpisce e06/e07/e08 a terra; e09 vola più in alto e non è bersaglio del fascio. Radici alternative.
4. x 3210–4510: S3 a x3340. Riserva 100 (25+50+25 a x3460/3520/3580). Stand x3660, orientato a destra: X 2 s, costo 80, **mega onda** sui nemici realmente inquadrati e10..e14. Alcuni oltre il raggio 270. e15 è oltre la voragine, inizialmente fuori dalla viewport, non va colpito dalla mega. La posizione della camera dipende realmente da Ember: non forzare l'inquadratura, non scrivere una lista di bersagli hardcoded.
5. x 4510–5450: e15/e16/e17 e passaggi opzionali; S4 a x5190 oltre le pattuglie. Ultimo checkpoint. Scelta libera di saltare o combattere.
6. x 5450–6000: zona finale senza nemici. Portale x5850 piedi y680, apre solo a 4/4, ingresso fisico già implementato. Nessun boss, nessun contatore di uccisioni.

Il giocatore non deve essere costretto a usare X o C per proseguire. I cinque salti a terra sono tutti da 100/110 pixel, e le catene superiori costituiscono percorsi statici e facoltativi. Il modello matematico verifica la raggiungibilità e il margine, non sostituisce la prova reale evitando i nemici: con energia zero la collisione può spegnere Ember, perciò salti, tempi delle pattuglie e percorso alternativo devono risultare fattibili. Non dare invulnerabilità, rigenerazione gratuita o respawn diversi.

## 3. File del pacchetto (tutti nuovi)

- `base/EMBERFALL_FASE_25_LAYOUT_E_PROMPT.md`
- `base/forest-06-mockup.png` — concept 2172 × 724, non runtime
- `assets/worlds/forest/levels/forest-06.json` — layout canonico, coordinate piedi/base per terra, centro per volanti/pickup, top-left per piattaforme
- `assets/worlds/forest/story/forest-06-story.json` — arrivo, 4 cue, uscita
- `assets/worlds/forest/story/interludes/forest-memory-06/manifest.json`
- `assets/worlds/forest/story/interludes/forest-memory-06/forgotten-trail.png` — sfondo originale 1672 × 941, senza Ember incorporato; sovrapponi l'idle originale e le particelle.
- `js/levels/forest06.js` — compila layout con motore esistente, metadati combatStaging solo reference, next null
- `tools/validate-forest-06.mjs` — validatore offline e post-installazione

## 4. Integrazione (Cursor)

Leggere `base/EMBERFALL_FASE_24_REPORT.md` e `PLAYTEST.md`. Preservare tutto ciò che funziona.

1. In `js/worlds/forest/world.js` aggiungere `forest-06` a schemes: l'elenco deve essere 01..06. In `js/worlds/catalog.js` importare `forest06` da `../levels/forest06.js?v=f25` e registrarlo. In `js/levels/forest05.js` cambiare **solo** next da null a `{ worldId: 'forest', schemeId: 'forest-06' }`, lasciando difficulty 3, templeRuins, lightPuzzles, hints e tutti i puzzle. Non creare forest-07 o boss. forest06.next = null; nessun Prossimo schema fittizio.
2. Registrare `forest-memory-06` in `js/systems/InterludeRegistry.js` con `worldId:'forest', afterScheme:'forest-06', plannedNextScheme:'forest-07', manifest:worldInterludeManifestPath('forest','forest-memory-06')`. Il plannedNextScheme è solo metadato. Verificare che LevelStory carichi il nuovo story JSON e che il ricordo abbia autoplay solo dopo la prima vera vittoria, skip, replay da mappa. Ricordo 06 *La traccia dimenticata*: 7,5s + 8,5s, due inquadrature dolci del medesimo sfondo, Ember idle sovrapposto, riuso audio originale, nessuna voce. Testare con riduzione del movimento.
3. Non alterare CONFIG, fisica, input, collisioni, costi, energia, AI, animatori, hitbox, Game combat, drop, AssetManager, renderer, parallax, mappa V2, UI, audio o salvataggi salvo cambiamento strettamente necessario, motivato e verificato. Il layout usa `compileForestLevel` già presente e i manifest forest. Non duplicare texture o introdurre world2. Non usare combatStaging per influire sul gameplay: è un riferimento geometrico e per test. Il raggio C ha il normale costo 40 e clipping; X ha costi originali 10, 25, 45, 65, 80 rispettivamente a 0, 0,5, 1, 1,5, 2 s. A carica massima la mega colpisce solo nemici nella viewport reale del frame di rilascio; l'eventuale onda automatica di downgrade resta quella originale (raggio 110). Nessuna emissione con energia insufficiente; non abbassare il costo. Niente timer animazioni per ogni nemico o nuovi sprite; riuso dei frame già fluidi, nessuna sostituzione. Tutte le fiammelle e i pickup restano correttamente ancorati.
4. Mappa V2 immutata (10 nodi, 4 mondi). Dopo 01..05 realmente completati, rendere 1-6 avviabile e freccia/percorso animato; con sole 01..04 è locked; dopo vera vittoria 06, 6/10, memory06 rivedibile, 1-7..1-10 planned/non avviabili. Conservare fasi 22.1 (ingresso portale), 22.2 (mappa viva), 23 (pozze solo 04), 24 (temple decor e puzzle solo 05), tutte le progressioni e i salvataggi. Aggiornare cache bust dei moduli modificati lungo catena index/main/Game/catalog/world/forest05/registry senza alterare logica.

## 5. Verifiche e regressioni

Eseguire `node tools/validate-forest-06.mjs` (nel progetto installato) e `node tests/run.js`. Prima dell'installazione: 76 check offline passati usando il vero motore da D:, dei quali 60 sui salti bidirezionali, margine minimo nominale 38 px. Include istanze reali del registry, campionamento AI 12s a 60Hz con verifica ogni 0,1s, target X/C/mega, camera, costo, checkpoint, porta e storia. Dopo installazione si aggiungono 2 check sul modulo/registrazione (78 totali previsti, non dichiarare passati senza eseguirli).

Aggiungere suite `tests/forest06.test.js` a tests/run.js: usare helper esistenti, verificare stage e regole, memoria, unlock 06, next 05→06, 07 planned, sorgenti servite via HTTP. Aggiornare gli assert dei test precedenti che parlano del catalogo reale 01..05 a 01..06, forest05.next a 06, 06 presente e memory06 registrato, 07 non presente. In particolare verificare **forest02.test.js, forest03.test.js, forest04.test.js, forest05.test.js, interlude.test.js, map.test.js, menu.test.js, worlds.test.js, progression.test.js** e i validatori precedenti. Non sostituire indiscriminatamente 05/06 nei dati delle fixture: i test per prerequisiti mancanti, registro ipotetico, locked, falso completamento, progressione interrotta e ricordi di ciascuno schema devono restare significativi. Gli HTTP di forest03/04/05 che richiedono 06 404 devono ora verificare 06 200 e **07 404** sulla stessa origine. I test originali erano 22 suite / 164 test; non eliminarli o ridurre copertura. Rilanciare i validatori precedenti applicabili, aggiornando solo aspettative obsolete di catalogo reale.

### Playtest effettivo obbligatorio (non sostituirlo con fixture)

Attenersi a PLAYTEST.md: sempre `http://emberfall.local` su medesima scheda e origine; mai localhost, mai Page.reload, niente riavvio Laragon/Apache, niente reset della campagna dell'utente o teletrasporto alla fine. In ogni controllo verificare URL. Se server non risponde, fermarsi e riportare esattamente il punto. Non falsificare l'esito.

- Mappa prima di giocare con 05 realmente vinto; 06 disponibile, 07 non. Per casi artificiali usare fixture non persistenti, senza scrivere sul salvataggio vero. Verificare 05 next 06 e ricordo05. Spiegare se la campagna esistente non permette ancora 06.
- Entrare 06 da mappa; HUD Scintilla, energia 50 e 0/4. Valutare fluidità dell'idle e corsa, lampeggi, leggibilità dei rami; tutte le animazioni dei nemici e vegetazione originali. Correggere solo posizione/asset locale dello stesso pack se serve; niente nuovo gameplay.
- X breve nella prima zona: costo 10 e colpo ad e01, e02 fuori portata, verifica animazione. Con X circa 1s da x1510: costo 45 e 3 bersagli, timing e pattuglie reali. Con C da x2350: costo 40, tre nemici terrestri colpiti, pipistrello fuori fascio, anche prova direzione contraria.
- Riserva 100 prima di x3660. Verificare X a 2s, costo 80, bersagli effettivi della viewport (escluso e15 fuori schermo), effetto mega vs onda 1,5s, carica limitata se <80, eventuale downgrade senza duplicazione delle uccisioni e dei drop. Screenshot dei quattro casi. Se timing/camera differiscono, riportare posizioni e frame; non forzare bersagli.
- Testare i quattro checkpoint realmente, HUD 1/4..4/4 e aumento graduale dell'illuminazione, lightvine locale e respawn sicuro. Attacchi con zero luce rifiutati, e provare passaggio zero-energia/nessun attacco nelle cinque zone con movimento/rami, saltando o aspettando le pattuglie. Il controllo matematico non garantisce assenza di collisioni durante il salto: verificare i salti in gioco. Se un ramo crea un passaggio inevitabilmente letale, modificare soltanto la posizione locale di ledge/volo nel JSON, aggiornare i test per la geometria corretta e spiegare motivazione. Non svuotare livello o modificare fisica.
- Portale chiuso a <4; con 4/4 attraversamento reale, posa assorbimento 22.1, nessun doppio evento. Verificare ricordo06 16s, skip e replay, mappa 6/10 e 07 non avviabile. Replay 06 riparte con 50 luce e 0/4.
- Riduzione movimento/lampi, nessun errore console o 404 imprevisto, nessun polling per sprite. Verificare anche 04 e 05 (pozze/archi/sigilli solo nei livelli già previsti), mappa animata e salvataggi invariati.

## 6. Consegna a utente

Creare `base/EMBERFALL_FASE_25_REPORT.md`: file aggiunti/modificati, test effettivamente eseguiti e loro esiti, screenshot e prove dei 4 attacchi, percorso senza attacchi, 4 checkpoint, portale, ricordo 06, mappa, eventuali limiti o aggiustamenti. Se una prova non è stata eseguita, indicare perché e non assegnare stato completato. Aggiornare README solo dopo verifiche. Fermarsi dopo fase 25; non procedere con 26.

## Prompt breve da incollare in Cursor

Leggi integralmente base/EMBERFALL_FASE_25_LAYOUT_E_PROMPT.md. Ho estratto manualmente lo ZIP nella root D:\work\emberfall. Integra esclusivamente fase 25, forest-06 — Il Sentiero delle Ombre, usando il JSON e i file forniti. Stessa foresta, asset e animazioni fluidissime, quattro situazioni di combattimento (X breve, X caricato, C, mega onda), 4 fiammelle/checkpoint, percorsi alternativi senza attacchi, 17 nemici esistenti, nuovo ricordo 06. Registra 06 e memoria06, collega 05→06, lascia 07 non registrato e nessun boss. Non modificare meccaniche, fisica, costi, mappa V2, progressi salvati o livelli precedenti. Esegui validatore, tutte le suite aggiornando solo assert obsoleti del catalogo effettivo, e playtest reale secondo PLAYTEST.md esclusivamente su http://emberfall.local. Verifica realmente onda/raggio/mega, energia zero, checkpoint, portale fisico, ricordo e mappa; scrivi base/EMBERFALL_FASE_25_REPORT.md con esiti e limiti. Non procedere con fase 26.
