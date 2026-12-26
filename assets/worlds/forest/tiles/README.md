# EMBERFALL — Foresta dei Sussurri / terreno e piattaforme

Due atlanti PNG RGBA trasparenti, 1448 × 1086 px, 12 elementi per tavola.
24 elementi ambientali originali, in stile cartoon-etereo.

## Contenuto

- `terrain.png`: quattro moduli di terreno componibile (bordo sinistro, due centrali, bordo destro),
  tre isole di terra, scarpata, rocce, blocco e gradino.
- `platforms.png`: quattro radici/rami, quattro piattaforme rocciose,
  due ponti, una piattaforma mobile in legno, una piattaforma a foglia.
- `tileset.json`: rettangoli sorgente, anchor, collider indicativi, scala consigliata,
  identificatori e metadati dei moduli.
- `preview.html`: anteprima di una composizione ambientale e catalogo con overlay dei collider.
- `PROMPT_CURSOR.md`: prompt di integrazione.

## Coordinate e rendering

Usare i rettangoli effettivi del manifest e non suddividere rigidamente la griglia nominale:
alcune piattaforme larghe si estendono oltre la cella nominale.
In `tileset.json`, `anchor` è il punto di ancoraggio locale all'interno del rettangolo
sorgente, alla base X sinistra della silhouette e all'altezza prevista del piano calpestabile.
Posizionare questo punto sull'origine della piattaforma nel mondo.

```js
const a = tileset.assets[assetId];
const f = a.source;
const s = instance.scale ?? a.worldScale;
ctx.drawImage(images[a.atlas], f.x, f.y, f.w, f.h,
  instance.x - camera.x - a.anchor.x * s,
  instance.y - camera.y - a.anchor.y * s,
  f.w * s, f.h * s);
```

Il collider è espresso in pixel sorgente **relativi all'anchor**, non al ritaglio PNG:

```js
const local = a.collision;
const collider = {
  type: local.type,
  x: instance.x + local.x * s,
  y: instance.y + local.y * s,
  width: local.w * s,
  height: local.h * s
};
```

I collider sono stime progettuali visive, da affinare in gioco. Gli elementi decorativi
non sono collisionabili: per i ponti si cammina sul piano di legno, non sulle corde;
per i rami si cammina sulla superficie superiore, non lungo le radici penzolanti.

## Terreno componibile

I quattro moduli `ground_left_cap`, `ground_middle_a`, `ground_middle_b` e
`ground_right_cap` si posizionano al medesimo Y di piano. Usare il valore
`join.advanceSource * scale` per avanzare orizzontalmente; il manifest propone
una sovrapposizione di un pixel sorgente tra due sprite.

Costruire una singola superficie fisica continua per una tratta di terreno: non
creare microfessure o collisioni interne alle giunzioni. Alternare i moduli
centrali per ridurre la ripetitività visiva. I bordi sono geometricamente
componibili, ma non sono un tileset matematicamente seamless: controllare e
rifinire le giunzioni visive, senza deformare arbitrariamente la grafica.

## Piattaforme

- Usare collider solidi per terreno e blocchi.
- Le isole, radici, ponti e rocce sospese hanno una superficie one-way proposta:
  l'atterraggio avviene dall'alto; dal basso si attraversano se coerente con la
  fisica del gioco. Se la fisica esistente usa piattaforme solide, preservare
  il comportamento finché non viene deciso il cambio.
- Piattaforme mobili (`mobile_wood`, `leaf_platform`): animare posizione e fisica
  indipendentemente dallo sprite, con velocità continua/easing e aggiornamento
  coordinato della posizione del giocatore appoggiato sulla piattaforma.
- Evitare salti tra piattaforme irraggiungibili. Verificare sempre velocità,
  gravità, salto e spazio tra ostacoli.
- Applicare la maschera di illuminazione del gioco al terreno e alle decorazioni
  come al resto del mondo. La luce globale dei santuari deve rendere l'ambiente
  progressivamente più luminoso, senza alterare collisioni o posizioni.

Tutti gli elementi sono statici come texture; gli elementi animati (piante, funghi,
trampolini, ostacoli organici) saranno forniti in un pacchetto successivo.
I contorni principali e la trasparenza delle due tavole sono stati verificati.
Le collisioni e la resa delle giunzioni richiedono un playtest nel motore reale.
