# EMBERFALL — Fase 19: ricordi tra gli schemi
Versione 1.0 — 24 dicembre 2026  
Progetto: `D:\work\emberfall`

## Stato e finalità della consegna

La Fase 18 è stata conclusa da Cursor (documento `base/EMBERFALL_FASE_18_PIANO_TECNICO.md` verificato sul progetto; riferisce 96 test in 15 suite superati). Questo pacchetto della Fase 19 introduce la progettazione dei ricordi illustrati, una sequenza pilota con fondale originale definitivo per il primo passaggio, e la specifica del lettore narrativo riusabile. Non contiene nuovi schemi, un motore già modificato o animazioni filmate. Cursor deve integrare e collaudare la sequenza pilot. Le sei scene dello storyboard sono concept; soltanto forest-memory-01 è fornito con un fondale ad alta risoluzione e un manifest runtime. I ricordi degli altri schemi riceveranno i loro fondali definitivi durante le relative fasi di realizzazione, per mantenere la continuità con i nuovi asset di bioma. L'epilogo sarà illustrato alla fase 26, dopo approvazione del Guardiano.

Prerequisiti: leggere `base/EMBERFALL_GAME_DESIGN.md`, `base/EMBERFALL_FASE_18_MASTER_DESIGN_FORESTA.md`, `base/EMBERFALL_FASE_18_PIANO_TECNICO.md`, `assets/shared/story/LORE_EMBERFALL.md` e `PLAYTEST.md`.

## 1. Direzione narrativa

Il Cuore del Mondo cessò di battere nel Grande Silenzio; la luce si disperse. Ember è una scintilla vivente che non ricorda la propria origine, non parla e non ha un destino predetto. Le ombre sono manifestazioni della notte; eventuali visioni di una luce intrappolata nei ricordi sono simboliche e non cambiano la natura di tutti i nemici. La causa del Silenzio rimane ignota. Il Guardiano della Foresta viene suggerito in modo graduale senza mostrarne un design definitivo prima della fase 26.

Ogni schema svela una nuova informazione. Nessuna scena deve ripetere una spiegazione delle meccaniche, né rivelare in anticipo gli eventi dei livelli non giocati. Il mondo e le immagini raccontano più del testo. Tono poetico, malinconico ma pieno di speranza; niente doppiaggio obbligatorio, niente dialoghi lunghi, niente horror realistico. Conservare il prologo esistente e la chiusura esistente di forest-01.

## 2. Storyboard illustrato — lettura da sinistra a destra, dall'alto al basso

Il file `design/forest-storyboard-01-06.png` (1448×1086) visualizza i sei passaggi. I pannelli sono reference artistiche, non texture runtime. Non ritagliarli per simulare sfondi definitivi, non usare il foglio intero nel gioco. L'epilogo ha uno storyboard testuale, non un'illustrazione nel foglio. Tutti i testi qui sono proposta ufficiale di fase 19, adattabili con approvazione.

| Pannello / ID | Collocazione | Titolo | Rivelazione | Durata indicativa |
|---|---|---|---|---:|
| 1 — forest-memory-01 | dopo 1-1, prima 1-2 | Il sussurro delle radici | Una luce sconosciuta chiama Ember verso le radici | 14 s (manifest) |
| 2 — forest-memory-02 | dopo 1-2, prima 1-3 | Memorie di luce | Esistevano molte scintille prima di Ember | 15 s |
| 3 — forest-memory-03 | dopo 1-3, prima 1-4 | L'orizzonte spento | Il Grande Silenzio ha raggiunto altri territori | 14 s |
| 4 — forest-memory-04 | dopo 1-4, prima 1-5 | Il riflesso | La luce perduta può lasciare tracce nelle ombre | 15 s |
| 5 — forest-memory-05 | dopo 1-5, prima 1-6 | Gli antichi custodi | I custodi della luce esistevano; anche loro sono caduti | 16 s |
| 6 — forest-memory-06 | dopo 1-6, prima 1-7 | Un cuore ancora vivo | Il Guardiano conserva ancora una luce | 14 s |
| Epilogo — forest-epilogue | dopo 1-7 | La foresta ricorda | Il Guardiano è liberato; altre terre attendono | 30 s, da validare |

