# EMBERFALL — Bibbia narrativa, v1

## Premessa

Quando il mondo si spense, una scintilla sopravvisse.

Il Cuore del Mondo era una fiamma primordiale che non apparteneva a nessuno.
La luce passava da radice a radice, da fiammella a fiammella, facendo vivere
la foresta. Un giorno il Cuore cessò di battere: il Grande Silenzio.
La luce si frantumò in piccoli frammenti e le fiammelle si spensero.

Le ombre presero forma nei luoghi rimasti senza luce. Non sono un popolo da
sterminare: sono manifestazioni della notte che ha occupato il mondo.
Gli attacchi luminosi le disperdono. La causa del Silenzio non è ancora nota.

Una scintilla vivente rimase. Si chiama Ember. Non ricorda da dove provenga,
non parla e non ha un destino predetto. È piccola, curiosa, fragile e ostinata;
impara col giocatore. La sua forza non consiste nel conservare tutta la luce,
ma nel decidere quando donarla, spenderla e affidarla al mondo.

## La luce come meccanica e racconto

- I frammenti sono luce dispersa, non monete o valuta. Ricostituiscono la
  riserva di Ember secondo i valori e le soglie del GDD già stabiliti.
- Scintilla, Brace, Fiamma e Nova sono quattro stati della stessa creatura,
  non quattro personaggi. Le fiammelle riaccese ricordano al luogo come
  custodire luce: rendono l'ambiente più vivo, senza introdurre nuove regole.
- L'onda caricata e il raggio restano esattamente le abilità esistenti.
  Spendere energia è una scelta; non rendere un attacco obbligatorio per
  terminare lo schema principale.
- Energia zero significa che Ember non può attaccare; non equivale da sola
  alla morte. Le fiammelle funzionano come checkpoint secondo il sistema reale.
- Ogni nuovo schema inizia in forma Scintilla (livello I), come nel GDD.

## Primo capitolo — Foresta dei Sussurri

Il prologo termina nella foresta addormentata, da cui inizia forest-01:
Il risveglio della foresta. Ember ritrova tre fiammelle, una dopo l'altra.
Ogni luce restituisce colore, vegetazione percepibile e maggiore apertura
sonora, usando i sistemi visivi e audio esistenti. La terza rende praticabile
il portale già previsto. Il capitolo si conclude attraversandolo realmente.

I brevi messaggi sono suggerimenti emotivi, non spiegazioni di meccaniche.
Non fermano il gameplay, non chiedono conferme e non aggiungono obiettivi.
Non associare un messaggio al semplice disegno della fiammella: reagire
all'evento di prima accensione confermato dal motore.

## Mistero per i futuri capitoli

Il Cuore non è stato dichiarato distrutto; la causa del Grande Silenzio
rimane aperta. Evitare per ora di nominare un antagonista, introdurre
personaggi parlanti, definire il boss o inventare ambienti già esplorabili.
La rivelazione graduale andrà decisa quando saranno progettati i mondi
successivi. Questo preserva l'identità di Ember e lascia spazio alla crescita.

## Tono e direzione

Fiaba visiva, malinconica ma piena di speranza. Poche parole, nessuna
narrazione verbale obbligatoria. Testi leggibili, animazione delicata,
personaggi e mondo in uno stile 2D etereo-cartoon coerente con gli asset del
progetto. Niente scene violente, 3D o grafica fotorealistica.

Il prologo è composto da tre fondali originali e quattro passaggi narrativi:
il Cuore, il Silenzio, il risveglio di Ember, la promessa. Il giocatore deve
poterlo saltare, mettere in pausa e avviare subito il primo schema.

## Revisione fase 20 V2 — struttura narrativa aggiornata

Questa sezione aggiorna la roadmap narrativa. Non sostituisce il lore sopra:
il Grande Silenzio resta di causa ignota, Ember non è predestinato, le ombre
restano manifestazioni della notte. I documenti di fase 18, 19 e 20 V1 restano
storico. Fonte aggiornata: `base/EMBERFALL_FASE_20_V2_4_MONDI_MAPPA_E_PROMPT.md`.

La campagna prevede quattro mondi da dieci schemi. Il Mondo 1, Foresta dei
Sussurri, usa un solo pack visivo per tutti e dieci gli schemi. Tra gli schemi
ci sono nove intermezzi; dopo il decimo, un epilogo di mondo. Runtime:
`forest-memory-01`, `forest-memory-02`, `forest-memory-03`, `forest-memory-04`, `forest-memory-05`, `forest-memory-06`, `forest-memory-07`, `forest-memory-08` e `forest-memory-09`. L’epilogo non ha manifest né fondali di gioco in questa fase.

| ID | Passaggio | Titolo | Riferimento |
|---|---|---|---|
| forest-memory-01 | 1-1 → 1-2 | Il sussurro delle radici | Runtime, 14 s, invariato |
| forest-memory-02 | 1-2 → 1-3 | Memorie di luce | Runtime, 15 s |
| forest-memory-03 | 1-3 → 1-4 | L'orizzonte spento | Runtime, 16 s |
| forest-memory-04 | 1-4 → 1-5 | Il riflesso | Runtime, 16 s |
| forest-memory-05 | 1-5 → 1-6 | Gli antichi custodi | Runtime, 17 s |
| forest-memory-06 | 1-6 → 1-7 | La traccia dimenticata | Runtime, 16 s |
| forest-memory-07 | 1-7 → 1-8 | La radura che ricorda | Runtime, 17 s |
| forest-memory-08 | 1-8 → 1-9 | Il battito lontano | Runtime, 17 s |
| forest-memory-09 | 1-9 → 1-10 | Un cuore ancora vivo | Runtime, 18 s |
| forest-epilogue | dopo 1-10 | La foresta ricorda | Runtime, 22 s |

Il foglio `base/forest-storyboard-06-08.png` è solo reference: tre concept,
non uno spritesheet e non un’immagine runtime. Il pannello 6 del foglio
`base/forest-storyboard-01-06.png` diventa riferimento del ricordo 09.
`memoryAfter` nel manifesto mappa è una relazione di progetto; il registro
runtime contiene `forest-memory-01`, `forest-memory-02`, `forest-memory-03`, `forest-memory-04`, `forest-memory-05`, `forest-memory-06`, `forest-memory-07`, `forest-memory-08`, `forest-memory-09` e `forest-epilogue`.
