# EMBERFALL — Integrazione audio (World 01: Foresta dei Sussurri)

## 1. Cartelle, asset e manifest

Ho estratto EMBERFALL_AUDIO.zip direttamente nella cartella `assets/` del progetto EMBERFALL (non nella root e non nella cartella shared). I file interni iniziano già con shared/ e worlds/. I percorsi definitivi sono:
- `assets/shared/audio/` — musica del menu, stinger, effetti di Ember, combattimento, movimento e interfaccia.
- `assets/worlds/forest/audio/` — musica del primo mondo, ambiente e suoni degli oggetti/ostacoli della Foresta dei Sussurri.
- `assets/shared/audio/audio-manifest.json` — catalogo canonico degli asset disponibili e delle relative funzioni.

Prima verifica la presenza effettiva dei file. Se sono rimasti in una cartella temporanea o dentro un livello di cartelle aggiuntivo dopo l'estrazione, spostali TU nei percorsi esatti sopra riportati. Non duplicare asset. I suoni della foresta sono esclusivi del primo mondo; il resto è condiviso. Leggi ID, src, bus, gain, loop e durata dal manifest (i percorsi src sono relativi alla root del progetto, non al manifest); non supporre file mancanti né generare audio sintetico sostitutivo. Mantieni eventuali asset precedenti finché non hai verificato che nessun riferimento utile ne dipenda.

## 2. Sistema audio e browser

Integra nel progetto reale (non creare una demo separata), riutilizzando l'architettura Audio Manager esistente oppure introducendo un solo AudioManager. Non alterare la fisica, gli sprite o le regole del gameplay.
- Usa Web Audio API (AudioContext, AudioBuffer, GainNode, BiquadFilterNode). Carica e decodifica i file dal manifest una volta; crea una sorgente per ogni riproduzione, scollegala quando termina. I WAV (o altri file indicati) vengono serviti dal progetto, niente CDN.
- Rispetta autoplay: sblocca il contesto audio con una vera interazione utente (click/tap o tasto); se il browser blocca, riprova al prossimo gesto. Nessun errore non gestito.
- Separare musica, ambiente ed effetti con gain bus; volume musica ed effetti dalle opzioni esistenti, scala 0–1, persistenza tramite Settings Manager esistente. L'ambiente segue il volume musica. Imposta livelli iniziali prudenti; nessun clipping quando più eventi coincidono. Non sovrascrivere preferenze dell'utente.
- Usa i valori e i punti di loop effettivi del manifest. Musica e ambiente hanno già crossfade di loop incorporati nel WAV. Imposta audioBufferSource.loop=true e i valori loopStart/loopEnd del manifest; non applicare una seconda dissolvenza a ogni giunzione. Usa una breve dissolvenza solo nei cambi di scena. Non ricaricare o riavviare la traccia a ogni santuario, frame o variazione camera.
- Gli effetti suonano una sola volta per evento logico; limiti di polifonia e debounce locali. Nessun loop accidentale. Non usare il render loop per eventi sonori.
- Pausa: sospendi o attenua musica/ambiente in modo coerente; ferma le sorgenti gameplay continue (es. carica), riprendi senza creare copie delle sorgenti. UI della pausa funziona; niente attacchi, raccolte o nuovi suoni di gameplay durante pausa. Al cambio livello/scena annulla sorgenti e timer obsoleti. Se la scheda è nascosta non continuare effetti inutili.
- Se un file non è disponibile o non decodifica, registra un warning una sola volta, lascia il gioco perfettamente giocabile senza quel suono.

## 3. Identità sonora e illuminazione progressiva

Menu: tema musicale delicato, continuità tra Comandi/Opzioni/Selezione livelli; fermalo con dissolvenza quando inizia il gameplay, ripristinalo al ritorno al menu.

Forest-01: avvia musica e ambiente dedicati disponibili. Il numero di fiammelle/santuari unici accesi determina una progressione sonora fluida; usa il dato reale di stato/respawn, non contatori duplicati:
| Fiammelle accese | Colore sonoro | Cutoff low-pass indicativo | Gain musica relativo | Gain ambiente relativo |
|---|---|---:|---:|---:|
| 0/3 | Sospeso e ovattato | 1800 Hz | 0.65 | 0.50 |
| 1/3 | Inizia il risveglio | 3200 Hz | 0.80 | 0.65 |
| 2/3 | Più aperto e vivo | 6000 Hz | 0.90 | 0.80 |
| 3/3 | Luminoso, pieno ma delicato | 12000 Hz | 1.00 | 1.00 |

Applica le transizioni usando worldMix.stages e worldMix.transitionSeconds del manifest (1,8 s), preservando la posizione temporale della traccia. Valori iniziali da regolare all'ascolto, limitando frequenze alla banda del file. La musica così non richiede falsi stem o tracce sovrapposte non sincronizzate. Il suono di ignizione si sente solo alla prima attivazione effettiva della fiammella. L'uscita resta bloccata fino a tutte e tre le accensioni, come prima.

## 4. Eventi di gioco

