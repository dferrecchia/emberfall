# EMBERFALL — Ember: animazioni complete, versione 2

Quattro sprite sheet PNG RGBA trasparenti, 1024 × 1536 pixel, 24 pose per forma,
96 pose complessive. Stile 2D etereo-cartoon, lato destro.

| Livello | File | Colore |
|---|---|---|
| 1 — Scintilla | ember-scintilla.png | rosso/arancio |
| 2 — Brace | ember-brace.png | ambra |
| 3 — Fiamma | ember-fiamma.png | oro/avorio |
| 4 — Nova | ember-nova.png | ciano/bianco |

## Sequenze (identiche in tutte le tavole)

| Riga | Indici 0-based | Animazione |
|---|---|---|
| 1 | 0–3 | Riposo: cresta della fiamma in movimento, lieve oscillazione, battito dell'occhio |
| 2 | 4–7 | Corsa con quattro stride |
| 3 | 8–11 | Salto: compressione, salita, fase aerea, caduta |
| 4 | 12–15 | Carica: espressione progressivamente concentrata, occhio socchiuso |
| 5 | 16–19 | Raggio: preparazione, tensione, posa protesa, recupero |
| 6 | 20–23 | Rilascio onda, recupero onda, danno, quasi spegnimento |

## Integrazione con Cursor

Sostituire le tavole precedenti con questo pacchetto in `assets/shared/sprites/ember/`.
Il manifest usa un nuovo schema, versione 2: ogni frame ha un **rettangolo sorgente individuale**.
Non ritagliare semplicemente celle quadrate da 256 px: in alcune pose la cresta
o la coda supera il confine nominale della cella. I rettangoli sono stati ricavati
dai 96 profili opachi verificati e includono un margine trasparente.

```js
const file = manifest.lightForms[lightLevel];
const frame = manifest.sheets[file].frames[frameIndex];
const scale = 0.30; // esempio da adattare alla dimensione di Ember in gioco

ctx.save();
ctx.translate(playerFootX, playerFootY);
ctx.scale(facingRight ? 1 : -1, 1);
ctx.drawImage(
  images[file], frame.x, frame.y, frame.w, frame.h,
  -frame.pivot.x * scale, -frame.pivot.y * scale,
  frame.w * scale, frame.h * scale
);
ctx.restore();
```

Non forzare tutti i frame a una stessa larghezza/altezza di destinazione:
usare una scala costante. Il pivot è un'approssimazione automatica della posizione
dei piedi, affinabile con il playtest. Il collider rimane indipendente dallo sprite.

## Comportamento delle animazioni

- **Idle:** aggiornare i fotogrammi anche quando la velocità orizzontale è zero.
  La cresta deve oscillare e non deve diventare un'immagine statica. 5–7 FPS.
  Per un battito naturale, usare occasionalmente il frame 2, alternandolo a 0, 1 e 3.
- **Run:** ripetere 4–7 a circa 10–12 FPS.
- **Jump:** selezionare la posa in funzione della fase fisica, non in un loop indipendente.
- **Charge:** associare la percentuale di carica a uno dei quattro frame 12–15.
  L'espressione cambia con la concentrazione e resta nell'ultima posa se la carica è al massimo.
  È possibile sovrapporre piccole oscillazioni o particelle procedurali; consentire il movimento
  e il salto mentre si carica come da GDD.
- **Beam:** riprodurre 16–19 una sola volta. I frame centrali hanno una posa più aggressiva e
  protesa verso il bersaglio, con sguardo concentrato. Il fascio va generato da Canvas/Combat,
  non fa parte dello sprite e ha durata/hitbox indipendenti dall'animazione.
- **Pulse:** 20 e 21 una volta, disegnando l'onda radiale con effetti procedurali.
- **Hurt:** frame 22 per un breve intervallo, poi stato precedente.
- **Extinguish:** frame 23 più una dissolvenza di alpha/luminosità; la morte non è un ciclo.
- **Cambi di forma:** selezionare la tavola corrispondente al livello corrente, mantenendo
  lo stato di animazione e un collider costante. L'aura, le scintille e l'onda automatica
  di retrocessione sono effetti procedurali.

## Anteprima

Aprire `preview.html` nella stessa directory dei quattro PNG. Consente di
visualizzare le quattro forme contemporaneamente e selezionare le sequenze.
Non richiede server, installazione o Internet.

## Nota di produzione

Le tavole sono concept-sprite generati: i ritagli sono stati verificati sui canali
alpha, ma la fluidità, l'allineamento dei piedi, i piccoli aloni e la coerenza tra
le quattro forme vanno ancora verificati nel motore di gioco. Le pose di danno e
quasi spegnimento sono singole pose, mentre gli altri stati hanno più fotogrammi.
Evitare di interpretare i piccoli aloni semitrasparenti come elementi collidibili.
