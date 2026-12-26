# EMBERFALL — Game Design Document e specifica per Cursor

> **Genere:** platform 2D, action, esplorazione e puzzle ambientali  
> **Piattaforma:** browser desktop, HTML5 Canvas 2D, CSS e JavaScript  
> **Protagonista:** Ember, l'ultima scintilla vivente  
> **Lingua iniziale dell'interfaccia:** italiano  
> **Stato del progetto:** Mondo 1 giocabile (fase 30 in attesa di approvazione); Mondo 2 non iniziato  
> **Tagline provvisoria:** Quando il mondo si spense, una scintilla sopravvisse.

---

## 0. Istruzioni operative per Cursor

Agisci come senior game developer, game architect e technical artist specializzato in videogiochi 2D. Usa questo documento come fonte di verità progettuale per realizzare EMBERFALL, un gioco originale, non un clone di un altro titolo.

1. Leggi integralmente il documento prima di scrivere codice. Ispeziona il progetto e le eventuali istruzioni già presenti, senza eliminare o modificare progetti non pertinenti (in particolare Chrono Debt).
2. Se non esiste ancora un progetto dedicato, crea una cartella `emberfall/` autonoma con i file necessari. Se esiste già un progetto EMBERFALL, preserva il lavoro utile e integralo.
3. Implementa un **vertical slice effettivamente giocabile**, non soltanto un mockup, una schermata dimostrativa o un'architettura vuota.
4. Usa HTML5, CSS e JavaScript ES modules, Canvas 2D per il mondo di gioco, HTML/CSS per menu e controlli dove opportuno. Non usare rendering 3D, WebGL obbligatorio, librerie pesanti o servizi remoti. Privilegia il funzionamento offline una volta ottenuti i file.
5. Se ci sono asset originali disponibili nel progetto, riutilizzali coerentemente. I concept grafici elaborati in precedenza non sono incorporati in questo documento: se non vengono forniti come immagini separate, costruisci visuali originali provvisorie disegnate su Canvas, chiaramente sostituibili con sprite definitivi. Non cercare di ricreare asset di giochi esistenti.
6. Completa prima il ciclo di gioco fondamentale, poi aggiungi rifiniture. I contenuti marcati **MVP** sono obbligatori nel vertical slice. Quelli marcati **FUTURO** sono da pianificare, non da implementare prima del nucleo di gameplay.
7. I valori segnati come **DEFAULT DI BILANCIAMENTO** sono proposte iniziali, da centralizzare nella configurazione e rendere facilmente modificabili. Non sono decisioni irreversibili. Le regole progettuali esplicite vanno invece rispettate.
8. Esegui i test delle meccaniche e prova il gioco nel browser; correggi errori, collisioni e problemi visivi. Fornisci un README con istruzioni di avvio e comandi, una struttura del codice comprensibile e un elenco sintetico delle funzionalità implementate e mancanti.

---

## 1. Visione del gioco

EMBERFALL è un platform 2D a scorrimento laterale che combina l'immediatezza dei retrogame con la grafica moderna di un cartone animato etereo. Non ha visuale dall'alto, isometrica o 3D.

Il mondo ha perso il suo fuoco primordiale ed è progressivamente precipitato nell'oscurità. Ember, una piccola creatura fatta di luce e fiamme, è sopravvissuto e deve riportare la luce negli ambienti, riaccendendo le fiammelle sparse in ogni schema.

### Pilastri di game design

- **La luce è energia, potenza offensiva e risorsa strategica.** Più Ember è luminoso, più è potente. Ogni attacco consuma luce.
- **Accumula o spendi.** Il giocatore deve scegliere se conservare la luce per evolvere o utilizzarla per eliminare i nemici e superare ostacoli.
- **Il mondo reagisce.** Ogni fiammella riaccesa aumenta la luminosità generale dello schema.
- **Semplicità dei comandi, profondità delle decisioni.** Una sola onda caricabile e un raggio indipendente.
- **Leggibilità arcade.** Personaggio, nemici, oggetti, piattaforme e pericoli devono essere distinguibili anche nelle zone buie.
- **Atmosfera poetica e cartoon.** Il mondo è oscuro, ma non realistico, splatter o horror macabro. Le creature sono leggibili e stilizzate.

### Ciclo di gioco

```text
Inizia lo schema al livello luminoso 1
        ↓
Esplora, corri, salta e raccogli frammenti di luce
        ↓
Accumula energia e raggiungi livelli luminosi superiori
        ↓
Evita o elimina i nemici spendendo luce
        ↓
Riaccendi le fiammelle dello schema
        ↓
Lo schema diventa progressivamente più luminoso
        ↓
Tutte le fiammelle sono accese → schema completato
        ↓
Schema successivo → Ember riparte dal livello luminoso 1
```

Non aggiungere un sistema separato di mana o munizioni per gli attacchi luminosi. Non confondere il livello luminoso del personaggio con il numero dello schema.

---

## 2. Personaggio principale: Ember

### Design approvato

