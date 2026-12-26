# EMBERFALL — Frammenti di luce animati

Tre sprite sheet originali PNG RGBA trasparenti, 1774 × 887 px, 18 fotogrammi per oggetto: 54 pose totali.

| File | Oggetto | Energia |
|---|---|---:|
| scintilla.png | Scintilla piccola (goccia) | +10 |
| nucleo.png | Nucleo luminoso (sfera) | +25 |
| cristallo.png | Cristallo solare (gemma) | +50 |

| Indici 0-based | Sequenza | Comportamento |
|---|---|---|
| 0–5 | idle | Pulsazione, scintillio e leggero movimento, loop |
| 6–11 | collect | Aumento di luminosità, contrazione, lampo e trasformazione, una volta |
| 12–17 | absorb | Scia d'energia che si riduce, una volta |

Utilizzare il manifest `sprites.json` per rettangoli sorgente, pivot, FPS, scala indicativa, valore energetico
e direzione naturale della scia. Non ritagliare l'intera griglia con dimensioni fisse:
le coordinate individuali sono state ricavate dai 54 profili opachi verificati.

## Integrazione

1. Copiare il pacchetto in `assets/shared/sprites/pickups/` e precaricare i PNG.
2. Utilizzare un collider indipendente per ogni pickup, e mantenere una scala costante durante l'animazione.
   Il manifest suggerisce altezze in gioco di 26, 36 e 48 px, configurabili.
3. Idle: far scorrere i sei frame a circa 8 FPS; aggiungere oscillazioni sinusoidali morbide, bagliore e
   piccole particelle. Sfalsare la fase dei pickup con un offset deterministico per evitare che tutti pulsino in sincrono.
4. Attrazione opzionale: quando Ember si avvicina, attirare dolcemente l'oggetto verso di lui con
   accelerazione limitata. Distanza iniziale suggerita 45 px. Evitare passaggi attraverso muri solidi.
5. Al momento della raccolta, bloccare altre collisioni per il medesimo pickup, applicare una SOLA volta
   il valore energetico tramite il sistema di energia esistente (clamp 0–400),
   riprodurre collect e creare un effetto di assorbimento visivo.
   Non duplicare energia, punteggio o ricompense in update, draw o al termine dell'effetto.
6. Assorbimento: muovere la scia dal punto di raccolta verso la posizione corrente di Ember
   lungo una traiettoria morbida e orientarla verso il vettore di movimento. La scia di scintilla.png
   guarda naturalmente a sinistra; quelle di nucleo.png e cristallo.png guardano a destra.
   Adeguare rotazione/flip di conseguenza, mantenendo scala e pivot.
7. Emettere un leggero suono, piccole particelle e una breve pulsazione del bagliore di Ember.
   Rimuovere l'entità visiva quando l'effetto termina. Non ritardare la logica di energia a causa delle animazioni.
8. Effetti puramente visivi: il quad di disegno e la scia non sono hitbox e non cambiano la fisica di Ember.
9. Gestire la pausa, reset dello schema e cambio livello, annullando effetti pendenti in modo coerente.

```js
const data = manifest.pickups[pickup.type];
const f = data.frames[frameIndex];
const s = data.recommendedScale; // adattabile alla risoluzione e al livello
ctx.drawImage(images[data.file], f.x, f.y, f.w, f.h,
  x - f.pivot.x * s, y - f.pivot.y * s, f.w * s, f.h * s);
```

Le pose sono generate artisticamente. I canali alpha e i ritagli sono stati verificati.
In particolare il nucleo presenta ampi aloni molto semitrasparenti: verificare la resa nell'ambiente
e aggiungere una luce radiale procedurale per una transizione morbida ai bordi, se necessario.
La fluidità e i pivot vanno rifiniti nel gioco, non modificando le regole energetiche.

Aprire `preview.html` nella stessa directory delle immagini per visualizzare i tre oggetti e scegliere
le animazioni. L'anteprima funziona offline.
