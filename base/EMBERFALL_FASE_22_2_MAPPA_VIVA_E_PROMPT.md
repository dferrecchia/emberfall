# EMBERFALL — Fase 22.2: La mappa viva

## Obiettivo

Rendere la schermata **Seleziona schema** una mappa illustrata viva e gratificante, nello stesso stile etereo/cartoon già usato in Foresta dei Sussurri. Intervento esclusivamente grafico e di presentazione; non iniziare né creare forest-04/fase 23. Non sostituire la mappa V2, le posizioni dei dieci nodi, il fondale, l'atlante dei medaglioni, la progressione o il salvataggio. La fase 22.1 (portale) è un intervento distinto: non interferire.

## Installazione manuale (già effettuata se stai leggendo questo file nel progetto)

Estrai tutto lo ZIP direttamente in `D:\work\emberfall`. I quattro percorsi relativi sono già organizzati: `base/`, `css/`, `js/render/`, `tools/`. Non estrarre in una sottocartella chiamata come lo ZIP. Non sovrascrive i file originali. Non chiedere a Cursor di decomprimere lo ZIP. Cursor deve **integrare** i nuovi moduli nel codice esistente.

## Risultato visivo

- Il percorso illuminato diventa un sottile nastro dorato morbido con alone ambra, centro avorio, curve smussate, piccole scintille e comete che scorrono dal nodo precedente al successivo. Il movimento è continuo, non lampeggiante. Il sentiero si accende gradualmente in circa 1,15 s solo quando un collegamento passa da non illuminato a illuminato, se è già stata vista la mappa nella sessione. Una mappa caricata da salvataggio mostra subito tutto il progresso acquisito. I percorsi verso contenuti non disponibili restano freddi, tratteggiati e spenti.
- Foresta: animare le cascate e leggere increspature, piccoli funghi e lanterna che respirano, scintille localizzate nelle zone raggiunte, poche foglie che ondeggiano lungo i margini delle chiome. Gli ancoraggi sono normalizzati rispetto al disegno forest-map-v2.png. Non riposizionare o ridisegnare il fondale.
- Medaglioni: alone caldo e luce orbitante per quelli completati, alone verde-acqua per disponibili, nessun alone caldo per locked/planned. Selezione a filigrana ricurva con elementi vegetali, piccole scintille su uno schema raggiunto; selezione argento/lilla più sobria sugli schemi non disponibili. Conservare il numero, il medaglione, il boss e l'Ember animato già funzionante (idle), senza spostare Ember su uno schema non raggiunto. Non far partire uno schema per il solo fatto che viene evidenziato.
- Pannello inferiore: cornice del vero atlante `menu-panels.png` a nove sezioni, gemme e foglie, sfondo viola/notte, testo avorio leggibile e titolo in carattere serif come i ricordi. Pulsanti originali illustrati Gioca/Rigioca/Indietro/Rivedi ricordo, stessi testi e callback. In alto, titolo mondo e conteggio reale già presenti, con dieci piccoli semi di luce che rappresentano individualmente lo stato degli schemi. Niente testo baked-in, placeholder di altri mondi o duplicazione di informazioni.

## File forniti

| File | Funzione |
|---|---|
| `js/render/WorldMapLife.js` | Canvas FX, percorsi campionati e luminosità, animazioni della foresta, aura e selezione. |
| `js/render/WorldMapSkin.js` | Decorazione DOM, atlas slice, semi del progresso, stati visivi e aria-pressed. |
| `css/world-map-life.css` | Overlay CSS da caricare dopo il CSS mappa originale. |
| `tools/validate-world-map-life.mjs` | 57 verifiche sui dati mappa reali, stati, geometria, Canvas simulato, reduced motion e DOM simulato. |

## Prompt operativo per Cursor

Lavora sul progetto già esistente `D:\work\emberfall`. Leggi prima questo documento e individua eventuali modifiche già fatte da Cursor. Confronta il codice attuale con le indicazioni qui sotto. Non sostituire integralmente `WorldMap.js`, `WorldMapModel.js`, `Game.js` o `world-map.css`: modifica chirurgicamente i punti d'integrazione.

### 1. Moduli e lifecycle

In `js/render/WorldMap.js` importa:

```js
import { WorldMapLife } from './WorldMapLife.js?v=maplife1';
import { mountMapSkin, syncMapSkin } from './WorldMapSkin.js?v=maplife1';
```

