# EMBERFALL — Menu principale e schermate di gioco

Skin originale coordinata con l'HUD esistente. Tre nuove immagini:

* emberfall-logo.png, 2172 × 724 RGBA: logo originale isolato.
* menu-forest.png, 1672 × 941 RGB: fondale cinematografico del solo menu, non un fondale di gameplay.
* menu-panels.png, 1536 × 1024 RGBA: sei cornici (normale, hover, pressed, scheda mondo, pannello, indietro). Le forme non seguono perfettamente le celle nominali, quindi menu.json contiene rettangoli individuali che delimitano gli elementi.

menu.css e menu.js implementano la skin e le schermate principale, selezione schema, comandi, opzioni, pausa, spegnimento e completamento. Sono un adattatore UI, non un motore di gioco. Le azioni richiedono callback reali dell'engine. Nessun livello viene sbloccato o inventato dalla UI. Nessun audio è incluso.

menu-scene.js anima l'idle originale di Ember usando i frame e i pivot del manifest esistente, luce e pulviscolo in Canvas 2D. La scala di Ember rimane costante tra le pose. Il fondale è una singola immagine animata con lieve movimento, non una nuova scena di gioco in parallasse. Il renderer si ferma quando la scena è nascosta o quando è attiva la riduzione del movimento. Le texture non vengono ricaricate a ogni frame.

## Anteprima

Estrai tutto e apri preview.html nel browser. Prova il menu, la selezione del primo schema, i comandi e le opzioni, e usa la barra del laboratorio sotto la scena per simulare pausa, spegnimento e completamento. La demo simula callback e non contiene il livello effettivo. Il cursore audio cambia soltanto i valori, non produce suoni. preview-assets/ember-scintilla.png è una copia del personaggio già creato SOLO per la demo; nel progetto riutilizza lo sprite e il manifest shared esistenti, senza duplicarli.

## Integrazione

Carica menu.css, menu.js e menu-scene.js e monta il menu sopra il canvas di gioco, in un contenitore dimensionato.

```js
const menu = EmberMenu.mount(menuContainer, {
  base: "assets/shared/menu/",
  levels: levelManager.getAvailableLevels(), // adattare alle API reali
  settings: settingsManager.getSettings(),
  onPlay: id => game.startLevel(id),
  onResume: () => game.resume(),
  onRestart: id => game.confirmRestart(id),
  onCheckpoint: id => game.restoreCheckpoint(id),
  onMain: () => game.returnToMainMenu(),
  onSettingsChange: s => settingsManager.apply(s)
});
const scene = EmberMenuScene.create(menu.sceneHost, {
  backgroundSrc: "assets/shared/menu/menu-forest.png",
  heroSrc: existingEmberScintillaPath,
  heroManifest: existingEmberManifest,
  heroForm: 1,
  anchor: EmberMenu.manifest.backdrop.heroAnchor
});
menu.attachScene(scene);
// Eventi del motore:
menu.hide();
menu.show("pause", {levelId:"forest-1"});
menu.show("complete", {levelId:"forest-1",worldName:"Foresta dei Sussurri",litFlames:3,totalFlames:3,nextLevelId:null});
```

Il formato levels è una lista di {id, title, worldId, worldName, available, unlocked, completed, thumbnail?}. Passa solo livelli reali del Level Manager; thumbnail opzionale. Aggiorna con setLevels quando cambia il progresso. Valori musica/effetti fra 0 e 1, movimento ridotto booleano. Il controller reale gestisce avvio, pausa, reset, checkpoint, salvataggi e audio. Il modulo non presume i nomi delle API dell'engine: adattare i callback.

Le proporzioni dei pannelli sono adatte a layout orizzontale, su viewport stretti usa il pannello CSS compatto per evitare distorsioni. Verificare nel browser e nel canvas di gioco reale.