### 01 — Il sussurro delle radici (scene runtime fornite)
- 0–6,5 s: fade morbido dal buio (o dalla transizione di vittoria). Ember in forma Scintilla compare sulla radice muschiosa, con fiamma idle animata dallo sprite esistente. Piccole luci si muovono. Testo: «Sotto il muschio, qualcosa chiamava Ember.»
- 6,5–14 s: lento cambio di focus verso la galleria illuminata. Il punto d'ancora di Ember resta sul terreno dell'immagine, segue pan/zoom, non fluttua. Testo: «Un sussurro antico, fatto di luce, lo guidava tra le radici.»
- Fine: dissolve verso la schermata di vittoria attuale. Quando la mappa sarà pronta, si potrà tornare alla mappa e selezionare forest-02, ma solo se registrato.
- Dati: due beat con un unico fondale in formato 16:9 (1672×941), durata totale 14 s. L'illustrazione non contiene Ember, testo o HUD; sono sovrapposizioni del lettore.
- Animator: riusare i frame idle validi dello spritesheet Scintilla, senza duplicare o congelare il personaggio. La scelta Scintilla nel ricordo è simbolica e non altera l'energia del run appena concluso. Il successivo schema parte realmente da Scintilla 50, come sempre.
- I parametri di anchor (.26,.685), altezza e zoom sono valori iniziali stimati dall'immagine, da collaudare a 960×540 e su finestre ridimensionate. Correggere il pivot, non lo sprite.
- Il lettore attuale ha particelle e zoom/pan, non parallax multi-layer di questa nuova tavola. Non dichiarare sfondo animato per frame o livelli separati; l'animazione interattiva viene dal lettore, dalle particelle e da Ember. Rispettare reduced motion.

### 02 — Memorie di luce (design, non runtime)
- 0–6 s: camera su grande cristallo d'ambra tra radici, particelle luminose simili a ricordi. «Le radici conservavano echi di un tempo lontano.»
- 6–15 s: una luce si stacca e indica una salita verso le chiome. «Prima di lui, migliaia di piccole luci custodivano il mondo.»
- Fermo immagine originale definitivo da produrre dopo il design di forest-02; usare il secondo pannello come reference. Mantieni Ember in overlay con idle, senza nuovi sprite. Eventuali particelle animate sono simboliche, non pickup di gioco.

### 03 — L'orizzonte spento (design, non runtime)
- 0–6 s: albero in primo piano e vasta foresta lontana immersa nel blu. «Dall'alto, Ember vide quanto fosse grande il silenzio.»
- 6–14 s: focus su piccola luce in lontananza, sotto la nebbia. «Oltre le chiome, anche le stelle sembravano essersi spente.» Non rivelare nuovi mondi già visitabili.
- Fondo definitivo dopo forest-03. Ember su ramo visibile, particelle/foglie leggere; movimento lento verso orizzonte.

### 04 — Il riflesso (design, non runtime)
- 0–7 s: nebbia viola e riflesso ambrato sull'acqua, rune in lontananza. «Nel riflesso, Ember intravide una luce dentro l'ombra.»
- 7–15 s: luce e rune suggeriscono la via verso il tempio. «Forse non tutto ciò che si era spento era perduto.»
- Non mostrare un mostro trasformarsi davvero in personaggio né dichiarare tutte le ombre ex esseri viventi; conservare mistero del lore originale. Fondo definitivo dopo forest-04; riflessi e particelle delicati.

### 05 — Gli antichi custodi (design, non runtime)
- 0–7 s: composizione di rovine, radici e affresco simbolico che si illumina gradualmente. «Un tempo, antichi custodi vegliavano sul fuoco del mondo.»
- 7–16 s: focus sull'affresco, piccolo simbolo ancora caldo al centro. «Quando il grande splendore svanì, persino i suoi custodi caddero.»
- Non disegnare la forma definitiva del Guardiano nell'affresco. Asset dopo forest-05: mural simbolico, no testo incorporato. 

### 06 — Un cuore ancora vivo (design, non runtime)
- 0–6 s: enorme albero millenario avvolto da radici e corruzione viola, senza figura o meccanica precisa del boss. «Nel profondo, il silenzio sembrava respirare.»
- 6–14 s: minuscolo bagliore ambra in una cavità. «Nel cuore di quella creatura batteva ancora una scintilla.»
- Fondo definitivo dopo forest-06. L'ultima luce conduce all'arena, non la rende accessibile fino all'effettiva integrazione di forest-07.