Nel costruttore di `WorldMapOverlay` crea una sola istanza `this.life = new WorldMapLife();`. Mantienila durante hide/show della stessa mappa: serve a ricordare quali collegamenti erano illuminati alla precedente apertura. Non conservare oggetti o dati del salvataggio a parte: l'istanza contiene solo lo stato visivo.

Dopo l'assegnazione completa di `this.ui` in `mount()`, chiama `mountMapSkin(this.el, this.ui)`. Conserva i listener originali e i testi dei pulsanti. Alla fine di `_syncPanel()`, dopo i testi e lo stato dei pulsanti, chiama `syncMapSkin(this.el, this.ui, this.progress, node)`; `node` è già la variabile locale selezionata. Non aggiungere pulsanti finti. Il conteggio viene dal modello esistente. Mantieni i `hidden`, `disabled`, `aria-disabled` e le condizioni del ricordo.

In `show()` e `setProgress()`, subito dopo l'assegnazione di `this.progress`, chiama `this.life.sync(this.progress, this.clock)`. Se il progress non è ricreato dal modello, garantisci che sync riceva un nuovo oggetto quando varia lo stato. Non chiamare sync usando un progresso sintetico. Al cambio mondo, la classe ripulisce le transizioni. Alla riapertura dello stesso mondo può mostrare l'accensione del nuovo collegamento. Se reducedMotion è attivo nessuna accensione temporizzata, il nuovo percorso appare subito. Preservare `hide()`, `_schedule()`, `_frame()`, `_handleVisibility()`, `setReducedMotion()`: una singola requestAnimationFrame già esistente, niente nuovo loop/timer. In `destroy()` nessun effetto residuo o DOM duplicato. Se `show()` può essere richiamato mentre già visibile, assicurati di non accumulare listener o RAF.

### 2. Canvas e ordine dei layer

Nel `_draw()` esistente, mantenere fondale e `_drawLighting(ctx)`; dopo `_drawLighting(ctx)` aggiungere `this.life.drawEnvironment(ctx, this._fit, this.clock, this.reducedMotion)`.

Sostituire il contenuto del vecchio `_drawRoutes(ctx)` (non aggiungere un secondo passaggio sopra il vecchio) con:

```js
this.life.drawRoutes(ctx, this._fit, this.clock, this.reducedMotion);
```

Mantenere `_drawParticles(ctx)` con un budget ragionevole, ad esempio ridurre `PARTICLE_CAP` da 36 a 20 se il risultato visivo è troppo fitto. Le foglie appena introdotte sono già nel modulo: evita duplicazione evidente. Nel ciclo dei medaglioni in `_draw()`, prima di `this._drawMedal(ctx, node, pos)` chiama:

```js
this.life.drawNodeAura(ctx, node, pos, this._fit, this.clock, this.reducedMotion,
  this.manifest.presentation?.nodeVisualSize || 64);
```

In `_drawMedal` preserva frame/pivot dell'atlante e indicazione boss. Rimuovi soltanto il vecchio blocco dell'alone che inizia con `if (!this.reducedMotion && (node.status === 'available' || node.id === this.selectedId))`: è stato sostituito dall'aura nuova e dal nuovo selettore. Non alterare `node.medal`, `node.status` o i livelli registrati.

Sostituire il corpo di `_drawSelection(ctx)` con:

```js
const node = this._selectedNode();
if (!node || !this._fit || !this._view) return;
const pos = imageToScreen(node.x, node.y, this._fit);
this.life.drawSelection(ctx, node, pos, this._fit, this.clock, this.reducedMotion,
  this.manifest.presentation?.nodeVisualSize || 64);
```

Ordine finale: fondale, illuminazione originale, ambiente animato, percorsi, particelle ambientali, aura/medaglioni, selettore, Ember idle. Conservare il `ctx.setTransform(dpr,...)` e i save/restore. Non alterare la posizione originale degli asset; le coordinate delle animazioni sono calcolate usando lo stesso `_fit` di nodi e route. Il fondale resta immobile e leggibile, non usare zoom/parallax che disallineino il canvas dal DOM.

### 3. CSS e responsive

In `index.html` aggiungi **dopo** il link originale di `css/world-map.css`:

```html
<link rel="stylesheet" href="css/world-map-life.css?v=maplife1" />
```

Aggiorna i cache-busting di tutti i file effettivamente modificati (in particolare import `WorldMap.js` in Game.js e il caricamento JS della catena) senza sostituire path o interrompere la fase portale. Non duplicare il link. Il nuovo stile è circoscritto a `#world-map.wm-living-map` e riusa l'atlante già trasparente `assets/shared/menu/menu-panels.png`. Controllare davvero in browser i 9 slice/cornici e regolare gli inset o i crop se necessario; niente cornici distorte o tagliate. Non usare font remoti.

