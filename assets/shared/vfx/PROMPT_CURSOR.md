# EMBERFALL — Integrazione VFX riutilizzabili in tutti i mondi

Analizza il motore esistente e il GDD prima di intervenire. Integra i nuovi VFX senza riscrivere il gameplay, i controlli, gli sprite o le animazioni già implementati.

## Asset e architettura

Sposta fisicamente magic-atlas.png, particle-atlas.png, vfx.json ed ember-vfx.js in assets/shared/vfx/ (adatta il percorso del modulo JS alle convenzioni del progetto se necessario). Questi asset sono condivisi fra TUTTI i mondi, non appartengono solo alla Foresta dei Sussurri. Non duplicarli nelle cartelle dei singoli mondi. Mantieni i rettangoli sorgente individuali del manifest; non presumere un ritaglio esatto 3x3. Precarica le texture una volta e gestisci il reset degli effetti al cambio livello.

## Collegamento alla logica già esistente

- X premuto: usa la percentuale effettiva di carica sostenibile dall'energia disponibile, inclusa l'eventuale riduzione causata da un danno. Attira particelle verso Ember, anima l'alone e sincronizza le quattro pose di carica esistenti. X rilasciato: crea l'onda radiale con raggio e potenza calcolati dal combat system. Non introdurre nuovi costi o soglie.
- Onda a carica 100%: mega onda solamente quando il combat system conferma carica massima ed energia sufficiente. Usa la viewport reale al rilascio, non tutto il livello. Il lampo a schermo intero è breve e moderato, con opzione riduzione movimento.
- C: raggio orizzontale separato, orientato secondo Ember. Origine sul punto di emissione del personaggio, estremità e spessore coerenti con il segmento effettivo di collisione. Posa raggio già esistente sincronizzata a preparazione, emissione e recupero.
- Evoluzione 1→2→3→4: alone, colonna luminosa e particelle; usa la forma reale raggiunta e la palette del manifest. Il livello dipende sempre dall'energia effettiva.
- Retrocessione: effetto cosmetico di frammentazione. L'onda automatica gratuita preesistente deve essere visualizzata UNA sola volta per transazione, mediante un evento pulse separato con il raggio effettivo, non generata dal renderer. Nessuna onda automatica quando il livello 1 scende a zero.
- Energia zero: non disegnare onde, raggio o carica attiva se non autorizzati dal gameplay. Feedback denied discreto; spegnimento/danno secondo il motore.
- Nemico eliminato: dissoluzione eterea senza gore, particelle e fumo d'ombra. Sincronizzare con la sua animazione di morte esistente; non eliminare o colpire due volte il nemico.
- Frammenti raccolti, fiammelle dei santuari accese, danno, atterraggio e spegnimento: usare gli eventi corrispondenti. L'accensione di un santuario continua ad aggiornare il sistema di illuminazione ambientale già implementato.

## Fluidità e rendering

Usa ember-vfx.js come riferimento o importalo direttamente se compatibile con l'engine. Tutti gli effetti devono avanzare con delta time in secondi, indipendentemente dal frame rate. Il sistema VFX NON deve contenere input, danni, hitbox, energia o AI. Raggi, tempi e aree sono parametri forniti dal gameplay. Se l'onda ha un tempo di propagazione nel motore, sincronizza il raggio visivo con quel progresso esatto; se il danno è istantaneo, mantieni i feedback di eliminazione immediati e l'onda puramente cosmetica.

Renderizza gli effetti in coordinate mondo, dopo gli oggetti interattivi in modo che siano ben visibili, ma prima dell'HUD. Il lampo moderato a schermo intero è una passata separata in coordinate schermo. Rispetta camera, zoom e resize. Evita sovrapposizioni eccessive e saturazione della scena. Limita particelle ed effetti simultanei, riusa oggetti quando necessario, mantieni 60 FPS come obiettivo, niente filtri pesanti per frame. Prevedi un'opzione di riduzione bagliori/particelle (e disattivazione flash).

## Verifica

Prova onda minima, intermedia e massimo 100%, energia insufficiente, raggio a destra e sinistra, quattro forme, evoluzione e retrocessione, zero luce, eliminazioni simultanee, raccolta, accensione santuario, cambio mondo, resize e pausa/ripresa. Verifica che effetti e area di danno corrispondano e che nessun evento VFX modifichi gameplay e risorse.

preview.html è un laboratorio autonomo: non sostituisce il gioco e non importa il suo input dimostrativo nel motore. Alla fine comunica file modificati e risultati dei test.
