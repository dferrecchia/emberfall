# EMBERFALL — Vegetazione animata della Foresta dei Sussurri

Quattro sprite sheet PNG RGBA e otto specie vegetali, con sequenze di sei fotogrammi.
Ogni pianta ha un'origine stabile: la base per le piante radicate, il punto di
attacco superiore per i rampicanti sospesi.

## Tavole e sequenze

| Tavola | Specie | Righe (1-based) |
|---|---|---|
| flowers-fungi.png | Fiore magico | dormiente 1, risveglio 2, attivo 3 |
| flowers-fungi.png | Funghi bioluminescenti | dormiente 4, risveglio 5, attivo 6 |
| ferns-vines.png | Felce | dormiente 1, attivo 2 |
| ferns-vines.png | Rampicante sospeso | dormiente 3, attivo 4 |
| interactive-plants.png | Fungo elastico | riposo 1, compressione 2, rilascio 3 |
| interactive-plants.png | Pianta fotosensibile | dormiente 4, apertura 5, attivo 6 |
| thorns-lightvine.png | Rovo d'ombra | riposo 1, reazione 2 |
| thorns-lightvine.png | Viticcio luminoso | dormiente 3, crescita 4, attivo 5 |

Utilizzare il manifest vegetazione.json per le coordinate vere dei ritagli,
i pivot, FPS, scala indicativa e le superfici interattive. Alcuni fotogrammi
oltrepassano il bordo nominale della cella, pertanto non ritagliare alla cieca
con una griglia fissa. Tutte le animazioni hanno sei frame.

## Rendering

Copiare il pacchetto in assets/sprites/vegetation/. Precaricare le immagini
e associare ogni istanza a una specie, posizione, scala e stato.

```js
const a = manifest.plants[plant.type];
const f = manifest.atlases[a.atlas].frames[frameIndex];
const s = plant.scale ?? a.recommendedScale;
ctx.drawImage(images[a.atlas], f.x, f.y, f.w, f.h,
  plant.x - camera.x - f.pivot.x*s,
  plant.y - camera.y - f.pivot.y*s,
  f.w*s, f.h*s);
```

Non cambiare la dimensione di destinazione per riempire un rettangolo fisso:
una scala costante permette a foglie, cap e viticci di crescere e contrarsi
naturalmente. Il pivot è un ancoraggio stimato, da verificare in gioco.

## Vegetazione decorativa

Fiore, funghi, felce, rampicante e viticcio sono decorativi e non producono
collisioni. Aggiornare le animazioni anche quando Ember è lontano; si può
omettere il disegno fuori camera ma derivare il frame dal tempo di gioco.
Sfalsare la fase di animazione per non sincronizzare artificialmente tutte
le piante. Aggiungere leggere oscillazioni procedurali e bagliore morbido
soltanto dove necessario.

Fiore e funghi: usare dormiente → risveglio → attivo. Felce e rampicante
non hanno una sequenza intermedia: effettuare una transizione luminosa
morbida o crossfade tra due loop. Viticcio luminoso: dormiente → crescita →
attivo, in risposta alle fiammelle o a regole di zona configurabili.
La luce di Ember e quella dei santuari devono risultare coerenti con il
renderer di illuminazione già implementato.

## Vegetazione interattiva (parametri proposti, configurabili)

- Fungo elastico: superficie one-way sulla cima del cappello, evento solo
  dall'alto durante una collisione di atterraggio. Avvia compressione e poi
  un unico impulso di salto, seguito dal rilascio. Evitare rimbalzi multipli
  nella stessa sequenza. Non cambiare la gravità o il salto normale di Ember.
- Pianta fotosensibile: dormiente e apertura senza collider calpestabile;
  attivare la superficie one-way solo quando la foglia è aperta. Collegarla
  a luce sufficiente, vicinanza o a un santuario, con soglia configurabile.
  Se la foglia può richiudersi, evitare che scompaia sotto Ember senza
  preavviso: conservare la superficie durante l'appoggio e applicare una
  breve grazia. Non renderla un ostacolo obbligatorio se nessun percorso
  di recupero è disponibile. Le coordinate del manifest sono stime.
- Rovo d'ombra: collider hazard distinto dal collider solido. Al contatto
  usa il sistema di danno energetico e invulnerabilità già esistente,
  una volta per intervallo; animazione di reazione e ritorno al loop.
  Non infliggere danno ogni frame. Il valore di danno è configurabile.

Non introdurre arrampicata obbligatoria sul viticcio: è un elemento visivo
di crescita, salvo futura decisione di gameplay. Non cambiare gli attacchi,
la progressione, l'energia o le regole dei nemici e dei santuari.

## Anteprima e verifica

Aprire preview.html nella stessa directory dei PNG. Selezionare risveglio,
compressione, rilascio e reazione per vedere le sequenze. È un'anteprima
degli asset, non un livello giocabile. I ritagli sono stati verificati sui
profili alpha; la fluidità definitiva, gli ancoraggi, le eventuali irregolarità
degli aloni e le superfici di collisione richiedono un playtest nel motore.
