# EMBERFALL — VFX condivisi

Due atlanti PNG RGBA 1254 × 1254, con 18 texture originali: 9 della magia e 9 delle particelle. Il manifest vfx.json contiene i rettangoli sorgente effettivi: non ritagliare alla cieca le celle nominali. Alcune aure morbide arrivano vicino ai confini; sono stati scelti rettangoli prudenziali per ridurre le contaminazioni delle celle adiacenti.

Non sono 18 frame consecutivi: sono texture modulari animate con scale, rotazioni, trasparenze, interpolazioni temporali, blending e particelle. Le animazioni di Ember già approvate restano indipendenti e vanno sincronizzate con gli eventi VFX.

- magic-atlas.png: onda singola e doppia, esplosione, nucleo di carica, segmento raggio, emissione raggio, colonna, alone, frammenti.
- particle-atlas.png: brace, scintilla, scheggia, alone morbido, nastro, scia, fiamma, fumo d'ombra, scintilla menta.
- ember-vfx.js: classe Canvas 2D dimostrativa, senza dipendenze; legge le texture e usa il delta time espresso in secondi. Nessun input, danno, logica di energia o audio.
- vfx.json: configurazione degli atlanti, palette e durata indicativa degli effetti.
- preview.html: laboratorio autonomo, apribile dopo l'estrazione dello ZIP.
- PROMPT_CURSOR.md: istruzioni di integrazione.

## Utilizzo della classe

Carica ember-vfx.js prima dell'uso. Adatta l'import/export all'architettura esistente (supporta global EmberVFX o CommonJS).

```js
const vfx = new EmberVFX({base:"assets/shared/vfx/", maxParticles:220});
await vfx.ready;
// In update:
vfx.update(deltaSeconds);
vfx.setCharge(isCharging ? {x, y, ratio: effectiveChargeRatio, level: lightLevel} : null);
// Quando il gameplay conferma un attacco:
vfx.emit("pulse", {x,y,radius:actualDamageRadius,level:lightLevel,duration:.52});
// Durante il rendering in coordinate mondo:
vfx.drawWorld(ctx);
// Poi in coordinate schermo, prima dell'HUD:
vfx.drawScreen(ctx, viewportWidth, viewportHeight);
```

Eventi supportati: pulse, mega, beam, levelUp, levelDown, enemyDissolve, pickup, sanctuary, land, hurt, extinguish, denied. Il raggio riceve xEnd e height dal gameplay. La mega onda riceve il raggio fino all'angolo più lontano del viewport. Override delle durate ammesso per sincronizzare il renderer. Il parametro reducedMotion riduce particelle e disattiva il lampo a tutto schermo.

La demo ignora costi, progressione di livello, danno e collisioni per consentire di provare gli effetti. Il suo nucleo luminoso è una sagoma temporanea, non sostituisce Ember.
