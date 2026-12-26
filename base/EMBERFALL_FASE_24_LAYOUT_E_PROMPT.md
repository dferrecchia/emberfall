# EMBERFALL — Fase 24: Il tempio dimenticato (1-5)

## Stato e obiettivo

L'utente ha confermato l'integrazione di 1-4. Sono stati verificati nel progetto: forest04 registrato, forest03.next→forest04, memoria04 registrata, renderer pozze presente e validatore installato 83/83. Il report `base/EMBERFALL_FASE_23_REPORT.md` non era presente; eseguendo `node tests/run.js` da qui le suite forest03 e forest04 sono arrivate alle richieste HTTP di `emberfall.local` e hanno restituito `fetch failed`. Le altre suite hanno passato i controlli; **non dichiarare il collaudo browser della fase precedente già verificato**. Cursor deve controllare il dominio esistente prima del playtest, recuperare il report se mancante e ripetere i controlli HTTP senza cambiare URL, origine o riavviare il server. Se il sito non risponde, segnalare il blocco all'utente, non inventare esiti.

Realizzare esclusivamente **forest-05**, quinto dei dieci schemi del mondo 1, Foresta dei Sussurri (4 mondi × 10 schemi; boss soltanto al decimo). Nuova zona nello STESSO mondo. La foresta continua tra ruderi, pietre, radici e incisioni. Riutilizzare pack, palette, fondali parallax, nemici, vegetazione, audio, HUD, sprite con tutti gli stati luminosi e animazioni originali. L'immagine panoramica `base/forest-05-mockup.png` è un concept, non un fondale da importare né un layout geometrico (eventuali ponti/spine illustrati non sono meccaniche di questo schema). Coordinate e regole canoniche in `forest-05.json`.

**Focus di game design:** il raggio C è utile per risolvere tre enigmi distinti di allineamento e linea di vista usando i **sigilli e i varchi già implementati**. Niente rimbalzo, specchi, segnali extra, sequenze arbitrarie o blocchi obbligatori che consumano energia. Le tre porte danno percorsi alternativi e ricompense; il giocatore può raggiungere tutti i santuari anche a energia 0, aggirandole. Non modificare la fisica o i costi: C costa 40 unità, lunghezza 720, larghezza 28, cooldown esistente. Difficoltà V2 3/5, coerente con nodo 1-5. Portale fisico 22.1, mappa viva 22.2, pozze fase 23 limitate a forest-04: tutto preservato.

## Dati del nuovo schema

| Voce | Valore |
|---|---|
| Identificativo | forest-05 / forest |
| Dimensioni | 5580 × 900 pixel logici; viewport 960 × 540 |
| Energia iniziale | 50, Scintilla |
| Santuari | 4 obbligatori: due a terra, due in quota, checkpoint statici |
| Terreno e supporti | 5 segmenti solidi, 24 one-way statiche, incluse piattaforme di pietra già nell'atlante originale |
| Puzzle | 3 sigilli / 3 varchi indipendenti, facoltativi |
| Nemici | 7 terrestri + 3 volanti, solo nemici originali della foresta |
| Pickup | 43, 845 energia teorica complessiva (10/25/50), distribuiti e in parte facoltativi |
| Decorazioni | 29 vegetazioni esistenti, 4 archi decorativi tramite UN nuovo sprite trasparente |
| Portale | x 5430, y 680, scala .74, supporto g05; 4/4 richiesto |
| Ricordo | forest-memory-05, Gli antichi custodi, 17 secondi |

### Percorso

