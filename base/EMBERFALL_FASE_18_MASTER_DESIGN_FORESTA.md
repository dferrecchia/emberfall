# EMBERFALL — Fase 18
## Master design del Mondo 1: Foresta dei Sussurri

Versione 1.0 — 24 dicembre 2026  
Progetto: `D:\work\emberfall`  
Documento da collocare in `base/`. Integra il GDD originale; non lo sostituisce.

**Stato:** fasi 1–17 segnate come concluse dall'autore; solo forest-01 è già registrato nel gioco al momento dell'ispezione. La fase 18 è di progettazione, non di implementazione degli schemi o del boss. Nomi, misure, numeri di nemici e stime sono baseline da validare con successivi playtest.

---

## 1. Visione del mondo

La Foresta dei Sussurri è il primo dei mondi di Emberfall, una fiaba interattiva a scorrimento laterale in HTML5 Canvas 2D, CSS e JavaScript. Ember è una scintilla vivente; combatte, esplora e riaccende i santuari. Il primo mondo deve essere un'avventura completa, con inizio, sviluppo, tensione crescente e risoluzione locale, ma senza svelare tutta la storia del gioco.

Pilastri:
- La luce è la risorsa per poteri e sopravvivenza; le quattro forme hanno identità visiva e animazioni.
- Ogni area è riconoscibile e insegna una meccanica, non è una semplice rimappatura del primo schema.
- I nemici comuni appartengono alla famiglia delle ombre della foresta. Non è necessario inventare quattro specie nuove per ogni livello.
- I santuari trasformano visibilmente lo scenario e sono checkpoint. Tutti quelli richiesti devono essere accesi prima dell'uscita.
- Le strade principali devono poter essere completate con abilità base; i percorsi opzionali premiano esplorazione e padronanza.
- L'oscurità è fiabesca, non horror realistico. Il cartone animato etereo rimane il linguaggio visivo.
- Fra ogni coppia di schemi c'è un intermezzo narrativo illustrato: una rivelazione breve e nuova, non una ripetizione del tutorial.
- Al termine del mondo, il boss è la verifica delle competenze già apprese. Nessun boss intermedio obbligatorio negli schemi 1-1–1-6.

## 2. Struttura del mondo

Percorso lineare di progressione con rigiocabilità degli schemi completati. La mappa è una schermata di navigazione (sarà progettata nella fase 20); il gameplay resta sempre 2D laterale.

| ID motore | Numero | Titolo breve | Funzione | Fiammelle obbligatorie* | Difficoltà* |
|---|---|---|---|---:|---:|
| forest-01 | 1-1 | Il Risveglio | Tutorial e primo combattimento | 3 (esistenti) | 1/5 |
| forest-02 | 1-2 | Il Labirinto delle Radici | Esplorazione orizzontale, biforcazioni | 3 | 2/5 |
| forest-03 | 1-3 | Le Chiome Danzanti | Verticalità, tempismo, nemici volanti | 4 | 2/5 |
| forest-04 | 1-4 | La Palude delle Ombre | Risparmio energetico, pericoli temporizzati | 4 | 3/5 |
| forest-05 | 1-5 | Il Tempio Dimenticato | Puzzle di luce, raggio e sigilli | 4 | 4/5 |
| forest-06 | 1-6 | Il Cuore Corrotto | Sintesi di tutte le competenze | 4 | 4/5 |
| forest-07 | 1-7 | Il Guardiano della Foresta | Conclusione, arena del boss | Da definire in fase 26 | 5/5 |

*Le quantità e la difficoltà dei nuovi schemi sono proposte iniziali. Non alterare forest-01 per conformarlo a numeri nuovi. 1-7 non avrà un numero di santuari deciso prima di progettare il combattimento.

Flusso: 1-1 → ricordo 01 → 1-2 → ricordo 02 → 1-3 → ricordo 03 → 1-4 → ricordo 04 → 1-5 → ricordo 05 → 1-6 → ricordo 06 → 1-7 → epilogo del mondo → accesso al mondo successivo, quando disponibile. Ad ogni completamento il livello successivo diventa selezionabile solo se realmente implementato. Nessun link verso livelli non registrati.

## 3. Regole comuni di gameplay