### Epilogo — La foresta ricorda (da finalizzare fase 26)
- Beat 1 (circa 8 s): dopo la vittoria, la corruzione si dissipa e si intravede il Guardiano liberato secondo il futuro design approvato. «Il cuore della foresta tornò a battere.»
- Beat 2 (circa 10 s): l'oro attraversa radici, fronde e santuari. «Le luci ritrovarono la strada l'una verso l'altra.»
- Beat 3 (circa 12 s): vista lontana di un sentiero, senza svelare architettura del secondo mondo. «La foresta ricordò finalmente come risplendere. Ma oltre i suoi confini, altre luci attendevano.»
- Il prossimo mondo compare come disponibile solo quando implementato. Niente boss provvisorio o generazione prematura di sprite.

## 3. Regole di presentazione

- Tutte le scene 16:9, senza UI o testo nell'immagine, 2D etereo cartoon coerente con i tre fondali originali del prologo. Riuso degli sprite completi e delle animazioni. Fotogrammi della fiamma continui a ciclo, non semplice trasformazione CSS di uno sprite statico; niente 3D.
- Caption come vero testo HTML con sfumatura scura e leggibile verso il fondo, fuori da Ember. Contenuto leggibile a 960×540 e al ridimensionamento. Dissolvenze morbide (senza lampi di alto contrasto). Nessun titolo ripetuto a ogni beat.
- Ogni ricordo offre Pausa/Riprendi, Avanti, Salta ricordo; uso con tastiera, focus, stato esplicito, non sovrapposto alla UI di combattimento. Il tasto ESC salta soltanto nello stato cinematico, senza trigger del menu di gioco. Rispetta reducedMotion e impostazioni volume/mute esistenti.
- Con reduced motion, ferma i movimenti della camera e riduci particelle; l'utente può leggere, mettere in pausa e saltare. Garantire tempo di lettura.
- La sequenza pilota è muta in sé: non ha traccia inclusa; l'AudioManager del gioco gestisce l'eventuale musica già esistente e impostazioni. Niente nuovi brani generati o riprodotti in questo pacchetto. Non far partire musica doppia; niente suono di combattimento durante il ricordo.
- Se il caricamento immagine fallisce, mantenere una schermata di testo leggibile e pulsante Salta, non bloccare il proseguimento. Non segnare un errore come visione completata; riprova disponibile.

## 4. Integrazione incrementale (Cursor)