1. **0–920 — L'antico ingresso.** Spawn x120/y680, riserva iniziale e camera sicura senza nemici. Pedra di mira A x400/y620, sigillo a x565/y680, gate A x665/y620. C verso destra colpisce il disco. Apri la porta, raccogli la ricompensa (50 luce) sul ramo; oppure continua via terreno sotto il gate. Prima fiammella x850/y680, checkpoint x817. Primo varco 100 px.
2. **920–2090 — La galleria dei sigilli.** Salita a gradini b01→b02→bStand (y520), bersaglio B x1545 su bSigilShelf y580, porta B x1650/y520. Mira da x1430, C verso destra. Sul ripiano bReward (x1700..1850/y520) secondo santuario x1790, checkpoint x1752, riserva facoltativa. Se non hai luce, passa a terra fino a destra, sali da bRight1 e bRight2 sul ripiano, rimanendo sul lato già accessibile. Lo stesso vale se vuoi tornare indietro. Nessun gate sul suolo.
3. **2090–3230 — La camera del riflesso.** VARIAZIONE: arriva al piedistallo di mira da destra (cR1→cR2→cStand, x2830/y550), guarda a sinistra e C verso sigillo C x2660/y610, porta C x2550/y550. Il santuario è sul lato sinistro in cReward, x2410/y550, checkpoint x2375. Il percorso a luce zero è g03→cL1→cL2→cReward da sinistra, senza passare attraverso il gate. Non obbligare l'utente a tornare sulla zona iniziale se sceglie la via a sinistra. Variante proprio per insegnare a usare entrambe le direzioni del raggio.
4. **3230–4470 — Il passaggio degli antichi custodi.** Riserva di energia di 25 + 50 + 25 nelle vicinanze di x3380/3440/3500; tre nemici terrestri allineati e colpibili da x3520/y680 con raggio verso destra. Un volante separato e pattuglia dopo il gruppo. Cinque rami di pietra/legno d01..d05 consentono il percorso superiore senza attaccare. Il gruppo non è un gate: uccisioni non obbligatorie.
5. **4470–5580 — La sala dell'affresco.** Ultimo varco ordinario 110 px, quarto santuario x4950/y680 e checkpoint x4880. Zona finale senza nemici o trappole. Portale x5430, ingresso fisico e sequenza 22.1 con quattro fiammelle.

### Le geometrie dei puzzle sono calcolate per il vero motore

`beamRect` usa centro `ember.y + ember.h*.42`: da piedi a y620/520/550 con corpo 36, centro raggio rispettivamente y599.12/499.12/529.12. Il manifest del sigillo ha `target.cy=-148`, scala .55: la base 60 px più bassa produce centro y598.6/498.6/528.6 (differenza 0,52 px). Il varco ha `closedBlock` reale e scala .68; interrompe il raggio **dopo** il sigillo dalla direzione corretta. Dal lato sbagliato, il varco chiuso intercetta il raggio prima del disco. Ogni disco ha esattamente il proprio `gateId`, non condividere le porte. Il renderer marker non è un trigger: la posizione di mira è un suggerimento, qualunque raggio reale ben allineato deve attivare il disco. Dopo attivazione, il collider sparisce esattamente dal frame 11 già previsto, non prima. `resetTransient` preserva l'apertura secondo politica esistente, replay/resetAll ripristina. Verificato questo comportamento offline con InteractiveSystem reale, `beamRect`, `clipBeamByWalls` e manifest originali, e tutti i 64 salti bidirezionali (margine nominale minimo 38 px). La prova giocata è comunque obbligatoria.

## Storia: Gli antichi custodi

L'antico affresco mostra simbolicamente custodi della luce attorno al fuoco originario. Nessuna rivelazione definitiva sull'origine del Grande Silenzio, nessun antagonista definito o Ember predestinato. Si aggiunge un nuovo frammento di storia tra 1-5 e 1-6, non si modifica il precedente. Due beat (8 + 9 secondi):

> Un tempo, antichi custodi vegliavano sul fuoco del mondo.

> Quando il grande splendore svanì, persino i suoi custodi caddero.

