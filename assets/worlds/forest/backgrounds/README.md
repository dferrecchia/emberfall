# EMBERFALL — Fondali della Foresta dei Sussurri

Quattro panorami originali 2D di 1774 × 887 pixel. Il cielo è un PNG RGB opaco; gli altri tre sono PNG RGBA con trasparenza reale.

| File | Strato | Velocità relativa alla camera |
|---|---|---:|
| sky.png | Cielo, luna, montagne lontane | 0.10 |
| far-trees.png | Silhouette lontane | 0.25 |
| mid-trees.png | Alberi a media distanza | 0.50 |
| foreground.png | Foglie, tralci e radici in primo piano | 1.20 |

## Utilizzo

1. Estrai lo ZIP nella cartella di lavoro di Cursor.
2. Apri preview.html nel browser per la demo indipendente. Non richiede server, installazione o dipendenze.
3. Usa il prompt in PROMPT_CURSOR.md per trasferire PNG e manifest in assets/worlds/forest/backgrounds/ e integrare le risorse nell'engine esistente.

Le immagini sono panorami artistici, non texture garantite seamless al pixel: il manifest suggerisce una ripetizione orizzontale a specchio senza giunzioni geometriche. Valutare visivamente il risultato nel livello reale. Scala uniforme in base all'altezza del viewport, nessuna deformazione. L'illuminazione varia con l'accensione delle fiammelle; non sostituisce le luci dinamiche esistenti.

Nessun fondale è una piattaforma o un collider. Lo strato foreground è soprattutto ai margini verticali dello schermo, ma va attenuato localmente o disegnato dietro Ember quando serve preservare la leggibilità.

La demo non contiene la simulazione di gioco.