Preservare la logica già integrata:
- Ogni nuovo schema comincia in Scintilla con energia iniziale 50, salvo futuro bilanciamento esplicitamente approvato. Le forme sono Scintilla, Brace, Fiamma, Nova, soglie 100/200/300 e massimo 400.
- X: pressione/carica/rilascio, costo e raggio progressivi, mega onda solo a carica piena (80 unità; agisce sui nemici comuni nell'inquadratura). C: raggio direzionale lineare (40). Il costo minimo dell'onda è 10; sotto la soglia d'attacco non si attacca. L'onda automatica di retrocessione rispetta il modello esistente.
- Non introdurre altri tasti di attacco in questo mondo. Non introdurre poteri permanenti necessari per finire un livello già accessibile. L'energia di fine schema non si porta al successivo.
- Santuari obbligatori raggiungibili anche con energia insufficiente, tramite disponibilità deterministica di energia o via alternativa. Il portale si apre solo con tutti accesi. Interazione e comportamento attuali non si alterano.
- Nessun pickup fondamentale deve dipendere dal caso. Drop nemici solo come bonus. Raccogliere frammenti, tornare indietro e riavviare non deve permettere stalli o farming illimitato involontario.
- Alla morte il checkpoint deve ripristinare un punto sicuro e un'economia sufficiente al proseguimento, preservando i santuari accesi nel run corrente. Rigioca azzera il run, non i livelli già sbloccati.
- Per ostacoli che richiedono raggio, posizionare un approvvigionamento riproducibile prima del punto (almeno 40 unità quando necessario) oppure prevedere bypass raggiungibile senza attacco. Non consentire una situazione irreversibile a zero energia.
- La difficoltà viene da combinazioni, posizionamento, ritmo e decisioni, non dal rendere i controlli meno reattivi.
- Una singola meccanica nuova alla volta. Sequenza: dimostrazione sicura → pratica → combinazione → verifica → respiro.
- Nemici segnali leggibili, animazioni complete di idle/cammino/volo/attacco/danno/dissolvenza ove pertinenti; Ember conserva tutte le pose e animazioni, inclusa fiamma idle per tutte le forme, espressione di carica e raggio.
- Non imporre salto al pixel, trappola invisibile, caduta inevitabile alla prima visita, danni senza preavviso. Nessun elemento grafico deve nascondere la hitbox o Ember.

Riferimento fisico: canvas 960×540 logici; forest-01 già usa mondo 4320×720. CONFIG attuale: velocità 230 px/s, gravità 1150 px/s², impulso salto -460 px/s, coyote 0,1 s. Salto teorico a pari quota: circa 184 px orizzontali e 92 px verticali (senza margine, coyote, ostacoli e hitbox). Per percorso ordinario proporre varchi sensibilmente inferiori e dislivelli normalmente <70 px; misurare sul motore, non usare il limite matematico come standard di level design. Fungo elastico, piattaforme mobili e discese controllate possono estendere il range solo dopo verifica. Ogni salto richiesto deve essere ripetibile e leggibile.

## 4. Schemi in dettaglio

### 1-1 — Il Risveglio (esistente)
**ID:** forest-01. Titolo lungo già in asset: «Il risveglio della foresta». Mantenerlo nel codice e nei testi esistenti, usare il titolo breve in eventuale mappa futura solo se approvato.  
**Visivo:** notte blu-viola, terreni ricoperti di muschio, grandi alberi, vegetazione progressivamente accesa.  
**Funzione:** movimento, salto, frammenti, onda, raggio, mega onda, rovi, ponte fragile, spine, piattaforma mobile e tre santuari.  
**Stato:** completato nel collaudo precedente. Non rigenerare, ridisegnare o resettare il layout, il menu o gli asset.  
**Sezioni reali:** arrivo → sentiero biforcato → ponte delle radici → coro delle ombre → radura del risveglio.  
**Rivelazione:** le fiammelle si ricordano di Ember. La storia già attiva reca la frase «Non era l'ultima luce. Era quella che poteva riaccendere le altre.» Conservare la frase, non ripeterla per esteso in ogni intermezzo.

### 1-2 — Il Labirinto delle Radici
**Obiettivo:** imparare a esplorare, riconoscere una biforcazione e scegliere come usare luce.  
**Atmosfera:** radici enormi, cunicoli, cavità con cristalli d'ambra, funghi dorati, passaggi in ombra; lo sfondo racconta che la foresta respira ancora.  
**Dimensioni indicative:** 4800–5500 × 760–920 px; prevalenza orizzontale con ramo superiore e camera controllata in cunicolo.  
**Ritmo:**
1. Entrata protetta: raccolta e breve promemoria dei rovi.
2. Radice spezzata: percorso diretto sicuro e ramo superiore con fungo, piccoli pickup e sigillo opzionale.
3. Primo santuario alla ricongiunzione; riduce l'oscurità delle cavità.
4. Camere delle radici: rovi eliminabili con X e passaggio alternativo senza costo, Ombretti e Gusci.
5. Secondo santuario in una grotta accessibile da entrambe le strade.
6. Ponte fragile sopra una vasca asciutta con piattaforma di recupero; raggio utile su nemici allineati.
7. Terzo santuario, portale e breve scoperta.
**Nuova meccanica principale:** esplorazione a biforcazioni riconvergenti (riuso di rovi, fungo, sigillo). Non rendere il sigillo assolutamente necessario senza riserva sicura.
**Nemici:** Ombretto, Guscio; primi Pipistrelli in cavità (indicativamente 8–12 incontri distribuiti, non tutti simultanei).
**Premi opzionali:** energia, breve frammento di memoria ambientale non necessario al completamento.
**Nuovi asset da pianificare:** tileset radici interne/caverna, crepe e raccordi, parallax di cavità, radici sospese animate, cristalli con loop e 1 fondale da cinematiche. Riuso dei nemici e degli interactives forest.
**Storia:** frammenti di luce intrappolati nelle radici suggeriscono che Ember non è mai stato solo.

### 1-3 — Le Chiome Danzanti
**Obiettivo:** padronanza salto, piattaforme mobili e lettura dei nemici aerei.  
**Atmosfera:** cime degli alberi, foglie semitrasparenti, cielo blu e turchese, correnti di foglie, ponti sospesi.  
**Dimensioni indicative:** 4400–5100 × 1100–1350 px; percorso sale per terrazze, poi scende sul ramo finale. Camera verticale progressiva, mai salti ciechi.
**Ritmo:**
1. Ramo basso e fungo elastico introdotto senza vuoto letale.
2. Prima salita: primo santuario su piattaforma statica ampia.
3. Ponti e foglie mobili con cicli leggibili, piazzole sicure d'attesa; Pipistrelli.
4. Secondo santuario su un ramo stabile, vista dell'orizzonte.
5. Chiome alte: brevi combinazioni di volanti e atterraggio, percorso bonus in alto.
6. Terzo santuario prima di discesa su piattaforme visibili.
7. Quarto santuario e portale sul ramo di arrivo. 
**Nuova meccanica:** verticalità e piattaforme mobili/oscillanti; fisica one-way, collisioni e carryRider verificati. Non aggiungere vento che alteri il controllo prima di approvarlo.
**Nemici:** Pipistrello, Spettro (prevalenti), pochi Ombretti su rami larghi.
**Recupero:** rete di piattaforme inferiori nei punti più rischiosi; dopo i checkpoint non serve ripetere l'intera salita.
**Asset da pianificare:** rami modulari, foglie/piattaforme flessibili, ponti sospesi, parallax cielo/chioma, animazioni vegetazione, fondale cinematico panoramico.
**Storia:** da lassù Ember vede in lontananza altri territori senza luce.

### 1-4 — La Palude delle Ombre
**Obiettivo:** gestire energia e tempo, osservare il ciclo delle trappole.
**Atmosfera:** acqua turchese, foschia viola, funghi riflessi sull'acqua, luci sospese. Acqua simulata in 2D, non 3D.
**Dimensioni indicative:** 5200–5900 × 800–950 px.
**Ritmo:**
1. Riva asciutta, introduzione visuale della nebbia assorbente su zona corta con uscita sicura.
2. Prima alternanza di isole e terreno solido; primo santuario.
3. Piattaforme che affondano dopo un preavviso con bypass asciutto.
4. Secondo santuario in un'isola rifugio; ripresa dell'energia tramite pickup deterministici.
5. Tratto di nebbia assorbente delimitata; itinerario rapido costoso o più lungo al riparo.
6. Terzo santuario dopo la sezione della nebbia; equilibrio tra attacchi, raccolta e risparmio.
7. Ultima attraversata, quarto santuario e portale.
**Nuova meccanica da prototipare nella fase 23:** nebbia assorbente solo in aree delimitate, con avviso grafico e sonoro prima del consumo; esempio di baseline 5 unità/s dopo breve preavviso, da testare. Nessun drenaggio globale. Non sottrarre energia durante pausa, intermezzi o invulnerabilità da respawn. Lo zero non blocca il movimento. L'area diventa attraversabile senza attacchi attraverso un bypass; mai drenare il giocatore prima dell'unica azione obbligatoria.
**Piattaforme:** stato pronta → oscillazione/preavviso → affondamento → recupero/riemersione; supporti permanenti o via alternativa. Non far dipendere la progressione dai timer di due oggetti senza margine.
**Nemici:** Spettro, Pipistrello, Guscio nei tratti asciutti. Nessun nemico obbligatorio da uccidere dentro la nebbia.
**Asset da pianificare:** acqua/limo e bordi modulari, onde/riflessi, piattaforme galleggianti animate in stato completo, foschia a più livelli, funghi acquatici, concept cinematico.
**Storia:** riflessi luminosi mostrano che alcune ombre hanno dimenticato la loro luce originaria.

### 1-5 — Il Tempio Dimenticato
**Obiettivo:** uso intelligente del raggio e dei sigilli, non prova di memoria lunga.
**Atmosfera:** ruderi di pietra, radici, incisioni luminose, ambra e turchese. È ancora parte della foresta, non un nuovo mondo.
**Dimensioni indicative:** 4900–5600 × 850–1000 px. Camere con telecamere leggibili e passaggi di collegamento.
**Ritmo:**
1. Antico ingresso: sigillo visibile, bersaglio in linea, carburante sufficiente o bypass, nessun pericolo immediato.
2. Primo santuario dopo la camera di prova.
3. Galleria dei sigilli: aprire una porta e vedere subito l'effetto visivo.
4. Secondo santuario prima del puzzle centrale.
5. Cristalli e percorsi secondari: eventuale cristallo deviatore sempre leggibile. L'azione C deve colpire un target chiaramente allineato e fornire feedback. 
6. Terzo santuario dopo l'enigma, gruppo di nemici terrestri allineati e variante volante.
7. Sala dell'affresco, quarto santuario e portale.
**Nuova meccanica:** puzzle di luce progettati su sigilli/porte esistenti prima di estensioni. Eventuali specchi o rimbalzi del raggio sono idea secondaria, non requisito automatico. Se adottati, richiedono specifica, VFX coerente con hitbox, reset, sorgente d'energia a prova di stallo. Niente sequenze di input arbitrarie.
**Nemici:** Guscio, Ombretto, Spettro a protezione delle camere, non durante la prima dimostrazione.
**Asset da pianificare:** blocchi e colonne di pietra, archi, mosaici, runes/portali locali, cristalli sigillo con stati spento/carica/attivo e ritorno, rami che avvolgono le rovine, affresco cinematico.
**Storia:** un affresco rivela i custodi dell'antica luce e la caduta del Guardiano.

### 1-6 — Il Cuore Corrotto
**Obiettivo:** verificare la padronanza di esplorazione, tempi delle trappole, raggio e onda senza introdurre nuovi comandi.
**Atmosfera:** viola profondo, ombre più fitte, radici annerite, cuore della foresta pulsante, ripresa graduale dell'ambra quando si accendono i santuari.
**Dimensioni indicative:** 5600–6400 × 880–1050 px.
**Ritmo:**
1. Zona calma di preparazione, riserva iniziale e segnali della corruzione.
2. Corridoio con rovi, biforcazione e primo santuario.
3. Combinazione di spine, ponte e nemici aerei; secondo santuario.
4. Riserve di luce prima di uno scontro, composizione di 3–4 nemici terrestri/volanti in area leggibile. Mega onda utile ma non obbligatoria.
5. Caverna con sigillo opzionale e nebbia controllata; terzo santuario e recupero.
6. Ultima prova con percorsi alto/basso, combinazione strategica di attacchi e piattaforme.
7. Quarto santuario, radura silenziosa e portale verso il Guardiano. Nessun boss o mini-boss obbligatorio.
**Nuova meccanica:** combinazioni modulari e gruppi di nemici mirati. I nemici non respawnano all'infinito durante un combattimento senza ragione.
**Nemici:** famiglia forest completa (Ombretto, Guscio, Pipistrello, Spettro); eventuali varianti corrotte devono avere differenze visive e comportamenti intelligibili, non alterare contemporaneamente tutti i nemici.
**Asset da pianificare:** radici e rovi corrotti animati, sfondo cuore pulsante, particelle viola, silhouette dell'albero millenario, fondale cinematico pre-boss. Nessuno sprite di boss in questa fase.
**Storia:** il Guardiano è vivo e custodisce una piccola scintilla sotto la corruzione. L'obiettivo è liberarlo, non necessariamente distruggerlo.

### 1-7 — Il Guardiano della Foresta
**Funzione:** capitolo conclusivo e boss unico del primo mondo; sviluppo rinviato alla fase 26.
**Atmosfera:** cavità di un albero millenario, radici come cornice, arena ampia, costanti punti di orientamento. Oscurità e luce devono cambiare con le fasi.
**Struttura prevista:** approccio breve → ingresso e checkpoint sicuro → introduzione al Guardiano → arena → vittoria e liberazione → epilogo illustrato.
**Principi:** attacchi annunciati; finestre leggibili; nessuna eliminazione istantanea del boss con mega onda; riserve di luce deterministiche e controllate; usare abilità già apprese; pausa e retry funzionali. Non decidere ancora numero di fasi, HP, design, hitbox, santuari, numero di frame o finali della meccanica. Non implementare il boss adesso.
**Storia:** riaccendere il cuore del Guardiano libera l'intera foresta e rivela il cammino ai mondi successivi.

## 5. Trama a frammenti e intermezzi

Non c'è ancora una spiegazione definitiva di chi abbia spento il mondo: tenere aperto il mistero per i mondi successivi, evitare rivelazioni premature. Ember non parla necessariamente; la narrazione può essere poesia breve, sguardi, immagini e ambiente. Non imporre doppiaggio.

I sei intermezzi tra schemi e l'epilogo sono contenuti canonici proposti; la fase 19 definirà storyboard e immagini definitive. Proposto: 10–20 s per ricordi intermedi, 25–40 s per l'epilogo (da approvare), testo scorrevole ma leggibile, parallax leggero, particelle, fade e musica esistente o futura originale. Custodire la stessa palette 2D e lo stesso design di Ember, non 3D.

| ID intermezzo | Dopo | Prima | Azione visiva proposta | Testo proposto |
|---|---|---|---|---|
| forest-memory-01 | 1-1 | 1-2 | Piccole luci si riuniscono e una scia scende tra le radici | «Sotto il muschio, qualcosa chiamava Ember. Un sussurro antico, fatto di luce.» |
| forest-memory-02 | 1-2 | 1-3 | Un cristallo libera ricordi di tante fiammelle; Ember segue una scintilla verso l'alto | «Prima di lui, migliaia di piccole luci custodivano il mondo.» |
| forest-memory-03 | 1-3 | 1-4 | Panorama dalla chioma: orizzonte quasi spento; una luce lontana trema nella nebbia | «Oltre le chiome, anche le stelle sembravano essersi spente.» |
| forest-memory-04 | 1-4 | 1-5 | Nel riflesso si riconosce una piccola luce dentro un'ombra; appaiono rune antiche | «Quelle ombre non erano nate nell'oscurità. Avevano dimenticato la propria luce.» |
| forest-memory-05 | 1-5 | 1-6 | L'affresco si accende: custodi di luce, poi uno di loro avvolto dall'ombra | «Quando il grande splendore svanì, persino i suoi custodi caddero.» |
| forest-memory-06 | 1-6 | 1-7 | Una radice pulsa, sagoma del Guardiano lontana senza mostrarne ancora il design definitivo | «Nel cuore di quella creatura batteva ancora una scintilla.» |
| forest-epilogue | 1-7 | Mondo 2 | Onde di luce percorrono la foresta, ripresa dei santuari; cammino lontano | «La foresta ricordò finalmente come risplendere. Ma oltre i suoi confini, altre luci attendevano.» |

### Flusso e comportamento da progettare nella fase 19
- Quando si attraversa il portale con tutte le fiammelle, registrare il completamento una sola volta e salvare lo sblocco dello schema successivo disponibile prima dell'intermezzo. Nessun doppio trigger.
- Al primo completamento, proporre la schermata di successo e il ricordo illustrato (eventuale ordine da definire nello storyboard); pulsante Continua e possibilità di saltare. Dopo il ricordo si torna alla mappa con il nuovo nodo selezionabile. Sul primo schema, non togliere l'introduzione originale.
- L'intermezzo è separato dagli eventi di caption già in partita. Congelare o uscire dallo stato gameplay, azzerare input pendenti e impedire attacchi/danno/drain/audio di combattimento in background. Tornare allo stato corretto.
- La storia non deve sparire saltando una cinematica: ricordi rivedibili dalla mappa solo dopo la relativa scoperta. Rigiocare un livello non forza la visione di un ricordo già visto (può essere riveduto su richiesta).
- Alla chiusura del browser durante una transizione, non perdere il completamento; riprendere la mappa, con ricordo visibile come non visto se opportuno. Mai bloccare l'utente se asset cinematici non pronti: usare la schermata di completamento già disponibile, senza mostrare contenuti finti come definitivi.
- Salvataggio locale versionato: ID stabili per livelli completati, ricordi visti/sbloccati e livello selezionato. Migrazione e storage indisponibile da gestire. Rigioca non cancella la campagna; nuova campagna/ripristino solo con azione esplicita e conferma. Non cambiare in fase 18.
- Distinguere stato blocco/disponibilità: un livello può essere pianificato e non ancora giocabile; non può sbloccarsi né lanciare il motore finché non è registrato. Nodi futuri possono essere mostrati in mappa come non disponibili, senza fingere che il gioco li contenga.

## 6. Direzione artistica e asset

Non rigenerare asset già funzionanti e non trasferire materiale della foresta in altri mondi. Riuso controllato all'interno di forest: stile, silhouette, proporzioni, luce, materiali, ancoraggio, palette. Ogni nuovo bioma locale ha almeno un fondale lontano, uno intermedio, uno vicino, elementi modulari di terreno/piattaforma e vegetazione coerenti. Da progettare, non generati in questa fase.

| Schema | Palette indicativa (ombra → luce) | Principale differenza visiva |
|---|---|---|
| 1-1 | #171A3D · #514576 · #537E69 · #EBC46B | Foresta notturna, look già approvato |
| 1-2 | #201D2C · #523A42 · #556144 · #CF9656 | Radici, caverne, ambra |
| 1-3 | #345577 · #709496 · #83BB82 · #F8D997 | Cielo, foglie e ponti aerei |
| 1-4 | #142A38 · #275B60 · #527F75 · #BA8CD4 | Acqua, nebbia, riflessi |
| 1-5 | #25243F · #546C73 · #45B9B2 · #D7B16B | Pietra antica e rune |
| 1-6 | #140E23 · #3E2150 · #783D80 · #B95271 | Corruzione violacea, oro di ripristino |
| 1-7 | #171329 · #493453 · #178E83 · #FFD378 | Contrasto ombra/illuminazione finale |

Palette non sostituisce le tinte degli sprite di Ember approvati. Conservare tutti i frame e le forme, nessun placeholder, deformazione, scatto di scala, bordo di sprite tagliato. Ogni futuro pacchetto di animazioni include texture PNG trasparenti, manifesto con rect, pivot, tempi, loop, stati e transizioni coerenti. Gli effetti non devono cambiare collisioni invisibilmente. Per i cicli viventi/idle puntare a loop senza scatti e non a un FPS del file imposto a tutti gli asset; la simulazione e il renderer devono rimanere fluidi indipendentemente da frame rate. Testare la leggibilità a 960×540.

### Inventario e destinazioni (presenti, verificati sul progetto)
- Asset condivisi: `assets/shared/sprites/`, `assets/shared/vfx/`, `assets/shared/ui/`, `assets/shared/menu/`, `assets/shared/story/`, `assets/shared/audio/`, `assets/shared/effects/`. Non duplicarli sotto forest.
- Pacchetto mondo: `assets/worlds/forest/tiles/`, `backgrounds/`, `enemies/`, `interactives/`, `vegetation/`, `portals/`, `audio/`, `story/`, `levels/`.
- Proposta per future varianti specifiche di schema: sottocartelle o manifest distinti sotto la rispettiva categoria forest (es. backgrounds/forest-02/, story/forest-02/), secondo convenzioni da concordare con Cursor. Non spostare gli asset correnti; nessuna modifica ora.
- Layout reali: `assets/worlds/forest/levels/forest-01.json` esiste. Futuri forest-02.json–forest-07.json solo quando ciascuna fase implementa realmente il livello.
- Narrazione esistente: `assets/worlds/forest/story/forest-01-story.json`, altri file solo quando fase 19 e fasi di livello li richiedono.
- Nuovi file per mappa nella fase 20, dopo scelta di percorso adeguato alla UI. Non collocare materiali provvisori nelle directory runtime.

Questa consegna non contiene spritesheet o ZIP: sono pianificati nelle future fasi per ciascuno schema. Ogni consegna futura specificherà esatta cartella destinazione e cosa Cursor deve integrare/spostare.

## 7. Architettura e integrazione futura

Verificato sul repository in sola lettura:
- `js/worlds/catalog.js` registra il mondo forest e solo forest01.
- `js/worlds/forest/world.js` contiene schemes: ['forest-01'], firstScheme: 'forest-01' e bosses: []. Mantenere compatibilità con il mondo attuale.
- `js/worlds/LevelManager.js` registra livelli tramite worldId/schemeId, ha next(scheme), startingEnergy, e il menu espone soltanto livelli realmente registrati; oggi quelli registrati sono tutti disponibili, senza tabella di sblocco persistente.
- `js/levels/forest01.js` importa il suo layout JSON e produce strutture runtime. Preservare convenzioni di coordinate: base/piedi per entità a terra, centro per volanti/pickup, top-left per piattaforme.
- `js/systems/LevelStory.js` già gestisce cue narrative non bloccanti; `js/core/Game.js` associa attualmente la narrazione al solo forest-01. Generalizzare a ID futuri in fase 19 senza rompere intro e cue esistenti. Separare cinematiche inter-schema dalla logica narrativa in gameplay.
- La completion corrente usa `completeOnce`, completedSchemes e `LevelManager.next`; preservare idempotenza. Verificare che next esista prima di inserirlo o invocarlo, niente link alla sola roadmap.
- `js/systems/Progression.js` calcola fiammelle uniche; `js/render/HUD.js` legge il totale del livello. Per nuove quantità, verificare spazio grafico e costruzione dinamica; non supporre 4 icone già supportate dalla presentazione.
- L'engine non deve essere clonato per schema. Estrarre comuni helper di layout solo quando necessario per forest-02; specifiche/manifest per livello e riuso motore. Sottomondi visivi restano nel worldId forest.
- La roadmap futura non è ancora una tabella runtime. Se verrà aggiunta una fonte dati per mappa/lock, separarla dalla lista dei livelli importati e giocabili.

## 8. QA, bilanciamento e criteri per ciascuno schema

Tutte le stime di difficoltà e dimensioni devono essere validate, non conversione meccanica in JSON. Ogni fase di implementazione deve:
1. Produrre prima una mappa logica di sezione, ostacoli, checkpoint, rifornimenti, percorsi e coordinate.
2. Verificare salti con i parametri reali, collisioni, camera e recupero dopo caduta. Controllare no softlock dopo morte o consumo di pickup.
3. Playtest con tre approcci: percorso diretto, esplorazione, percorso prudente con errori. Registrare energia in entrata/uscita, forme, danni, morti, attacchi e durata.
4. Verificare frame time, input, pivot e transizioni sprite, VFX e audio; nessuna riduzione indiscriminata della qualità.
5. Provare santuari al buio e progressivamente illuminati, portale chiuso/aperto, completamento reale, nuovo schema che parte da Scintilla.
6. Provare menu e mappa: nodo incompleto bloccato, sblocco corretto, rigioca non cancella progressione, eventuale ripristino esplicito, intermezzo e skip.
7. Eseguire `node tests/run.js` e i test aggiunti pertinenti. Usare ESCLUSIVAMENTE `http://emberfall.local` e le restrizioni di `PLAYTEST.md`; non riavviare i servizi. Non dichiarare completato un livello solo da test automatici.
8. Se un asset o una meccanica mancano, dichiararlo; niente falsa disponibilità o placeholder pubblici.

## 9. Roadmap confermata

| Fase | Consegna prevista |
|---|---|
| 1–17 | Gioco base e primo schema — segnati come completati |
| 18 | Questo master design del Mondo 1 e revisione tecnica documentale |
| 19 | Storyboard dei ricordi, specifica e integrazione narrativa riusabile |
| 20 | Mappa illustrata e interattiva, progressione persistente |
| 21 | Schema 1-2: concept, layout, asset, implementazione, test |
| 22 | Schema 1-3: concept, layout, asset, implementazione, test |
| 23 | Schema 1-4: concept, layout, asset, implementazione, test |
| 24 | Schema 1-5: concept, layout, asset, implementazione, test |
| 25 | Schema 1-6: concept, layout, asset, implementazione, test |
| 26 | Schema 1-7: design Guardiano, arena, sprite, animazioni, VFX, audio, epilogo e test |
| 27 | Collaudo complessivo del mondo e bilanciamento finale |

---

# 10. PROMPT PER CURSOR — FASE 18 SOLTANTO

Agisci come senior game architect e technical designer di Emberfall. Il progetto reale è `D:\work\emberfall` e contiene già forest-01 terminabile, asset 2D originali, quattro forme animate di Ember, santuari, nemici, vegetazione, parallax, VFX, interfaccia, audio e primi testi narrativi. Leggi integralmente `base/EMBERFALL_GAME_DESIGN.md`, `base/EMBERFALL_FASE_18_MASTER_DESIGN_FORESTA.md` (questo documento) e `PLAYTEST.md`.

L'autore ha confermato una nuova direzione: sette schemi della Foresta dei Sussurri, un solo boss finale (forest-07) e un breve intermezzo narrativo inedito fra ogni schema e quello seguente, con epilogo a fine mondo. Questa fase è solo la pianificazione tecnica/documentale.

**Esegui ora:**
1. Confronta il master design con i file reali, con particolare attenzione a catalog, forest/world, LevelManager, layout forest-01, Progression, Game, HUD, Menu, LevelStory, AssetManager, AssetPaths. Individua componenti già riutilizzabili, cambiamenti futuri necessari, dipendenze, rischi.
2. Verifica gli asset effettivamente presenti, distinguendo quelli condivisi da quelli esclusivi della Foresta. Compila un inventario per schema (riuso/da produrre) e indica le directory esatte dei futuri pacchetti, senza spostare file.
3. Verifica che il catalogo distinguerebbe disponibilità effettiva dei livelli e progressione pianificata. Proponi soluzione data-driven per la mappa futura, salvataggi locali e intermezzi, preservando tutte le funzioni esistenti. Non implementarla ancora.
4. Rileva le meccaniche nuove realmente mancanti: per ciascuna descrivi requisito, dipendenze, test e rischio di softlock. Se già implementate, riutilizza.
5. Verifica dimensioni, ipotesi e vincoli del salto rispetto al motore reale. Indica eventuali correzioni raccomandate: nessuna modifica della fisica ora.
6. Prepara un documento `base/EMBERFALL_FASE_18_PIANO_TECNICO.md` con:
   - stato effettivo attuale, file coinvolti e gap;
   - matrice 1-1–1-7 con obiettivi e contenuti;
   - elenco asset riusabili e mancanti, destinazioni relative esatte;
   - dipendenze per fasi 19–27, piano della generalizzazione narrativa, salvataggi e mappa;
   - ipotesi da validare, criteri di accettazione e test per ogni schema;
   - conferma che il primo schema e i suoi asset restano inalterati.
7. Esegui `node tests/run.js` se disponibile e registra il risultato. Non cambiare il server; se fai verifiche in browser rispetta PLAYTEST.md (solo http://emberfall.local, stessa origine, niente Page.reload). Un controllo documentale non è un nuovo playtest dell'intero gioco.

**NON fare in fase 18:**
- NON creare/registrare livelli forest-02–forest-07 vuoti o clone di forest-01. Non aggiungere next verso uno schema non registrato.
- NON alterare layout forest-01, codice runtime, salvataggi, VFX, audio, menu, shader, sprite o animazioni, collisioni o valori del bilanciamento.
- NON generare asset provvisori, spostare cartelle, eliminare dati, installare dipendenze, riavviare servizi, implementare cinematica o mappa.
- NON sviluppare il boss, nemmeno un prototipo.
- NON considerare pianificato = giocabile.
- NON iniziare la fase 19 senza conferma dell'autore.

**Criterio di completamento fase 18:** master design letto e confrontato, piano tecnico scritto, inventario degli asset e dipendenze verificati, ipotesi motivate, nessuna regressione o modifica al gioco. Restituisci un riepilogo al creatore e attendi approvazione.

Fine del documento.

