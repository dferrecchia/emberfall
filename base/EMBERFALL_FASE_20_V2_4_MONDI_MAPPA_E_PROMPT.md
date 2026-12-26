# EMBERFALL — Fase 20 V2
## Revisione ufficiale: 4 mondi × 10 schemi e mappa della Foresta aggiornata
Versione 2.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

## 1. Decisione progettuale e precedenza sui documenti anteriori

L'autore ha confermato **quattro mondi, ciascuno di dieci schemi: nove schemi normali e uno dedicato al boss (il decimo)**. Totale 40 schemi, 36 normali, 4 boss. Tutti gli schemi di ciascun mondo condividono la **stessa ambientazione** (stile, tileset, vegetazione, fondali, palette, famiglie di nemici, oggetti, tema audio e portali di quel mondo); le variazioni dipendono da level design, ritmo, posizionamento di ostacoli e nemici, illuminazione, piccoli landmark e nuove combinazioni. Non creare dieci biomi o dieci pacchetti grafici differenti per mondo. Il cambio di mondo costituisce il cambio visivo importante.

Questa revisione supera ogni riferimento precedente a sette schemi, boss forest-07, sei intermezzi, dieci livelli visivamente indipendenti o roadmap fino a 27 fasi. Integra, non cancella, GDD, master design fase 18, report fase 19 e report fase 20 V1. Conservare quei documenti come storico; aggiungere questa revisione come fonte aggiornata. Non modificare la fisica, gli asset di Ember, i quattro stati luminosi, gli attacchi, santuari, transizioni, checkpoint, gameplay forest-01 o il ricordo 01.

Stato verificato: il report `base/EMBERFALL_FASE_20_REPORT.md` indica che la mappa a sette nodi era già integrata e collaudata (113 test/17 suite). Non occorre riscriverne il motore. Catalogo registra solo forest-01; forest01.next è ancora null. L'asset precedente, manifesto e report rimangono conservati. La fase 20 va aggiornata e ricollaudata in V2.

| Mondo | Struttura | Identità artistica |
|---|---|---|
| 1 — Foresta dei Sussurri (approvato) | 1-1 .. 1-9, 1-10 boss | Un solo pack forest, condiviso fra i 10 schemi |
| 2 — nome da approvare | 2-1 .. 2-9, 2-10 boss | Un nuovo pack mondo da realizzare dopo il Mondo 1 |
| 3 — nome da approvare | 3-1 .. 3-9, 3-10 boss | Un nuovo pack mondo |
| 4 — nome da approvare | 4-1 .. 4-9, 4-10 boss finale | Un nuovo pack mondo del finale |

Caverne di Cristallo, Terre di Ghiaccio, Isole Celesti erano proposte, non identità confermate. Non creare cataloghi, mappe, asset, placeholder o ID runtime dei mondi 2–4 adesso. Quando disponibili avranno la propria identità di pack, non asset copiati dalla Foresta. All'interno di un mondo riusare i suoi asset, eventualmente estendere il pack con piccoli elementi coerenti solo se servono a una meccanica approvata. Gli asset shared di Ember/UI/VFX restano shared. I livelli sono sempre 2D a scorrimento laterale; la vista panoramica vale solo per navigazione nella mappa.

## 2. Mondo 1 — piano dei dieci schemi

| ID | Numero | Titolo breve | Funzione/level design | Santuari* | Difficoltà* |
|---|---|---|---|---:|---:|
| forest-01 | 1-1 | Il Risveglio | Movimento, raccolta, onda, raggio e mega onda, tutorial esistente | 3 | 1 |
| forest-02 | 1-2 | Il Labirinto delle Radici | Percorsi alternativi riconvergenti, rovi, fungo elastico e radici | 3 | 1 |
| forest-03 | 1-3 | Le Chiome Danzanti | Verticalità, rami, piattaforme mobili, nemici volanti | 4 | 2 |
| forest-04 | 1-4 | La Palude delle Ombre | Sequenze di trappole, piccole pozze nel bosco, gestione della luce | 4 | 2 |
| forest-05 | 1-5 | Il Tempio Dimenticato | Rudere/arco nel bosco, sigilli/raggio, semplici puzzle di luce | 4 | 3 |
| forest-06 | 1-6 | Il Sentiero delle Ombre | Gruppi nemici terrestri e volanti, uso strategico di onda/raggio | 4 | 3 |
| forest-07 | 1-7 | La Radura Perduta | Esplorazione, zone segrete e ritorno sul percorso principale | 4 | 3 |
| forest-08 | 1-8 | La Selva Spezzata | Ponti fragili, rampe e piattaforme mobili; platforming avanzato | 4 | 4 |
| forest-09 | 1-9 | Il Cuore Corrotto | Sintesi delle abilità, maggiore oscurità e tensione prima del boss | 4 | 4 |
| forest-10 | 1-10 | Il Guardiano della Foresta | Arena/boss unico del mondo, epilogo | da definire | 5 |

