# EMBERFALL — Interattivi e trappole / Foresta dei Sussurri

Quattro sprite sheet PNG RGBA e 64 fotogrammi (16 per tavola), originali e specifici della Foresta dei Sussurri. Tutti i fotogrammi sono stati controllati sulla silhouette alpha: 16 elementi per foglio, nessuna silhouette opaca al bordo di una cella nominale. Usare comunque i rettangoli effettivi e i pivot del manifest.

| Asset | Stato e frame, indice zero-based |
|---|---|
| fragile-bridge.png | intatto 0–3, crepe 4–7, crollo 8–15; finale 15 |
| shadow-spikes.png | ritratto 0–3, preavviso 4–7, salita 8–11, estese 12–15; rientro 11→7 |
| light-sigil.png | inattivo 0–3, attivazione 4–11, attivo 12–15 |
| root-gate.png | chiuso 0–3, apertura 4–11, aperto 12–15 |

## Utilizzo

Estrai tutto e apri preview.html nel browser. Avvia ogni sequenza singolarmente o tutte insieme; attiva i riquadri di debug per osservare le zone di interazione indicative. La demo non è un livello giocabile. Nel gioco usa il manifest interactives.json e l'helper interactive-animator.js, oppure integra i dati nel renderer esistente.

```js
const asset = manifest.assets["fragile-bridge"];
const sampled = EmberInteractiveAnimator.draw(
  ctx, images[asset.file], asset, instance.state,
  instance.elapsedSeconds, instance.x, instance.y, instance.scale ?? asset.worldScale
);
// sampled.index: frame visibile; sampled.done: termine di animazione non loop.
```

Non cambiare la dimensione di destinazione per riempire un rettangolo fisso. Le immagini devono mantenere la scala uniforme e seguire il pivot. Le fasi ambientali e il tempo trascorso appartengono alla macchina a stati dell'engine. Non usare il renderer per infliggere danni, modificare energia, aprire porte o far collassare collider. Aggiornare le state machine col tempo di simulazione, anche quando fuori camera se previsto.

## Gioco

* Ponte fragile: atterraggio dall'alto → avviso con crepe → crollo → varco. Disattiva la superficie centrale solo quando compare il primo gap (frame 9). Posiziona le estremità su terreno esistente e predispone un percorso recuperabile. Ripristino secondo policy livello/checkpoint, mai mentre Ember è a contatto.
* Spine d'ombra: riposo, preavviso, estensione, attive, rientro. Nessun danno prima della comparsa visiva. Danno tramite hit/invulnerabilità esistenti, proposto 15 unità modificabile. La hitbox è indicativa e va calibrata.
* Sigillo: il raggio colpisce il disco tramite il motore; nessun costo aggiuntivo, nessuna nuova fiammella. L'evento invia l'ID del varco da aprire; attivazione persistente.
* Varco: visualizza apertura in otto frame, abilita passaggio solo quando visibilmente libero (frame 11). Verifica altezza del varco rispetto a Ember. Non richiudere addosso al personaggio. Usare sigilli soprattutto per percorsi opzionali; evitare softlock per mancanza di energia.

Riutilizzare le piattaforme mobili e la vegetazione interattiva già prodotte, senza duplicare i PNG. I collider, le durate e le scale del manifest sono proposte da verificare nel gioco.
