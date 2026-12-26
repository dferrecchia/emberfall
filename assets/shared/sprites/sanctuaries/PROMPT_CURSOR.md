# Prompt per Cursor — Santuari della Luce

Agisci come senior game developer 2D specializzato in HTML5 Canvas e JavaScript.
Integra direttamente il nuovo asset del Santuario della Luce presente in
`assets/shared/sprites/sanctuaries/`, leggendo il GDD, il README e `sprites.json`.
Sostituisci le vecchie rappresentazioni provvisorie delle fiammelle.

Implementa un Animation Controller con DORMANT (6 frame, loop), IGNITION (12 frame,
una volta) e ACTIVE (12 frame, loop). Usa le coordinate individuali, pivot di base,
lightAnchor, scala costante e delta time. La lanterna resta fissa, mentre la fiamma e
gli effetti si animano continuamente. Evita jitter, ritagli e deformazioni.

Quando Ember è vicino e preme E, registra l'attivazione una sola volta, avvia IGNITION,
mostra particelle e una scia dorata verso lightAnchor, fai crescere il bagliore locale
e riproduci una delicata onda luminosa cosmetica. Non renderla un attacco e non
interrompere il controllo del giocatore. Mantieni la regola di accensione gratuita del GDD.
Al termine, riproduci continuamente ACTIVE.

Ogni santuario attivato deve aumentare gradualmente la luminosità generale dello schema.
Usa il rapporto litCount/totalCount, interpola morbidamente verso il target globale
e mantieni separati bagliori locali e luce mobile di Ember. La luce resta attiva anche
fuori camera e non deve oscurare HUD, piattaforme o pericoli. Aggiorna il contatore una
sola volta per santuario, registra il checkpoint in un punto sicuro su terreno solido,
e sblocca il portale solo quando tutte le fiammelle sono accese.

Integra eventuali decorazioni reattive soltanto se già disponibili: i futuri fiori,
funghi e piante verranno aggiunti con il tileset. Non modificare la fisica, i costi
energetici, i quattro livelli di luminosità, i nemici o le regole del GDD.

Esegui un playtest nel browser: verificare tutte le sequenze, la stabilità del basamento,
gli aloni, la luce globale progressiva, l'interazione ripetuta, checkpoint,
pausa, respawn, reset, portale e assenza di errori in console. Affinare timing e pivot
per un'animazione fluida. Non limitarti a suggerire modifiche: implementa,
testa e correggi direttamente i sorgenti.
