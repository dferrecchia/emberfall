# EMBERFALL — Fase 20: Mappa interattiva della Foresta dei Sussurri
Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

## Stato e obiettivo

Fase 19 confermata conclusa dall'autore e verificata nel report `base/EMBERFALL_FASE_19_REPORT.md`: primo ricordo integrato, 105 test / 16 suite superati secondo il report. Il catalogo attuale registra solo forest-01: gli altri sei nodi rappresentano il piano del Mondo 1, non livelli già giocabili. Questa consegna introduce gli asset originali della mappa, dati di navigazione e un'anteprima locale autonoma. Non sostituisce automaticamente alcun file runtime. Cursor dovrà integrare la nuova schermata nel gioco e collaudarla.

## 1. Visione artistica e funzionale

Una mappa illustrata 2D eterea e cartoon, a vista panoramica dall'alto solo per la navigazione, nello stesso stile della foresta. Il gioco rimane platform laterale Canvas 2D. La mappa è una scena unica: radura, grotta delle radici, chiome e ponte, palude, tempio, valle corrotta, albero millenario del Guardiano. I sentieri fisici sono parte dell'illustrazione; i percorsi luminosi, i nodi, le etichette, Ember e gli effetti vanno sovrapposti dinamicamente. La mappa non è un livello, non ha collisioni, nemici, santuario da accendere o energia di combattimento. Non definire il design del boss.