Ember NON è un essere umano, un robot, un personaggio incappucciato o una lanterna antropomorfa. È una scintilla vivente:

- Piccolo corpo interamente composto da luce, fuoco ed energia.
- Nucleo luminoso a forma di goccia/cometa, con un occhio scuro ed espressivo visibile di lato.
- Fiamme fluide e una cresta o coda eterea che si muove in direzione opposta alla corsa.
- Due piccoli piedi di fiamma per camminare, correre e saltare.
- Particelle e scintille che si staccano naturalmente dal corpo.
- Silhouette cartoon compatta, riconoscibile anche con uno sprite piccolo.
- Profilo laterale destro e sinistro, coerente in tutte le pose. Il design più etereo deve mantenere la leggibilità delle forme cartoon.

### Animazioni da supportare

| Stato | Animazione/feedback |
|---|---|
| Idle | Respiro della fiamma, ondulazione, scintille leggere |
| Corsa | Piedi alternati, inclinazione in avanti, scia luminosa |
| Salto | Corpo proteso verso l'alto, fiamma allungata |
| Caduta | Corpo più compatto, scia verso l'alto |
| Atterraggio | Compressione lieve e particelle al suolo |
| Carica onda | Particelle attratte verso il nucleo, bagliore crescente |
| Rilascio onda | Breve espansione del corpo e shockwave |
| Raggio | Posa orientata e emissione orizzontale |
| Danno | Flash, breve invulnerabilità e perdita di scintille |
| Evoluzione | Esplosione cosmetica di luce e cambio di colore |
| Retrocessione | Onda automatica, poi forma precedente |
| Spegnimento | La luce si spegne lentamente, senza gore |

MVP: implementa tutti gli stati nel rendering anche se usi forme Canvas e animazioni procedurali provvisorie. FUTURO: sprite sheet originali separati per gli stati, sostituendo il renderer senza modificare la logica di gioco.

---

## 3. Sistema energetico: quattro livelli luminosi (MVP)

### Regole fondamentali

- Esistono esattamente **quattro livelli luminosi**.
- Ember inizia ogni schema al livello 1, con una quantità iniziale di luce configurabile, sufficiente per almeno un piccolo attacco.
- Raccogliere frammenti di luce aumenta l'energia luminosa.
- Quando la barra del livello corrente è completa, Ember sale al livello successivo e inizia a riempirne la barra.
- Al livello 4, l'energia si ferma al massimo; nessun quinto livello.
- L'energia consumata dagli attacchi e dai danni riduce il valore totale.
- Varcare verso il basso la soglia di un livello luminoso superiore genera automaticamente un'onda gratuita, poi Ember torna alla forma inferiore.
- Al limite inferiore assoluto del livello 1 (energia zero), Ember non può emettere attacchi luminosi. Può ancora muoversi, saltare e raccogliere frammenti.

### Modello numerico — DEFAULT DI BILANCIAMENTO

Utilizzare **un'unica risorsa energetica totale** `energy` nell'intervallo 0–400. Ogni livello occupa una fascia di 100 unità.

| Livello | Nome | Intervallo energia | Aspetto | Raggio visivo indicativo |
|---|---|---|---|---|
| 1 | Scintilla | 0–99 | Piccola scintilla arancio/ambra; a 0 brace quasi spenta | 80–140 px |
| 2 | Brace | 100–199 | Fiamma ambra intensa | 140–210 px |
| 3 | Fiamma | 200–299 | Fiamma oro/bianco caldo | 210–280 px |
| 4 | Nova | 300–400 | Fiamma bianco-azzurra, particelle elettriche | 280–350 px |

- Energia iniziale di ogni schema: **50 unità**.
- Frammento piccolo: +10.
- Frammento normale: +25.
- Frammento grande: +50.
- Massimo totale: 400.
- Livello corrente: `Math.min(4, Math.floor(energy / 100) + 1)`.
- Progresso della barra: `energy - (lightLevel - 1) * 100`, nell'intervallo 0–100. A 400 deve mostrare 100/100, non 0.
- Il livello luminoso deve dipendere sempre dall'energia effettiva, non da un contatore indipendente.

Centralizzare soglie, colori, dimensione del bagliore, potenza e costi in una configurazione. Il cambio di livello deve risultare evidente tramite colore, dimensione del bagliore, intensità delle particelle, suono e HUD; non modificare la hitbox fisica arbitrariamente.

### Retrocessione e onda automatica

Esempio: Ember ha 205 energia (livello 3), usa un'onda da 15, scende a 190: genera automaticamente il feedback di retrocessione, emette un'onda secondaria gratuita e passa al livello 2.

Regole tecniche per evitare abusi e ricorsioni:

- Calcolare il vecchio e il nuovo livello a ogni transazione energetica.
- Emettere **una sola onda automatica per transazione** se il livello diminuisce, anche se vengono attraversate due o più soglie.
- Onda automatica: raggio locale, default 110 px, elimina i nemici comuni raggiunti; nessun costo energetico e nessuna nuova retrocessione provocata dall'onda stessa.
- L'attacco e l'onda automatica non devono colpire due volte il medesimo nemico nella stessa transazione se è già stato eliminato.
- La retrocessione deve essere distinta dall'esplosione puramente cosmetica che accompagna la salita di livello.
- Da livello 1 a energia zero non emettere un'ulteriore onda gratuita: non esiste un livello inferiore.
- Non rigenerare luce passivamente ovunque. DEFAULT: la luce non diminuisce automaticamente con il trascorrere del tempo nel livello iniziale; assorbirla tramite pericoli ambientali è un'eventuale meccanica dedicata.

### Stato a zero energia

- Visuale molto ridotta, Ember appare come una piccola brace scura.
- Movimento e salto rimangono disponibili.
- Attacchi `X` e `C` disabilitati finché l'energia non torna sufficiente.
- DEFAULT: se Ember subisce un altro danno quando è già a zero, si spegne e riparte dall'ultimo checkpoint con energia minima configurabile (50). In assenza di checkpoint, riparte dall'inizio.
- Distribuire frammenti e percorsi sicuri in modo che lo stato senza attacchi non produca inevitabilmente uno stallo.

---

## 4. Attacchi (MVP)

### 4.1 Onda di luce: attacco a carica variabile (tasto X)

L'onda di luce è radiale, a 360°, centrata su Ember. La mega onda **NON è un terzo attacco o un tasto separato**: è il risultato della carica massima dell'onda.

- `keydown X`: iniziare la carica.
- Tenere premuto: la barra di carica sale progressivamente e il nucleo di Ember aumenta di intensità.
- `keyup X`: rilasciare l'onda con potenza, raggio e consumo proporzionali alla carica accumulata.
- La carica massima si raggiunge dopo un tempo configurabile (default 2 secondi).
- Ember può muoversi e saltare mentre carica.
- L'energia luminosa è consumata solamente nel momento in cui l'attacco viene rilasciato.
- La carica può crescere solo fino al valore sostenibile con l'energia disponibile. La mega onda è disponibile solo se Ember ha energia sufficiente per pagarla.
- Se non esiste abbastanza energia neppure per il colpo base, non caricare o emettere l'attacco; mostra un feedback discreto di energia insufficiente.
- Se l'energia diminuisce durante la carica, ricalcolare il limite sostenibile prima del rilascio; non consentire energia negativa.
- I nemici comuni nel raggio vengono eliminati. Il feedback visivo deve coincidere con l'area effettivamente colpita.
- A carica massima e con energia sufficiente, la mega onda elimina tutti i nemici comuni non ancora eliminati **visibili nell'inquadratura corrente**, non i nemici in tutto lo schema.
- Nel caso di boss futuri, la mega onda infligge danni elevati ma non elimina istantaneamente il boss (decisione proposta di bilanciamento).
- Usare un cooldown di 0,25 s dopo il rilascio (default) per prevenire gli attacchi multipli dovuti alla ripetizione del tasto.

#### Tabella iniziale di bilanciamento

| Durata pressione | Carica | Consumo | Raggio di danno indicativo |
|---|---:|---:|---:|
| Tocco rapido | 0% | 10 | 75 px |
| 0,5 s | 25% | 25 | 120 px |
| 1,0 s | 50% | 45 | 185 px |
| 1,5 s | 75% | 65 | 270 px |
| 2,0 s | 100% | 80 | Intera inquadratura |

I valori intermedi devono essere **interpolati in modo continuo** tra le righe. Utilizzare un costo intero arrotondato in modo coerente, funzione monotona e stesso modello per barra e calcolo danni. Per le cariche inferiori al 100%, fare crescere il raggio fino a un valore locale massimo; solo la carica effettivamente completa attiva la regola full-screen. Non attivarla anticipatamente per arrotondamento.

#### Feedback della carica

1. Particelle vengono attratte verso Ember.
2. Il nucleo aumenta di luminosità.
3. Un piccolo indicatore di carica, sopra Ember, mostra la percentuale ottenibile.
4. Il suono aumenta gradualmente di intensità.
5. A carica completa, breve lampo/feedback visivo e sonoro.
6. Al rilascio, shockwave concentrica animata, particelle e dissoluzione dei nemici.

### 4.2 Raggio solare (tasto C)

- Attacco direzionale separato, rivolto verso il lato in cui guarda Ember.
- Fascia orizzontale stretta e lunga, capace di attraversare ed eliminare più nemici comuni allineati.
- DEFAULT: costo fisso 40 unità, lunghezza 720 px, larghezza 28 px, durata grafica 0,18 s, cooldown 0,6 s.
- Il raggio colpisce tutte le hitbox nemiche intersecate nella fascia davanti al personaggio, fino alla distanza massima; non danneggia nemici dietro Ember.
- DEFAULT: il raggio è bloccato dai muri solidi esplicitamente marcati come bloccanti; non si ferma invece sul primo nemico.
- Non esiste un attacco specifico separato per la mega onda.
- MVP: il raggio può essere emesso quando non si sta caricando un'onda. Se il giocatore preme C durante la carica, mantenere la carica e ignorare il raggio, con feedback opzionale. Questa regola evita conflitti fra input e risorsa.
- FUTURO: cristalli riflettenti, interruttori a distanza, attivazione di fiammelle con il raggio se la regola del puzzle lo prevede.
- Il beam deve essere visibile come un raggio bianco-dorato brillante e ben definito, non come una successione di proiettili.

