# Prompt per Cursor — vegetazione animata e interattiva

Agisci come senior game developer, technical animator e level designer 2D
specializzato in HTML5 Canvas e JavaScript. Integra gli otto elementi vegetali
del pacchetto in assets/sprites/vegetation/, seguendo il GDD, README
e vegetazione.json. Preserva le meccaniche e gli asset già integrati.

Precarica i quattro PNG e usa i rettangoli sorgente, i pivot individuali e le
sequenze del manifest. Usa un Animation Controller per istanza, con delta time,
loop, sequenze una tantum, fasi sfalsate, scala coerente e culling del disegno
fuori camera. I fusti e le basi devono restare ancorati, solo foglie, cap,
petali e viticci devono muoversi naturalmente. Non forzare un ritaglio di griglia
fisso né ridimensionare ogni fotogramma a una dimensione diversa.

## Decorazioni

- Fiore magico: animazione del bocciolo, apertura progressiva, petali dorati
  e oscillazione continua dello stelo.
- Funghi bioluminescenti: pulsazione, risveglio luminoso, alternanza dei cap.
- Felce e rampicante sospeso: loop di oscillazione, transizione luminosa morbida
  tra gli stati dormiente e attivo. Mantieni fisso l'ancoraggio superiore del rampicante.
- Viticcio luminoso: crescita graduale e oscillazione successiva all'accensione
  della fiammella collegata. Non creare collisioni o arrampicata obbligatoria.

Fai reagire le decorazioni alla luce globale dei santuari e all'aura di Ember.
Usa una transizione luminosa morbida; evitare effetti tutti sincronizzati.

## Interattività

- Fungo elastico: rileva l'atterraggio dall'alto sul cappello, riproduce
  compressione e rilascio, applica una sola spinta verticale a Ember,
  quindi ritorna al riposo. Parametri configurabili, nessun doppio impulso.
- Pianta fotosensibile: dormiente, apertura, attiva. Collega l'apertura alla
  luce sufficiente. Abilita la superficie calpestabile solo quando aperta;
  se si richiude, applica preavviso/grazia ed evita di eliminarla sotto
  Ember mentre è appoggiato. Mantieni coerente la fisica one-way esistente.
- Rovo d'ombra: collider hazard indipendente, danno attraverso il medesimo
  sistema energetico e intervallo di invulnerabilità già presente. Riproduci
  la reazione dei rovi senza causare danno ogni frame.

Usa le superfici indicative del manifest come riferimento, rifinisci i
collider durante il playtest e mantienili indipendenti dai contorni alpha
dello sprite. Non introdurre nuovi sistemi di energia o modificare i costi
degli attacchi, la progressione, i nemici o le fiammelle.

## Verifica

Testa nel browser risveglio, crescita, oscillazione, loop, compressione e
rimbalzo, atterraggio sulla foglia, reazione dei rovi, pausa, reset, camera,
leggibilità a luce bassa e assenza di errori in console. Affina la fluidità
con tempi, easing e piccole oscillazioni procedurali senza jitter o
deformazioni. Non limitarti a suggerire modifiche: implementa direttamente
gli asset, esegui il playtest e correggi i problemi riscontrati.