### Asset forniti
- `forest-map.png`: 1672×941, fondale originale 16:9 senza testo, UI o Ember, sette landmark distinti.
- `forest-map-nodes.png`: 1536×1024, PNG RGBA, quattro medaglie originali (locked, available, completed, boss con simbolo dell'albero); i margini sono trasparenti, i piccoli aloni sono parte dell'asset. Non è un layout a celle equidistanti: usare i rettangoli e pivot reali del manifesto. Non ridimensionare l'intero atlas come se fosse una UI.
- `map.json`: manifesto schemaVersion 1; coordinate normalizzate sull'immagine, nodi, prerequisiti, percorso, sprite rect/pivot, metadati narrativi. I punti di percorso sono proposte allineate visivamente; controllarli a risoluzione di gioco prima di considerare definitiva l'illuminazione dei sentieri.
- `design/ANTEPRIMA_MAPPA.html`: prototipo indipendente in HTML/CSS/JS (non motore reale), con immagini, nodi selezionabili, focus da tastiera, animazioni locali, simulazione vittoria di 1-1 e reduced motion. Aprirlo nella cartella sorgente del pacchetto senza spostarlo. Utilizza opzionalmente lo spritesheet originale già nel percorso locale del gioco, senza duplicarlo; se non caricato, funzionano comunque i nodi. Non accede ai salvataggi, non registra schemi, non lancia gameplay. Il JS è stato verificato sintatticamente; il preview richiede verifica del rendering nel browser (tentativo headless non riuscito). L'anteprima è una proposta di composizione, non una patch da copiare nel runtime.

## 2. Installazione manuale (a cura dell'autore)

Il pacchetto ZIP contiene una cartella principale `EMBERFALL_FASE_20/`. Se l'archivio non si scarica, usare la cartella già estratta sul computer, nella directory di lavoro Codex indicata nella consegna. L'autore copia i file; Cursor NON deve estrarre ZIP, spostare/copiare immagini né cercare pacchetti in imports.

1. In `EMBERFALL_FASE_20/design/`, copiare `EMBERFALL_FASE_20_MAPPA_E_PROMPT.md` in `D:\work\emberfall\base\`. Il preview resta nella cartella sorgente, non parte del runtime. 
2. In `EMBERFALL_FASE_20/runtime/assets/worlds/forest/`, copiare l'intera cartella `map` in `D:\work\emberfall\assets\worlds\forest\`.
3. Controllare:

```text
D:\work\emberfall\
  base\
    EMBERFALL_FASE_20_MAPPA_E_PROMPT.md
  assets\
    worlds\
      forest\
        map\
          forest-map.png
          forest-map-nodes.png
          map.json
```

Non sovrascrivere asset esistenti o spostare materiali della foresta in shared. Se map/ contiene file precedenti con nomi uguali, fermarsi e confrontare. Tutta l'arte della fase è specifica di forest; Ember, menu, intermezzi e audio esistenti restano nei pack attuali. Non serve un nuovo spritesheet del personaggio.

## 3. Coordinate e regione di interazione

I sette nodi sono disposti sulle piazzole del fondale. Posizioni normalizzate (x, y) del centro del medaglione, rispetto alla texture intera:

| ID | Titolo mappa | x | y | Difficoltà indicativa | Santuari* |
|---|---|---:|---:|---:|---:|
| forest-01 | Il Risveglio | 0.137 | 0.745 | 1 | 3 |
| forest-02 | Il Labirinto delle Radici | 0.238 | 0.576 | 2 | 3 |
| forest-03 | Le Chiome Danzanti | 0.298 | 0.299 | 2 | 4 |
| forest-04 | La Palude delle Ombre | 0.499 | 0.571 | 3 | 4 |
| forest-05 | Il Tempio Dimenticato | 0.650 | 0.744 | 4 | 4 |
| forest-06 | Il Cuore Corrotto | 0.799 | 0.526 | 4 | 4 |
| forest-07 | Il Guardiano della Foresta | 0.878 | 0.291 | 5 | da definire |

*I numeri per gli schemi non implementati sono riferimenti di design, non requisiti runtime o promesse. Non dedurre il completamento dal manifesto o dalla difficoltà. Titolo attuale di forest-01 resta «Il risveglio della foresta» nel gameplay. Per i nodi futuri usare una descrizione breve senza mostrare santuari/dettagli incerti come definitivi.

Calcolare il rettangolo dell'immagine con contain e conservare aspect ratio 1672:941. Trasformare posizione e tracciato con lo stesso rettangolo: xPx=left+u*width, yPx=top+v*height. Letterbox va fuori dal rettangolo, non applicare coordinate all'intera finestra se l'immagine è più piccola. Anche hit area HTML, canvas, sprite, overlay e label devono usare questa stessa trasformazione. Dimensione medaglia indicativa 64 px logici (silhouette disegnata interna ~48 px); area cliccabile >=44 px alla scala desktop; etichetta numerica in basso. Misurare e regolare pivot se serve, non distorcere sfondo o atlante; mantenere trasparenza. Il manifesto include i tracciati in punti normalizzati e i source rect dei frame.

## 4. Schermata della mappa

### Composizione
- Fondale a tutto schermo nell'area di gioco 16:9, titolo breve in alto, conteggio completati/totali (0..7), freccia/azione Indietro per tornare al menu. Nessuna UI duplicata.
- Medaglia per ognuno dei sette nodi, numero 1-1..1-7 come testo DOM (non disegnato nel PNG). Evidenziare il focus con bordo leggibile e alone discreto.
- Scheda compatta in basso con nome selezionato, descrizione e stato; per uno schema reale riportare numero santuari dal livello, non dal plan; difficoltà se validata. Tasto Gioca/Rigioca **solo se autorizzato**, e Rivedi ricordo soltanto per ricordi effettivamente sbloccati e registrati. I nodi non disponibili sono ispezionabili ma non avviabili.
- Dati reali disponibili solo da catalog/LevelManager, non dal manifesto grafico. Non generare UI fittizia che sembra già giocabile.
- Il boss ha medaglia albero, con un'icona separata di blocco/completamento quando appropriato. Un boss pianificato non è un boss sbloccato.

### Stati visivi e logica di navigazione
| Stato | Condizione | Grafica / azione |
|---|---|---|
| Pianificato/non ancora disponibile | Non registrato nel catalogo runtime | Medaglia locked tenue, titolo e indicazione «Non ancora disponibile»; può mostrare info, non può avviare |
| Bloccato | Registrato ma prerequisito non completato | Medaglia locked, testo «Completa lo schema precedente» |
| Disponibile | Registrato, prerequisiti completati (forest-01 senza prerequisiti) | Medaglia available oro, pulsazione lieve, Gioca |
| Completato | Registrato, completamento reale registrato in campaign | Medaglia completed, alone più luminoso, Rigioca, eventuale Rivedi ricordo |

Un ID non registrato vince su qualsiasi flag campaign: mai avviare o mostrare disponibile. Un nodo realmente completato rimane rigiocabile, ma non autorizzare l'avvio di schemi non registrati. Verificare anche catalogo/mondo attivo nella funzione di avvio, non solo il pulsante. Se dati incoerenti (es. prerequisiti mancanti), non sbloccare in modo implicito schemi nuovi. Gestire in modo robusto i casi di campagna già esistente e ID realmente noti. Non forzare l'utente a ricominciare il primo schema.

### Animazioni (riuso, non nuovi asset sprite)
- Ember originale in forma Scintilla, sprite shared intatto, idle frame 0–3 dal manifesto originale a 6 fps per lo sprite (rendering a cadenza fluida), crop/pivot corretto. Posizionato appena sopra il medaglione del nodo raggiungibile selezionato; piedi ancorati al punto. Nessuna duplicazione del personaggio nel fondale, nessuna deformazione. Nei futuri livelli disponibili, transizione lungo il percorso con easing, senza teletrasporto o false tappe; se utente ispeziona un nodo bloccato/pianificato l'indicatore selezionato può spostarsi, Ember resta sul nodo raggiungibile. In questa versione con un solo schema giocabile non inventare una camminata verso nodi futuri.
- Particelle mobili/foglie leggere e foschia in overlay, tetto indicativo 30–40 particelle con delta time stabile, niente spritesheet finti per vegetazione. Sfondo statico illustrato; parallasse sottile solo se mantiene perfetto allineamento e non crea duplicazioni. Non simulare la mappa in 3D.
- Bagliore medaglia selezionata tramite alone pulsante; stato disponibile/completato leggibile anche senza animazione. Non usare pulsazioni invasive o flash.
- Illuminazione locale graduale: aree non raggiunte leggermente attenuate con gradienti blu-viola; aree completate rimuovono l'attenuazione e hanno piccoli bagliori ambrati. Non dichiarare l'intero fondale illuminato dalla sola vittoria di forest-01. Evidenziare una tratta solo quando destinazione reale è accessibile (source completato e destination registrato+sbloccato). I sentieri del disegno sono sempre presenti e i tracciati neutrali possono essere tratteggi sottili; non attribuire progresso ai nodi futuri. L'asset base ha già luci decorative, l'overlay rende riconoscibile lo stato senza alterare permanentemente il PNG.
- Animazioni durano ~0,25–0,6 s per focus/cambio, ~1–2 s per pulse e piccoli motes; nessuna animazione obbligatoria rallenta l'ingresso/uscita. Animazione sospesa quando schermata nascosta, RAF e listener puliti, niente accumulo di timer.
- Rispettare `settings.reducedMotion` e preferenze browser: nessun percorso animato/pulse o camera in movimento, particelle statiche/minime, cambi istantanei; frame Ember statico consentito soltanto con reduced motion o asset non disponibile. Rispettare audio esistente menu e volumi, no nuova traccia.

### Controlli
Mouse/touch: clicca un medaglione per ispezionare, seleziona un nodo reale e conferma con pulsante separato Gioca/Rigioca. Tastiera: Tab tra nodi e comandi, frecce sinistra/destra (ed eventualmente su/giù coerenti con percorso) per spostare focus lungo l'ordine narrativo, Enter/Spazio seleziona, conferma tramite pulsante Gioca; ESC/Indietro torna al menu. Nodo non disponibile può essere focalizzato per scoprire motivazione (non utilizzare disabled sul nodo di ispezione; usare disabled/aria-disabled sull'azione di lancio). Evidenziare focus e selezione senza dipendere dal colore. Non propagare tasti a gameplay, menu o cinematiche quando non appropriato. Garantire testo leggibile a 960×540 e resizing, responsività e accessibilità.

## 5. Integrazione con l'architettura attuale

File verificati:
- `js/worlds/catalog.js` registra soltanto forest01, `forestWorld.schemes` contiene forest-01. Lasciarlo così. Creare un sistema mappa dati che legge la roadmap fisica separatamente: non modificare catalogo per mostrare i nodi.
- `js/worlds/LevelManager.js`: menuEntries oggi restituisce solo registrati, tutti sbloccati; next() usa get e può lanciare se next non registrato. Aggiungere resolver sicuro di stato/availability e proteggere next, senza registrare livelli fittizi. Mantieni compatibilità del menu fallback.
- `js/systems/Campaign.js`: chiave già esistente `emberfall.campaign`, schemaVersion 1, completedSchemeIds, unlockedMemoryIds, viewedMemoryIds, selectedSchemeId. Riusarla; nessuna seconda chiave salvataggio, nessuna cancellazione di impostazioni. Selezione di un nodo futuro non diventa selectedSchemeId persistente (selezione di ispezione è UI temporanea). Rigioca resetta run, non campagna. Aggiungere reset campagna esplicito solo con conferma (se implementato in questa fase), preservando impostazioni; non eseguirlo sulla campagna dell'utente per test.
- `js/systems/InterludeRegistry.js` e `Game.replayMemory`: solo forest-memory-01 effettivamente esistente. `memoryAfter` nel manifesto è una relazione pianificata, non abilita automaticamente replay. Verificare ricordo in catalogo e campagna prima di mostrare/consentire replay.
- `js/render/Menu.js`, `assets/shared/menu/menu.js`, `menu.css`, `menu.json`, `index.html`: aggiungere screen map per forest, preservare skin esistente, menu principale/pausa/opzioni/rigioca. Se possibile creare renderer dedicato `js/render/WorldMap.js` e funzione pura per progresso/stati (es. `js/worlds/WorldMapModel.js`), optando per il pattern già usato. Non importare direttamente ANTEPRIMA_MAPPA.html né il suo percorso assoluto file:///.
- `js/core/AssetPaths.js`: estendere worldAssetPaths con map, caricare su richiesta con path relativi al mondo (es. assets/worlds/forest/map/map.json; background e atlas risolti rispetto alla cartella). Non pre-caricare per gameplay o rendere obbligatorio per mondi senza mappa. Validare manifest (ID unici, coordinate 0..1, rect in bounds, prerequisiti compatibili, route non rotte). In caso di errore, fallback all'elenco reale del menu; non bloccare l'avvio del gioco né inventare un layout.
- `js/core/Game.js`: stato menu/map non in esecuzione gameplay, HUD nascosto, input.clearAll, audio menu. Impedire avvio non consentito a ogni ingresso (startScheme, callback di menu, advanceToNextScheme, fallback lista). Mappa non può aggiornare Game.physics; non riempire energia o far spawnare mondo finché utente non avvia uno schema reale.
- `Game._completeScheme/_finishInterlude/_showCompleteScreen`: mantenere semantica fase 19 (intermezzo first completion, skip, replay). Dopo la cinematica o vittoria mostrare schermata completamento con «Mappa foresta»/Continua verso mappa; da lì lasciare selezionare il successivo solo se registrato/sbloccato. Preserve Rigioca / Menu principale. In fase attuale non c'è Prossimo schema avviabile e forest01.next deve restare null. Alla mappa, aggiornare halo/stati da campaign, non dalla semplice apertura del portale. Replay di ricordo dalla mappa ritorna alla mappa (handler context distinto, non carica intro né mostra erroneamente victory screen da una sessione passata). Se visualizza un ricordo sbloccato ma non ancora visto dopo chiusura del browser, replay/riprova esplicita funziona. 
- Un click Gioca dal menu può aprire map, scegliendo first/selected schema realmente accessibile; dalla mappa avvia forest-01 tramite startScheme preservando prologo first-time e skip. Se manca mappa, menu resta navigabile e il primo schema si avvia. Non forzare il prologo a ogni replay.

### Regole di progressione
1. Definire planned list dal manifest e reale lista registrati dal motore, senza confondere le due fonti.
2. Una partita nuova ha forest-01 disponibile. Solo la vittoria reale di forest-01 segna il nodo come completato; forest-02 resta non disponibile poiché non registrato.
3. In futuro, registrato forest-02, il completamento di forest-01 sbloccherà 02 senza modificare la mappa, anche per salvataggi precedenti. Applicare la stessa regola fino a 07. Non richiedere obbligatoriamente di guardare una cinematica per poter proseguire: skip e ricordi rivedibili.
4. Guardiano è il settimo e unico boss del mondo, non creare arena, sprite, meccaniche o mini-boss ora.
5. Selezione persistente: selezionare un nodo realmente avviabile e salvarlo al momento opportuno; fallback ultimo/best nodo avviabile se valore non valido. La mappa può ispezionare gli altri senza alterare la posizione salvata di Ember.
6. Nessun dato esterno, account, rete o nuovo server.

## 6. QA e test accettazione

Eseguire `node tests/run.js` prima/dopo, mantenendo suite esistenti (il report fase 19 riferisce 105). Nuovi test mirati:
- manifesto leggibile, immagini presenti e dimensioni corrette, 7 ID unici ordinati, 6 route con endpoint allineati, range delle coordinate e atlas/pivot validi.
- pure function su fixture: nuovo viaggio → solo 01; 01 completato prima della registrazione di 02 → 02 ancora non disponibile; con 02 registrato → bloccato senza 01, disponibile con 01; completamento 02 → 03 solo se registrato; boss segue 06. Queste fixture non devono mai finire nel catalogo reale. 
- startScheme/next rifiuta schema pianificato o bloccato anche se invocato fuori dal pulsante; fallback sicuro senza throw. 
- campaign v1 compatibile, persistenza dopo refresh, no perdita di ricordo, no reset di settings, storage corrotto/non accessibile/versione futura gestito.
- premere ogni nodo, keyboard focus, Enter/Spazio, ESC, click ripetuti, conferma reale, ridimensionamento e reduced motion. Node hitboxes correttamente sovrapposte alle piazzole. Controllare overlay e sprite originali, niente tween su node non raggiungibile. Nessuna sovrapposizione di label o pannelli.
- menu → mappa → nuova partita / prologo → gameplay forest-01 → vittoria 3/3 → ricordo secondo fase 19 → completamento → mappa → nodo 01 completato. Verificare rigioca e ricordo dalla mappa. Al refresh progressi restano e 02 non disponibile. Se asset mancante/corrotto, menu fallback con 01 funzionante.
- Test audio reale: UI conferma/hover già presenti e musica unica, nessuna sovrapposizione con ricordo o gameplay. Verificare assenza di errori console e asset 404, sizing/focus/pause.
- Collaudo browser ESCLUSIVAMENTE `http://emberfall.local` su stessa scheda/origine, segui `PLAYTEST.md`: niente localhost, Page.reload, riavvio Laragon/Apache. Non dichiarare nuovi schemi giocabili o testati. Non modificare campagna reale senza consenso per simulare test; usare fixture automatiche o profilo test autorizzato, preservare settings.

Scrivere `base/EMBERFALL_FASE_20_REPORT.md` con file aggiunti/modificati, test prima/dopo, collaudo browser (soprattutto effettiva apertura mappa, nodo, ricordo, primo schema), eventuali problemi residui e conferma che forest-02..07 non sono registrati. Fermarsi prima della fase 21.

---

# PROMPT PER CURSOR — FASE 20

Sei il senior game architect e UI programmer di EMBERFALL, platform 2D in HTML5 Canvas/CSS/JS, progetto `D:\work\emberfall`. La fase 19 è stata approvata. Leggi il GDD, master design della foresta, piano tecnico fase 18, report fase 19 e questo documento, oltre a PLAYTEST.md.

**L'autore ha già copiato manualmente gli asset.** Verifica la presenza e dimensioni di:
- `assets/worlds/forest/map/forest-map.png`
- `assets/worlds/forest/map/forest-map-nodes.png`
- `assets/worlds/forest/map/map.json`
- `base/EMBERFALL_FASE_20_MAPPA_E_PROMPT.md`

Se manca uno, fermati e indica esattamente il file; non estrarre ZIP, non copiare da imports, non spostare file. L'HTML di anteprima è un prototipo facoltativo indipendente, non va importato come runtime. Usa gli asset forniti, nessun placeholder o artwork generato diverso.

Implementa la nuova schermata mappa della Foresta dei Sussurri, data-driven, con 7 nodi, descrizioni, percorso, stati visivi, illuminazione progressiva, sprite originale Ember animato, audio/menu esistenti, controlli tastiera/mouse e reduced motion, come da §3–5. Preserva il gameplay, i quattro stati luminosi, prologo, cinematiche e salvataggi esistenti. Usa campagna v1 e catalogo reale; nessuna nuova chiave, nessun reset implicito. Solo forest-01 è il livello realmente avviabile. Non creare nuovi schemi, next verso schemi assenti o boss. I nodi futuri sono pianificati, non disponibili, e nessun pulsante può avviarli.

Integra il flusso vittoria/intermezzo → mappa e replay ricordo con ritorno corretto, mantenendo Rigioca e Menu principale. Proteggi anche avvii non provenienti dalla mappa. Mantieni fallback menu funzionante se asset manca. Esegui tutti i test §6, salva il report, fermati e attendi conferma prima della fase 21 (forest-02).