*Santuari dei futuri livelli e difficoltà sono baseline progettuali, non valori finali/runtime. Conservare forest-01 esattamente nel suo stato attuale; titolo runtime «Il risveglio della foresta». Reindirizzare la vecchia idea progettuale del Cuore Corrotto da 1-6 a 1-9 e del Guardiano da 1-7 a 1-10. Non migrare ID o progressi reali (questi nodi non sono ancora registrati). Non introdurre altri boss/miniboss obbligatori.

### Regole di produzione per la Foresta
- Riusare il tileset dei terreni/piattaforme di forest, il parallax, gli stessi quattro nemici (Ombretto, Guscio, Pipistrello, Spettro), vegetazione, luce, santuari, portali, interattivi, effetti e audio già integrati. Ogni schema cambia disposizione e combinazione, non identità dei materiali. I landmark della mappa (pozze, arco, rami) non obbligano a creare un bioma acquatico, un tempio con tileset separato o una nuova palette.
- 1-2: sfruttare root-gate, light-sigil, rovi e rami già presenti; layout a biforcazioni riconvergenti. 1-3: comporre moduli del pack attuale e testare parallasse Y solo se necessario.
- 1-4: focus sulle trappole esistenti, con pozze come dettaglio locale. Eventuali draghi/limo/annegamento, nebbia drenante o piattaforme che affondano richiedono approvazione e prototipo in quella fase; non sono obblighi automatici del titolo. 1-5: sigilli e raggio già presenti, eventuale piccolo arco in muschio (non nuovo mondo).
- 1-6: gruppi di nemici in aree leggibili, riserva di luce, bypass/approccio prudente. 1-7: ricompense e percorsi secondari, non obbligare l'esplorazione per finire. 1-8: movimenti e timing con recuperi dopo caduta. 1-9: combinazioni delle meccaniche già apprese e ritorno della luce dopo santuari, breve introduzione narrativa al boss. Non rendere più scuro a discapito della leggibilità.
- 1-10: il boss sarà progettato in fase 29, non ora; meccaniche, HP, numero di fasi, santuari, sprite, arena e musica da definire.
- Ogni nuovo schema comincia da Scintilla con energia iniziale 50; preservare soglie, costi e controlli già approvati. Nessun softlock se energia insufficiente, morte o respawn. Ogni schema ha propri checkpoint e portale; percorso verificato completo a ogni integrazione successiva.
- Dimensioni esatte del layout, posizionamenti, nemici e pick-up verranno progettati e testati nella relativa fase. Non registrare cloni provvisori.

## 3. Nuova struttura narrativa

