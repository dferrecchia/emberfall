# EMBERFALL — Report fase 22.1
## Ingresso fisico e cinematografico nel portale

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** miglioria trasversale 22.1 integrata e collaudata su tutti gli schemi presenti (`forest-01`, `forest-02`, `forest-03`). Il contratto è nel sistema portale comune, quindi vale anche per gli schemi futuri. Fase 23 non iniziata.

**Report fase 22:** presente (`base/EMBERFALL_FASE_22_REPORT.md`), collaudo 1-3 già dichiarato lì. Questa fase non lo sostituisce.

**Test automatici prima dell’integrazione:** `node tools/validate-portal-entry-motion.mjs` → PASS 41. `node tests/run.js` → 20 suite, 135 test, tutti OK.  
**Test automatici dopo l’integrazione:** validatore ancora PASS 41. `node tests/run.js` → 20 suite, 138 test, tutti OK (`checkpoint-portal` da 8 a 11).

---

## 1. File già presenti (nessuna estrazione ZIP)

L’autore aveva già copiato i tre file del pacchetto. Non è stata eseguita estrazione, copia o spostamento.

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_22_1_PORTALE_E_PROMPT.md` | letto per intero |
| `js/portals/PortalEntryMotion.js` | modulo puro usato così com’è |
| `tools/validate-portal-entry-motion.mjs` | eseguito, non modifica file |

Atlas `forest-portal.png`, 24 frame, pivot e durata `entering` 0.68 s del manifesto restano invariati. Nessun nuovo sprite, tileset, schema o musica.

---

## 2. Codice

### Geometria e contratto
- `js/portals/PortalSystem.js`: `portalTriggerRect` ora usa `portalEntryGeometry().trigger` centrato sull’apertura (`entryTrigger` −46 / 92 px sorgente, scala 0.74 → ~68.08 px). `emberOverlapsPortal` delega a `portalEntryContact` (grounded, centro hitbox nell’apertura, piedi entro 6 px da `supportY`/`groundY`). Unlock, restore e `tryEnter` restano one-shot e protetti dallo stato. `update` entra solo se `allLit` e stato `open`. Durata logica entering = 0.30 + 0.68 = 0.98 s; il clip atlas resta 0.68 s. Aggiunti `abortEnter`, `portalLogicalEnteringDuration`, `portalEntryCompleted`.
- `js/core/Game.js`: `_beginEntering` parte solo da `playing`, dopo contatto valido e progresso completo; crea il motion dalla posizione reale. Se il motion è invalido, `abortEnter` e si resta in gioco. `_updateCinematic` avanza `advancePortalEntryMotion` una volta per `dt`, aggiorna piedi/facing/vx, tiene `grounded`, segue la camera esistente. Fade solo dopo `arrived` e `alpha = 0`. `_completeScheme` richiede `portal.entered`, arrivo reale e santuari al completo. Reset di motion/posa su load, respawn e menu. Durante l’ingresso: input spento, beam/wave/charge cancellati, energia invariata. Audio `portal_enter` e FX locali a `justAbsorbed`, non all’inizio. Fade su canvas, overlay DOM tenuto spento per evitare doppio oscuramento.
- `js/render/PortalRenderer.js`: rimosso `drawPortalTarget` e il cerchio a terra. Approach tiene il clip `open` 12–15 con offset del loop già in corso. Absorb campiona `entering` 16–23 su `portalClipTime`. In fade resta l’ultimo frame. Bagliore morbido sotto i gradini, velo ellittico nell’apertura, residuo di nucleo ~0.15 s. Fallback arco/vortice centrato su `portal.x` / `groundY`.
- `js/render/CharacterRenderer.js`: `drawEmber(..., entryPose)` opzionale. Scala solo in render, pivot ai piedi, `globalAlpha` moltiplicata e passata ai helper interni. `alpha <= 0` non disegna corpo né glow. Hitbox `w/h` invariata.
- `js/render/WorldRenderer.js`: passa `entryPose`; fallback non usa più il vecchio rettangolo remoto.
- Cache bust `f221` / `f221b` su `index.html`, `main.js`, `Game.js`, renderer portale/mondo/personaggio.

Fisica, `CONFIG`, JSON di layout 01/02/03, progressione campagna, sprite Ember e atlas portale non modificati. Default `thresholdFeetY = -30`, `vortexFeetY = -104`, apertura `−107 / rx54 / ry73` lasciati come nel modulo: in scala 0.74 la soglia sale di ~22 px e i piedi finali stanno nell’ellisse. Nessun adattamento a coordinate assolute di un singolo schema.

Durante il primo collaudo browser `portalLight` ha lanciato `PORTAL_LOCKED is not defined` perché l’import era stato tolto insieme al cerchio. Import ripristinato; cache `f221b`. Il loop di gioco è tornato stabile.

### File modificati
- `js/portals/PortalSystem.js`, `js/core/Game.js`, `js/render/PortalRenderer.js`, `js/render/CharacterRenderer.js`, `js/render/WorldRenderer.js`, `js/main.js`, `index.html`
- `tests/checkpoint-portal.test.js`

### File aggiunti
- `base/EMBERFALL_FASE_22_1_PORTALE_REPORT.md`

---

## 3. Controlli statici e test

Validatore indipendente: centro trigger = `portal.x`, supporto reale, vecchio cerchio / volo / bordo / piedi sbagliati rifiutati, ingresso da sinistra e destra, 30/60/144 Hz, one-shot, fallback senza manifesto.

`checkpoint-portal` ora verifica:
- 24 frame e sample locked/unlocking/open/entering invariati
- locked / unlocking / progresso mancante non entrano anche col centro grounded
- open + allLit + centro sì; vecchio cerchio, bordo e volo no
- ingresso da sinistra e destra su 01/02/03, energia 0 ammessa, hitbox invariata
- durata logica 0.98 s, clip 0.68 s non chiude in anticipo
- `justAbsorbed` / `justArrived` one-shot
- `_completeScheme` rifiuta senza arrivo reale
- renderer mock: nessun tratto del cerchio, clip approach/absorb/fade, velo ritagliato, fallback, alpha/scale, contesto ripristinato, alpha 0 non disegna Ember

Fisica, energia, mappe, campagna, interludi, boss/schemi futuri: assert precedenti conservati.

---

## 4. Collaudo browser

URL: `http://emberfall.local/?v=f221b`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio server.