### A. Disposizione file
Il pacchetto ZIP ha una sola cartella principale `EMBERFALL_FASE_19/`. Estrarlo in `D:\work\emberfall\imports\`, ottenendo `D:\work\emberfall\imports\EMBERFALL_FASE_19\`. Non sovrascrivere direttamente le directory runtime. Crea le nuove cartelle solo dove mancanti.

| Origine relativa al pack | Destinazione relativa a D:\work\emberfall | Funzione |
|---|---|---|
| `design/forest-storyboard-01-06.png` | `base/forest-storyboard-01-06.png` | Reference progettuale |
| `design/EMBERFALL_FASE_19_STORYBOARD_E_PROMPT.md` | `base/EMBERFALL_FASE_19_STORYBOARD_E_PROMPT.md` | Specifica e prompt |
| `runtime/assets/worlds/forest/story/interludes/forest-memory-01/whisper-beneath-roots.png` | `assets/worlds/forest/story/interludes/forest-memory-01/whisper-beneath-roots.png` | Fondale pilota |
| `runtime/assets/worlds/forest/story/interludes/forest-memory-01/manifest.json` | `assets/worlds/forest/story/interludes/forest-memory-01/manifest.json` | Manifest pilota |

Cursor copia precisamente i file nelle destinazioni (mantieni la sorgente imports come backup). Se un file di destinazione con lo stesso nome esiste già e differisce, fermarsi e confrontare; non sovrascrivere automaticamente un lavoro utente. Non spostare gli asset originali. Non copiare il foglio storyboard nella directory runtime. Non creare manifest finti per i ricordi non forniti. L'asset PNG ha dimensioni 1672×941 e il manifesto contiene due beat e 14 secondi: i riferimenti del campo image devono risolversi dalla root servita.

### B. Riuso del lettore
Esistono già `js/render/Intro.js`, `assets/shared/story/intro-player.js`, `intro.css`, `intro.json`; `Game._playIntro/_finishIntro` gestisce il prologo e l'avvio di forest-01. Il player supporta timeline, focus/zoom, particelle, idle da heroManifest, skip/next/pause e reduced motion. Generalizzare il player/overlay per accettare story diversa e usare etichette configurabili (non «Prologo» fissa quando si mostra un ricordo). Conservare il prologo esistente in tutti i suoi comportamenti, non duplicare player o intro art, non clonare motore.
- Pilot manifest usa campi afterScheme e plannedNextScheme come metadati; plannedNextScheme NON è un targetLevel da caricare. Mai invocare _finishIntro per il ricordo: oggi instrada il risultato verso _start/startScheme del prologo.
- Usare uno stato cinematico non giocante dedicato (es. interlude) e un handler distinto di fine/skip/errore, con clean-up idempotente. Verificare che game loop, physics, nemici, timer di trappole, attacchi, danno, swing audio, HUD, input restino sospesi durante la sequenza. Non cambiare la logica di simulazione in altri stati.
- Disattivare/ripulire gli input prima e dopo, gestire key release durante transizione, non propagare ESC o spazio al gioco. Distruggere player, listener, timer e RAF quando si esce; impedire callback doppie e overlay sovrapposti. Conservare pausa del player e behavior visibilitychange.
- Verificare tutti i frame validi del foglio Scintilla; non disegnare Ember su area sbagliata, non aggiungere personaggio già disegnato nel fondale. Se il manifesto hero o immagine manca, degradare con caption/skip e segnalazione; nessun errore fatale.
- Separare con API data-driven il caricamento delle cue narrative esistenti (LevelStory, forest-01-story.json) dal registro di intermezzi. Generalizzare il binding per ID e percorso senza modificare i testi esistenti, e senza fetch di manifest futuri non esistenti. Solo forest-memory-01 ha asset e manifest reali. I futuri ricordi vengono registrati quando integrati nelle fasi relative.
- Aggiungere i helper necessari per cartella world story in `AssetPaths.js`, rispettando percorsi attuali; l'asset loader non deve pre-caricare tutti i futuri sfondi. Caricare il ricordo quando necessario (eventuale preload limitato del pilot), nessuna richiesta remota.

### C. Sequenza giocabile da collaudare ORA
1. Il giocatore termina realmente forest-01 con 3/3 e attraversa il portale. Non attivare con conteggio parziale, morte, apertura visiva del portale o clic casuale. Conservare completeOnce e il testo di vittoria.
2. Al completamento confermato, salva il completamento nel salvataggio campagna, sblocca il relativo ricordo (non forest-02 giocabile: non esiste); quindi avvia automaticamente forest-memory-01 alla prima vittoria quando disponibile e non visto. Conserva i dati necessari alla schermata di successo.
3. Il ricordo si conclude al termine naturale, ad Avanti sull'ultimo beat o ad esplicito skip. Torna alla normale schermata «Schema completato» con 3/3 e le azioni Rigioca/Menu principale. Non avvia forest-02, non aggiungere Prossimo schema fittizio, non richiamare l'intro. Il giocatore può rivedere il ricordo già sbloccato tramite un'azione esplicita nella schermata di vittoria o un menu dedicato (mappa definitiva in fase 20); non fare partire ogni volta automaticamente un ricordo già visto.
4. Se la cinematica non si carica o il player restituisce errore, mostra la vittoria comunque e offri riprova se opportuno. Non perdere la progressione, non marcare visto automaticamente per errore.
5. Con la futura mappa, al completamento e dopo il ricordo si torna alla mappa e si abilita il prossimo livello solo quando esiste davvero. Per ora il pilot conclude in modo sicuro il primo schema.

### D. Persistenza minima, compatibile con fase 20
Non confondere `emberfall.settings` (impostazioni e prologo) con campagna.
Proporre e implementare un piccolo modello campagna versionato separato (stabile per fase 20, es. `emberfall.campaign`, schemaVersion 1, completedSchemeIds, unlockedMemoryIds/derivati, viewedMemoryIds, eventualmente selectedSchemeId). Serializzazione robusta, duplicati rimossi, ID verificati; conserva completamenti e ricordi noti; nessun accesso a servizi remoti. In caso di storage bloccato/corrotto, gioco usabile in memoria senza crash. Non sovrascrivere a caso versioni future; nessuna cancellazione automatica delle impostazioni o del progresso. Rigioca resetta run, non campagna; reset campagna rimandato a fase 20 con conferma esplicita. Se browser viene chiuso durante cinematic, completato resta salvato e il ricordo non terminato resta riproducibile; skip intenzionale conta come scelta utente, non errore. Verificare coerenza completedSchemes in Game e menu con persistenza minima. La roadmap non diventa registro dei livelli disponibili.

### E. Audio
Il lettore è silenzioso per design; riusare i controlli dell'AudioManager e le tracce già presenti ed autorizzate nel progetto. Valutare riuso enterIntro/leaveIntro oppure transizione condivisa con handler dedicato: evitare doppia musica e mantenere volume, mute e loop. Se nessuna traccia è adatta, lascia silenzio fino a nuova produzione. Nessuna nuova musica o audio richiesto in questa fase.

## 5. Test obbligatori / risultati da consegnare
Usare `node tests/run.js` prima e dopo, aggiungere test mirati:
- manifest pilot valido, path asset esistente, timeline somma 14 s, due beat, referenze non mancanti, etichette differenziate.
- prologo first-time e replay invariati; cue non bloccanti durante forest-01 ancora corrette.
- completion con 3/3 salva una sola volta e innesca un solo ricordo, non con 2/3; avvio successivo della vittoria sempre corretto. Nessuno schema futuro registrato.
- fine naturale, Skip, Avanti, pausa/ripresa, autofocus, uscita da tab, chiusura/ripristino browser e replay memoria; guardie anti doppio callback.
- fallimento manifest, immagine o hero: no blocco, caption e skip disponibili; persistono completamento e settings; no falsi ricordi visti.
- rigioca resetta solo run e non riproduce automaticamente la memoria già vista; rivedi una memoria già sbloccata funziona.
- nell'intermezzo Ember è davvero animato con i frame originali; energia, timer gameplay, nemici e fuoco non evolvono; input non perde tasti dopo uscita; audio senza sovrapposizione indebita.
- a reducedMotion e ridimensionamento controlli leggibili, immagini senza distorsioni, nessun taglio dei testi e degli sprite.
- nel browser usare esclusivamente http://emberfall.local e le regole di PLAYTEST.md. Stessa scheda/origine, niente Page.reload, niente riavvio Laragon/Apache, niente localhost. Portare realmente forest-01 a vittoria e visionare il ricordo. Non dichiarare eseguito un test browser solo da simulazioni o unit test.

Consegna `base/EMBERFALL_FASE_19_REPORT.md` con file copiati, codice e test, esiti browser (natural/skip/replay almeno), limiti, eventuali bug e azioni residue; conferma prologo + primo schema terminabili e nessuno schema non registrato avviabile. Questa fase è conclusa solo quando il pilot funziona nel gioco reale e i test sono superati. Non dichiarare le sei scene storyboard come animazioni runtime complete. 

---

# PROMPT PER CURSOR — FASE 19

Sei il senior game programmer e narrative technical artist di Emberfall nel progetto `D:\work\emberfall`.

Il creatore ha già concluso la fase 18. Leggi `base/EMBERFALL_FASE_18_MASTER_DESIGN_FORESTA.md`, `base/EMBERFALL_FASE_18_PIANO_TECNICO.md`, il GDD, la bibbia narrativa e PLAYTEST.md. Leggi integralmente la presente specifica.

La cartella del nuovo pacchetto è `imports/EMBERFALL_FASE_19/`. Copia i file nelle destinazioni esatte della tabella §4A, organizzandoli tu; conserva l'originale in imports, non sovrascrivere file utente a casaccio. L'illustrazione storyboard è soltanto una reference in base. Il manifest pilot e la sua illustrazione sono asset pronti all'integrazione.

Implementa la sequenza forest-memory-01 usando il lettore cinematografico esistente in maniera riutilizzabile per i ricordi futuri. Segui §4B–E: separa stato interlude e consegna alla schermata di vittoria dal prologo, conserva gli originali, usa lo sprite animato originale Ember Scintilla, due beat/14 s, particelle, caption, zoom/pan, pausa/riprendi/avanti/salta, reducedMotion, gestisci errori e persistenza minima versionata. Avvia il ricordo soltanto dopo la vittoria reale di forest-01, e poi torna alla schermata di vittoria. Rivedi deve funzionare per ricordi già sbloccati. Non richiamare un nuovo schema non implementato, non duplicare asset né cambiare energia, fisica, nemici o scene esistenti.

Non implementare forest-02–forest-07, la mappa del mondo, il boss o le cinematiche finali degli altri livelli nella fase 19. Il foglio storyboard non va ritagliato per creare finti asset finali. Non produrre o sostituire musica o sprite. Mantieni gli asset condivisi nei pack shared e quelli esclusivi della Foresta nel pack forest. Nessun server/host alternativo; rispetto assoluto di PLAYTEST.md.

Esegui tutti i controlli §5, inclusa una vittoria reale e visione del pilot in browser, e salva il report della fase 19. Arrestati con riepilogo, test superati e eventuali limiti; attendi conferma prima della fase 20 (mappa del mondo).