Collega gli ID audio effettivamente presenti nel manifest ai rispettivi eventi esistenti:
- Passi (alternanza se sono disponibili due varianti, timer basato su locomozione; solo a terra; fermo = silenzio), salto accettato, atterraggio reale, raccolta frammento di luce.
- X: inizio carica (una sola volta, ripetizione del tasto ignorata), intensità di carica via gain moderato, stop immediato in annullamento/pausa/morte/rilascio. Al rilascio, suono dell'onda realmente eseguita (debole, forte o mega secondo le soglie già definite). Non riprodurre attacco se la luce è insufficiente: nessuna nuova regola o costo.
- C: raggio eseguito e direzionale secondo la meccanica attuale. Se il raggio è sostenuto, la sorgente sonora deve terminare quando termina il raggio; non concatenare automaticamente stinger non loop-safe.
- Evoluzione I→II→III→IV, regressione (onda automatica con costo/stato già definito, evitare doppio audio), colpo subito, morte/spegnimento, dissoluzione nemici. Per nemici simultanei limita il numero di SFX per evitare saturazione; non suonare nemici fuori schermo.
- Fiammella/santuario, checkpoint, ponte fragile (avviso/crack, crollo effettivo), spine (telegraph, emergenza), sigillo, portale (sblocco una volta, attraversamento una volta). Solo nel mondo previsto dal manifest. Collega suoni a frame/eventi di collisione e cambio di stato, non al disegno del PNG.
- UI hover/focus (una volta per cambio, mai al frame), conferma, annulla; vittoria solo al completamento reale attraversando il portale, sconfitta solo allo spegnimento realmente definitivo. Evita doppia riproduzione dello stinger su respawn o apertura schermata. Abbassa temporaneamente la musica sotto lo stinger.

## 5. Test obbligatori nel browser

1. Primo avvio, nessun autoplay prima del gesto, sblocco audio, navigazione menu, passaggio al gameplay e ritorno al menu.
2. Ogni suono presente nel manifest, evento corrispondente; carica breve/lunga, onda normale/forte/mega, raggio, energia insufficiente, evoluzione/regressione, morte e checkpoint. Verifica che i suoni non si sovrappongano inutilmente.
3. Tutte le tre fiammelle, progressione audio 0→1→2→3 senza riavviare la musica; respawn e restart recuperano lo stato realmente previsto. Verifica portal lock/unlock e clear una sola volta.
4. Suoni di ponte/spine/sigillo, mute musica, mute SFX, modifica volume in tempo reale, pausa/ripresa, tab nascosta, focus perso e reload.
5. Errori console/rete, riproduzione ripetuta, consumo CPU/memoria nel livello, coerenza con rendering a 60 FPS come obiettivo, non garantire senza misurazione.
6. Riporta file modificati, mapping degli eventi verificati, asset mancanti e risultati effettivi. Non aggiungere il boss: resta posticipato. Non materializzare mondi futuri fittizi.


## 6. Catalogo definitivo e limiti da rispettare

Il pacchetto contiene 32 file WAV PCM a 48 kHz stereo: 3 loop, 2 stinger e 27 effetti. Non rigenerare, sostituire o duplicare i file. Il manifest è l'unica fonte degli ID e dei percorsi effettivi. Il campo `gain` è il guadagno individuale da moltiplicare per i bus e per masterGain; non è il volume globale. `ui` segue il volume effetti. Applica la progressione della foresta solo a forest_music e forest_ambience.

| Evento | ID manifest |
|---|---|
| Menu / completamento / spegnimento | menu_theme / victory / defeat |
| Forest-01 | forest_music / forest_ambience |
| Passo sinistro / destro, salto, atterraggio | step_1 / step_2 / jump / land |
| Raccolta luce, danno, spegnimento | pickup_light / hurt / extinguish |
| X: carica / onda base / onda forte / mega | charge / pulse_small / pulse_charged / pulse_mega |
| C: raggio | beam |
| Evoluzione / regressione / nemico dissolto | level_up / level_down / enemy_dissolve |
| Conferma interfaccia / hover / indietro | ui_confirm / ui_hover / ui_cancel |
| Fiammella accesa / checkpoint | sanctuary_ignite / checkpoint |
| Ponte: crepa / crollo | bridge_crack / bridge_collapse |
| Spine: avviso / emersione | trap_warning / spikes_emerge |
| Sigillo / portale sbloccato / ingresso | sigil_activate / portal_open / portal_enter |

Quando due eventi coincidono, dai priorità al feedback di gameplay (es. sanctuary_ignite se l'accensione attiva anche un checkpoint). Non sparare due volte lo stesso suono. La regressione attiva il feedback corrispondente; se il motore fa anche l'onda automatica, combina i gain senza produrre un doppio picco. Se il portale si sblocca mentre si accende l'ultimo santuario, distanzia la riproduzione di una breve frazione di secondo senza ritardare la logica.

La carica è un one-shot derivato dalla salita dell'onda mega; non configurarla come loop e fermala con una breve dissolvenza se viene annullata. L'onda forte è una variante retimata della mega, non una registrazione distinta. Il raggio è one-shot, non un loop. Tutti gli effetti con edit derivato o overlap-window sono da confermare in ascolto e durante il playtest; i tre gruppi di cue originali avevano code contigue e alcuni effetti movimento/UI sono molto simili. Il pacchetto è tecnicamente verificato (integrità, decodifica, durata, livelli, sorgente), ma non dichiarare l'ascolto verificato fino a un test reale. Se un effetto risulta ambiguo, descrivi il problema e mantieni il gioco funzionante senza inventare registrazioni.

Non aggiungere musiche o asset del boss o di altri mondi. Mantieni intatta la regola di energia e i quattro livelli di luminosità, salva le opzioni e non modificare l'architettura più del necessario.