### 4.3 Comandi

| Tasto | Azione |
|---|---|
| A / D oppure freccia sinistra/destra | Movimento |
| Spazio oppure freccia su | Salto |
| X (premere, tenere, rilasciare) | Carica e rilascio dell'onda luminosa |
| C | Raggio solare |
| E | Interagisci/accendi una fiammella |
| P oppure Esc | Pausa |

Gestire keydown e keyup senza spari involontari da key repeat. All'uscita dal focus, annullare la carica in sicurezza, cancellare gli input attivi e mettere il gioco in pausa. Bloccare lo scrolling della pagina per le frecce e Spazio durante la partita. MVP desktop con tastiera, controller e touch come estensioni future.

---

## 5. Fiammelle e progressione dello schema (MVP)

### Obiettivo di livello

Ogni schema contiene una serie di piccole fiammelle o lanterne spente collocate in punti raggiungibili. Ember deve trovare e accendere tutte le fiammelle per completare lo schema.

- Mostrare un indicatore non invasivo quando Ember è a distanza utile dal punto di accensione.
- Premere E per accendere la fiammella.
- Una fiammella accesa non può essere attivata nuovamente e non viene contata due volte.
- Ogni accensione incrementa la luminosità ambientale dell'intero schema e genera un bagliore locale permanente.
- DEFAULT: l'accensione non consuma energia. La sua funzione primaria è far avanzare il livello; non deve creare uno stallo se Ember esaurisce energia. L'attivazione richiede la vicinanza, non uno specifico livello luminoso.
- DEFAULT: ogni fiammella accesa funge da checkpoint. Un checkpoint deve ripristinare Ember su terreno solido e in posizione sicura.
- DEFAULT: dopo avere acceso tutte le fiammelle si sblocca un'uscita/portale chiaramente identificabile; entrando, appare la schermata di completamento. Questa è una modalità proposta per comunicare l'obiettivo raggiunto.
- Non completare uno schema con fiammelle mancanti.
- Ogni schema nuovo resetta l'energia al valore iniziale del livello luminoso 1; nessuna energia del livello precedente viene trasferita automaticamente.

### Trasformazione visiva

Separare il bagliore mobile di Ember dalla luce globale e dai bagliori persistenti delle fiammelle.

Modello iniziale: `globalLight = lerp(0.25, 0.85, litFlames / totalFlames)`, con transizione morbida di circa 1 secondo dopo ogni accensione. I numeri sono parametri artistici, non valori di energia.

Usare una maschera di oscurità graduata che lasci leggibili piattaforme, nemici e ostacoli. Ember e le fonti attive aprono zone di luce. Le fiammelle accese non devono perdere il loro bagliore quando escono dall'inquadratura. Il mondo deve apparire più vivo e colorato mentre si risveglia: illuminazione delle piante, riemersione dei colori, piccole particelle e altri effetti controllati.

FUTURO: alcune fiammelle possono attivare ponti, piattaforme o meccanismi legati al layout; introdurre in seguito nemici in grado di spegnere luci con preavviso e soluzioni raggiungibili, evitando di annullare arbitrariamente i progressi.

---

## 6. Nemici: le Umbrae

Le Umbrae sono creature originali nate dall'oscurità, eteree e cartoon. Palette nero-blu, viola e lilla; occhi luminosi; sagome riconoscibili e non realistiche.

### Nemici terrestri

| Nome | Aspetto | Comportamento |
|---|---|---|
| Ombretto (MVP) | Piccola sfera d'ombra con occhi viola, due piedini e coda di fumo | Pattuglia avanti/indietro; inverte direzione ai bordi e agli ostacoli |
| Guscio (MVP) | Creatura bassa con corazza di cristalli viola | Pattuglia lentamente, silhouette ampia; pericolosa a contatto |
| Rampicante (FUTURO) | Creatura quadrupede vegetale, foglie e viticci scuri | Si arrampica lungo pareti e soffitti |
| Zampalunga (FUTURO) | Ragno stilizzato dalle zampe sottili | Cammina velocemente e supera piccoli ostacoli |
| Brumoso (FUTURO) | Quadrupede massiccio composto di nebbia viola | Carica dopo aver individuato Ember |
| Guardiano (FUTURO) | Sentinella di pietra scura, crepe luminose | Sorveglia passaggi e fiammelle; nemico élite |

### Nemici volanti