Fra gli schemi di ogni mondo: 9 intermezzi. Dopo il decimo schema: 1 epilogo di mondo. Quindi 36 intermezzi di passaggio, 4 epiloghi (l'ultimo sarà la conclusione del gioco), più il prologo esistente. Ogni intermezzo fornisce un frammento di storia, stile fiaba illustrata 2D, scena con sprite animato originale Ember e particelle, 10–20 s indicativi, pausa/Avanti/Salta/rivedi, già supportato dal lettore integrato. Nessuna cinematica nuova viene registrata senza manifest e asset definitivi. Soltanto forest-memory-01 è runtime in questa fase. 

Mantenere invariati `forest-memory-01`, i suoi file e il suo collegamento da forest-01 a forest-02, perché funziona ed è già salvato nelle campagne. Le cue già in-game restano inalterate. Gli ID delle scene successive sono futuri, non presenti nella campagna reale.

| ID intermezzo | Schema precedente → successivo | Titolo | Immagine / testo di design | Stato |
|---|---|---|---|---|
| forest-memory-01 | 1-1 → 1-2 | Il sussurro delle radici | «Sotto il muschio, qualcosa chiamava Ember.» / «Un sussurro antico, fatto di luce, lo guidava tra le radici.» | Runtime, 14 s, invariato |
| forest-memory-02 | 1-2 → 1-3 | Memorie di luce | «Le radici conservavano echi di un tempo lontano.» / «Prima di lui, migliaia di piccole luci custodivano il mondo.» | Storyboard originale, pannello 2 |
| forest-memory-03 | 1-3 → 1-4 | L'orizzonte spento | «Dall'alto, Ember vide quanto fosse grande il silenzio.» / «Oltre le chiome, anche le stelle sembravano essersi spente.» | Storyboard originale, pannello 3 |
| forest-memory-04 | 1-4 → 1-5 | Il riflesso | «Nel riflesso, Ember intravide una luce dentro l'ombra.» / «Forse non tutto ciò che si era spento era perduto.» | Storyboard originale, pannello 4 |
| forest-memory-05 | 1-5 → 1-6 | Gli antichi custodi | «Un tempo, antichi custodi vegliavano sul fuoco del mondo.» / «Quando il grande splendore svanì, persino i suoi custodi caddero.» | Storyboard originale, pannello 5 |
| forest-memory-06 | 1-6 → 1-7 | La traccia dimenticata | Piccole tracce di luce attraversano il sentiero: «Qualcuno aveva lasciato la propria luce lungo quei sentieri.» / «Ember seguì il ricordo fino a una radura nascosta.» | NUOVO, supplemento pannello 1, circa 14 s |
| forest-memory-07 | 1-7 → 1-8 | La radura che ricorda | Un cerchio di piantine color ambra si risveglia: «La foresta non aveva dimenticato tutte le sue luci.» / «Le piccole scintille gli mostrarono la via verso l'albero più antico.» | NUOVO, supplemento pannello 2, circa 14 s |
| forest-memory-08 | 1-8 → 1-9 | Il battito lontano | Un tronco spezzato lascia intravedere l'albero in lontananza, un flusso luminoso lungo la radice: «Sotto il silenzio delle radici, qualcosa continuava a battere.» / «Ember si avvicinò alla sua origine.» | NUOVO, supplemento pannello 3, circa 15 s |
| forest-memory-09 | 1-9 → 1-10 | Un cuore ancora vivo | «Nel profondo, il silenzio sembrava respirare.» / «Nel cuore di quella creatura batteva ancora una scintilla.» | Ex concept memory-06, storyboard originale pannello 6, spostato soltanto a livello di design |
| forest-epilogue | dopo 1-10 | La foresta ricorda | Corruzione si dissipa, luci ritrovate e percorso oltre i confini. Conserva l'idea dell'epilogo finale del Mondo 1. | Da realizzare dopo design Guardiano, ~30 s |

Il foglio aggiuntivo `forest-storyboard-06-08.png` (1086×1448) contiene TRE concept, in ordine dall'alto al basso: traccia dimenticata, radura che ricorda, battito lontano. Non mostra il boss, non è uno spritesheet né un'immagine runtime: asset definitivi di ogni ricordo verranno generati nella fase relativa. Il vecchio foglio `base/forest-storyboard-01-06.png` rimane storico: i suoi pannelli 1–5 conservano le precedenti associazioni, mentre il pannello 6 diventa riferimento del ricordo 09. Non rinominare asset esistenti e non alterare il registro `InterludeRegistry` per memorie future. Preservare il lore del Grande Silenzio, causa ignota, Ember non predestinato, ombre manifestazioni della notte.

## 4. Pacchetto di revisione V2 e installazione

Estrarre il contenuto dello ZIP direttamente nella cartella `D:\work\emberfall`. Non creare una sottocartella con il nome dell'archivio. I quattro file si trovano già nei percorsi relativi definitivi:

- `base/EMBERFALL_FASE_20_V2_4_MONDI_MAPPA_E_PROMPT.md`
- `base/forest-storyboard-06-08.png`
- `assets/worlds/forest/map/forest-map-v2.png`
- `assets/worlds/forest/map/map-v2.json`

La versione V1 rimane installata. Non occorre spostare file né copiare le medaglie. Cursor deve verificare i file estratti e implementare il prompt sottostante, non estrarre lo ZIP. In caso di conflitto con file V2 già modificati, confrontare con l'autore prima di sovrascrivere.

Asset da lasciare nella stessa cartella, già esistenti: `forest-map-nodes.png` (atlas RGBA 1536×1024, frame locked/available/completed/boss) e vecchi `forest-map.png`, `map.json` (V1 non attiva dopo lo switch). Non eliminare/sovrascrivere. Se V2 esiste già con contenuto diverso, confrontare con l'autore. Il nuovo fondale 1672×941 mostra dieci piazzole nella CONTINUA stessa foresta, senza testo o marker, riusa la palette e la direzione artistica. I percorsi JSON seguono la composizione visiva (alcuni tratti di sentiero passano dietro le fronde; rifinire l'allineamento nel collaudo). SchemaVersion del manifest resta 1 (stesso formato), contentVersion 2, plannedSchemeCount 10, worldNumber 1, campaignWorldCount 4. Il PNG non ha luci di stato o medaglie precalcolate.

