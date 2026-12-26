# EMBERFALL — Fase 16: prologo animato, lore e narrazione del primo schema

## Dove sono i file

Ho estratto EMBERFALL_STORIA_INTRO.zip direttamente nella cartella `assets/`
del progetto EMBERFALL. I percorsi definitivi sono:

- `assets/shared/story/intro.json` — prologo e durata delle scene.
- `assets/shared/story/illustrations/` — 3 fondali PNG cinematografici originali.
- `assets/shared/story/intro-player.js` — player Canvas 2D riutilizzabile.
- `assets/shared/story/intro.css` — stile testo e comandi del prologo.
- `assets/shared/story/LORE_EMBERFALL.md` — bibbia narrativa.
- `assets/worlds/forest/story/forest-01-story.json` — messaggi del primo schema.

Se l'estrazione ha lasciato una cartella aggiuntiva o i file sono nella posizione
sbagliata, spostali TU nei percorsi indicati. Sposta/integra i file JavaScript e CSS
nella struttura di codice esistente se è più appropriato; non duplicare moduli.
La demo HTML autonoma è soltanto un'anteprima, NON copiarla nel gioco.

Prima di scrivere codice analizza il GDD, il Game/Scene Manager, il Level Manager,
il menu, l'Input Manager, il sistema di checkpoint, il renderer Canvas e
l'AudioManager appena integrato. Conserva tutti gli asset e la logica utili.

## Prologo, primo avvio e ripetizione

Mostra l'intro subito dopo la reale azione Gioca di una **nuova partita** che
inizia da forest-01. Non mostrare l'intro prima del menu, dopo un respawn,
riavviando lo schema, oppure ogni volta che il giocatore torna al menu.
Usa il salvataggio/gestione progressi esistente per il flag di prologo già visto,
e un comando facoltativo "Rivedi introduzione" nel menu Comandi/Opzioni o
nelle schermate di storia, senza cambiare la progressione. Il flag va
aggiornato quando il prologo si conclude o viene saltato; non su errore di
caricamento. Se il flag non esiste nel sistema salvataggi, aggiungi un solo
campo compatibile con le migrazioni già previste; evita storage duplicati.

Il prologo è composto da quattro passaggi distribuiti su 25,5 s e tre immagini:
Cuore del Mondo, Grande Silenzio, Risveglio, Promessa. Le ultime due scene
riusano lo stesso sfondo senza salto di camera. Mantieni i testi HTML,
accessibili e leggibili. Nessuna voce narrante: il tono è poetico.
Le scene reali sono illustrate in 2D e animate in tempo reale con
movimento camera minimo, particelle, dissolvenze e idle di Ember.
Non sostituire i fondali con scene 3D, immagini generiche o schermi statici.

Riutilizza lo sprite reale della forma I (Scintilla) e il suo manifest
`sprites.json` schema v2 già integrato: individua la posizione effettiva
nel progetto (in origine assets/sprites/ember/, ora può trovarsi nella cartella
shared). Non copiare né ridisegnare lo sprite. Passa heroSrc e heroManifest
reali al player. L'anchor della radura è (0.50, 0.681), relativo al terzo fondale;
pivot misurati, scala uniforme, idle 0–3 e lieve aura. Ember deve essere
vivo anche da fermo. Riduzione movimento disattiva zoom e particelle
e stabilizza l'idle, secondo le impostazioni del gioco.

## Collegamento del player al motore

`EmberIntro.create(host, options)` espone start, ready, next, skip,
setPaused, setReducedMotion, destroy e getState. Usalo come componente
o adatta lo stesso codice alle convenzioni ES module del progetto.
Fornisci story (intro.json), heroManifest, heroSrc e resolveAsset.
I percorsi art sono relativi alla root progetto, non al manifest.
Carica e decodifica prima le tre immagini e l'unico sprite.
Se un asset fallisce, mostra la caption e sfondo sicuro, registra
onAssetError una volta e offri la possibilità di saltare.

