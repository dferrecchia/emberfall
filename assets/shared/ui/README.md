# EMBERFALL — HUD della luce

Skin grafica UI condivisa tra tutti i mondi. Due atlanti PNG RGBA:

* hud-panels.png — 1536 × 1024, 6 cornici/pannelli originali;
* hud-icons.png — 1254 × 1254, 9 icone originali (quattro forme luminose, fiammelle accese/spente, raggio, onda, pausa).

hud.json contiene tutti i rettangoli sorgente individuali, misurati rispetto ai PNG. I margini morbidi possono superare l'area della silhouette; il ritaglio è prudenziale. Non affidarsi alla griglia nominale. hud.css contiene layout responsive e transizioni; hud.js espone la classe/adattatore UI EmberHUD (globale o CommonJS).

## Prova

Estrai tutto lo ZIP e apri preview.html nel browser. Puoi cambiare energia, simulare raccolta e danno, caricare un'onda, provare il raggio, accendere fiammelle e mettere in pausa. La demo usa due fondali già prodotti, dentro preview-assets: non importarli nel progetto perché sono copie solo dimostrative. La fiamma al centro è l'icona della UI, non lo sprite definitivo di Ember. La demo simula i costi GDD a scopo di verifica visiva; non riusa questa logica nel gioco finale.

## Integrazione

Carica hud.css e hud.js nell'engine. Posiziona un container DOM sopra il Canvas del gioco; il suo genitore deve essere un contenitore position:relative con dimensioni reali del viewport.

```js
const hud = EmberHUD.mount(hudContainer, {
  base: "assets/shared/ui/",
  onPause: () => game.togglePause()
});
hud.setState({
  lightLevel: 3, energyInLevel: 45, levelCapacity: 100,
  zeroEnergy: false, litFlames: 2, totalFlames: 5,
  isCharging: true, chargeRatio: 0.6, chargeLimit: 0.8,
  chargeCost: 53, megaReady: false, beamReady: false,
  beamCooldownRatio: 1, beamLabel: "Carica attiva", paused: false
});
// Coordinate CSS relative al viewport, già trasformate dalla camera
hud.setAnchor(400, 180);
hud.notify("Fiammella accesa");
```

Il renderer non conosce i costi né le soglie del gioco. Passagli i valori reali dell'engine, non ricalcolare il combat system nel DOM. Il GDD richiede la barra locale 0–100 per ciascuna forma, a 400 deve essere piena 100/100. Se in futuro cambiano le soglie, basta fornire energyInLevel e levelCapacity corretti.

Il pulsante Pausa chiama onPause, il resto dell'HUD non cattura input. Tutte le icone usano gli atlanti; niente font esterni, installazioni o script remoti. La UI usa transizioni CSS e rispetta prefers-reduced-motion. Le icone fiammella sono individuali fino a sei; oltre passa alla singola icona + contatore.

PROMPT_CURSOR.md contiene le istruzioni complete di integrazione.
