# Prompt per Cursor — integrare gli oggetti luminosi

Agisci come senior game developer 2D specializzato in HTML5 Canvas e JavaScript.
Integra direttamente gli sprite dei frammenti di luce nel progetto EMBERFALL,
seguendo il GDD e leggendo il nuovo README e `assets/shared/sprites/pickups/sprites.json`.
Sostituisci le rappresentazioni provvisorie con scintilla.png, nucleo.png e cristallo.png.

Mantieni i valori: Scintilla +10, Nucleo +25 e Cristallo +50. Usa il sistema
energetico esistente e il suo limite 400. La raccolta deve aggiornare correttamente
i quattro livelli di luminosità. Non cambiare i costi degli attacchi, la progressione
delle fiammelle o le collisioni di Ember.

Implementa un Animation Controller per pickup con IDLE in loop, COLLECT una volta,
ABSORB una volta e DONE. Usa tutti i sei frame di ciascuna sequenza e il delta time.
Durante IDLE, usa pulsazione, fluttuazione morbida, bagliore e piccoli scintillii
con offset di fase diverso per ogni oggetto. Proporzioni e colori devono essere
immediatamente leggibili. Aggiungi un leggero effetto magnetico verso Ember quando
è sufficientemente vicino, configurabile, evitando l'attrazione attraverso ostacoli solidi.

Quando il pickup viene raccolto, segnalo immediatamente come consumato per le collisioni,
attribuisci l'energia una sola volta, mostra COLLECT e poi ABSORB. La scia deve muoversi
verso Ember e orientarsi verso il vettore di movimento, seguendo travelFacing nel manifest
per rotazione/flip. Aggiungi brevi particelle, un suono e una pulsazione luminosa di Ember.
Rimuovi l'effetto visivo alla fine, senza seconda attribuzione energetica.

Utilizza esclusivamente i rettangoli sorgente e i pivot individuali di sprites.json.
Mantieni scala costante tra le pose, collider indipendenti e transizioni prive di jitter.
Non considerare gli aloni parte della hitbox. Evita sfondi visibili, ritagli e artefatti
generando bagliori procedurali morbidi dove necessario.

Verifica nel browser tutte le animazioni, la raccolta ed evoluzione energetica, la pausa
e il reset, la leggibilità dei tre oggetti e l'assenza di doppie ricompense o errori in console.
Affina per ottenere movimento super fluido. Non limitarti a suggerire modifiche:
implementa, testa e correggi direttamente il progetto.