L'illustrazione 1672×941 non contiene Ember dipinto; il player di ricordi sovrappone lo sprite vero idle Scintilla sul piano sinistro x=.26 y=.685. Riutilizzare il sistema di playback, audio, skip, reducedMotion, ricordi non bloccanti. Sblocco solo dopo 4/4 e vittoria reale dal portale; autoplay una volta, rivedibile dalla mappa. `plannedNextScheme: forest-06` è metadato: non registrare forest-06 o avviare contenuti futuri. Le cue durante schema sono in `forest-05-story.json`.

## Installazione manuale (già effettuata se stai leggendo il file nel progetto)

Estrarre lo ZIP direttamente in `D:\work\emberfall`. Tutti i dieci nuovi file hanno path relativi al progetto, senza wrapper, senza sovrascrivere originali. Cursor non deve estrarli o spostarli.

| File | Funzione |
|---|---|
| `base/EMBERFALL_FASE_24_LAYOUT_E_PROMPT.md` | Documento di fase |
| `base/forest-05-mockup.png` | Concept 2172×724, riferimento visivo, non runtime |
| `assets/worlds/forest/levels/forest-05.json` | Layout dati |
| `assets/worlds/forest/story/forest-05-story.json` | Story cues |
| `assets/worlds/forest/story/interludes/forest-memory-05/manifest.json` | Ricordo 05 |
| `assets/worlds/forest/story/interludes/forest-memory-05/ancient-guardians.png` | Fondale del ricordo |
| `assets/worlds/forest/decorations/temple/ancient-arch.png` | Nuovo sprite originale 1254×1254 RGBA, centro e contorni trasparenti |
| `js/levels/forest05.js` | Modulo di livello e metadata grafici |
| `js/render/ForestTempleRenderer.js` | Rovine decorative e indicazione di mira; culling e reducedMotion |
| `tools/validate-forest-05.mjs` | Validazione reale dati/engine |

## Prompt operativo dettagliato per Cursor

### 1 — Controlli preliminari

Leggi README, `PLAYTEST.md`, e report delle fasi precedenti. L'utente ha integrato 1-4 ma mancava il report e da qui HTTP non raggiungibile: verifica in ambiente Cursor il sito, completa/report 23 se necessario, poi continua. Esegui `node tests/run.js` baseline e `node tools/validate-forest-05.mjs`, che deve dare **89 checks passed** dopo estrazione (88 contro engine esistente + import modulo vero). Non ignorare `fetch failed`: controlla l'unica origine autorizzata `http://emberfall.local`, se non disponibile segnala l'utente; non cambiare host/porta e non riavviare Laragon/Apache. Non alterare file 22.1, 22.2, 23 se non bug confermato e report. Non modificare i file per saltare artificialmente test HTTP.

### 2 — Integra layout usando motore originale

Importa forest05.js e riusa compileForestLevel.js: il JSON è canonico, nessuna duplicazione di un template hardcoded da 1-1. Gli attori a terra sono ancorati a piedi/base, volanti/pickup centro, piattaforme top-left. Usa le pietre dell'atlante (`stone_small/medium/wide`) come ripiani one-way già compilati; nessuna collisione nuova per l'arco decorativo. Verifica appoggi e disegno realmente; se una pietra one-way visivamente non risulta leggibile, usa una pietra o radice dello stesso pack che rispetti identico collider. Non modificare CONFIG. Non aggiungere altri sigilli, gate, nemici, ponte, spine, boss o ambientazione nuova.

Le tre coppie sono indipendenti e già compatibili con `compileInteractive`, manifest, `InteractiveSystem`, `InteractiveRenderer`; niente teletrasporto, timing arbitrario, trigger a terra o attivazione col contatto/onda X. Usa il raggio vero alla posizione del frame di emissione, `clipBeamByWalls` prima di `tryBeam`, costo unico normale di C. Testa il bersaglio con hitbox e VFX: apertura soltanto se confermato colpo, animazione di accensione del sigillo completa e sincronizzata con apertura del gate, collisione rimossa a frame 11, audio originale, niente flash globale. Nessun secondo effetto duplicato. Il percorso a terra sotto i gate deve restare aperto (nel JSON 60/160/130 px tra terra e porta). I checkpoint S2 e S3 stanno su piattaforme permanenti one-way: verifica respawn stabile, nessun respawn dentro porta o sotto pietra, ritorno anche a porta chiusa. Danni, fisica, costi, 50 start e raccolta non modificati. La riserva da 100 prima dei nemici è deterministica. Rispetta reducedMotion e tutte le forme di Ember. Nessuna porta o richiesta obbligatoria se energia esaurita.