Campagna reale all’avvio e alla fine: `forest-01/02/03` completati, memory-01/02/03 sbloccate e viste, `introSeen: true`. Non azzerata. Impostazioni finali ripristinate: `reducedMotion: true`, musica 62%, effetti 74%.

Il moto è stato guidato con input di gioco (camminata, salto, raggio sul sigillo dove serviva). Nessun teletrasporto per dichiarare vittoria. I freeze di pochi decimi sulla cinematica sono serviti solo agli screenshot di fase.

| Schema | Totale | Energia in ingresso | Forma | Esito |
|---|---|---|---|---|
| 1-1 Il risveglio della foresta | 3/3 | 393 | Nova | Approach in corsa, piedi sui gradini, absorb, scomparsa, fade, schermo completamento, Prossimo schema |
| 1-2 Il labirinto delle radici | 3/3 | 253 | Fiamma | Stessa sequenza; Ember riconoscibile nell’apertura a inizio absorb |
| 1-3 Le chiome danzanti | 4/4 | 173 | Fiamma | Stessa sequenza; C/D durante approach ignorati (`input.enabled = false`, `beamTimer = 0`) |

Tempi osservati in 1-1 (campioni a ~60 Hz): approach da `feetX ≈ 4137` / piedi 560 fino al centro 4170 e soglia ~537.8 in ~0.30 s; absorb fino a `feetY = 483.04`, `scale = 0.18`, `alpha = 0` a 0.98 s; fade 0.92 s solo dopo la scomparsa. 1-2 e 1-3 ripetono gli stessi estremi sui rispettivi `portal.x` (5030 e 5310).

Controlli visivi:
- Nessun cerchio obiettivo a terra, né sul portale chiuso né su quello aperto.
- Ember resta visibile e corre con gli sprite originali durante gli ultimi passi; in absorb passa a idle, si alza nel vortice, si rimpicciolisce e sparisce. Non ricompare.
- Clip `open` in approach, `entering` in absorb, ultimo frame in fade.
- Velo localizzato nell’apertura; nessun flash bianco a schermo, nessuna posa di morte.
- Con `reducedMotion` attivo (1-1 e 1-2) restano passi, ingresso e dissolvenza; niente scia intensa. Con reduced spento (1-3) in absorb erano presenti particelle (24 al campione).
- Rigioca 1-3: spawn, portale `locked`, `entryPose` nullo, `completeOnce` falso.
- Mappa: `3 / 10 completati`, 1-1 selezionabile, ricordi invariati.
- Interludi già visti: al replay compare lo schermo completamento, non un secondo autoplay.

Ingresso da destra: i tre portali stanno sul bordo destro dello schema, quindi in browser l’avvicinamento naturale è da sinistra. I test automatici coprono entrambi i lati su 01/02/03.

Screenshot di collaudo: spawn 1-1, approach/absorb/arrived/fade 1-1, completamento 1-1, approach/absorb/arrived 1-2, approach/absorb/arrived 1-3, mappa 3/10.

---

## 5. Conferme richieste

- Cerchio a terra e trigger remoto eliminati; trigger centrato sull’apertura, alto 44 px a terra.
- Ember entra fisicamente nell’arco: ultimi passi, centro, assorbimento, fade solo dopo `alpha = 0`.
- Sprite Ember originali e 24 frame portale originali, quattro stati luminosi rispettati (Scintilla/Brace/Fiamma/Nova osservati in collaudo; energia 0 coperta dai test).
- Locked / unlocking / luci mancanti non completano. Open + contatto grounded sì.
- Salvataggi, `completeOnce`, interludi e next invariati nel flusso.
- Fisica, geometria livelli e progressione campagna non modificate.
- Fase 23 non iniziata.

---

## 6. Limiti e prove residue

- Il messaggio «Mancano N fiammelle» resta legato a `nearRadius` e allo stato locked; in 1-1 un secondo passaggio fino al portale chiuso si è fermato al varco radici. Lo stato locked a inizio schema e l’assenza del cerchio sono comunque verificati.
- Gli ingressi browser sono da sinistra; il lato destro è coperto dai test di contatto/motion.
- Energia 0 in ingresso non è stata rigiocata a mano: i test accettano il contatto a energia 0 e il renderer moltiplica l’alpha di posa sull’alpha di energia 0.
- Audio `portal_enter` spostato a `justAbsorbed`; non è stato riascoltato in isolamento.
- Il fallback senza PNG non è stato forzato in browser; è coperto dal test renderer mock.
- forest-04 e il boss non sono stati avviati.

**Fase 22.1 in attesa di conferma prima della fase 23.**
