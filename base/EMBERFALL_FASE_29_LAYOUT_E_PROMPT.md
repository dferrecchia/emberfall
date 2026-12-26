# EMBERFALL — Fase 29, 1-10: Il Guardiano della Foresta

## Stato e obiettivo

Fase 28 verificata dal report del progetto: nove schemi della Foresta vinti. La fase 29 chiude **solamente** il Mondo 1, con un vero boss gigante originale, non un nemico normale ingrandito. Niente secondo bioma o finto livello successivo. Stesso stile 2D etereo/cartoon, sfondi parallax, terreno, vegetazione, audio e controlli della Foresta. Continuare coi quattro mondi × dieci schemi.

### Arena

- Viewport logico 960×540, camera ferma. Terreno continuo y=435, spawn ai piedi 85/435; energia iniziale 50, senza modifiche alla fisica.
- Due rami/ripiani attraversabili dal basso: x245–390 a y368, x470–625 a y360. Sono veri appoggi per saltare e allineare C al cuore.
- Il Guardiano è alto circa 310–320 px e largo fino a circa 490 (Ember 36 px). Corpo sul lato destro, radici ancorate; otto pose originali su due atlanti RGBA 1536×1024. Nessun nemico generico, nessuna trappola ordinaria. Una barriera magica x680 impedisce di attraversare il corpo, non blocca X/C. La barriera si scioglie solo al termine della liberazione.
- Cuore a x710/y319, r29. Solo quando è dorato, dopo l'attacco, accetta danno. Il raggio C deve intersecare il vero rettangolo del cuore; dai rami è allineato. L'onda X usa il vero raggio; mega usa il viewport, ma non bypassa lo scudo. La scarica automatica di downgrade non colpisce il boss.
- Fiammella del Guardiano x740/435, portale x865/435. Prima della liberazione sono bloccati. Dopo, Ember deve andare fisicamente alla fiammella e poi entrare fisicamente nel portale (fase 22.1). Nessuna vittoria automatica.

### Combattimento

| Fase | HP | Attacchi |
|---|---:|---|
| 1 — Il risveglio | 3 | seme d'ombra viola sparato dalla bocca verso la posizione bloccata di Ember |
| 2 — L'ira delle radici | 4 | raffica a ventaglio di tre sfere, alternata a grossa sfera radente da saltare |
| 3 — Il cuore in catene | 5 | caduta di tre semi d'ombra dall'alto su colonne segnalate, poi ventaglio e sfera radente |

Ogni attacco ha caricamento e telegraph, emissione, finestra vulnerabile (5,4 / 5,1 / 4,8 s). Un solo colpo riuscito per finestra: tap X 1, onda con costo almeno 45 e mega 2, C 2. Ogni hit chiude la finestra (stagger); si deve imparare a schivare. Tre fasi, 12 HP totali, nessun oneshot. Danno proiettili: 18/22/26 luce. La collisione rispetta invulnerabilità e knockback di Ember e logica energia/esaurimento preesistente. Se si viene colpiti già a 0 luce, Ember si spegne. Nessuna modifica alle statistiche globali. 

Cinque pickup iniziali (200 luce complessiva). Se energia <=50, non c'è già una riserva viva e cooldown di 3,5 s trascorso, appare un cristallo recuperabile da 50 luce al punto x155/y406. Il cristallo usa LightPickup vero, non accredita energia direttamente, non si duplica, non appare durante/dopo liberazione. Il boss è il solo luogo con questo meccanismo: impedisce softlock senza facilitare il resto del gioco.

### Aspetto e animazioni

Due atlanti: idle, windup (braccia sollevate), attack (ruggito/bocca aperta), weak (cuore esposto); idle2, stagger, liberazione, freed. Renderer Canvas con transizioni di posa, respirazione, recoil, particelle, code dei proiettili, luce del cuore, avvisi visibili e barra boss. Il secondo atlante ha una sottile velatura alpha a bassa opacità: il renderer la attenua una sola volta su canvas in memoria, conservando PNG originali e bordi ad alto alpha. Le pose sono key pose dipinte e animate proceduralmente, non una sequenza disegnata fotogramma per fotogramma. Mantieni movimento fluido a 60Hz, evita salti di ancoraggio, tremolio o clipping; reducedMotion lascia segnali essenziali statici. Aggiungere solo piccoli aggiustamenti di ancoraggio se indispensabili e riportarli.

