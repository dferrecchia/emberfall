# EMBERFALL — Menu principale, livelli, opzioni e schermate di gioco

Analizza prima il progetto reale, il GDD, HUD, World Manager/Level Manager, Input Manager, checkpoint, portale di fine schema e sprite di Ember. Integra la nuova skin senza riscrivere il motore, introdurre boss o modificare le regole del gameplay.

## Asset

Sposta fisicamente emberfall-logo.png, menu-forest.png, menu-panels.png e menu.json in assets/shared/menu/. Integra menu.css, menu.js e menu-scene.js secondo l'architettura del codice. Il menu e il logo sono condivisi per tutto il gioco; menu-forest.png è una scena dedicata esclusivamente al menu principale, NON un fondale parallax di gameplay e NON un nuovo asset obbligatorio per i singoli mondi.

Non copiare preview-assets nel progetto. Usa lo sprite ember-scintilla.png e il manifest originali nella cartella shared già esistente. Non sostituire Ember con un nuovo personaggio. Le sei cornici del nuovo atlas hanno rettangoli individuali misurati in menu.json, non ritagliarle secondo una griglia nominale. Usa il logo originale con proporzioni preservate.

## Menu e animazioni

Mostra un menu fullscreen o all'interno del viewport reale del gioco: logo a sinistra, panorama della foresta a destra, Ember in idle sulla radura luminosa. Riutilizza le 4 pose idle reali con scala costante e pivot, senza animare la fisica. Aggiungi particelle e lieve movimento di camera, tempi basati su delta time. Niente audio in questo pacchetto. Le cornici devono cambiare stato tra normale, hover/focus e pressione; usa testo HTML reale leggibile (non incorporato nell'immagine). Supporta tastiera, focus visibile, mouse e touch, contrasto e resize. Mantieni i controlli accessibili nei viewport stretti, senza deformare il logo o coprire Ember inutilmente. Interrompi il renderer del menu quando giochi o quando la schermata è nascosta; rispetta la riduzione del movimento.

## Schermate e azioni reali

Menu principale: Gioca, Seleziona schema, Comandi, Opzioni. Gioca avvia il primo schema effettivamente disponibile, oppure la continuazione reale se già prevista dal sistema; non inventare progressi. Selezione schemi alimentata dal Level Manager: mostra solo livelli realmente configurati, rispettando disponibile e sbloccato. Non introdurre false miniature, mondi fittizi o pulsanti giocabili verso mondi non implementati. La Foresta dei Sussurri è al momento il solo mondo in produzione.

Comandi: A/D o frecce, Spazio/freccia su, X carica e rilascio, C raggio, E interazione, P/Esc pausa. Mantieni la gestione input già esistente e impedisci che input del menu attivino attacchi, movimento o salti.

Opzioni: volume musica ed effetti separati, valore 0–1, riduzione movimento e lampi. Collega i callback al sistema opzioni/audio effettivo; se non c'è ancora audio, conserva i valori senza riprodurre nulla. Salvataggio delle preferenze solo secondo le regole già presenti. Non introdurre streaming, nuove tracce o suoni.

Pausa: Riprendi, Ricomincia, Comandi, Opzioni, Menu principale. Il menu deve essere una sovrapposizione sul gioco congelato, non ricaricare il fondale di gameplay. Pausa e ripresa controllate dal controller reale, input sospeso e delta time congelato secondo le regole esistenti. Se si entra in comandi/opzioni dalla pausa, tornare alla pausa con lo stesso stato. Il riavvio deve usare conferma/policy già prevista (evitare reset involontario), poi reset coerente di livello, checkpoint e risorse.

Spegnimento: Riprova da checkpoint solo quando esiste un checkpoint valido, Riavvia schema, Menu principale. Collegare al vero sistema di ripristino senza duplicare gli stati del mondo.

Completamento: mostra nome del mondo e fiammelle effettive; Rigioca, Menu principale; Prossimo schema solo se esiste ed è disponibile/sbloccato. Il Level Manager decide il progresso, non la UI. Al nuovo schema si applica energia iniziale e forma I secondo GDD.

## Integrazione tecnica

menu.js espone mount, show, hide, setLevels, setSettings e attachScene. I callback onPlay, onResume, onRestart, onCheckpoint, onMain, onSettingsChange devono essere collegati ai metodi reali. Con il gioco in esecuzione nascondi il menu, ferma il renderer e conserva la grafica HUD esistente; con pausa/spegnimento/completamento visualizza la relativa schermata. Non importare la logica dimostrativa di preview.html o creare uno scenario finto nel gioco reale. Precarica texture una volta e conserva in cache. Verifica gli stati focus e la navigazione da tastiera; riduci animazioni e stop della scena quando non visibile.

## Test

Prova avvio e selezione del livello disponibile, pulsanti disabilitati per livelli non disponibili/bloccati, tutte le schermate e il tasto Indietro, impostazioni, pausa/ripresa, riavvio, ripristino checkpoint, completamento con/senza schema successivo, ritorno al menu, riduzione movimento, resize e perdita focus. Controlla che la UI non generi eventi di gameplay doppi, che l'idle di Ember resti ancorato e che il menu sia fluido. Comunica i file modificati e gli esiti delle verifiche.