### 3 — Nuovo elemento artistico locale: arco del tempio

Il PNG RGBA `assets/worlds/forest/decorations/temple/ancient-arch.png` è una **decorazione di world forest, utilizzata soltanto nello schema 1-5**, non uno sprite portal/gate e non un oggetto interattivo. L'alpha esterno e interno è realmente trasparente. `ForestTempleRenderer.js` usa source crop [44,84,1170,1084] misurato con margine; niente stretching/distorsione o crop del disegno. Le quattro istanze in layout.templeRuins sono ancorate base al terreno; mantieni layering/tinta per leggere bene le piattaforme. Nessuna collisione, occlusione raggio, santuari o pericolo associati. No asset del tempio negli altri tre mondi o negli schemi 01..04. Non rendere obbligatorio il file per caricare il livello: se mancante rendere omesso il fondale decorativo senza errore di progressione.

In `js/worlds/forest/world.js`, aggiungi un descrittore locale, ad es.:

```js
templeDecor: {
  worldId: 'forest',
  arch: { key: 'forest-temple-ancient-arch', file: 'assets/worlds/forest/decorations/temple/ancient-arch.png' },
},
```

Nell'AssetManager, aggiungi opzionale `_loadWorldTempleDecor(world)` ai Promise del `loadWorld(world)`, con guard `world.id === world.templeDecor?.worldId` e path reale. Usa `_loadImage(key,file)` come già esiste, che salva immagine nella `images` map e risolve `null` in caso di errore. Non aggiungere un readiness flag globale: asset non critico. In `_clearWorldAssets()` rimuovi la chiave `forest-temple-ancient-arch` per evitare leak tra mondi. Carica una sola volta nella sessione world, nessuna fetch per frame. Se preferisci il loader decorazioni esistente, adattalo rispettando queste regole.

In Game.js importa dal renderer:

```js
import { TEMPLE_ARCH_KEY, drawForestTempleRuins, drawTempleAimMarks } from '../render/ForestTempleRenderer.js?v=f24';
```

Nel render reale **dopo** `this.world.drawBackground(...)` e **prima** `this.world.drawPlatforms(...)`:

```js
if (this.level?.schemeId === 'forest-05') {
  drawForestTempleRuins(ctx, camera, this.level.templeRuins,
    this.assets.get(TEMPLE_ARCH_KEY), {
      globalLight: light, viewW: CONFIG.canvas.width, viewH: CONFIG.canvas.height,
    });
}
```

Subito dopo drawPlatforms, prima drawForeground, nel passaggio dove 1-4 disegna le pozze, aggiungi per 05 (senza alterare 04):

```js
if (this.level?.schemeId === 'forest-05') {
  drawTempleAimMarks(ctx, camera, this.level.lightPuzzles, this.interactives?.items, {
    time: this.time, reducedMotion: this.reducedFx,
    viewW: CONFIG.canvas.width, viewH: CONFIG.canvas.height,
  });
}
```

Incisioni discrete (piccole frecce direzionali, non cerchio o click) nei punti A/B/C, facoltative: C funziona da qualsiasi posizione realmente allineata. La tinta indica solo `sigil.activated`, non falsa disponibilità né vittoria; niente marker fuorviante se assets interactives non caricati. Rendering con un unico frame loop, culling, nessuna animazione forte o timer indipendente; le rovine sono statiche, gli effetti e il mondo animato rimangono fluidi. Verifica che il vero portale non sia confuso con un arco di sfondo. Il marker e la rovina non devono coprire nemico o sigillo. Mantieni camera x/y e riduzione del movimento. Se un marker cade troppo basso/alto con disegno pietra, calibra la sola grafica non la hitbox o il raggio.

