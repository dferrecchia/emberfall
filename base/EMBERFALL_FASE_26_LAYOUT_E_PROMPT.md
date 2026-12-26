# EMBERFALL — Fase 26: 1-7, La Radura Perduta

## 1. Estrazione manuale (autore)

Estrarre lo ZIP direttamente in `D:\work\emberfall`, non in una sottocartella dello stesso nome dello ZIP. Le cartelle base, assets, js e tools devono essere unite a quelle esistenti. Il pacchetto contiene otto file nuovi, non sostituisce quelli precedenti. Verificare che `D:\work\emberfall\assets\worlds\forest\levels\forest-07.json` esista. Poi aprire il progetto in Cursor e incollare il prompt breve in fondo.

## 2. Scopo e direzione artistica

**Mondo 1 — Foresta dei Sussurri, schema 1-7 di 10.** Difficoltà 3/5 come da mappa V2 attuale. La vecchia fase 18 prevedeva sette schemi: è un documento storico, superato dalla decisione dell'autore di fare 4 mondi × 10 schemi. Il boss della foresta sarà 1-10, NON 1-7. Non sviluppare ora 1-8, 1-9, 1-10 o altri mondi.

Dopo lo schema tattico 1-6, un momento di scoperta e meraviglia. La radura non è un nuovo bioma: stessa atmosfera, palette, fondali parallax, cristalli, radici, piante e mostri del pack forest. Il ritmo è più calmo e verticale, arricchito da diramazioni per raccogliere luce. Tutto resta 2D di lato; non cambiare gli sprite o le animazioni di Ember. Le fiammelle rischiarano la foresta come negli schemi precedenti; usare le quattro lightvine esistenti legate ai santuari, non introdurre un sistema di illuminazione parallelo. Le due nuove immagini sono il **concept artistico** e il **fondale illustrato del ricordo**, non nuovi sprite o texture di gameplay.

| Dato | Valore |
|---|---:|
| World / viewport (px logici) | 6300 × 960 / 960 × 540 |
| Partenza | Scintilla, 50 luce |
| Fiammelle obbligatorie | 4 (2 a terra, 2 in quota) |
| Piattaforme | 5 solidi + 25 one-way statiche |
| Nemici | 11 (7 terrestri + 4 volanti) |
| Raccolta | 54 pickup standard, valore nominale totale 1060 |
| Depositi luminosi facoltativi | 4 × 75 = 300 luce, inclusi nei 54 pickup |
| Vegetazione animata | 44 elementi del pack forest, 4 lightvine |
| Finale | portale fisico 22.1, Ricordo 07, nessun boss |

### Cinque sezioni di gioco

| Tratta | Obiettivo | Esplorazione |
|---|---|---|
| x 0–1190 — La soglia della radura | S1 a x900, terra y700 | Nicchia dei germogli: a01→a02→a03 (quota y520). 50+25 luce. Ritorno sui medesimi gradini. |
| x 1190–2520 — Il giardino sospeso | S2 x1970/y510 | Da sinistra g02→b01→b02→b03→b04; da destra g02→b06→b05→b04. Entrambe indipendenti. Da b04, deviazione extra b07→b08→b09 (y325): Ramo delle memorie, 50+25. |
| x 2520–3920 — I rami dei ricordi | S3 x3290/y500 | Da sinistra g03→c01→c02→c03→c04; da destra g03→c06→c05→c04. Da c04, c07→c08 (y380): Terrazza silenziosa, 50+25. |
| x 3920–5380 — La radura che ricorda | S4 x5020, terra y700 | A terra oppure anello g04→d01→d02→d03→d04→d05→g04. Corona della radura a d03/y520 (50+25). |
| x 5380–6300 — La via dell'albero antico | Portale x6140/y700 | Ultimo tratto tranquillo, nessun nemico; possibile ritornare indietro se mancano fiammelle. |

I cinque solidi hanno quattro varchi di soli 90 px, più tolleranti rispetto a 1-6. Nessun ponte, trappola, sigillo, gate, mover, boss, nuovo tasto o potere. Il passaggio b04→b03 si può fare **camminando giù dal bordo**; il gradino sopra può intercettare un salto alto, quindi il percorso è pensato per un piccolo step-off verso sinistra. Il validatore ha trovato un percorso con input standard a 60Hz per tutti i 64 collegamenti orientati. Il layout è stato corretto prima di questa consegna, accorciando b06 (x2280–2375), per consentire anche il salto di ritorno g03→g02. Non allargare automaticamente collisioni o alterare la fisica.