## 5. Manifesto mappa a dieci nodi

La mappa usa le coordinate normalizzate sull'immagine (contain-fit già implementato). Nuove coordinate esatte di progetto:

| Nodo | x | y |
|---|---:|---:|
| 1-1 | 0.129 | 0.744 |
| 1-2 | 0.208 | 0.542 |
| 1-3 | 0.278 | 0.273 |
| 1-4 | 0.387 | 0.490 |
| 1-5 | 0.440 | 0.708 |
| 1-6 | 0.571 | 0.501 |
| 1-7 | 0.604 | 0.282 |
| 1-8 | 0.726 | 0.430 |
| 1-9 | 0.779 | 0.691 |
| 1-10 | 0.874 | 0.292 |

Le nove route sono ordinate, da 01 a 10, i loro primi e ultimi punti corrispondono alle coordinate dei nodi. Usa i frame dell'atlas V1 esatto, rendering pivot-correct. Medaglia visualSize 58 px logici come baseline per maggiore densità; hit area interattiva >=44px quando possibile (verificare a viewport desktop e zoom standard). Numerazione 1-10, testo non incorporato. Non sovrapporre pannello inferiore ai nodi 1-1, 1-5, 1-9 o label; verificare title/progress e marker 1-10. Non alterare palette o deformare immagine. Conservare animazioni originali Ember Scintilla 0–3, sprite shared, motes, reduced motion e aura del completamento. Nessun asset nuovo per animare Ember. Nessuna interazione gameplay sulla mappa.

## 6. Aggiornamento tecnico (Cursor)

