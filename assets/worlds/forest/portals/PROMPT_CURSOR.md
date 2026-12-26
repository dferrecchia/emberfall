# EMBERFALL — Checkpoint e portale di fine livello

Analizza il motore esistente, il GDD, il sistema fiammelle, HUD, renderer di illuminazione, VFX, game state e Level Manager prima di modificare il progetto. Non introdurre nuovi boss, non riscrivere il gameplay e non sostituire le lanterne originali.

## Asset: separazione per mondo e shared

Sposta fisicamente forest-portal.png e portal.json in assets/worlds/forest/portals/. L'architettura del portale è esclusiva della Foresta dei Sussurri; altri mondi avranno i loro sprite e manifest.

Sposta checkpoint-aura.png e checkpoint.json in assets/shared/vfx/checkpoint/. È un overlay grafico comune a tutti i mondi. Mantieni sanctuary.png e il suo manifest nella cartella shared già stabilita. Non copiare preview-assets nel progetto; contiene una copia della lanterna solo per l'anteprima. Usa i rettangoli misurati e i pivot dei manifest, non una griglia nominale. Il formato animazioni è compatibile con interactive-animator.js del pacchetto precedente; riutilizzalo se possibile.

## Checkpoint: una fiammella, una sola attivazione

Ogni santuario si accende con E a distanza utile secondo le regole esistenti, anche con energia zero. Attivazione idempotente per ID: registra la fiammella una sola volta, aggiornando HUD, illuminazione ambientale e animazione di accensione già presente. Nessuna risorsa consumata e nessun nuovo conteggio generato dall'aura.

Quando la fiammella viene accesa, registra il checkpoint più recente solo se puoi trovare una posizione sicura, su terreno solido e libera da collider, hazard, vuoto e nemici in contatto. Usa il punto spawn configurato del livello, validalo contro la fisica, prova un'alternativa vicina sicura se necessario; se non esiste, conserva l'ultimo checkpoint valido o l'inizio sicuro. Non confondere pivot grafico e punto di respawn. Una fiammella può risultare accesa anche se lo spawn associato è invalido; non perdere il progresso. Riproduci activation e active dell'aura solo sul checkpoint effettivamente registrato. Quando cambia checkpoint, attenua la vecchia aura: tutte le fiammelle precedenti rimangono comunque accese con la loro luce permanente. L'aura è cosmetica, nessun collider, danno o nuova raccolta.

## Ripristino

Al vero spegnimento o alla scelta “Riprova da checkpoint” già prevista, usa l'ultimo spawn valido; revalidalo nel mondo ripristinato. Se manca, riparti dal punto iniziale sicuro. Mantieni il comportamento del GDD: energia minima configurabile (default 50, forma I), reset di carica e input pendenti, cancellazione di transitori (onde, raggio, VFX temporanei) e protezione di respawn se prevista. Non aggiungere guarigioni automatiche quando il giocatore semplicemente tocca una lanterna già accesa.

Conserva i progressi delle fiammelle già attivate, stato dell'uscita e ultimo checkpoint coerente col sistema di salvataggio esistente. Applica la policy di snapshot/reset di nemici, oggetti, trappole, sigilli e varchi del Level Manager; non creare duplicazioni di pickup o farm di energia. Se manca una policy, esplicitala e usa una strategia coerente e testata. Un riavvio completo resetta tutti i progressi dello schema, inclusi checkpoint e portale. Non introdurre persistenza tra sessioni se il progetto non la prevede. Riproduci respawn dell'aura alla posizione effettiva di ricomparsa, distinta dal santuario.

## Portale di fine schema: macchina a stati

Il portale è un'uscita, non un sigillo o un varco di radici. Stato LOCKED: anima locked, non attivare alcun completamento e mostra il numero mancante usando l'HUD esistente se Ember si avvicina. Stato UNLOCKING: parte una sola volta quando tutte le fiammelle obbligatorie del livello risultano accese (ID unici e totale autorevole, non hardcode 3). Riproduci gli otto frame, con bagliore e particelle delicati. Stato OPEN: dopo il termine di unlocking, anima il loop di portale aperto, abilita il trigger non solido. La zona di ingresso del manifest è indicativa: posizionala sul passaggio reale e verifica che Ember possa entrarvi da terra senza salto obbligatorio. Il trigger non blocca il personaggio.

Stato ENTERING: solo quando il giocatore è effettivamente dentro il trigger a portale OPEN, avvia una singola transazione (guard idempotente), ferma nuove azioni offensive, riproduci gli otto frame della reazione, poi fai una dissolvenza morbida dello schermo e mostra la schermata di completamento. Sincronizza lo sprite reale di Ember col passaggio senza cambiare arbitrariamente fisica/hitbox. Nessun consumo energetico aggiuntivo; niente completamento remoto o anticipato quando l'ultima fiammella viene accesa. Se Ember è già nel trigger durante l'apertura, non elaborare l'ingresso prima di OPEN, evitando duplicati. L'uscita rimane sbloccata dopo un respawn se tutte le fiammelle restano accese.

Mostra le fiammelle effettive e il risultato; “Prossimo schema” soltanto se esiste davvero. Ogni nuovo schema inizia dalla forma I, con energia iniziale configurata, senza trasferire l'energia dello schema precedente. Riutilizza la gestione pausa e input; non introdurre audio o menu aggiuntivi non richiesti.

## Rendering e verifica

Mantieni gli sprite perfettamente ancorati usando il pivot, delta time di simulazione, texture pre-caricate, culling delle parti fuori camera, effetti continui senza flash forti. Usa i VFX condivisi esistenti per particelle e bagliore, rispetta l'opzione di riduzione movimento, 60 FPS come obiettivo. Nessun conflitto con HUD, parallax, collisioni o trappole.

Verifica: 0/3, 1/3, 2/3 e 3/3 (o totale reale diverso); attivazione ripetuta; checkpoint valido/invalido; respawn e energia minima; tentativo di ingresso a portale locked/unlocking; apertura completa; attraversamento, doppio overlap, reset intero, ritorno da checkpoint con portale già aperto, cambio mondo, pausa e resize. Verifica che il trigger sia raggiungibile da terra, che il giocatore non ricompaia in una trappola e che il completamento venga registrato una sola volta. Le durate, le scale e le dimensioni del trigger sono parametri indicativi, da adattare alla fisica reale. Alla fine, elenca i file modificati e gli esiti dei test.