### I quattro depositi luminosi

Sono deviazioni facoltative verso normali pickup già supportati dal motore, **non** nuove valute, obiettivi o oggetti da salvare. I loro nomi sono reference progettuale; lasciare che siano le scie di pickup, i rami e i germogli a suggerire la scoperta. Nessuna UI aggiuntiva, nessuna porta, teletrasporto, interazione o attacco obbligatorio per raccoglierli. Raccolta/danno/drop/respawn e limite 400 come sempre, non assegnare energia oltre il massimo; non rigenerare premi già raccolti tramite una nuova meccanica. `layout.exploration` è metadata per test/design, non influisce su vittoria o salvataggio. Santuari 2 e 3 sono obbligatori, i depositi sopra di essi NO.

## 3. File del pacchetto (tutti nuovi)

- `base/EMBERFALL_FASE_26_LAYOUT_E_PROMPT.md`
- `base/forest-07-mockup.png` — concept 2172 × 724; solo reference artistica, non texture runtime e non geometria.
- `assets/worlds/forest/levels/forest-07.json` — layout canonico, coordinate piedi/base a terra, centro per volanti/pickup, top-left per piattaforme.
- `assets/worlds/forest/story/forest-07-story.json` — arrivo, 4 cue, uscita.
- `assets/worlds/forest/story/interludes/forest-memory-07/manifest.json`
- `assets/worlds/forest/story/interludes/forest-memory-07/remembering-glade.png` — sfondo originale 1672 × 941, niente Ember incorporato; sovrapponi sprite reale.
- `js/levels/forest07.js` — compilatore comune, difficulty 3, exploration solo reference, next null.
- `tools/validate-forest-07.mjs` — validatore offline e installato.

## 4. Integrazione (Cursor)

Leggere `base/EMBERFALL_FASE_25_REPORT.md` e `PLAYTEST.md`. Il report conferma 1-6 vinto, 23 suite/175 test OK e 78 controlli installati del validatore. Non riscrivere il motore né alterare la progressione precedente.

1. In `js/worlds/forest/world.js` aggiungere `forest-07` a schemes: l'elenco deve essere 01..07. In `js/worlds/catalog.js` importare `forest07` da `../levels/forest07.js?v=f26` e registrarlo. In `js/levels/forest06.js` cambiare **solo** next da null a `{ worldId: 'forest', schemeId: 'forest-07' }`, lasciando difficulty 3 e combatStaging. Conservare tutti i precedenti next, metadati tempio, pozze e puzzle. forest07.next = null; nessun Prossimo schema fittizio.
2. Registrare `forest-memory-07` in `js/systems/InterludeRegistry.js` con `worldId:'forest', afterScheme:'forest-07', plannedNextScheme:'forest-08', manifest:worldInterludeManifestPath('forest','forest-memory-07')`. Il plannedNextScheme è solo metadato. Verificare che LevelStory carichi il nuovo story JSON e che il ricordo abbia autoplay solo dopo la prima vera vittoria, skip, replay da mappa. Ricordo 07 **La radura che ricorda**, 8+9 s, due inquadrature morbide: «La foresta non aveva dimenticato tutte le sue luci.» / «Le piccole scintille gli mostrarono la via verso l’albero più antico.» Ember idle sovrapposto a x.26 y.685, motes, zoom dolce, sottotitoli chiari, audio originale, nessuna voce. Rispettare reducedMotion.
3. Riutilizzare compileForestLevel.js e le pipeline già esistenti. Santuari 2 e 3 su piattaforme one-way larghe, spawn/respawn ancorati a piedi: non aggiungere collisione invisibile alle radici, non spostare checkpoint sul vuoto, non ruotare o stirare l'atlante. S2 b04 x1970/y510, checkpoint piedi x1920/y510; S3 c04 x3290/y500, checkpoint x3245/y500. S1 g01 x900/y700 con checkpoint x840; S4 g04 x5020/y700 con checkpoint x4960. Piante decorate in quota con pivot base, lightvine locale e animazioni originali. Se un'istanza sospesa è graficamente slegata dal ramo, correggere soltanto pivot/posizione della decorazione nel JSON o scegliere variante root dello stesso pack, conservando collisione reale e annotando. Non utilizzare il mockup come asset runtime né copiare la sagoma dei tile dell'immagine. Preservare i quattro stati luminosi di Ember, idle, corsa, salto, caduta, carica X, C, mega, retrocessione, dissolvenze, maschere sprite e VFX già funzionanti.
4. Mappa V2 invariata in coordinate, dimensioni, 10 nodi, 4 mondi. Dopo 01..06 realmente completati 1-7 diventa avviabile e il percorso concluso animato; con sole 01..05 è locked; dopo vera vittoria 1-7, 7/10, memory07 rivedibile, 1-8..1-10 planned/non avviabili. Preservare fasi 22.1 (ingresso portale), 22.2 (mappa viva), 23 (pozze solo 04), 24 (temple decor e puzzle solo 05), 25 (combatStaging 06), tutta la campagna e salvataggi. Aggiornare cache bust dei moduli modificati lungo catena index/main/Game/catalog/world/forest06/registry senza alterare logica.
5. Non modificare CONFIG, fisica, input, collisioni, costi, energia, AI, animatori, hitbox, Game combat, drop, AssetManager, renderer, parallax, mappa V2, UI, audio o salvataggi salvo cambiamento strettamente necessario, motivato e verificato; l'intero livello è già compatibile con i dati e i meccanismi originali. Nessun renderer aggiuntivo, nessuna nuova chiave save, nessun timer per sprite. Niente nuovi asset per altri mondi. L'energia parte da 50, tutti i meccanismi di X/C, downgrade, danno e respawn sono immutati; cache non sono una condizione di completamento.