### A. Switch della mappa già integrata
Prima di cambiare: report fase 20, test automatici e inventario dei file nuovi e vecchi. Non ricostruire mappa e renderer, riusa `js/worlds/WorldMapModel.js` + `js/render/WorldMap.js` + `css/world-map.css`.
- `worldMapManifestPath(worldId)` in `js/core/AssetPaths.js` oggi ritorna map.json. Configurare il path attivo per il pack forest a `assets/worlds/forest/map/map-v2.json` (preferibilmente metadati world map manifest/expected node count; parametri sicuri, path relativi, non introdurre traversal). V1 resta archiviata e non deve essere caricata nel flusso normale. Non fallback automatico alla mappa a sette nodi in caso di V2 mancante: fallback menu reale come già previsto. Per futuri mondi generalizzare il path senza creare loro asset o registrazioni. Non serve cambiare schemaVersion del formato dati.
- `WorldMapModel.js` ha `MAP_NODE_COUNT = 7` e messaggi «servono 7 nodi», «servono 6 route». Aggiornare in modo data-driven per la politica 10 per mondo; esplicitare conteggio previsto dal world config/contratto (non auto-accettare un manifesto incompleto). Validare: 10 nodi/9 route, ordine ID forest-01..forest-10, num 1-1..1-10, un solo boss in posizione 10, prerequisito precedente, nessun cycle e route coerenti. La logica deve essere riutilizzabile per tutti e quattro i mondi, non codice duplicato.
- `WorldMap.js` contiene testo iniziale 0 / 7 e probe con vecchio path. Sostituire valori hardcoded con totali del model corretto; labels/pannelli e tastiera coprono tutti e dieci nodi. Il manifesto nuova immagine ha stesso aspect ratio, path assets relativo. Riutilizzare atlas V1. Non confondere numero totale della roadmap con numero giocabile.
- Non registrare forest-02..forest-10 o modificare forest01.next, salvo fasi future. Oggi solo forest-01 è reale. Nove nodi restano «Non ancora disponibile». Boss esclusivamente su forest-10, forest-07 è radura normale.
- `LevelManager.canStart()` oggi controlla i precedenti elencati in world.schemes, e Game usa anche il modello mappa. Garantire in futuro una registrazione sequenziale e prerequisiti canonici indipendenti dal renderer: un ID dichiarato nel layout pianificato non è un livello runtime; un eventuale schema futuro isolato/non preceduto da tutti i precedenti registrati/completati non deve avviarsi nemmeno da fallback. Non aggiungere fake links o registrazioni per ottenere dieci nodi. Usare fixture pure per i test.
- `Campaign.js` mantiene chiave `emberfall.campaign`, schemaVersion 1. V2 non richiede migrazione del salvataggio: forest-01 e ricordo 01 mantengono gli ID. Preservare valore selectedSchemeId, completamenti, ricordi visti/sbloccati, introSeen e settings. NON azzerare campagna o impostazioni per adeguare il conteggio. Le future scene si registreranno soltanto quando realmente implementate.
- Rivedere `Game.js` per route/code paths di apertura mappa, fallback, victory, replay ricordo dalla mappa, startScheme/next, nessuna regressione. Impostare counts dynamici; verificare che 1-10 non diventi disponibile o ricordo sbloccato dopo la sola vittoria di 1-1. Le azioni e UI non devono avviare livelli non implementati.
- Leggere `tests/map.test.js`: include 7/6, path vecchio, vecchie coordinate nodo 1, boss dopo 06, indice 6 boss, 7 totalCount. Adeguare quelle asserzioni ai nuovi requisiti e aggiungere copertura per 1-10 e fixture sequenziali. Non rimuovere test di protezione o indebolire i controlli; tenere test vecchio manifest separato solo se supportato esplicitamente come storico, non considerarlo mappa attiva. Cerca in codice/README e test i riferimenti hardcoded a 7/6, senza alterare innocui numeri non legati al conteggio.

### B. Storia
Aggiungere al documento roadmap/storytelling questa revisione, tabella nove ricordi e riferimenti ai due fogli. Non creare o registrare manifest runtime 02..09, non spostare forest-memory-01, non generare boss, non cambiare testi esistenti. Usa memoryAfter nel nuovo plan solo come relazione di progetto; l'InterludeRegistry reale rimane 01. Il ricordo ex concept 06 diventa nuovo concept 09; nessun dato runtime da migrare.

