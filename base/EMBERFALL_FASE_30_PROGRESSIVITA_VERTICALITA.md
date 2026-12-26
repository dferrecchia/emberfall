# EMBERFALL – Fase 30: progressività, verticalità e collaudo della Foresta

## Obiettivo

Rendere il primo mondo un percorso di crescita reale. Ember deve imparare a salire nel bosco, esplorare in quota e padroneggiare progressivamente i salti, oltre alla gestione di luce e nemici. Non aumentare semplicemente la lunghezza, il numero di avversari o i danni. Lasciare lo schema 1 accessibile, il 9 impegnativo e il 10 dedicato al Guardiano già animato.

**Vincolo per tutto il gioco:** 4 mondi × 10 schemi. Schemi 1–9 progressivi, con un'identità visiva coerente all'interno del mondo e percorsi sia orizzontali sia verticali. Il decimo è il boss del mondo. Frammenti narrativi fra gli schemi/capitoli, epilogo alla fine del mondo. Niente secondo mondo prima dell'approvazione della fase 30.

## Installazione manuale (autore)

Estrarre lo ZIP direttamente in `D:\work\emberfall`, mantenendo le sottocartelle relative. Non estrarre dentro `D:\work\emberfall\EMBERFALL_FASE_30_INSTALLAZIONE`. Non spostare individualmente i file. Il pacchetto contiene solo file nuovi, nessuna sostituzione automatica del codice in uso. Cursor **non deve estrarre** lo ZIP.

| File | Funzione |
|---|---|
| `assets/worlds/forest/levels/vertical-ascent.json` | Layout della salita per tutti i nove schemi normali e santuari rialzati |
| `js/levels/ForestVerticality.js` | Composizione del livello runtime con gli asset e la fisica forest già esistenti |
| `tools/validate-forest-verticality.mjs` | Verifica automatica con Ember.update reale, salti continui, santuari, respawn, portale |
| `assets/worlds/forest/story/forest-10-story.json` | Brevi messaggi narrativi del Guardiano; corregge il file mancante rilevato nella 29.1 |
| `base/EMBERFALL_FASE_30_PROGRESSIVITA_VERTICALITA.md` | Design e istruzioni di integrazione/collaudo |

## Curva dei livelli

| Schema | Salita finale rispetto al vecchio pavimento | Appoggi della salita | Larghezza minima dei rami | Progressione |
|---|---:|---:|---:|---|
| 1-1 | +120 px | 2 | 200 px | Tutorial, approdi molto ampi |
| 1-2 | +180 px | 3 | 165 px | Primo santuario rialzato, alternanza semplice |
| 1-3 | +240 px | 4 | 150 px | Percorso già articolato in quota, chiome |
| 1-4 | +300 px | 5 | 135 px | Santuario su doppio ramo, cambi di direzione |
| 1-5 | +360 px | 6 | 125 px | Rovine e terrazze, alternanza di salti |
| 1-6 | +420 px | 7 | 120 px | Santuario in quota e salita articolata |
| 1-7 | +460 px | 8 | 110 px | Chiome e percorso già elevato a metà livello |
| 1-8 | +500 px | 8 | 105 px | Santuario su tre rami, torri strette |
| 1-9 | +530 px | 8 | 100 px | Ultima vetta, santuario +190 px, precisione |
| 1-10 | Arena originale | - | - | Guardiano animato, proiettili senza linee predittive |

Gli appoggi sono un percorso dimostrato raggiungibile, non un vincolo artificiale: il giocatore può usare una scorciatoia se trova un salto valido. L'uscita in cima è invece obbligatoria. I livelli 3/5/7 possiedono già santuari alti. 2/4/6/8/9 ne ricevono uno rialzato, mantenendo identificatore e quantità di santuari, checkpoint a quota corretta e collegamenti. La salita finale usa radici, rami e pietre originali del mondo, guide di luce e appoggi stabili. La caduta nella zona finale non deve causare morte: c'è terra continua fino al confine del mondo. Il nuovo stage resta massimo 8180 px di larghezza. Camera verticale, sfondi parallax e illuminazione originali. Non aumentare globalmente la gravità, velocità, potenza del salto, resistenza o danni nemici. La difficoltà percepita andrà controllata mediante playtest, non solo mediante numeri.

## Prompt completo per Cursor

L'utente ha estratto manualmente i file nella root del progetto. Leggi `PLAYTEST.md`, questo documento, il report `base/EMBERFALL_FASE_29_1_REPORT.md` e i cinque nuovi file. Se manca un file, fermati e richiedi l'estrazione manuale. Non estrarre, non cancellare e non sovrascrivere asset esistenti.

