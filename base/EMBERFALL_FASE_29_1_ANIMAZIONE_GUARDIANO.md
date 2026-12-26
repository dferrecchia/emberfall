# EMBERFALL — Correzione fase 29.1: Guardiano vivo, senza linee di mira

## Richiesta del giocatore

Il primo boss è stato integrato e battuto (report fase 29: campagna Foresta 10/10). Il suo vecchio sistema di pose intere però appariva statico, soprattutto con reducedMotion attivo. **Il Guardiano deve muoversi fisicamente e animare davvero le articolazioni; non mostrare linee che indicano dove andranno i proiettili.** Risolvere prima di passare al Mondo 2.

Non limitarsi a cambiare FPS, alternare vecchi sprite completi, aggiungere particelle o traslare la stessa immagine. Non rimuovere l'accessibilità: la camminata e il linguaggio corporeo devono essere presenti anche con reducedMotion; vengono ridotti soltanto effetti decorativi, scie, pulsing non essenziale e polvere.

## Soluzione fornita (già implementata)

- Due nuovi atlanti originali RGBA: body-atlas (1536×1024, torso normale, testa chiusa, testa ruggito, torso liberato), limbs-atlas (1312×1199, braccio, avambraccio/clava, coscia, stinco con piede). Rig multilivello Canvas 2D con corrispondenza dei pivot e joint fitting, piedi quasi orizzontali, movimento indipendente testa/spalle/gomiti/ginocchia, due gambe con fase di passo alternata e appoggio derivato dalla distanza percorsa, respirazione, rinculo, caricamento, ruggito, postura bassa del cuore, trasformazione dorata e idle vivo dopo liberazione. Non ci sono otto sprite interi scambiati. I due disegni di testa si fondono mentre la testa stessa ruota; il corpo e gli arti sono articolati in continuo a 60 Hz. I PNG originali rimangono intatti; la colorazione magica e pulizia dei bordi alpha avvengono in memoria.
- Il boss si sposta realmente nel campo, tra x600 e x756 (156 px di corsa utile, circa cinque larghezze di Ember), avanza per attaccare, arretra quando espone il cuore, alterna posizioni fra gli attacchi, compie passi pesanti con suono/polvere. La sua posizione è stato del combattimento, non cosmetica. Si è scelto di mantenerlo sulla metà destra per preservare l'arena, la via di recupero e la possibilità di colpire C da p02.
- CoreBox e origine degli spari sono derivati da guardianRigPose. Danno solo durante esposizione: raggio, onda e mega conservano le regole del boss originale. Il seme parte dalla bocca animata (bersaglio bloccato all'inizio della carica, traiettoria calcolata dalla bocca effettiva al momento dell'emissione); sfera radente dal piede anteriore; semi in caduta gli stessi della fase 3.
- La collisione del corpo segue il busto. Si mantiene l'id runtime guardian-ward per compatibilità, ma si elimina la vecchia linea verticale: rettangolo del corpo x=motion.x-63 limitato a 537..693, y112..435, larghezza104, non blocca il raggio. Ember sul lato sinistro viene gentilmente spinto con lo spostamento del corpo (nessun danno fantasma), non attraversa il boss. Rimossa dopo liberazione. Campo sinistro e appoggi accessibili.
- **Nessun raggio tratteggiato, nessuna linea di traiettoria, nessuna colonna a tutta altezza, nessuna linea del ward, nessuna fascia che anticipi la sfera radente.** Solo sfera di energia nella bocca in carica, glow sulle mani o piede, e piccola ombra al suolo per semi in caduta (non linea). Il proiettile è visibile quando esiste davvero; la breve scia dietro un proiettile già in moto è decorativa, rimossa dagli effetti ridotti. Nessun puntamento visibile.
- Risparmio energia, danni, 12 HP, tre fasi, un hit per esposizione, respawn, portale fisico, fiammella, epilogo e salvataggi fase 29 invariati. Eliminato l'overlap del toast riserva/rottura sigillo sulla barra del boss; l'HUD specifico mostra la fase. Corretto testo singolo seme.

## Installazione manuale

L'utente ha estratto tutti i nuovi file direttamente nella root D:\work\emberfall. Non estrarre di nuovo e non sovrascrivere a mano file motore. Mantieni i vecchi PNG/moduli fase 29 come legacy e per test base, **ma non usarli né disegnarli nella partita**.