| Nome | Aspetto | Comportamento |
|---|---|---|
| Pipistrello (MVP) | Sfera con due ali curve e occhi viola | Pattuglia a mezz'aria con traiettoria sinusoidale |
| Spettro (MVP) | Creatura di fumo volante con una coda ondulata | Fluttua lungo un percorso; può attraversare alcune pareti |
| Falena (FUTURO) | Insetto con ali grandi traslucide | Attratta dalla luce di Ember |
| Pungiglio (FUTURO) | Insetto ombra con pungiglione viola | Preannuncia una picchiata, poi scatta |
| Corvo d'ombra (FUTURO) | Uccello scuro con piume eteree | Insegue e attacca dall'alto |
| Occhio errante (FUTURO) | Globo fluttuante con pupilla viola | Lancia sfere oscure dopo un segnale visibile |

### Regole di combattimento

- I nemici comuni devono poter essere eliminati da onda, mega onda e raggio, secondo le loro aree effettive.
- Al contatto o su attacco nemico, Ember perde luce. DEFAULT: Ombretto -10, Guscio -20, Pipistrello -12, Spettro -15.
- Applicare knockback moderato e breve invulnerabilità (default 0,8 s) per evitare perdita istantanea di tutta l'energia.
- Eliminazione: dissolvenza in fumo e particelle violacee, senza cadaveri.
- DEFAULT: espulsione occasionale di un piccolo frammento di luce su eliminazione, senza rendere tutti gli attacchi energeticamente convenienti. Limitarla per impedire circuiti autoalimentati e duplicazioni.
- I nemici non respawnano nella stessa area immediatamente dopo l'eliminazione; al riavvio del livello, ripristinare coerentemente lo stato.
- FUTURO: nemici che fuggono dalla luce, ne sono attratti, rubano energia o modificano il proprio comportamento in base al livello luminoso.

---

## 7. Struttura dei livelli

### Vincolo permanente di campagna

La campagna è composta da **quattro mondi**. Ogni mondo ha **dieci schemi** a difficoltà progressiva. Gli schemi 1–9 insegnano e combinano le meccaniche del mondo; il **decimo schema è il boss**. Tra i capitoli restano **frammenti narrativi** non invasivi; ogni mondo ha un epilogo e apre il viaggio successivo. I nomi dei mondi 2–4 restano provvisori finché non vengono approvati.

Regole fisse per ogni mondo:

- Dieci schemi, non sette e non un numero variabile.
- Difficoltà progressiva: non basata soltanto sulla quantità di nemici, sui danni o sulla lunghezza.
- Vera navigazione verso l’alto **durante tutto il livello**, con percorsi orizzontali e verticali, bivi, discese e risalite. Una sola torre standard aggiunta in fondo allo schema non basta nei mondi successivi.
- Precisione dei salti che cresce in modo graduale; checkpoint ragionati; cadute recuperabili.
- Ambientazione coerente: un solo pack visivo per mondo, senza biomi estranei schema per schema.
- Boss soltanto al decimo schema, come culmine e non come ripetizione del percorso.
- Storia tra i capitoli, più l’epilogo di fine mondo.
- Il Mondo 2 non si inizia prima dell’approvazione della fase 30.

Ogni schema deve alternare:

- Percorsi orizzontali e verticali leggibili.
- Piattaforme, salti e precipizi.
- Frammenti di luce messi lungo arcate di salto o deviazioni.
- Nemici terrestri e volanti con pattern riconoscibili.
- Brevi tratti sicuri tra sezioni impegnative.
- Fiammelle distribuite lungo il percorso, non tutte insieme alla fine.
- Possibilità di esplorare un ramo secondario per recuperare energia.

Non generare piattaforme non raggiungibili dalle capacità fisiche del personaggio. Non progettare un puzzle che richieda energia se l'energia necessaria non è recuperabile. La salita non deve dipendere dal consumo di luce: a energia zero Ember può ancora saltare.

### Mondo 1 — Foresta dei Sussurri (MVP)

Ambiente di foresta notturna, alberi dalle forme ricurve, foglie viola, muschi morbidi, fiori dorati e funghi luminosi. Un sentiero si risveglia gradualmente al passaggio di Ember.

- Dieci schemi: 1-1 … 1-9 progressivi, 1-10 boss del Guardiano.
- Gli schemi 1–9 crescono in verticalità: salita finale da +120 px a +530 px, appoggi più stretti, portale fisico in quota. 1-1 resta accessibile; 1-9 è la sintesi più impegnativa.
- Fiammelle obbligatorie (3 in 1-1 e 1-2, 4 in 1-3 … 1-9, 1 in 1-10 dopo la liberazione del Guardiano) e un portale finale, con almeno una deviazione esplorativa.
- Santuari rialzati su 1-2, 1-4, 1-6, 1-8 e 1-9; gli altri restano nella disposizione già collaudata. I checkpoint seguono la quota del santuario.
- Il fondo della salita finale è sicuro: cadere non deve uccidere.
- Nemici: Ombretto, Guscio, Pipistrello, Spettro.
- Introduzione sicura: prime luci e primo salto semplice senza nemici.
- Incontro con il primo nemico e possibilità di capire il costo dell'onda.
- Sezione con nemici allineati che favorisce l'uso del raggio.
- Sezione con più nemici visibili che rende utile una mega onda, con energia raccoglibile sufficiente.
- Almeno un percorso secondario con frammenti aggiuntivi o un piccolo premio.
- Difficoltà crescente, introducendo una nuova idea alla volta.