1. Implementa la fase 30 in `D:\work\emberfall`. Nel catalogo `js/worlds/catalog.js`, importa `withForestVerticality` da `../levels/ForestVerticality.js?v=f30` e `compileForestLevel` da `../levels/compileForestLevel.js?v=f23`. Registra `withForestVerticality(forest01, compileForestLevel)` fino a `forest09`, lasciando `levels.register(forest10)` identico. Non registrare due volte lo stesso ID. Non cambiare moduli base delle geometrie, mappe, storie già valide, santuari, salvataggi, boss, audio o sprite. Mantieni i nomi e gli ID originali. Verifica che il catalogo consegni davvero le versioni decorate a Game in tutti i percorsi di avvio e replay; se un percorso bypassa il catalogo, correggilo senza duplicare la geometria. Aggiorna il cache-busting coerentemente con il progetto, anche dell'import di catalogo se necessario. La patch è idempotente.
2. Controlla in gioco i nove portali spostati in alto: nessun vecchio trigger o cerchio a terra deve terminare lo schema. La nuova uscita è fisica, si apre solo con tutte le fiammelle e mantiene l'animazione di Ember che entra nel vortice. Verifica altezza, camera, HUD, sprite dei rami, radici e pietre, nessuna giunzione del terreno con buco o linea visibile, eventuale ritaglio ai bordi e corretta prospettiva 2D di lato. Migliora con gli asset originali soltanto dove necessario. Le piattaforme vanno lette come parte della foresta, non come scale geometriche ripetitive. Niente nuovi asset provenienti dagli altri mondi.
3. I santuari `flame02` degli schemi 2/4/6/8/9 sono ora in quota. Accendili davvero con Ember, verifica il checkpoint e la ripresa dopo una caduta/morte, il vinculo di completamento, l'aumento dell'illuminazione, la narrazione e le piante associate. Gli altri santuari restano nella disposizione già collaudata. Se la vecchia indicazione grafica, un pickup o una pianta indicano erroneamente la posizione precedente, allineali usando gli ID del layout runtime. Non cambiare l'obiettivo dei sigilli o delle trappole esistenti. Non fare dipendere una salita dal consumo di luce; il giocatore senza energia può comunque saltare.
4. Verifica realmente una difficoltà progressiva: 1–2 introduzione/facili, 3–4 esplorazione e salti moderati, 5–6 navigazione su più quote, 7–8 precisione e gestione della luce, 9 sintesi più impegnativa, 10 boss. Verifica che ogni salita sia leggibile senza frecce invasive e cada bene su appoggi recuperabili. Evita difficoltà artificiale, attacchi fuori schermo, picchi dopo un checkpoint, blind jump, luce insufficiente o blocchi irrecuperabili. Se necessario, adattare le misure nel JSON preservando la crescita strettamente crescente di altezza e la diminuzione della larghezza minima, senza eccedere la fisica reale. Non modificare la fisica globale per ottenere un salto. Garantire la varietà del percorso, non semplici ripetizioni del finale.
5. Test automatici: `node tools/validate-forest-verticality.mjs`, `node tests/run.js`, e tutti i precedenti validatori Forest 02–10 e guardian motion pertinenti. Aggiungi un test di regressione **sul catalogo effettivo**: 9 livelli registrati con `verticality`, boss invariato, ID/ordine 01–10, prerequisiti della map, progressione di altezza e precisione, nessun portale a terra vecchio, stesse fiammelle, apertura e avanzamento corretti. Non eliminare i test delle geometrie originali (sono baseline intentionale), aggiungi test espliciti del runtime finale. La verifica fornita è già passata in staging con la fisica installata: 9 ascese, 5 santuari rialzati, 62 salti reali consecutivi. Rilanciala dopo ogni correzione.
6. Playtest completo su **solo `http://emberfall.local`**. Segui `PLAYTEST.md`: stessa scheda, stessa origine, niente `Page.reload`, nessun riavvio di Apache/Laragon, nessun altro host. Non cancellare dati o salvataggi. Usa la funzione replay e lo stato esistente, o una sessione di test isolata esplicitamente autorizzata. Verifica completamento autentico dei dieci schemi, portale e interludi, mappa animata con percorso 10/10, audio, luminosità, progressione energetica (quattro livelli, X carica, C fascio, mega onda, zero energia), impatti e trappole. Verifica Guardiano già animato con proiettili e senza linee di traiettoria: nessuna regressione. Prova gli FX completi e ridotti; misura FPS/frame time reali almeno nei livelli 1, 5, 9, 10, durante la salita e durante il boss. Verifica assenza di errori console, richieste 404 (incluso `forest-10-story.json`), tagli del portale superiore e limiti del canvas/cache. Non dichiarare una verifica mai fatta. Se un test è bloccato dall'ambiente, spiegalo; non inventare risultati.
7. Aggiorna lo stato/roadmap e `base/EMBERFALL_GAME_DESIGN.md` con il vincolo permanente: 10 schemi per mondo, difficoltà progressiva non basata solo sulla quantità di nemici, vera navigazione verso l'alto in tutto il livello, precisione graduale, checkpoint ragionati, ambientazione coerente, boss al decimo, storia fra i capitoli. Non inventare nomi definitivi dei mondi 2–4 (quelli attuali sono provvisori), non introdurre ora i mondi successivi. Scrivi `base/EMBERFALL_FASE_30_REPORT.md` con file modificati, test eseguiti e risultati, eventuali limiti e correzioni, tabella dei 10 schemi e misure effettive. Fase 30 da approvare dall'utente, poi Fase 31: progettazione del secondo mondo.

## Criteri permanenti per i mondi successivi

- Ogni mondo deve avere la sua grammatica visiva unica e coerente. Non alternare biomi estranei schema per schema.
- Progettare percorsi con quote differenti **sin dall'inizio**: passaggi sotto/sopra, bivi con luci, santuari distribuiti a diverse altezze, discese e risalite, piattaforme di recupero. Non aggiungere un'unica torre standard a fine livello nei mondi futuri.
- Introdurre una meccanica per volta, poi combinarla con quelle note. Ridurre gradualmente il margine di errore, senza saltare improvvisamente di difficoltà. I primi schemi di ciascun mondo fanno da introduzione relativa al nuovo bioma, ma non tornano alla difficoltà assoluta dello schema 1-1.
- Utilizzare il salto reale e le sue margini, evitare obiettivi irraggiungibili a energia zero. Alternare combattimento, esplorazione, momenti di respiro e verticalità. Il boss è il culmine, non la ripetizione del percorso precedente.
- Conservare la continuità emotiva con frammenti di storia non invasivi. Ogni mondo ha un epilogo e apre alla parte successiva del viaggio di Ember.
