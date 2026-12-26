# EMBERFALL — HUD condiviso e coerente con lo stile originale

Analizza il motore e il GDD già presenti prima di modificare il progetto. Integra l'HUD senza ricreare l'interfaccia con grafica generica, senza cambiare meccaniche e senza sovrascrivere gli asset esistenti.

## Organizzazione asset

Sposta fisicamente hud-panels.png, hud-icons.png e hud.json in assets/shared/ui/. Integra hud.css e hud.js nelle cartelle di codice appropriate, oppure insieme alla skin se coerente con il progetto. L'HUD è condiviso da tutti i mondi (non appartiene esclusivamente alla foresta). Non copiare preview-assets nel progetto. Leggi i rettangoli misurati nel manifest; usa le singole regioni, non un ritaglio nominale a griglia. Precarica le texture una volta. Non introdurre librerie o font remoti.

## Elementi, regole e collegamento all'engine

1. In alto a sinistra mostra medaglione della forma corrente, nome I Scintilla / II Brace / III Fiamma / IV Nova, barra locale del livello e valore leggibile. Rispetta il modello energetico centralizzato già esistente; con soglie default, 99 è 99/100 al livello I, 100 è 0/100 al II, 200 passa al III, 300 al IV, 400 è 100/100 al IV. Nessuna quinta forma. Non creare una seconda barra della salute.
2. Usa la palette rosso-arancio → ambra → oro/avorio → ciano/bianco. Interpola la barra all'interno di un livello; al passaggio di soglia cambia forma e colore immediatamente con un breve bagliore, evitando di mostrare la barra precedente che si svuota come se fosse danno. A zero energia, medaglione attenuato e barra vuota; movimento e raccolta restano disponibili secondo gameplay.
3. Fiammelle in alto a destra, stato acceso/spento e numero reale accese/totali. Fino a 6 mostra icone singole; con più di 6 usa una sola icona e contatore leggibile. Stato completo solo quando tutte risultano accese. Non accenderle dalla UI né modificare condizioni di completamento.
4. Barra di carica sopra Ember: visibile solo durante la carica effettiva di X, segue le coordinate schermo di Ember (convertite dalla camera), usa la percentuale effettivamente sostenibile e il costo reale forniti dal combat system. Mostra una tacca per il limite di carica imposto dall'energia. Mostra “Mega onda pronta” solo quando il motore conferma carica 100% sostenibile. Nessun tasto extra per la mega onda, non scambiare percentuale di carica con energia.
5. Indicatore C del raggio: disponibile/non disponibile coerente con engine (energia, cooldown, pausa, carica). Barra minuta di cooldown; nessun tentativo di sparare dalla UI. Non calcolare o introdurre costi duplicati.
6. Pulsante pausa reale: collega onPause al controller di pausa esistente; conserva P/Esc e gestione input già definita. Nessun altro elemento HUD intercetta click o tasti.
7. Feedback breve e non invasivo per energia insufficiente, evoluzione, retrocessione, fiammella accesa, checkpoint e portale sbloccato. Non sovrapporre pannelli pesanti sul gameplay. Usa i testi di stato reali, non inventare eventi.

## Fluidità e responsività

Usa hud.js come adattatore di riferimento (mount, setState, setAnchor, notify, destroy) e hud.css come skin. Collega i valori autoritativi del motore, senza simulare la logica della demo. Integra il container sopra il Canvas e dopo il renderer degli effetti VFX; il resto dell'interfaccia deve lasciare transitare puntatore e input. In viewport stretti usa la disposizione compatta. Mantieni rapporti delle icone, bordi sottili, contrasto leggibile, e niente distorsioni significative. Evita ricreazioni per-frame, aggiorna il DOM solo sui cambiamenti, limita bagliori e usa prefers-reduced-motion. Obiettivo 60 FPS.

## Verifica

Prova energia 0, 1, 99, 100, 199, 200, 299, 300 e 400; salita e retrocessione; carica variabile e limite energetico; raggio pronto/bloccato; 1, 5 e oltre 6 fiammelle; pausa e ripresa, resize, cambio livello/mondo e perdita del focus. Verifica che il vero contatore, la carica e l'area di combattimento siano sempre coerenti, che l'HUD non nasconda Ember e che il pulsante Pausa funzioni.

preview.html è autonomo e serve esclusivamente a provare la skin: non importarne nel motore le meccaniche dimostrative. Al termine elenca i file modificati e gli esiti delle verifiche.