### 4 — Catalogo, mappa, storia

- Estendi `forest/world.js` schemes a ['forest-01','forest-02','forest-03','forest-04','forest-05']; importa e registra forest05 in catalog.js. `forest04.next = {worldId:'forest',schemeId:'forest-05'}`; `forest05.next=null`. Mantieni originali 01..03, conservare `difficulty:2` e visualPools 04.
- Registra `forest-memory-05` in InterludeRegistry con helper `worldInterludeManifestPath('forest','forest-memory-05')`, afterScheme 05, plannedNextScheme 06. Il Game carica in automatico story 05 dal catalogo, verifica il binding. Non creare file fittizi di 06 o boss/epilogo.
- Mappa V2 invariata in coordinate, dimensioni, 10 nodi e 4 mondi; no cambio CSS mappa viva. Dopo 01..04 realmente completati 1-5 diviene disponibile; in profilo nuovo locked. Dopo vittoria 1-5: 5/10, memory05 visibile e rivedibile, 1-6..1-10 planned/non avviabili. Solo arco fisico reale e 4/4 causa completamento, non sigilli attivati né sola quarta fiammella.
- Dopo 1-5 niente pulsante Prossimo schema fittizio, dopo 1-4 next reale 1-5. Conserva sessione/campagna, settings, file/chiavi e versione salvataggio, replay memory, doppio click. Aggiorna cache bust degli import modificati lungo index/main/Game/catalog/world/forest04/registry/AssetManager; non perdere CSS mappa viva e portal entry.

### 5 — Regressioni e playtest obbligatorio

Esegui tutti i test originali e il validatore. Aggiungi `tests/forest05.test.js` e suite in tests/run.js (geometria vera, beam clipping/sigilli/varco, checkpoint in quota, bypass energia zero, campo visuali, portale, mappa/memoria). Aggiorna solo assert obsoleti riferiti al catalogo effettivo (prima 4, adesso 5), next04, memoria05, nodo 1-5, HTTP reale 05 presente e 06 assente. **In particolare** forest03.test.js e forest04.test.js contengono `fetch` che attendevano forest-05.json 404; ora verificare 05 200 e 06 404, non togliere prova HTTP. Mantieni test fixture con anelli mancanti, false flag, gate, prerequisiti, futuro non registrato e salvataggi. Riesegui `validate-forest-04.mjs` e i validatori 22.1/22.2 se presenti: eventuali assert del registro futuro possono aggiornarsi solo per dati ora realmente registrati; motore e grafica devono restare verificati.

Playtest REALE secondo PLAYTEST.md: URL esclusivamente `http://emberfall.local`, stessa origine/scheda, non Page.reload, niente server restart, non azzerare campagna reale o teletrasportare Ember alla fine. Prove:

