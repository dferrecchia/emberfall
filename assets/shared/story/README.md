# EMBERFALL — Storia e introduzione

Estrai il contenuto dello ZIP direttamente in `assets/` del progetto.
Le cartelle interne sono già `shared/story/` e `worlds/forest/story/`.
Non creare un'ulteriore sottocartella EMBERFALL_STORIA_INTRO.

Apri assets/shared/story/PROMPT_CURSOR.md e consegnalo a Cursor.

Il pacchetto contiene tre illustrazioni PNG 1672×941, un prologo
animato in Canvas 2D da 25,5 secondi, testi editabili, l'implementazione
del player, la lore e i messaggi di forest-01. Non duplicare gli sprite
di Ember: il player prende sprite e manifest reali dal gioco.
L'anteprima HTML separata incorpora una copia soltanto per il test
offline e non deve essere importata in produzione.

Le illustrazioni sono originali, ispirate alla palette e agli asset
già approvati del progetto. Il prologo non introduce nuovo audio:
l'integrazione riusa la musica originale del menu della fase 15.

La causa del Grande Silenzio e il boss restano deliberatamente aperti.
La struttura e i componenti vanno collegati e collaudati nel gioco
reale; non sostituiscono il motore esistente.