Alla fine non si uccide il Guardiano: la corruzione si dissolve in luce, posa liberata dorata, il boss rimane benevolo. Dopo 2,4 s si alza il vincolo, Ember accende la fiammella, la luce del livello fa la sua progressione standard, entra nel portale. Epilogo di 22 s, 3 scene dello stesso fondale panoramico animato, "La foresta ricorda". Autoplay alla prima vera vittoria, replay dalla mappa. Il secondo mondo resta non disponibile/non implementato.

## File installati manualmente

L'utente ha estratto lo ZIP nella root D:\work\emberfall. I file nuovi sono già in base/, assets/, js/, tools/. Non estrarre di nuovo, non spostare la cartella intera, non sostituire i renderer esistenti, non riscrivere il motore:

- assets/worlds/forest/bosses/guardian/guardian-poses.png e guardian-extra.png
- assets/worlds/forest/levels/forest-10.json
- assets/worlds/forest/story/interludes/forest-epilogue/manifest.json e forest-awakening.png
- js/bosses/ForestGuardian.js e ForestGuardianAdapter.js
- js/render/ForestGuardianRenderer.js
- js/levels/forest10.js
- tools/validate-forest-10.mjs
- questo file

## Prompt di integrazione per Cursor (eseguire, non solo descrivere)