1. Mappa 4/10 prima vittoria (se 1-4 realmente completato), tratto 1-4→1-5 illuminato, 1-5 avviabile e 1-6 non. Nuovo profilo e fake progress coperti da fixture non persistenti; non sbloccare artificialmente campagna. Se l'utente non ha vinto 1-4, eseguire playtest reale 04 o usare fixture non persistente separata; riportare natura della prova.
2. Spawn energia 50 e HUD 0/4, ambientazione riconoscibile stessa foresta, arco decorativo trasparente ben composto, no glitch visivi o collider finti. Cue chiare, animazioni originali fluide tutti gli stati, C/onda non alterati. Pannello e portale del miglioramento precedente intatti.
3. Puzzle A: C da terra manca disco, C dal ripiano verso destra colpisce; controllare costo singolo 40, lampo/feedback sigillo, gate apre frame 11, attraversamento fisico e ritorno. Via a terra alternativa. S1 e respawn. Provare C con energia <40 e nessun attacco, passare comunque senza aprire.
4. Sali su B usando gradini da sinistra, spara a destra, attraversa gate aperto verso S2. Da destra con gate chiuso il raggio si ferma sul varco, non attiva disco; usa rampa alternativa bRight1/2 da destra e raggiungi S2 anche senza C. Verifica reale a porte chiuse e sicurezza al respawn in quota. Nessuna porta chiusa attorno a Ember, persistenza dopo checkpoint.
5. Puzzle C: posizionati a destra, voltati a sinistra, C; verifica clip e gate, raggiungi S3, inversione reale. Via da sinistra con porta chiusa e senza attacchi, ritorno da ripiano. Non obbligare a prendere ricompensa prima del santuario; test zero energia usando fixture non persistente e una run reale senza energia/attacchi obbligatori. Non modificare physics, hitbox o colpi per forzare esito.
6. Gruppo in linea x3520: riserva disponibile, C può colpire 3 nemici realmente allineati (pattuglie si muovono, verificare timing), altri nemici indipendenti, prova percorso alto senza uccisioni obbligatorie. S4, 4/4, prova morte/respawn, ritorno a luce saltata, camera verticale. S2/S3 in quota statiche: rispettare collisioni/pivot e testare almeno ogni respawn. Replay resetta gate e sigilli; checkpoint preserve secondo motore.
7. Portal locked se <4, open a 4/4, ingresso fisico e posa assorbimento 22.1; niente vitttoria doppia. Ricordo05 due beat (17s), skip o completa, replay mappa, ricordi01–04 conservati. Mappa 5/10, 06..10 non avviabili, niente next da 05. Rigioca 05 50/0 di 4 e tutti gate chiusi; verifica 04 next 05 e pozze ancora funzionanti soltanto su 04.
8. Test riduci movimento/lampi (marker statico, mondo e sprite secondo politica reale), HTTP asset 200, nessun errore console o 404 imprevisto, nessun nuovo timer, tutto coerente con fase mappa. Screenshot prima/dopo sigillo e gate A/B/C, percorsi fallback, checkpoint S2/S3, gruppo nemici e arco, portale, memoria e mappa. Eventuali aggiustamenti locali al layout devono essere documentati e validatore aggiornato solo a numeri reali, non indebolire check. Non dichiarare completato senza playtest effettivo.

### 6 — Consegna

Scrivi `base/EMBERFALL_FASE_24_REPORT.md` con file modificati, esiti validatore e suite, screenshot/risultati reali, tutti 3 sigilli e fallback, corretto reset gate, portal/mappa, memoria05 e limiti. Se report 23 ancora mancante recuperalo e indica quali test fatti realmente. Aggiorna README solo dopo verifiche. Attendi conferma prima della fase 25 (1-6, Il Sentiero delle Ombre).

## Prompt breve da incollare

Leggi integralmente `base/EMBERFALL_FASE_24_LAYOUT_E_PROMPT.md`. I file sono già stati estratti manualmente nella root del progetto. Implementa esclusivamente fase 24 forest-05, Il Tempio Dimenticato, con tre enigmi del raggio C e sigilli esistenti, una variante da destra verso sinistra, entrambi i percorsi a luce zero e 4 santuari, nuovo arco decorativo e ricordo 05. Registra schema e memoria, collega 04→05, mantieni 06 non registrato. Preserva fase 22.1, 22.2, 23, tutto il pack della foresta e fisica originale. Cura animazioni estremamente fluide. Verifica anche report 23 e HTTP reale `emberfall.local`, validatore, suite di regressione e playtest secondo PLAYTEST.md. Crea `base/EMBERFALL_FASE_24_REPORT.md`. Non procedere con fase 25.