Nuovi percorsi:
- assets/worlds/forest/bosses/guardian/rig/body-atlas.png
- assets/worlds/forest/bosses/guardian/rig/limbs-atlas.png
- js/bosses/ForestGuardianMotion.js
- js/bosses/ForestGuardianAnimatedAdapter.js
- js/render/ForestGuardianRigRenderer.js
- tools/validate-guardian-motion.mjs
- tools/guardian-motion-preview.html (anteprima separata, non scrive campagna)
- base/EMBERFALL_FASE_29_1_ANIMAZIONE_GUARDIANO.md

## Istruzioni operative per Cursor

1. Leggi PLAYTEST.md, AGENTS.md se esiste, report 29, nuovi file e questa guida. Esegui `node tools/validate-guardian-motion.mjs`: 19 controlli nella versione installata. I 22 controlli del validatore base 10 restano significativi; non cancellarli.
2. In js/worlds/forest/world.js, conserva guardianPack.poses/extra come metadati legacy, aggiungi:
   ```js
   rigBody: { key:'forest-guardian-rig-body',file:'assets/worlds/forest/bosses/guardian/rig/body-atlas.png' },
   rigLimbs: { key:'forest-guardian-rig-limbs',file:'assets/worlds/forest/bosses/guardian/rig/limbs-atlas.png' },
   ```
   In AssetManager._loadWorldGuardianPack carica le due nuove risorse con _loadImage e attendi entrambe. Il gioco usa solo queste nuove chiavi. Non caricare i vecchi atlanti a uso runtime (lascia le chiavi legacy nel _clearWorldAssets oltre a rigBody/rigLimbs per compatibilità/regressione). Non cambiare altri mondi o sprite di Ember. Fallback senza asset è tecnico, non accettabile come grafica finale: verifica caricamento e immagine reale.
3. In Game.js sostituisci gli import dell'adapter e del renderer (alias intenzionali per conservare i punti di aggancio fase29):
   ```js
   import {guardianForLevel, updateForestGuardian} from '../bosses/ForestGuardianAnimatedAdapter.js?v=f291';
   import {animatedGuardianBoundary as guardianBoundary, GUARDIAN_RIG_BODY, GUARDIAN_RIG_LIMBS} from '../bosses/ForestGuardianMotion.js?v=f291';
   import {
     drawAnimatedGuardianBody as drawForestGuardianBody,
     drawAnimatedGuardianHazards as drawForestGuardianHazards,
     drawAnimatedGuardianHud as drawForestGuardianHud,
   } from '../render/ForestGuardianRigRenderer.js?v=f291';
   ```
   Rimuovi i vecchi import di GuardianAdapter/Renderer/static GUARDIAN_ASSET e GUARDIAN_EXTRA_ASSET dal Game. Lascia la base ForestGuardian.js invariata; viene estesa nel nuovo adapter grazie a createAnimatedGuardianClass. Loading e restart usano la nuova factory. _syncPlatforms mantiene `...guardianBoundary(this.guardian)` che ora è dinamico, non usare quello vecchio.
4. Conserva il loop playing con `updateForestGuardian(this, dt)`; il nuovo adapter chiama syncGuardianContact(game) dopo ogni aggiornamento per riallineare la collisione dinamica. Non aggiungere una seconda simulazione del boss, né aggiornare in render, menu, pausa, morte o cinematico. La simulazione continua quando freed e playing solo per la camminata/idle benevolo. Mantieni la guardia pre-esistente che impedisce agli altri schemi di creare il boss e la gestione morte del tentativo. 
5. In drawForestGuardianBody passa `[this.assets.get(GUARDIAN_RIG_BODY), this.assets.get(GUARDIAN_RIG_LIMBS)]` anziché i vecchi sprite interi. Mantieni layering: body dietro le piattaforme, hazards dopo lighting e prima di Ember, HUD prima del fade. Entrambi i rami playing/paused usano solo il nuovo renderer; non chiamare il vecchio in nessun punto. Nell'illuminazione sostituisci GUARDIAN.core.x/y con `this.guardian.core.x/y` e GUARDIAN.mouth.x/y con `this.guardian.mouth.x/y`. Nessun punto fisso per luce, danno o proiettile.
6. Non disegnare telegraph ray, path guide, strokeRect di colonna o linea ward altrove: gli avvisi ammessi sono carica locale in bocca/mani/piede e piccola ombra al suolo per le cadute. Le piattaforme di fallback non devono disegnare i collider bossWard (già verificato in fase29). Mantieni regole danno, C, X, mega, downgrade, riserva, sanutario, portale, epilogo originali. 
7. Aggiorna query cache a f291 lungo il vero grafo dei moduli modificati (index, main, Game, asset/world/catalog ove necessario); conserva versioni legacy per file non modificati. Evita doppie identità/import casuali. Sulla prova browser conferma che game.guardian.motion esista e che il renderer stia effettivamente usando i due nuovi atlanti (non solo un loader aggiornato).
8. Aggiorna i test integrazione forest10.test.js: importa factory e update dal nuovo adapter, boundary dinamico dal modulo motion (alias se necessario), fixture mock game aggiungi _syncPlatforms, ember con hitbox/x/w ecc. e verifiche movimento. Mantieni test puri della FSM originale e asset vecchi come regressioni compatibilità. Aggiungi test che impongono import reale rig/adapter e chiavi asset rig, core/mouth dinamici, no ray nel renderer e assenza boss altri schemi. Non eliminare asserzioni di portale/campagna/danno per far passare il suite. Esegui `node tests/run.js`, validatori precedenti e nuovo `node tools/validate-guardian-motion.mjs`.

