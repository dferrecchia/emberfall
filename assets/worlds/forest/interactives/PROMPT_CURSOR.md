# EMBERFALL — Interattivi e trappole della Foresta dei Sussurri

Analizza il motore, il GDD, il tileset e la vegetazione già presenti. Integra i nuovi asset senza riscrivere il gameplay, gli input o i combattimenti.

## Asset

Sposta fisicamente i quattro PNG e interactives.json in assets/worlds/forest/interactives/. Integra interactive-animator.js nel codice del renderer se compatibile oppure usa i dati nel sistema animazioni esistente. Questi sprite appartengono soltanto al mondo forest. Il codice/framework delle state machine può essere riutilizzabile dagli altri mondi, ma non duplicare le grafiche in shared o assegnarle automaticamente ad altri mondi. Non importare preview.html nel gioco.

Precarica i PNG una sola volta. Usa i rettangoli sorgente e i pivot del manifest; non dividere rigidamente lo sheet e non riscalare ogni frame in una dimensione fissa. Tutti e quattro gli asset hanno 16 frame. Usa delta time di simulazione, durata e loop definiti. L'helper sample/draw è puramente grafico.

## Meccaniche proposte

### Ponte di corteccia fragile
Una collisione di atterraggio dall'alto attiva una sola volta la sequenza di crepe, con un preavviso leggibile di circa 0.72 s. Avvia il crollo di otto frame. Mantieni la superficie one-way centrale attraverso l'avviso e il frame 8; disattivala appena compare il gap (frame 9), non a fine animazione. Lascia le estremità sulle superfici esistenti del livello, senza collider invisibili nel vuoto. Se il ponte è stato attivato non azzerare il timer solo perché Ember salta via. Impedisci softlock: ogni percorso attraverso il ponte deve avere un recupero o un'altra via. Reset secondo riavvio/checkpoint esistente, mai ricostruire sotto Ember senza preavviso.

### Spine d'ombra retrattili
Ciclo proposto: riposo 1.20 s, preavviso 0.72 s, emersione 0.32 s, estese 1.15 s, rientro 0.40 s (inversione dei frame di emersione + frame ritratto). Sfalsa le fasi delle istanze con offset configurabile. Nessun danno negli stati riposo/preavviso. Attiva tre hitbox strette proporzionali alla parte visibile, usando altezze stimate del manifest e collision system esistente; durante rientro riducile con le spine. La base, se calpestabile, è un solido indipendente (evita collider duplicati con terreno). Proposta danno 15 luce; centralizza nella configurazione, rispetta invulnerabilità e knockback, non sottrarre ogni frame. Nessuna meccanica di salute separata. Il giocatore deve poter dedurre il momento sicuro dal segnale viola.

### Sigillo di luce
Un disco di pietra che reagisce a un raggio C realmente confermato dal combat system. Usa il bersaglio ellittico indicativo, verifica la direzione e gli ostacoli secondo regole già presenti. Alla prima intersezione valida mostra 8 frame di attivazione, imposta stato persistente e pubblica l'evento verso gateId/gateIds. Nessun costo extra oltre al raggio, nessuna riattivazione, nessun incremento del contatore fiammelle. Il renderer non deve generare raggi, modificare risorse né simulare collisioni.

### Varco di radici
Associa ogni varco al sigillo tramite ID del livello. Finché chiuso, il passaggio centrale è bloccato; all'attivazione avvia i 8 frame di apertura. Togli il collider centrale al frame 11, quando il varco è visibilmente libero. Calibra dimensioni e posizione, verifica l'altezza utile sullo sprite aperto rispetto alla hitbox di Ember (tutte le forme, stessa regola fisica). I due ancoraggi non devono creare blocchi invisibili; colloca il varco fra terreno e soffitto coerenti. Resta aperto; non richiudere addosso a Ember. Usa inizialmente sigilli/porte per percorsi opzionali, perché un raggio necessita di luce. Se la porta diventa obbligatoria serve prima una sorgente di luce recuperabile garantita o alternativa di percorso. Persistenza e reset secondo Level Manager/checkpoint.

## Riutilizzo asset già presenti

Non generare nuovi sprite duplicati: usa mobile_wood e leaf_platform del tileset per piattaforme mobili, percorso continuo e trasporto del giocatore appoggiato con il fisico esistente. Riusa fungo elastico, pianta fotosensibile, rovo d'ombra e viticci della vegetazione secondo i loro manifest. Non cambiare arbitrariamente fisica e collider. Aggiorna tutte le state machine col delta time anche fuori camera secondo regole del mondo; limita soltanto il rendering offscreen. Pausa e reset devono essere coerenti.

## Verifica

Testa ogni transizione e loop, crollo con e senza Ember sopra, attraversamento ai bordi, trappola a riposo e in ogni fase, colpi del raggio validi/invalsi, collegamento ID dei sigilli, apertura completa, collisioni con porte chiuse, recupero in caso di energia zero, checkpoint/reset, cambio mondo, pausa e camera. Controlla che l'artwork non scatti o cambi scala; usa 60 FPS come obiettivo, animazioni indipendenti dal frame rate, VFX condivisi per scintille/modesti bagliori. Non implementare nuovi boss.

Tutti i parametri di bilanciamento e i collider del manifest sono proposte: adeguali alla fisica effettiva e documenta cosa hai cambiato. Al termine elenca i file modificati e gli esiti delle verifiche.
