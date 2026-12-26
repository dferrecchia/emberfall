# EMBERFALL — Nemici del primo mondo: sprite e animazioni

Quattro sprite sheet PNG RGBA trasparenti, 1374 × 1145 px, 30 pose per nemico e 120 pose complessive.
Ogni tavola ha 6 colonne × 5 righe nominali di 229 px. Tutti i nemici sono orientati a sinistra.

| File | Nemico | Tipo |
|---|---|---|
| ombretto.png | Ombretto | Terrestre |
| guscio.png | Guscio | Terrestre |
| pipistrello.png | Pipistrello | Volante |
| spettro.png | Spettro | Fluttuante |

| Indici 0-based | Stato | Descrizione |
|---|---|---|
| 0–5 | idle | Respiro, occhi e cresta/coda/ali in movimento |
| 6–11 | move | Camminata terrestre o ciclo di volo/fluttuazione |
| 12–17 | special | Reazione di allerta; Guscio si ritrae, Pipistrello si inclina, Spettro si protende |
| 18–23 | hurt | Danno, rinculo, espressione e recupero |
| 24–29 | defeat | Dissoluzione coerente in piccola ombra; terminare con fade-out procedurale |

## Integrazione e fluidità

1. Posizionare i file in `assets/worlds/forest/enemies/`.
2. Precaricare le immagini prima di avviare lo schema.
3. Usare un Animation Controller per nemico con tempo trascorso in secondi, FPS configurabili e logica a stati. Aggiornare le animazioni anche a velocità zero.
4. Idle e move sono loop; special, hurt e defeat sono sequenze una tantum. Al termine di special/hurt si ritorna allo stato coerente con movimento e IA. Al termine di defeat si rimuove l'entità visiva, senza riattivare collisioni o ricompense.
5. Il refresh del monitor non deve determinare la velocità di animazione. FPS indicativi: idle 6–8, cammino 9–12, volo 12–15, hurt 14–16, dissoluzione 10–14.
6. Disegnare con scala grafica costante e pivot stabile, senza stretching dei singoli frame. Per fluidità ulteriore usare leggero bob/squash-and-stretch procedurale in modo appropriato, senza alterare il collider.
7. Terrestri: allineare il pivot dei piedi alla piattaforma. Per Guscio mantenere l'ancoraggio durante la ritrazione. Volanti: ancorare il corpo anziché le estremità delle ali o la coda.
8. Quando il nemico guarda a destra, effettuare flip orizzontale rispetto al pivot.
9. Usare coordinate e pivot di `sprites.json`, NON ritagli uniformi di 229 px: alcuni frame sono leggermente disallineati nella griglia nominale.

```js
const sheet = manifest.enemies[enemy.type];
const frame = sheet.frames[frameIndex];
const scale = enemy.renderScale;
ctx.save();
ctx.translate(enemy.worldX - camera.x, enemy.worldY - camera.y);
ctx.scale(enemy.facingLeft ? 1 : -1, 1);
ctx.drawImage(images[sheet.file],
  frame.x, frame.y, frame.w, frame.h,
  -frame.pivot.x * scale, -frame.pivot.y * scale,
  frame.w * scale, frame.h * scale);
ctx.restore();
```

Il comportamento gameplay non va cambiato solo perché una posa esiste:
`special` è un'animazione opzionale di allerta, ritrazione o inclinazione, da collegare
all'IA dove appropriato. Guscio non acquisisce nuova invulnerabilità e Pipistrello non acquisisce
un nuovo attacco obbligatorio per effetto degli asset.

Le hitbox rimangono indipendenti dai contorni degli sprite. Disabilitare subito IA, danno e collider
quando il nemico è sconfitto, riprodurre i sei frame defeat una sola volta, aggiungere particelle
e dissolvenza finale, poi rimuovere l'entità visiva.

## Anteprima

Aprire `preview.html` nella stessa directory delle immagini. Permette di vedere e confrontare
gli stati dei quattro nemici. Funziona offline senza fetch o server.

Le pose sono generate artisticamente. I canali alpha e i ritagli dei 120 profili sono stati verificati,
ma la qualità del ciclo, i piccoli aloni semitrasparenti e i pivot richiedono un playtest nel motore reale.
Verificare che non ci siano balzi, frame duplicati, deformazioni eccessive o ritagli.