1. Leggi AGENTS.md (se esiste), PLAYTEST.md, report fase 28 e tutti i nuovi file, verifica la root del progetto. Avvia `node tools/validate-forest-10.mjs`: 22 controlli offline nel pacchetto. Registra eventuali problemi prima di cambiare qualcosa.
2. In js/worlds/catalog.js importa e registra forest10 dopo forest09. In js/worlds/forest/world.js aggiungi forest-10 in schemes, registra bosses:['forest-guardian'] (metadato, NON EnemyRegistry); aggiungi `guardianPack: {worldId:'forest', poses:{key:'forest-guardian-poses',file:'assets/worlds/forest/bosses/guardian/guardian-poses.png'}, extra:{key:'forest-guardian-extra',file:'assets/worlds/forest/bosses/guardian/guardian-extra.png'}}`. In forest09.js cambia soltanto next a {worldId:'forest',schemeId:'forest-10'}. Map V2 forest-10: prerequisite forest-09, boss:true, difficulty:5, flames:1; conserva coordinate/route/animazioni. Mappa deve mostrarlo disponibile solo dopo 1-9. Gli altri nodi restano immutati.
3. AssetManager: aggiungi un loader world guardianPack analogo a _loadWorldCorruptionDecor, includilo in Promise.all(loadWorld), rimuovi entrambe le chiavi in _clearWorldAssets. Usa _loadImage per le due PNG esistenti; non caricarle nel pack condiviso, non cambiare Ember/vegetazione/renderer nemici. Un'immagine assente non blocca la giocabilità (fallback), ma report deve segnalarla.
4. Game.js importa `guardianForLevel, updateForestGuardian` dall'adapter; `guardianBoundary, GUARDIAN, GUARDIAN_ASSET, GUARDIAN_EXTRA_ASSET` dal modulo boss; `drawForestGuardianBody, drawForestGuardianHazards, drawForestGuardianHud` dal renderer. Usa query/versioni ?v=f29 coerenti nel grafo import, secondo PLAYTEST.md. Nella loadLevel PRIMA di _syncPlatforms inizializza `this.guardian = guardianForLevel(level)`, anche quando null; garantisci null negli altri schemi. _syncPlatforms aggiungi in fondo `...guardianBoundary(this.guardian)`. Non aggiungere il boss a this.enemies, non registrarlo come nemico normale. Non fisica o collisioni globali nuove; il ward è solo collider runtime e viene disegnato dal renderer specifico.
5. In _releaseWave, solo dopo i controlli di costo e dopo _applyEnergy(-stats.cost,'wave',hit), prima o dopo _killEnemies, chiama una sola volta `this.guardian?.hitWave({x:c.x,y:c.y,radius:stats.radius,mega:stats.mega,view,cost:stats.cost});`. NON chiamarla per impulsi automatici di downgrade e NON modificare interpolateWave. In _resolvePendingBeam, usa il beam già ritagliato dai muri e chiama `this.guardian?.hitBeam(beam)` una sola volta (quando il raggio è realmente emesso). NON in _tryBeam e NON nel render o per ogni frame.
6. Nel loop playing dopo _updatePickups/_updateEnemies e prima di _updateFlames, esegui `updateForestGuardian(this,dt); if(this.state!=='playing')return;` solo se guardian attivo (gli altri livelli non cambiano). Se guardian.freed è appena diventato true, risincronizza le piattaforme una volta prima di far avanzare Ember. L'adapter usa _applyEnergy, hurt, VFX, audio cue esistenti e pickup veri. Verifica che game time, HUD, settings e pausa funzionino. Nessuna musica sostituita.
7. _updateFlames: lascia animazioni/esistenti effetti; nella condizione di attivazione inserisci `(!this.level?.boss?.required || this.guardian?.freed)`. Fail closed anche se il modulo boss manca. _updatePortal: usa `portalAllowed = this.progress.portalOpen && (!this.level?.boss?.required || this.guardian?.freed)` per requestUnlock/allLit/overlap; avviso "Libera il Guardiano" prima della liberazione, poi normale obiettivo. _beginEntering e _completeScheme aggiungi guardia boss.required && !guardian?.freed, non forzare avanzamento. Il santuario è 1/1 reale, il portale usa la sequenza fisica già collaudata.
8. Reset/respawn: se non fullReset e si è in arena con guardiano non liberato, riavvia SOLO lo schema con startScheme(level.schemeId,{skipIntro:true}) prima del respawn da checkpoint (non richiamare respawn ricorsivamente). Nuovo boss 12 HP, fase 1, pickup iniziali, 50 luce, santuario spento, ward presente, nessun proiettile residuo. Se boss già liberato non resettare il salvataggio campagna né le fiammelle/checkpoint del resto del gioco. Pausa congela FSM, emissioni e proiettili (non incrementare boss.clock fuori playing); replay dello schema resetta sempre la battaglia.
9. Render: prima di world.drawPlatforms (dopo sfondo) solo con guardian, `drawForestGuardianBody(ctx,camera,this.guardian,[this.assets.get(GUARDIAN_ASSET),this.assets.get(GUARDIAN_EXTRA_ASSET)],{reducedMotion:this.reducedFx})`. Nessun disegno doppio del boss. Nella lista ambient prima di lighting.apply, aggiungi luce morbida intorno al cuore (r100, strength .65 se exposed/freed oppure .38, oro se exposed/freed) e al volto (r155, strength .32) per leggibilità del gigante anche con livello buio. Dopo lighting.apply e prima di drawEmber, chiama drawForestGuardianHazards con reducedMotion. Nell'altro ramo render contenente Ember (paused ecc.) disegna i segnali congelati anche lì. Prima della dissolvenza finale e dopo gli altri VFX, disegna drawForestGuardianHud(ctx,this.guardian) una volta; niente doppio HUD, niente HUD in menu/mappa/interlude. Fallback piattaforma non deve disegnare un rettangolo opaco sopra il ward; lascia renderer dedicato. Verifica prospettiva 2D, cuore/telegraph coincidenti, nessun lembo quadrato chiaro dell'atlante, illuminazione, nessun clipping, testo leggibile e non sovrapposto. Non aumentare il numero di frame inventandoli: le 8 pose sono distinte, il resto interpolazione/effetti a 60Hz. 
10. InterludeRegistry.js aggiungi reale forest-epilogue, worldId forest, afterScheme forest-10, plannedNextScheme:null, manifest worldInterludeManifestPath('forest','forest-epilogue'). Kind interlude per compatibilità con il sistema attuale. Non alterare ricordi 01–09. Il completamento del boss richiede portale veramente attraversato; a epilogo finito, mappa Foresta 10/10 e completamento mondo 1, epilogo replay disponibile. Nessun world2 startabile o finto boss. Non introdurre altri contenuti.