### Mondo 2 — La città sommersa (FUTURO, nome provvisorio)

Antiche architetture cartoon, archi in pietra, ponti sospesi, elevatori e antichi macchinari che reagiscono alla luce. Palette blu-notte, viola e bronzo caldo.

### Mondo 3 — Le profondità di cristallo (FUTURO, nome provvisorio)

Grotte eteree con cristalli ciano e lilla, piattaforme sospese, fasci di luce riflessi e nemici aerei. Puzzle legati alla direzione del raggio.

### Altre meccaniche da valutare successivamente (FUTURO)

- Cristalli riflettenti che deviano il raggio solare e generano reazioni a catena.
- Porte di luminosità per aree segrete, non per il percorso obbligatorio se il giocatore può rimanere senza luce.
- Piante fotosensibili: trampolini, ponti o piattaforme temporanee vicino a Ember.
- Tempeste di oscurità che sottraggono luce all'interno di aree chiaramente riconoscibili.
- Luci maledette viola, riconoscibili prima del contatto.
- Frammenti di Sole rari e potenziamenti permanenti (consumi, raggio o movimento).
- Avversari élite, miniboss e boss con pattern telegrafati.

---

## 8. Direzione artistica

**Etéreo + cartoon 2D, non pixel art obbligatoria.** Mix di forme morbide, contorni chiari, fondali dipinti a mano, particelle luminose e animazioni fluide.

### Palette indicativa

| Elemento | Colori |
|---|---|
| Ember e luce benefica | Oro `#FFD76B`, ambra `#FF9549`, bianco caldo |
| Livello luminoso Nova | Ciano luminoso `#75DFFF`, bianco |
| Oscurità e sfondo | Notte `#171A3D`, blu `#10182C` |
| Umbrae | Viola `#7548B6`, lilla brillante e nero prugna |
| Cristalli e magia | Turchese `#32BDC4`, lilla, ciano |

- Canvas di riferimento 960×540 logici (16:9), adattato alla finestra senza distorcere la scena.
- Fondali con 3–4 livelli di parallasse a velocità diverse (sfondo lontano, medie distanze, terreno interattivo, decorazioni in primo piano).
- Piattaforme solide chiaramente distinguibili con una superficie superiore leggibile; decorazioni di sfondo non devono sembrare collisionabili.
- Ember deve essere abbastanza grande da riconoscerne la forma e l'occhio, ma non così grande da nascondere la lettura del percorso.
- Effetti: bagliori locali, aloni, code di particelle, shockwave, dissoluzione di ombre, riflessi e illuminazione progressiva.
- Nessun eccesso di effetti che nasconda nemici o ostacoli. Consentire intensità particelle e flash ridotti; evitare lampeggi rapidi a tutto schermo.
- Gli sprite e i tileset devono essere sostituibili. Utilizzare una mappa di asset per caricare immagini PNG/WebP originali se fornite. In mancanza di asset, renderer Canvas procedurali e fallback originali.

### Audio

- Tema ambientale etereo, misterioso e dolce: audio originale o provvisorio sintetizzato.
- Suono distinto per raccolta, accensione, carica, onda, raggio, retrocessione, danno e completamento.
- Web Audio API attivata dopo una reale interazione dell'utente, con controlli volume/disattivazione audio.
- Non usare musiche esistenti o materiale protetto senza autorizzazione.

---

## 9. Interfaccia e schermate

### Durante il gioco

- In alto a sinistra: icona di Ember, livello luminoso (1–4, nome), barra del livello corrente e valore leggibile. Mostrare chiaramente la progressione tra quattro livelli.
- In alto a destra: icone delle fiammelle accese/spente, oppure contatore visivo equivalente.
- Sopra Ember: indicatore di carica dell'onda, visibile solo mentre viene caricata.
- Feedback temporaneo: energia insufficiente, nuova evoluzione, fiammella accesa; non oscurare l'azione.
- Nessun pannello pesante, nessun HUD sovraccarico e nessuna barra salute separata: la luce indica la condizione energetica del personaggio.

### Flusso iniziale

1. Menu principale con titolo EMBERFALL, pulsanti Gioca, Comandi e opzioni audio.
2. Gioco nella Foresta dei Sussurri, con istruzioni contestuali brevi.
3. Pausa: Riprendi, Ricomincia, Torna al menu.
4. Schermata di spegnimento: Riprova da checkpoint o Riavvia livello.
5. Completamento: mostra fiammelle accese e pulsante per rigiocare; eventuale schema successivo solo se effettivamente implementato.

---

## 10. Struttura tecnica consigliata

