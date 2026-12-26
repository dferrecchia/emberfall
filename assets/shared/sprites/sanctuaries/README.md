# EMBERFALL — Santuario della Luce

Sprite sheet originale PNG RGBA trasparente, 1374 × 1145 px, 30 fotogrammi.
Il design è una lanterna di bronzo antico su basamento di pietra viola e muschio.

| Indici 0-based | Sequenza | FPS indicativi | Ripetizione |
|---|---|---:|---|
| 0–5 | dormant | 4 | Loop discreto, lanterna senza fiamma |
| 6–17 | ignition | 12 | Una sola volta, circa 1 secondo |
| 18–29 | active | 12 | Loop della fiamma accesa |

## Utilizzo nel gioco

Copiare il pacchetto in `assets/shared/sprites/sanctuaries/`. Precaricare `sanctuary.png` e
leggere `sprites.json`, che contiene i rettangoli sorgente individuali, pivot alla base
e un punto approssimativo di emissione della luce (`lightAnchor`).

Non ritagliare semplicemente la griglia nominale da 229 px: alcuni frame occupano
quasi tutta la cella. Usare le coordinate effettive.

```js
const f = manifest.frames[frameIndex];
const s = manifest.recommendedScale; // altezza indicativa: 88 px logici
const drawX = worldX - camera.x - f.pivot.x * s;
const drawY = worldY - camera.y - f.pivot.y * s;
ctx.drawImage(image, f.x, f.y, f.w, f.h, drawX, drawY, f.w*s, f.h*s);
const lightX = drawX + f.lightAnchor.x*s;
const lightY = drawY + f.lightAnchor.y*s;
```

Non muovere o ridimensionare il basamento a ogni frame: la lanterna è fissa.
Lo sprite cambia nella fiamma interna; aggiungere bagliori e scintille proceduralmente.
Il raggio di interazione e le hitbox restano indipendenti dallo sprite.

## Stati e progressione

- DORMANT: non accesa; breve animazione di antichi riflessi, luce locale quasi nulla.
- IGNITION: quando Ember si trova a distanza d'interazione e preme E, bloccare altre attivazioni
  dello stesso santuario, registrare il progresso una sola volta e riprodurre i 12 frame.
  DEFAULT del GDD: nessun consumo di energia. Non bloccare movimento o salto del giocatore.
- ACTIVE: dopo l'accensione, loop continuo della fiamma. Il bagliore locale resta attivo
  indipendentemente dallo stato luminoso di Ember e anche quando la lanterna è fuori camera.
- Un santuario è anche un checkpoint: salvare una posizione sicura su terreno solido,
  NON dentro il basamento o in aria. Ripristinare la posizione secondo il sistema esistente.
- Non contare due volte le attivazioni. Il reset completo dello schema ripristina
  lo stato iniziale; un respawn da checkpoint conserva la progressione coerente con il GDD.
- Se tutte le fiammelle sono accese, sbloccare il portale finale; non terminare
  prematuramente lo schema prima che Ember raggiunga l'uscita.

## Effetto visivo dell'accensione

1. Particelle e scia dorata verso il punto `lightAnchor`.
2. Riprodurre ignition: inizialmente una scintilla minuscola, poi una fiamma piena.
3. Far crescere il bagliore radiale locale con easing morbido.
4. Emettere un'onda luminosa cosmetica: non è un attacco e non elimina i nemici.
5. Aumentare lentamente la luce ambientale dell'intero schema in base al numero di
   santuari attivati, secondo il GDD:

```js
const targetGlobalLight = minLight + (maxLight - minLight) * (litCount / totalCount);
// DEFAULT del GDD: minLight=0.25, maxLight=0.85, transizione circa 1 secondo.
```

L'interfaccia resta leggibile e non è oscurata. Usare una maschera di illuminazione
che mantiene visibili piattaforme, nemici, oggetti e pericoli. L'onda di luce cosmetica
deve essere delicata, evitando stroboscopia o ripetuti flash a pieno schermo.
Lasciare agganci per future piante/fiori che si risvegliano; non crearle ora se
mancano gli asset del tileset.

## Anteprima

Aprire `preview.html` nella stessa directory del PNG. Accendere tre santuari a turno
per vedere la sequenza, le fiamme attive e la progressione della luce globale.
Funziona offline: è una demo visiva, non un livello giocabile.

## Nota di produzione

I 30 contorni principali e la trasparenza sono stati verificati. La struttura della
lanterna presenta lievi variazioni tra fotogrammi e alcuni aloni semitrasparenti:
affinare pivot/timing e verificare la resa nel motore reale. L'altezza indicativa e
i valori di illuminazione sono parametri di bilanciamento, non valori finali.
