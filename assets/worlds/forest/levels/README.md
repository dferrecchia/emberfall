# EMBERFALL — Forest-01: Il risveglio della foresta

Prima mappa completa proposta per il vertical slice. Nessun boss, nessun altro mondo implementato. Coordinate logiche 4.320 × 720, viewport di riferimento 960 × 540: 4,5 larghezze di schermo, cinque sezioni tematiche.

## Contenuto

Lo ZIP LEVEL_DESIGN contiene soltanto i dati e i documenti destinati a Cursor. Lo ZIP ANTEPRIMA contiene gli stessi dati e documenti più la mappa HTML e le copie delle risorse grafiche per visualizzarla autonomamente.

- forest-01.json: layout data-driven, posizioni, riferimenti asset, piattaforme, nemici, frammenti, fiammelle, checkpoint, portale, decorazioni, percorso e staging.
- preview.html: mappa grafica interattiva (vedi sprite originali), overview cliccabile, pianta tecnica, selezione sezioni, overlay pattuglie, ramo opzionale, progressione luminosa e stati del ponte/varco. Non è una partita.
- preview-assets/: copie degli sprite dei pacchetti già prodotti, SOLO per l'anteprima offline; non importarle nel motore.
- VERIFICA_GEOMETRICA.md: risultati del controllo matematico nominale delle distanze e dei riferimenti.
- validate-level.cjs: test dei dati e del percorso; eseguibile con node validate-level.cjs.
- PROMPT_CURSOR.md: istruzioni di integrazione.

## Struttura

| Sezione | Coordinate | Cosa insegna |
|---|---:|---|
| Il risveglio | 0–840 | Corsa, raccolta, salto semplice, onda base, prima fiammella |
| Il sentiero biforcato | 840–1940 | Raggio sui nemici allineati, deviazione superiore, sigillo opzionale |
| Il ponte delle radici | 1940–2810 | Secondo checkpoint, ponte fragile recuperabile, spine telegrafate e primo volante |
| Il coro delle ombre | 2810–3500 | Riserva di luce, gestione di gruppo e mega onda facoltativa |
| La radura del risveglio | 3500–4320 | Ultimo salto, piattaforma mobile facoltativa, terza fiammella, portale |

17 piattaforme (una mobile), 7 interattivi in più rispetto alle piattaforme, 35 pickup, 9 nemici, 3 fiammelle/checkpoint, 26 decorazioni e 1 portale. Sono proposte iniziali di bilanciamento, non valori finali già collaudati.

## Economia luminosa

Energia iniziale 50. 27 pickup non opzionali valgono complessivamente 475 unità; 8 pickup delle deviazioni valgono 180. Non è un ammontare simultaneamente detenibile: resta il cap 400, spendi luce negli attacchi, ricevi danni durante il gioco e alcuni frammenti sugli archi di salto possono essere mancati. Aggiungere i premi dei nemici soltanto se già previsti dal combat system. I 3 frammenti di riserva davanti al gruppo finale valgono 100 unità; anche chi arriva senza luce può ricaricarsi e tentare la mega onda da 80, senza obbligo di usarla.

## Fisica e sicurezza

Riferimenti GDD: velocità 230 px/s, gravità 1150 px/s², impulso -460 px/s, caduta max 650 px/s. Apice teorico 92 px, portata orizzontale teorica a pari quota 184 px. I principali gap sono 90 px e i rami salgono per lo più a gradini di 50–55 px. Il ponte ha un percorso di recupero sottostante a y625; dal suo piano l'ascesa al suolo y560 è 65 px. Il ramo del sigillo e il varco sono opzionali, la piattaforma mobile è facoltativa. Il bypass delle spine è anch'esso facoltativo. Le fiammelle sono raggiungibili senza un attacco specifico.

Le verifiche statiche non sono una simulazione di collisioni o un test giocabile: la fisica effettiva di Cursor può avere accelerazione, hitbox, ostacoli, camera, salto variabile o collider diversi. Verificare appoggi, salti, atterraggio, arco dei frammenti, varco, ponte, spine, pausa, checkpoint e portale nel vero engine prima di considerare il livello pronto.

## Coordinate e rendering

Coordinate mondo X verso destra, Y verso il basso. Le piattaforme indicano il rettangolo fisico (top-left, larghezza calpestabile); i nemici terrestri, spawn, santuari, interattivi e portale sono ancorati ai piedi/base; volanti e pickup al centro. Adattare ai pivot e alle coordinate dell'engine, senza usare il rettangolo grafico al posto del collider.

Per terreno lungo usare i quattro moduli del tileset con avanzamento e scala uniforme; generare una sola superficie fisica per tratta. Per piattaforme singole: scala = width/collision.w; posizionare lo sprite in modo che il collider del manifest coincida col top-left dei dati. Le giunzioni grafiche sono da rifinire nel motore reale. Il livello contiene un virtualSupport del ponte a scopo di progettazione: non duplicarlo come superficie statica.