## Criteri di accettazione VISIVI + funzionali

Il giocatore deve vedere **movimenti veri**: filmare/osservare più secondi a moto pieno E con reducedMotion=true (quest'ultimo è l'impostazione utente riportata in fase 29). Non basta uno screenshot singolo. Testare col gioco effettivo, non l'anteprima isolata, su http://emberfall.local come PLAYTEST.md. Niente Page.reload, niente localhost, niente riavvio Laragon/Apache, niente reset salvataggio, nessuna chiamata di vittoria artificiale. 

- Replay 1-10 parte da campagna reale 10/10, tentativo nuovo: 50 energia, 12 HP, fase 1, posizione iniziale x748, boss visibile. Osserva il corpo camminare almeno 125 px complessivi, braccia e gambe articolate, alternanza appoggio, testa viva, niente pezzetti staccati o cuciture vistose, niente clipping, niente texture rettangolari visibili. Il nuovo renderer è attivo anche mentre fermo, non soltanto durante attacco.
- Fasi 1/2/3: nessuna linea di mira o colonna, nessuna linea verticale ward; una sfera vera si stacca dalla bocca che si apre, seguono ventaglio, sfera a terra da saltare, semi in caduta con ombra localizzata. Danno e knockback reali invariati; durante attacco il corpo si sposta e durante esposizione il cuore dorato si sposta insieme a lui. Controlla partita anche con reducedMotion attivo: camminata, ruggito, articolazioni, collisioni non cambiano, solo scie/motes/polvere diminuiscono.
- Da p02 (x470–625 ma resta accessibile la zona x470–510 quando il boss avanza) C deve colpire il cuore visibile nella fase esposta e mancare da terra. Attacco a vuoto non danneggia; no mega oneshot; nessun downgrade colpisce. Il contatto del busto non deve schiacciare/bloccare Ember nelle piattaforme o teletrasportarlo; verifica avanzamento/ritiro e riserva recuperabile.
- Pausa congela intero stato/motion/clock/projectiles; Morte/riavvio nuovo rig/posizione/vita/riserva. Vittoria reale con input: liberazione animata dorata, postura benevola che respira e si muove anche dopo il combattimento, poi collisione rimossa e santuario 1/1 + ingresso fisico portale. Mappa 10/10 resta persistente, epilogo rivedibile. Al replay nessuna eredità di boss. Replay 09/05/01 senza rig, senza proiettili o HUD boss.
- Controlla console e rete, niente regressioni a mappe, portali, flora o musica. Non passare ancora al Mondo 2.

Facoltativo prima di modificare Game.js: aprire http://emberfall.local/tools/guardian-motion-preview.html per vedere l'animazione automatica della nuova classe e atlanti installati. È una demo esplicitamente separata e non prova l'integrazione nel gioco.

Produci base/EMBERFALL_FASE_29_1_REPORT.md con esiti misurati (min/max x del boss, campioni di core/mouth in moto, reducedMotion, screenshot/stati riprodotti e osservazione dinamica, linee assenti, vittoria, test). Non dichiarare l'approvazione estetica se non l'ha data l'utente. Aspetta conferma prima della fase 30.

## Verifica consegna

18 controlli offline passati usando l'engine esistente e 19 in una copia locale di staging (incluso adapter, riserva vera e collisioni sincronizzate). Preview reale Canvas in Edge headless di quattro stati (camminata, carica, ruggito/proiettile, esposizione), verificata visivamente e corretta la separazione delle righe dell'atlante. Non è stato modificato D:\work\emberfall e non è stata giocata la nuova versione integrata. L'anteprima è solo prova del renderer/rig; il collaudo reale spetta a Cursor.
