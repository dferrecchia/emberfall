# EMBERFALL — Implementazione Forest-01, Il risveglio della foresta

Analizza il motore reale, il GDD e tutti i manifest già integrati. Crea il primo schema giocabile usando forest-01.json come layout di riferimento. Non costruire una demo separata al posto del gioco, non ricreare gli asset e non implementare ancora il boss.

## Organizzazione

Sposta forest-01.json in assets/worlds/forest/levels/ oppure nella cartella dati livelli coerente con Level Manager esistente. Mantieni id forest-01 (se il motore usa un altro identificatore, adatta in un punto unico e aggiorna menu/selezione); rendi disponibile solo questo schema se è il solo realmente implementato. Non importare la cartella preview-assets né il JavaScript della demo: contiene copie degli asset già esistenti solo per mostrare la mappa offline. Non duplicare PNG nelle cartelle shared/world.

Usa i riferimenti reali dei manifest di terreno, vegetazione, nemici, pickup, interattivi, santuari, effetti condivisi, portale forest, HUD e parallax forest. Se un percorso del progetto differisce, correggi il lookup attraverso i manifest, senza sostituire i file originali con elementi generici.

## Geometria e coordinate

Mondo 4320 × 720 pixel logici, riferimento viewport 960 × 540; spawn x120,y560 (piedi). Coordinate mondo in pixel logici, y verso il basso. I rettangoli platforms sono le superfici/collider di progetto, non dimensioni dei PNG. Ground composite: alterna moduli centrali, usa estremità e superficie solida continua. Anche se più sprite, una sola superficie fisica per tratta. Per piattaforme singole, conserva scala uniforme e allinea il collider al top-left richiesto usando anchor/collision del tileset. Le piattaforme mobili seguono percorso e periodicità indicati, trasportando chi è appoggiato secondo fisica esistente.

Non cambiare la fisica per far funzionare il livello. Il layout è stato verificato geometricamente con i default GDD (230 px/s, gravità 1150, impulso -460); riconcilia la mappa con accelerazione, larghezza hitbox, jump buffer, coyote time, eventuale salto variabile e collider reali. Adegua distanze, appoggi e altezze soltanto se necessario, documentando le modifiche. I gap obbligatori sono 90 px, le salite nominali controllate. Conserva un percorso sicuro e visibile. Il ponte fragile crea il suo supporto dinamico, non aggiungere un collider statico da virtualSupport. In caso di crollo, bridgeRecovery deve essere calpestabile e consentire il ritorno alla via principale. Evita collisioni invisibili con le decorazioni.

## Sequenza del livello

1. RISVEGLIO (0–840): introduzione senza pericoli, raccolta, primo salto, primo Ombretto solo dopo una zona di atterraggio sicura, fiammella 1.
2. SENTIERO BIFORCATO (840–1940): ramo superiore opzionale, ricompense, fungo elastico e sigillo attivabile con C; gate01 apre solo un percorso opzionale. La via a terra resta percorribile anche con zero energia. I tre nemici terrestri allineati sono pensati per far capire l'utilità del raggio, senza renderlo obbligatorio. Adatta l'origine visiva/area del sigillo e il varco aperto alla fisica reale. Il rovo va anticipato visivamente ed è saltabile.
3. PONTE DELLE RADICI (1940–2810): fiammella 2 su zona sicura; ponte fragile con avviso, crollo e recupero; spine telegrafate, bypass sopraelevato e primo Pipistrello. Il giocatore deve poter superare le spine attendendo la fase sicura, senza danni inevitabili. Verifica sia la via normale sia il bypass.
4. CORO DELLE OMBRE (2810–3500): prima una zona incontestata con i tre pickup l20/l21/l22 (100 luce totali), poi il gruppo e06–e09. Zona di attacco indicativa x3090. Verifica inquadratura della camera effettiva: i quattro nemici devono poter essere visibili insieme, senza includere mostri fuori schermo nella mega onda. Lascia alternative per chi usa onde minori, raggio o salti.
5. RADURA DEL RISVEGLIO (3500–4320): ultimo salto normale, piattaforma mobile opzionale, fiammella 3, portale x4170. Nessun boss e nessun nemico finale. Portale sbloccato solo quando tutte le fiammelle obbligatorie sono accese, completamento solo attraversandolo.

## Energia, nemici e progressione

Usa gli ID e i valori pickup esistenti: scintilla=10, nucleo=25, cristallo=50, senza duplicare la raccolta. 27 pickup principali e 8 opzionali; quantità da bilanciare dopo playtest. Imposta i pattugliamenti secondo le coordinate, conserva AI e danni già definiti. Non introdurre nuovi nemici né nuove soglie energetiche. Non rendere obbligatorio un attacco a consumo di luce. Gli archi di pickup devono essere raggiungibili dal vero salto: sposta i frammenti se necessario.

Le tre fiammelle sono checkpoint. Rispetta gli spawn proposti e valida il vero terreno, collider e hazard; usa i fallback del sistema checkpoint. Evita nemici nelle zone sicure, non ripristinare pickup in modo da creare farm infinita. Ripristino e reset coerenti con il motore. Mantieni il progresso delle fiammelle, i quattro stati luminosi, HUD, illuminazione progressiva, effetti e parallax.

## Presentazione e fluidità

Usa gli sprite, i ritagli/pivot e le animazioni dei manifest originali; applica il sistema VFX e HUD condiviso. I fondali hanno quattro layer parallax. Posiziona le decorazioni senza occultare platform, pericoli, frammenti e personaggio. Non disegnare collider nei normali livelli di gioco. Aggiorna a timestep fisso e renderizza con delta time/interpolazione se già previsto. Precarica, usa culling e cache; 60 FPS è l'obiettivo, non dichiararlo raggiunto senza misure.

## Verifica obbligatoria

Esegui validate-level.cjs come controllo di dati, poi fai un vero playtest nel browser. Verifica tutti i salti in entrambe le forme estreme I e IV (hitbox coerente), recupero dopo il ponte crollato, uscita da percorso opzionale, attacco e mancato attacco, energia zero, tre fiammelle, respawn, tentativo di portale troppo presto, completamento una sola volta, restart, pause e resize. Verifica le giunzioni del tileset, le eventuali interferenze delle sorgenti di luce con i frame, telegraph spine e aperture. Prova il percorso principale consumando poca luce e il percorso alternativo esplorativo. Segnala esplicitamente le correzioni delle coordinate e i test effettivamente svolti. Non dichiarare già collaudato il layout solo in base alla verifica geometrica.