```text
emberfall/
├── index.html
├── README.md
├── css/
│   └── game.css
├── assets/
│   ├── sprites/
│   ├── backgrounds/
│   ├── tiles/
│   └── audio/
├── js/
│   ├── main.js
│   ├── config.js
│   ├── core/
│   │   ├── Game.js
│   │   ├── Input.js
│   │   ├── Camera.js
│   │   ├── Physics.js
│   │   └── AssetManager.js
│   ├── entities/
│   │   ├── Ember.js
│   │   ├── Enemy.js
│   │   ├── GroundEnemy.js
│   │   ├── FlyingEnemy.js
│   │   ├── LightPickup.js
│   │   └── Flame.js
│   ├── systems/
│   │   ├── LightEnergy.js
│   │   ├── Combat.js
│   │   ├── Lighting.js
│   │   ├── Particles.js
│   │   ├── Progression.js
│   │   └── Audio.js
│   ├── render/
│   │   ├── WorldRenderer.js
│   │   ├── CharacterRenderer.js
│   │   └── HUD.js
│   └── levels/
│       └── forest01.js
└── tests/
    ├── energy.test.js
    ├── combat.test.js
    └── progression.test.js
```

Questa è una struttura indicativa: non creare moduli vuoti o astrarre inutilmente. È consentito semplificarla per l'MVP, mantenendo separati input, logica energetica, combattimento, rendering e dati di livello.

### Game loop e fisica

- Usare `requestAnimationFrame` e un aggiornamento a timestep fisso, ad esempio 1/60 s, con accumulatore e delta limitato.
- Separare `update(dt)` da `render(interpolation)`. La velocità del gioco non deve dipendere dal refresh del monitor.
- Coordinate del mondo in pixel logici e camera che segue Ember con un leggero anticipo nella direzione del movimento.
- Collisioni AABB o equivalenti, hitbox indipendenti dall'aura e dagli effetti visivi. Gestire separatamente collisioni orizzontali e verticali. Prevenire attraversamenti delle piattaforme veloci.
- Coyote time (circa 100 ms) e jump buffer (circa 120 ms) per rendere il salto piacevole.
- DEFAULT indicativi: velocità orizzontale 230 px/s, gravità 1150 px/s², impulso salto -460 px/s, caduta massima 650 px/s. Validare questi valori rispetto alle distanze delle piattaforme.
- Camera limitata ai confini del mondo. Verifica full-screen della mega onda nel rettangolo mondo della camera, non in coordinate schermo usate direttamente come coordinate mondo.
- Gestire correttamente DPR e ridimensionamento del Canvas senza cambiare la fisica.
- Culling dei disegni fuori schermo e limitazione del numero di particelle. Cache per elementi statici. Obiettivo 60 fps su un desktop moderno; non dichiarare performance non misurate.
- Gestione a stati: menu, playing, paused, dead, levelComplete. Gli input di combattimento non devono attivarsi nei menu.

### Dati del livello

Definire il layout come dati, non con coordinate sparse in molte funzioni. Esempio:

```js
export const forest01 = {
  id: 'forest-01',
  name: 'Foresta dei Sussurri',
  world: { width: 4200, height: 900 },
  spawn: { x: 120, y: 680 },
  startingEnergy: 50,
  platforms: [/* { x, y, width, height, type } */],
  pickups: [/* { id, x, y, value } */],
  flames: [/* { id, x, y } */],
  enemies: [/* { id, type, x, y, patrolMin, patrolMax } */],
  exit: { x: 4030, y: 650 }
};
```

Questa struttura è illustrativa, non un livello completo. Implementare dati reali, collisioni, posizione iniziale sicura e percorso verificato.

### Gestione dell'energia e transazioni

Centralizzare l'aggiornamento della risorsa. Pseudocodice:

```text
applyEnergyDelta(delta, cause):
    previousEnergy = energy
    previousLightLevel = levelOf(previousEnergy)
    energy = clamp(energy + delta, 0, MAX_ENERGY)
    newLightLevel = levelOf(energy)

    notifyChangedEnergy(previousEnergy, energy, cause)

    if newLightLevel > previousLightLevel:
        emitLevelUpFeedback()
    else if newLightLevel < previousLightLevel:
        enqueueOneFreeDowngradeWave()
        emitDowngradeFeedback()

    if energy == 0:
        disableLightAttacks()
    else:
        updateAttackEligibilityFromEnergy()
```

Ogni evento di attacco deve identificare le entità eliminate, applicando le transazioni una sola volta. Gestire la codifica dei costi della carica in un'unica funzione pura; l'HUD ne usa il medesimo risultato. Non sommare direttamente il livello all'energia e non duplicare le soglie in più moduli.

### Lighting

Pipeline consigliata:

1. Render dei fondali parallax e ambiente base.
2. Render delle piattaforme, decorazioni interattive, nemici, Ember e particelle.
3. Maschera di oscurità in Canvas offscreen, con livello di oscurità globale derivante dal numero di fiammelle accese.
4. Fori di luce graduali via gradienti radiali e compositing per Ember, fiammelle, frammenti e attacchi.
5. Comporre la maschera, quindi eventuali bagliori/additive glow leggibili e HUD.