Il player non contiene logica di gioco o un AudioContext proprio.
Durante il prologo, blocca gli input del gameplay, non aggiornare
nemici, fisica, energia e camera dello schema. Mostra soltanto il prologo.
Su onComplete ({reason, introId, targetLevel}), una sola volta,
aggiorna il flag narrativo se appropriato, smonta il player, avvia
forest-01 tramite il Level Manager reale e restituisci il focus al gioco.
Il target non deve cambiare la selezione o sbloccare mondi assenti.
Se viene aperta l'intro in modalità replay dal menu, ritorna al menu
invece di iniziare automaticamente una nuova partita.
Il flag di prologo non è un checkpoint.

Pausa/Riprendi congela il timer. Avanti salta al prossimo passaggio;
Salta intro / Esc conclude senza ritardo. Invio/freccia destra avanza,
Spazio mette in pausa il prologo se non è focalizzato un pulsante.
Gestisci focus e tastiera del menu e gioco affinché gli eventi non
si propaghino al gameplay. Il tab nascosto sospende il timer.
Distruggi listener, animation frame e riferimenti alla scena quando
il player termina. Non creare intervalli o animation loop concorrenti.

## Audio e transizione al gameplay

Riutilizza menu_theme dal manifest audio già consegnato, senza ripartire
il brano al cambio di vignetta. Abbassa dolcemente il bus musica durante
il prologo se necessario; rispetta mute e volume, non generare nuovi audio.
All'ingresso del livello reale sfuma il tema menu e avvia
forest_music e forest_ambience nel sistema audio già esistente.
Non introdurre suoni o musiche duplicati e non far suonare gli effetti
di gioco prima che lo schema sia attivo.

## Narrazione di Forest-01

Carica assets/worlds/forest/story/forest-01-story.json soltanto per
forest-01. Collega ogni voce al corrispondente evento reale:
levelEnter su entrata fresca, sanctuaryLit su nuova accensione,
levelComplete solo attraversando il portale con tre fiammelle.
Visualizza i messaggi in una zona non occupata dall'HUD, senza bloccare
il gioco, senza coprire Ember/pericoli e senza aprire modali.
Usa il conteggio reale di fiammelle per la scelta del testo. Nessun
messaggio ripetuto a ogni frame o al respawn. Una coda piccola,
annullata sul cambio scena, evita sovrapposizioni se si attivano più
eventi. La frase finale compare nella schermata di completamento reale.
La narrazione non cambia collisioni, attacchi, costi, santuari o portale.

La lore lascia volutamente ignota la causa del Grande Silenzio.
Non aggiungere il boss, nemici, NPC, un quinto livello di luce o nuovi
mondi. Non trasformare i frammenti in valuta. Usa i nomi già stabiliti:
Ember, Foresta dei Sussurri, Il risveglio della foresta, Scintilla,
Brace, Fiamma, Nova. Non introdurre nuovi sistemi narrativi complessi.

## Test da eseguire nel browser reale

1. Nuova partita, prologo completo 25,5 s, transizione al vero forest-01
   una sola volta, energia iniziale corretta.
2. Salta intro in ogni scena, Avanti fino al gameplay, pausa/ripresa,
   tab nascosto, reload, nuova partita e riavvio/respawn/ritorno al menu.
3. Rivedi intro come replay (nessun reset di progresso).
4. Verifica ritagli e pivot della forma I, camera 2D, caption leggibile
   in 960x540, widescreen e viewport ridotto, preferenza riduzione movimento.
5. Volume, mute, audio menu riutilizzato e change scene senza doppia musica.
6. Fiammelle 1→2→3, checkpoint, restart e completamento:
   messaggi unici solo dagli eventi reali.
7. Asset mancanti, errori console, input isolato, nessun animation
   loop orfano dopo uscita. Verifica fluidità effettiva: 60 FPS è un
   obiettivo, non una garanzia prima delle misure.

Concludi riportando file modificati e risultati effettivi. Non dedicare
tempo al boss: sarà affrontato per ultimo, dopo il playtest.
