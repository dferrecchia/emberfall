# Prompt per Cursor — integrare gli sprite delle Umbrae

Agisci come senior game developer 2D specializzato in HTML5 Canvas e JavaScript.
Integra direttamente nel progetto EMBERFALL le nuove sprite sheet dei quattro
nemici della Foresta dei Sussurri. Leggi il Game Design Document, il nuovo README
e `assets/worlds/forest/enemies/sprites.json`. Modifica il progetto esistente senza
alterare regressivamente il movimento di Ember, i quattro livelli di luminosità,
gli attacchi, le fiammelle o la progressione.

Sostituisci i disegni procedurali provvisori con le nuove texture di Ombretto, Guscio,
Pipistrello e Spettro.

Implementa un Animation Controller a stati per ogni nemico: idle, move, special,
hurt e defeat. Ogni stato usa i sei fotogrammi indicati nel manifest. Il sistema
deve essere indipendente dal refresh del monitor, consentire FPS specifici per
stato e mantenere una scala/pivot stabile.

In idle i nemici non devono mai risultare immagini statiche: riproduci il ciclo
di respiro, movimento della cresta, coda o ali e occhi. Per Ombretto e Guscio
sincronizza la camminata con la velocità reale; per Pipistrello usa tutti i frame
del battito d'ali; per Spettro anima il fluire della coda anche mentre fluttua
in posizione. Durante danno, riproduci espressioni e rinculo; al momento
dell'eliminazione, disabilita subito collider, IA e danni, poi riproduci una sola
volta tutti i frame defeat, dissolvenza finale e particelle. Elimina l'entità
visiva solo quando termina la sequenza. Non duplicare punteggio o ricompense.

Usa i rettangoli sorgente e i pivot individuali di sprites.json, non ritagli
fissi. Mantieni i collider indipendenti. Applica flip orizzontale quando il nemico
inverte direzione. Non ridimensionare ogni frame in modo differente: mantieni
una scala coerente. Conserva i comportamenti previsti dal GDD; le animazioni
special non devono introdurre arbitrariamente nuovi attacchi o invulnerabilità.

Controlla nella partita reale che tutti i cicli siano fluidi, che le zampe
rimangano sul terreno, che le ali e le code non siano tagliate, che i nemici
volanti non subiscano jitter, che i frame di danno e dissoluzione terminino
correttamente e che non ci siano errori in console. Affina pivot, timing
e transizioni secondo il playtest. Non limitarti a suggerire codice:
implementa, testa e correggi direttamente i sorgenti.