## 5. Verifiche e regressioni

Eseguire `node tools/validate-forest-07.mjs` (nel progetto installato) e `node tests/run.js`. Prima dell'installazione: 76 check offline passati usando il vero motore da D:, 64 percorsi orientati realmente eseguiti con `Ember.update` a 60Hz (63 salti e 1 step-off), margine nominale minimo 58 px; include collider compilati, respawn fisici in quota, rotte indipendenti, cache saltate, 12s di pattuglie, porta, mappa, racconto. Non simula il danno durante il salto e non è un playtest browser. Dopo installazione si aggiungono 2 check sul modulo/registrazione (78 totali previsti, non dichiarare passati senza eseguirli).

Aggiungere suite `tests/forest07.test.js` e registrarla in tests/run.js, con verifica delle quattro tasche standard, dei percorsi reversibili, di checkpoint in quota, del portale 4/4 indipendente dai depositi, unlock 07, next 06→07, 08 planned, ricordo07 e HTTP. Aggiornare soltanto assert obsoleti del catalogo reale 01..06→01..07, forest06.next→07, file/recall 07 presente e 08 assente. Controllare in particolare forest02..06.test.js, interlude.test.js, map.test.js, menu.test.js, progression.test.js, worlds.test.js e validatore installato 06 (next 06 non è più null, mentre le sue fixture/staging devono restare coerenti). **HTTP:** tutte le prove che prima attendevano 07 404 devono verificare 07 200 e 08 404 sulla stessa origine, senza perdere la prova HTTP. Non fare replace globale dei numeri nel codice/test: le fixture per prerequisiti mancanti, registri parziali, progressi fittizi, locked, falso completamento, replay e memoria mantengono il significato. Non cancellare alcuno dei 175 test di fase 25; continuare a rieseguire validatori precedenti applicabili, aggiornando solo aspettative obsolete riferite al catalogo effettivo.

### Playtest effettivo obbligatorio

Attenersi a PLAYTEST.md: sempre `http://emberfall.local` su medesima scheda e origine; mai localhost, mai Page.reload, niente riavvio Laragon/Apache, niente reset della campagna dell'utente o teletrasporto alla fine. In ogni controllo verificare URL. Se server non risponde, fermarsi e riportare esattamente il punto. Non falsificare l'esito.