Test a 960×540 logici e viewport reali 1280×720, 960×540, 720×405 e 480×270. Il pannello non deve coprire i medaglioni bassi o i loro hit target. Per viewport stretta, se il pannello effettivamente si sovrappone al hit target, misura `.wm-panel.getBoundingClientRect()` dopo `_syncPanel()` e usa `containFit(cssW, availableHeight, imgW, imgH)` con `availableHeight` fino al bordo superiore del pannello meno piccolo margine; tutti i layer devono usare esattamente lo stesso `_fit`. Adegua `hitPx`, `_drawMedal` e `_drawEmber` alla larghezza/altezza del fit (invece del viewport) se usi fit ridotto. Mantieni target almeno 44 px e label sopra/basso come già fatto; per schermi estremamente piccoli verifica che la tastiera continui a raggiungere tutti i nodi. Se occorre usa una presentazione compatta/fallback esistente, senza nascondere azioni. Verifica che il titolo superiore non copra nodi alti; non usare transform CSS sul canvas da solo. Misura il layout solo all'apertura/resize/selezione, mai a ogni frame. Rivedi il comportamento `wm-panel-body` su schermi realmente stretti.

### 4. Controlli funzionali obbligatori

- Esegui `node tools/validate-world-map-life.mjs` dalla root; deve risultare 57 checks passed. Esegui anche `node tests/run.js`; preserva tutti i test esistenti, aggiungi test d'integrazione se necessario. Non cambiare aspettative di progressione per far passare il nuovo stile.
- Verifica browser **http://emberfall.local** secondo `PLAYTEST.md`; non azzerare il salvataggio reale, non riavviare il server. Esegui fixture non persistenti per 0/10, 1/10, 2/10, 3/10, ed eventualmente 10/10 simulato (mai registrare o sbloccare gli schemi realmente futuri). Prova anche `Gioca`, `Seleziona schema`, `Indietro`, `Rigioca` e `Rivedi ricordo`. Fai screenshot a più dimensioni per verificare la leggibilità e il disegno; prova almeno 5–10 s di animazioni reali, non un solo frame.
- Passa la selezione con click, frecce, Tab e focus; verifica che Gioca/Rigioca rispettino lo stato; un livello planned/locked rimane ispezionabile ma non avviabile. Non ritoccare `WorldMapModel.js`, catalogo, manifest, save version o progressione, a meno di un bug d'integrazione dimostrato e segnalato. Verifica che il path illuminato sia corretto, che le scintille non escano dai sentieri e che un aggiornamento dello stato accenda solo il nuovo tratto. L'Ember idle originale resta fluido e corretto. Controlla che la selezione su blocked non appaia come sbloccata.
- Controlla che gli effetti siano fluidi senza nuovi timer, che riduzione movimento da impostazioni e da sistema blocchi foglie/cascate/scintille/animazioni e lasci il percorso statico, e che a pagina nascosta o mappa chiusa non rimanga RAF. Nessun errore console né richieste 404. Test di ingresso nel gioco e ritorno alla mappa.
- Conserva l'ultimo lavoro sul portale. Se `base/EMBERFALL_FASE_22_1_PORTALE_REPORT.md` non è presente, segnala la fase separata come da verificare; non inventare esiti. Non avviare fase 23.

### 5. Consegna

Scrivi `base/EMBERFALL_FASE_22_2_MAPPA_REPORT.md` con file modificati, esito validatore e suite, screenshot/risultati reali a più dimensioni, reduced motion, eventuali limiti o correzioni di ancoraggio, osservazioni sulle prestazioni, progressione rimasta invariata. Segna la fase completata solo dopo verifica reale del risultato. Attendi conferma prima della fase 23.

## Validazione del pacchetto preparato

Il modulo è stato verificato in ambiente Node contro il manifest V2 e il modello originali del progetto: 57 controlli passati, incluse tutte le nove geometrie dei sentieri su cinque risoluzioni, progressione reale di 3 schemi registrati e fixture, transizione di accensione, reset, riduzione movimento, comandi Canvas e montaggio DOM simulati, crop dell'atlante. Non è ancora un test visivo del gioco integrato. La resa grafica finale, le dimensioni, gli ancoraggi manuali e la fluidità nel browser vanno confermati da Cursor.