### C. QA
Baseline del report 113 test / 17 suite. Eseguire `node tests/run.js` prima e dopo (nel progetto reale, non in pack), aggiornando i test legati alla mappa per requisiti nuovi. Non cancellare test senza equivalente.
- 10 nodi e 9 tratti, endpoint normalizzati, immagini reali a dimensioni previste, source atlas identico e pivot validi, map-v2 attivo. Controllo manuale di allineamento e leggibilità a 960×540 e resizing, inclusa etichetta 1-10 e la fascia inferiore.
- Nuovo viaggio → 01 disponibile e 9 planned. Campagna preesistente con 01 completato → 1/10, medaglia completed, ricordo 01 rivedibile, 02..10 planned. Consistenza map/state e route. Nessun progresso finto.
- Fixture: solo 01, 02 registrato con e senza 01 completed, chain fino a 09, boss 10 solo se registrato e tutti gli schemi precedenti completati; ID sorgente incompleto non permette salti. 07 normale non boss. Fallback senza map non apre nodi futuri.
- Pause/menu, input mouse+tastiera, reduced motion, animazioni originali, replay ricordo torna a mappa, prologo/vittoria forest-01 preservati. Nessun problema con salvataggi fase 19/20 V1. Nessuna perdita setting/campagna, storage assente/errore, refresh. Non testare azzeramento sulla campagna reale.
- Collaudo browser ESCLUSIVAMENTE `http://emberfall.local` con regole di PLAYTEST.md: stessa scheda/origine, niente localhost, Page.reload o riavvio Laragon/Apache. Verificare mappa 1/10 (oppure 0/10 se la vera campagna è nuova), accesso forest-01, reale vittoria e navigazione dopo ricordo. Documenta risultati effettivi. Non dichiarare test degli schemi non implementati e non accedere al boss.
- Progetto resta giocabile anche senza asset V2 (fallback elenco reale). Nessun asset del gioco alterato o duplicato, vecchia mappa 7 conservata come riserva ma non mostrata come default.

### D. Roadmap aggiornato primo mondo

| Fase | Attività |
|---|---|
| 1–19 | Primo schema, sistemi principali, GDD e ricordo pilota — completati |
| 20 | Revisione V2 mappa a 10 e collaudo (V1 già collaudata) |
| 21 | Schema 1-2 e intermezzo 02 |
| 22 | Schema 1-3 e intermezzo 03 |
| 23 | Schema 1-4 e intermezzo 04 |
| 24 | Schema 1-5 e intermezzo 05 |
| 25 | Schema 1-6 e intermezzo 06 |
| 26 | Schema 1-7 e intermezzo 07 |
| 27 | Schema 1-8 e intermezzo 08 |
| 28 | Schema 1-9 e intermezzo 09 |
| 29 | Boss 1-10 e epilogo del mondo |
| 30 | Collaudo e bilanciamento Mondo 1 |

La numerazione 27 precedente era relativa al formato a sette schemi. Questa è la nuova roadmap del Mondo 1, non il totale delle fasi dell'intera campagna. Pianificare produzione dei mondi 2–4 dopo il primo e con conferma dell'autore.

---

# PROMPT PER CURSOR — FASE 20 V2

Agisci come senior game architect e UI programmer di EMBERFALL, progetto `D:\work\emberfall`. L'autore ha deciso ufficialmente **4 mondi da 10 schemi (9 normali e boss al decimo)** e una sola ambientazione/pack coerente per mondo. Questa revisione supera la precedente progettazione da sette schemi. La mappa V1 è già integrata e testata. NON ricominciare da zero.

Leggi integralmente `base/EMBERFALL_FASE_20_V2_4_MONDI_MAPPA_E_PROMPT.md`, i report 19 e 20, il GDD e PLAYTEST.md. L'autore copia manualmente i quattro file V2 nelle cartelle §4; verifica i percorsi e fermati se mancanti. Non estrarre ZIP, spostare/copiare asset o sovrascrivere la V1. Conserva e riusa atlas `forest-map-nodes.png`, sprite animati originali, menu, ricordo 01 e campagna. Usa i nuovi asset `forest-map-v2.png` e `map-v2.json`.

Aggiorna il renderer e il model dati già esistenti secondo §6: nuova mappa attiva di 10 nodi e 9 route, conteggi, stato reale dei nodi, boss solamente 1-10, metadata/manifest e layout, nessuna fake entry, riuso animazioni fluide/reduced motion. Mantieni forest-01 soltanto registrato, next null, nessun forest-02..10 implementato. Conserva salvataggi V1, nessun reset, riusa ricordo pilota. Il supplemento storyboard è solo reference in base. Mantieni art e pack forest condivisi all'interno dei 10 schemi, non generare nuovi biomi.

Esegui tutti i test §6 (baseline 113 riferita nel report) e collaudo browser reale. Scrivi `base/EMBERFALL_FASE_20_V2_REPORT.md` con modifiche, conta test, verifica browser, progressi conservati, 1-10 non disponibile, eventuali limiti. Non avviare fase 21 finché l'autore non conferma.

Fine documento.