## Collaudo obbligatorio (non sostituire il browser coi test offline)

Esegui tutti `node tests/run.js` e validatori delle fasi precedenti, poi `node tools/validate-forest-10.mjs` installato. Aggiorna solo le fixture che assumevano deliberatamente il nodo forest-10 planned; mantiene le fixture per registro incompleto e le regressioni. Aggiungi test integrazione Game/cat/porta/replay. Nessun test bypass inventato. 

Apri **solo http://emberfall.local**, stessa scheda e origine, controlla il vero build ?v=f29; mai Page.reload, niente localhost, niente riavvio Laragon/Apache, non cancellare/azzerare salvataggio. Se sito non risponde fermati. Verifica:

- 1-10 non avviabile senza 1-9 (fixture isolata), reale campagna a 9/10 lo può giocare. Entrata arena, 50 energia livello 1, boss grande e ben visibile, due appoggi raggiungibili. Ward blocca corpo; fiammella e portale non attivabili mentre combatte. Camera fissa. 
- Spari veri: fase 1 seme mirato e traiettoria bloccata, fase 2 ventaglio e sfera radente (salto), fase 3 pioggia con colonne + raffica e sfera. Un impatto sottrae esattamente luce/danno con invuln/knockback, niente danno solo avviso. Pausa/resume non fa avanzare timer. 
- Onda X tap, carica, mega e C: prima del cuore esposto non tolgono HP, pagano i costi originali. Miss di C (terra o direzione sbagliata), hit C da p02, X vicino; massimo 2 HP per emissione e un colpo per esposizione, 3 fasi, mega non uccide da sola. Downgrade non danneggia boss; zero energia blocca attacchi, riserva reale recuperabile e non duplicabile. Muori/respawn in fase 2 o 3 e verifica reset completo del tentativo.
- Vinci davvero giocando (almeno una run input reale, niente settaggio HP a 0 o chiamata artificiale di completamento). Verifica pose, dissoluzione e trasformazione dorata, ward sparisce solo terminata animazione, boss fermo benevolo, nessun proiettile residuo. Santuario 1/1 reale poi portale fisico approccio/absorb/arrived. Epilogo 22 secondi, tre testi, skip/replay, nessun ritorno falsato. Mappa Foresta 10/10 con boss marcato completato e percorso animato. Ricaricamento stessa origine conferma progressione persistente senza reset. Replay 1-10 riparte senza ereditare boss/riserva; replay 1-9, 1-5 e 1-1 non mostrano boss, ward, HUD o proiettili. Verifica reducedMotion e modalità completa, rete e console, nessun overflow visivo, flora invariata.

Scrivi base/EMBERFALL_FASE_29_REPORT.md con file modificati e motivi, risultati e numeri reali dei test, screenshot significativi (carica, raffica, semi in caduta, cuore esposto, liberazione, portale, epilogo, mappa 10/10), eventuali limiti o prove residue. Non dire "terminata" se la vittoria reale, la mappa o il replay non sono verificati. Non creare Mondo 2. Aspetta conferma dell'utente dopo il report.

## Verifica preparazione pacchetto

22 controlli offline eseguiti con Node 24, usando compiler, geometria, Ember.update e statistiche originali dal progetto per le prove compatibili; simulazione indipendente del boss FSM. Atlanti RGBA originali ispezionati; la seconda immagine ha alpha parziale anche nei margini, gestito dal renderer. Non sono state modificate risorse in D:\work\emberfall. L'integrazione dei punti 1–10 e la vittoria in browser NON sono ancora avvenute in questa preparazione.