- Mappa prima di giocare con 06 realmente vinto; 07 disponibile, 08 non. Per casi artificiali usare fixture non persistenti, senza scrivere sul salvataggio vero. Verificare 06 next 07 e ricordo06. Se 06 non risultasse completato, non sbloccare artificialmente campagna.
- Entrare 07 dalla mappa; HUD Scintilla, energia 50 e 0/4. Valutare fluidità dell'idle, corsa, saltare/cadere, carica/attacco, leggibilità dei rami, cielo/parallax, collisioni e camera verticale nella stessa foresta. Controllare vegetazione sopra le radici, anche al livello massimo di luce.
- S1: prova salita a01→a03 e ritorno. Raccogli cache01 e controlla che i 2 pickup scompaiano secondo logica di raccolta normale, niente bonus addizionale, cap 400. Accendi S1. Verifica anche replay senza raccogliere il deposito.
- S2: raggiungerlo da sinistra, attivazione, respawn in quota dopo caduta/morte e stabilità sui collider; percorri la via di destra in entrambe le direzioni (b06→b05→b04). Prova anche b04→b03 scendendo dal bordo verso sinistra, evitando salto alto sul ramo b07. Deviazione b07→b08→b09 e ritorno; raccogli cache02 e verifica camera vicino a y325, senza softlock. In run distinta o con fixture non persistente verifica la salita sinistra/destra senza attacchi, col timing reale.
- S3: prova da sinistra e da destra, attivazione/respawn in quota; esplora c07/c08 e ritorno, cache03. L'ombra volante vicino alla via sinistra deve essere aggirabile, la destra resta libera. Verifica che il player possa tornare a un santuario mancato anche dopo aver percorso il livello in avanti.
- S4: attraversa la quarta zona a terra e dai rami superiori d01..d05, verifica cache04, attiva S4 e prova respawn. Quattro varchi bidirezionali, ripetere almeno un ritorno reale g03→g02 (b06 è stato accorciato per questo). Nessun cache deve bloccarsi o essere obbligatoria.
- Energia 0 rifiuta X/C; non serve spendere luce per attivare santuari o passare i rami. Con la fixture non persistente verifica zero energia e movimenti in quota (le raccolte possono restituirla), nessun nuovo attacco/potere/invulnerabilità. Una run completa senza X/C, non necessariamente mantenendo energia zero, deve essere possibile senza raccogliere per forza alcuno degli 8 pickup delle cache. Il danno da collisione/scintilla spenta e la retrocessione automatica sono normali; provare salti/timing reali, non togliere danni o dare energia infinita. Se un passaggio fosse inevitabilmente letale, correggere solo geometria/volo locale nel JSON nel rispetto delle rotte e ripetere validatore, documentando il cambio.
- Portale chiuso a <4; con 4/4 attraversamento reale, posa assorbimento 22.1, nessun doppio evento, validazione anche se non tutte le cache raccolte. Ricordo07 17s, skip e replay, mappa 7/10 e 08 non avviabile; replay 07 riparte 50 e 0/4.
- Riduzione movimento/lampi, nessun errore console o 404 imprevisto, nessun polling per sprite. Verificare replay 04/05/06 (pozze/archi/sigilli solo nei livelli già previsti, stage combattimento 06), mappa animata, salvataggi invariati. In caso di difficoltà riportare limiti reali, non dichiarare completato senza effettuare le prove necessarie.

## 6. Consegna a utente

Creare `base/EMBERFALL_FASE_26_REPORT.md`: file aggiunti/modificati, test effettivamente eseguiti e loro esiti, screenshot e prove dei due santuari in quota e dei due percorsi per ciascuno, 4 depositi e prova senza depositi, ritorni, 4 checkpoint, portale, ricordo07, mappa ed eventuali limiti o aggiustamenti. Aggiornare README e LORE correnti solo dopo verifiche. Fermarsi dopo fase 26; non procedere con 27 (1-8 La Selva Spezzata).

## Prompt breve da incollare in Cursor

Leggi integralmente base/EMBERFALL_FASE_26_LAYOUT_E_PROMPT.md. Ho estratto manualmente lo ZIP nella root D:\work\emberfall. Integra esclusivamente fase 26, forest-07 — La Radura Perduta, usando JSON e file forniti. Stessa foresta, asset e animazioni fluidissime, percorso esplorativo con quattro depositi luminosi facoltativi, quattro fiammelle (due in quota, ciascuna con due salite reversibili), 11 nemici, 44 piante, nuovo ricordo 07. Registra 07 e memoria07, collega 06→07, lascia 08 non registrato e nessun boss. Non modificare meccaniche, fisica, costi, mappa V2, progressi salvati o livelli precedenti. Esegui validatore, tutte le suite aggiornando solo assert obsoleti del catalogo effettivo, e playtest reale secondo PLAYTEST.md esclusivamente su http://emberfall.local. Verifica realmente salita da entrambi i lati, ritorni, checkpoint in quota, quattro depositi facoltativi, completamento senza attacchi e senza raccolta cache obbligatoria, portale fisico, ricordo e mappa; scrivi base/EMBERFALL_FASE_26_REPORT.md con esiti e limiti. Non procedere con fase 27.