Evitare di rendere invisibili nemici necessari, percorsi o informazioni di gioco. Non applicare oscurità all'interfaccia.

---

## 11. Piano di implementazione

### Fase 1 — Base

- Creare un progetto eseguibile nel browser.
- Game loop, input, movimento, salto, geometria piattaforme, collisioni e camera.
- Un piccolo tratto di foresta originale con visuale laterale.

### Fase 2 — Nucleo luminoso

- Quattro livelli, raccolta frammenti, progressione, retrocessione.
- Carica variabile dell'onda e mega onda alla carica massima.
- Raggio direzionale indipendente.
- Stato a zero e danni a Ember.
- Test automatici delle regole energetiche.

### Fase 3 — Nemici e obiettivo

- Quattro nemici MVP, attacchi, hitbox e dissolvenze.
- Tre fiammelle, transizione luminosa globale, checkpoint e portale di uscita.
- Foresta completa di 3–5 schermate.

### Fase 4 — Rifinitura e consegna MVP

- Menu, pausa, riprova e conclusione del livello.
- HUD definitivo leggibile, effetti particellari, suoni e visuale reattiva.
- Test in browser, controllo della console, revisione di collisioni e raggiungibilità.
- README e parametri di configurazione documentati.

### Fase 5 — Espansioni (solo dopo MVP funzionante)

- Altri mondi, nemici, sprite animati definitivi, puzzle luminosi, boss e progressione permanente.

---

## 12. Criteri di accettazione e test

Prima di dichiarare il vertical slice completato, verificare:

- [ ] Il gioco si apre nel browser e permette di giocare con tastiera.
- [ ] Ember è una scintilla vivente di lato, non un personaggio incappucciato.
- [ ] Movimento, salto, caduta, atterraggio, camera e collisioni funzionano senza attraversamenti evidenti.
- [ ] Vi sono esattamente quattro livelli energetici e lo schema parte dal livello luminoso 1.
- [ ] Raccogliendo luce da 75 a 100 si sale al livello 2; 200 e 300 attivano i livelli 3 e 4.
- [ ] Nessun valore può superare 400 o diventare negativo; a 400 la barra mostra 100%.
- [ ] Un tocco di X emette l'onda minima. Tenendo X premuto aumenta la carica senza spendere luce prima del rilascio.
- [ ] Con risorse sufficienti, 2 s di carica emettono una mega onda che elimina tutti i nemici comuni nella viewport, non quelli lontani, e costa 80.
- [ ] Con poca luce la carica non può superare la potenza acquistabile; nessun attacco può essere emesso a energia zero.
- [ ] Ember può saltare e correre in fase di carica.
- [ ] Il raggio C costa 40 e colpisce esclusivamente le hitbox allineate davanti a Ember.
- [ ] Un consumo che porta 205 a 190 genera una sola onda automatica e la retrocessione da Fiamma a Brace.
- [ ] L'onda automatica non spende energia, non si richiama ricorsivamente e non viene emessa al passaggio a zero dal livello 1.
- [ ] A zero Ember rimane controllabile e può recuperare energia raccogliendo un frammento.
- [ ] Nemici terrestri e aerei pattugliano e infliggono il corretto danno senza ripeterlo ogni frame.
- [ ] Le eliminazioni avvengono una sola volta, vengono riprodotti feedback visivo e sonoro e nessuna risorsa viene duplicata.
- [ ] Le tre fiammelle vengono contate una sola volta e ognuna rende più luminoso l'intero schema.
- [ ] Il portale resta bloccato fino all'accensione di tutte le fiammelle; l'uscita porta alla conclusione del livello.
- [ ] Un reset dello schema inizializza energia, carica, nemici, fiammelle e stato dei checkpoint coerentemente.
- [ ] Pausa e perdita di focus fermano il gioco; nessun attacco viene rilasciato accidentalmente alla ripresa.
- [ ] La grafica rimane leggibile a energia bassa, la finestra può essere ridimensionata e non compaiono errori non gestiti nella console.

### Consegna attesa

Project folder completo con sorgenti, asset effettivamente disponibili (o fallback procedurali), istruzioni di avvio e test. Se si usano ES modules, prevedere avvio tramite server HTTP locale statico e documentare il comando appropriato, ad esempio `python -m http.server 8000`, poi aprire `http://localhost:8000` dalla cartella del progetto. Non richiedere Python al runtime del gioco: è solo uno dei possibili server di sviluppo. Evitare build obbligatorie se non necessarie.

Non dichiarare il gioco completo se è stato implementato soltanto un mockup o se i test in browser non sono stati eseguiti. Segnalare ciò che è realmente implementato, le decisioni di bilanciamento provvisorie e la disponibilità degli asset grafici definitivi.

---

**Priorità assoluta:** prima rendere piacevole e funzionale la meccanica della raccolta, dell'evoluzione, dell'onda caricabile e della luminosa trasformazione dello schema; poi estendere il mondo di EMBERFALL.
