# EMBERFALL — Checkpoint e portale di fine schema

Due nuovi atlanti originali PNG RGBA e 40 frame:

| Asset | Frame | Utilizzo |
|---|---:|---|
| forest-portal.png | 24 | Esclusivo della Foresta dei Sussurri |
| checkpoint-aura.png | 16 | Condiviso tra tutti i mondi |

Il portale (1024 × 1536) ha quattro frame di riposo chiuso, otto di apertura, quattro aperto in loop e otto di attraversamento. L'aura del checkpoint (1254 × 1254) ha otto frame di attivazione, quattro di riposo e quattro di ricomparsa. Non include una nuova lanterna: usa i 30 frame di sanctuary.png già presenti nel progetto.

I manifest portal.json e checkpoint.json contengono rettangoli sorgente misurati, pivot, tempi e indicazioni di integrazione. Sono compatibili con le funzioni sample/draw di interactive-animator.js del pacchetto precedente. Mantieni scala uniforme e pivot: non deformare i frame singolarmente. Le regioni significative delle silhouette sono state verificate rispetto alle celle; le aure tenui possono essere ritagliate prudenzialmente per evitare contaminazione. Per l'aura usa blending delicato, ad esempio lighter con alpha moderato.

## Prova

Estrai tutto e apri preview.html nel browser. Accendi progressivamente le tre lanterne, verifica il checkpoint più recente, prova la ricomparsa e attraversa il portale solo quando è aperto. L'anteprima usa una copia demo di sanctuary.png del pacchetto precedente; non importarla nel gioco. L'HTML simula la progressione esclusivamente per verificare la presentazione: non riusare i suoi input o la sua logica come motore.

## Integrazione

* forest-portal.png e portal.json: assets/worlds/forest/portals/.
* checkpoint-aura.png e checkpoint.json: assets/shared/vfx/checkpoint/.
* Preserva la lanterna originale e il suo manifest; mantieni la sua animazione dormant → ignition → active.
* Riproduci l'aura dell'ultimo checkpoint attivo; al respawn, riproduci l'effetto sul punto sicuro effettivo, non necessariamente sulla lanterna.
* Il portale si sblocca soltanto quando il Level Manager conferma tutte le fiammelle obbligatorie accese; non è il varco di radici e non reagisce al raggio.
* Dopo apertura completa il trigger non solido abilita l'ingresso. Il personaggio deve raggiungere il portale; nessun completamento remoto. Transizione e schermata completamento una sola volta.

Nessun nuovo costo energetico e nessuna nuova barra di salute; a un nuovo livello e al respawn valgono le regole del GDD già stabilite. La configurazione predefinita del GDD è energia 50 all'inizio e al respawn; l'engine resta l'autorità. La geometria del trigger e la scala sono indicazioni da calibrare nel gioco.

Consulta PROMPT_CURSOR.md per salvataggio, ripristino, stato del livello e test.
