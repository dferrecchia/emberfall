# Prompt per Cursor — tileset Foresta dei Sussurri

Agisci come senior game developer e level designer 2D. Integra direttamente
gli asset presenti in `assets/worlds/forest/tiles/`, leggendo il GDD, README
e `tileset.json`. Sostituisci le rappresentazioni ambientali provvisorie
con terrain.png e platforms.png, senza modificare regressivamente Ember,
i nemici, gli oggetti luminosi, i santuari o la progressione.

Utilizza gli identificatori di tileset.json, i rettangoli sorgente individuali,
l'anchor e la scala. Non ritagliare i PNG in una griglia fissa. Renderizza
gli asset in coordinate mondo e camera. Usa i collider indicativi del manifest
come punto di partenza, adattandoli alla geometria effettiva del livello e alla
fisica già implementata; non far collidere corde decorative, foglie o radici
pendenti. Le hitbox devono restare indipendenti dalla maschera alpha.

Costruisci tratte di terreno modulare con left cap, middle A/B e right cap.
Allinea tutti gli anchor del piano superiore, usa la distanza di avanzamento
del manifest, una minima sovrapposizione visiva e un collider continuo per tratta.
Alterna i centri per varietà e verifica le giunzioni; non presumere che siano
seamless pixel-perfect. Evita fessure, gradini invisibili e stretching.

Sostituisci le piattaforme sospese con radici, rami, rocce e ponti.
Quando supportato dalla fisica prevista, usa superfici one-way; in ogni
caso controlla la corrispondenza tra collisione e piano calpestabile. Integra
piattaforme mobili con traiettorie e velocità fluide, trasportando correttamente
Ember quando è appoggiato. Non introdurre nuovi ostacoli obbligatori o meccaniche
non approvate. Preserva i percorsi esistenti o verificane la raggiungibilità.

Fai reagire visivamente tutti gli asset all'illuminazione globale progressiva
dei santuari e all'aura di Ember. Mantieni i pericoli leggibili anche a bassa
luminosità. Usa culling delle texture fuori camera e scala costante.

Usa preview.html come riferimento visivo dei collider, ma esegui il playtest
nel gioco vero: verifica salti, atterraggi, collisioni laterali, continuità
del terreno, ponti, piattaforme mobili, spawn, checkpoint e portale. Affina
le collisioni visive e il timing. L'obiettivo è uno scenario organico,
cartoon-etereo, coerente e fluido. Implementa, testa e correggi direttamente
i sorgenti, non limitarti a suggerire modifiche.
