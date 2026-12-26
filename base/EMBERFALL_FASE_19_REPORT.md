# EMBERFALL — Report fase 19
## Ricordi tra gli schemi

Versione 1.0 — 25 dicembre 2026  
Progetto: `D:\work\emberfall`

**Stato:** fase 19 integrata e collaudata. Il pilot `forest-memory-01` è giocabile nel runtime. Le altre cinque scene dello storyboard restano concept; non sono animazioni runtime. forest-02 non è registrato né avviabile.

**Test automatici prima dell’integrazione:** `node tests/run.js` → 15 suite, 96 test, tutti OK.  
**Test automatici dopo l’integrazione:** `node tests/run.js` → 16 suite, 105 test, tutti OK.

---

## 1. File già presenti (nessuna estrazione ZIP)

L’autore aveva già copiato documenti e asset. Non è stata eseguita estrazione né spostamento. Verifica:

| File | Esito |
|---|---|
| `base/EMBERFALL_FASE_19_STORYBOARD_E_PROMPT.md` | presente |
| `base/forest-storyboard-01-06.png` | 1448×1086, solo reference in `base/` |
| `assets/worlds/forest/story/interludes/forest-memory-01/whisper-beneath-roots.png` | 1672×941 |
| `assets/worlds/forest/story/interludes/forest-memory-01/manifest.json` | 2 beat, 14 s, `kind: interlude` |

Lo storyboard non è stato copiato nel runtime e non è stato ritagliato. Non esistono manifest finti per `forest-memory-02`…`06`.

---

## 2. Codice

### Lettore cinematico riusabile
- `assets/shared/story/intro-player.js`: etichette da `story.presentation` (`ariaLabel`, `label`, `skipLabel`). Il prologo conserva «Prologo di Emberfall», «Emberfall · Prologo», «Salta intro», «Inizia». Il ricordo usa «Salta ricordo» e «Continua» sull’ultimo beat.
- Il payload di fine include `kind`, `afterScheme`, `plannedNextScheme`. `plannedNextScheme` non è un `targetLevel` e non avvia schemi.
- Idle Scintilla dai frame originali 0–3 dello spritesheet shared. Nessuno sprite duplicato.
- `js/render/Intro.js`: `play({ story })` accetta una storia diversa dal prologo; binding cue per ID/percorso; token anti-callback doppie.

### Sequenza pilot
- Stato dedicato `interlude`, distinto da `intro`.
- `_finishIntro` resta solo per il prologo. Il ricordo usa `_finishInterlude`.
- Avvio automatico solo dopo vittoria reale di forest-01 (3/3 + portale), se il ricordo è sbloccato e non visto.
- Fine naturale, Avanti sull’ultimo beat, Salta ricordo o ESC tornano a «Schema completato» con 3/3, testo originale, Rigioca / Rivedi ricordo / Menu principale.
- Nessun «Prossimo schema». `forest01.next` resta `null`.
- Game loop, fisica, nemici, timer, HUD e input di combattimento restano sospesi durante l’intermezzo.
- Audio: `enterInterlude` / `leaveInterlude` riusano `menu_theme` in ducking, senza musica doppia e senza SFX di combattimento.

### Persistenza
- Nuova chiave `emberfall.campaign`, `schemaVersion: 1`, distinta da `emberfall.settings`.
- Campi: `completedSchemeIds`, `unlockedMemoryIds`, `viewedMemoryIds`, `selectedSchemeId`.
- Storage assente/corrotto: gioco in memoria. Versioni future non vengono sovrascritte.
- Skip intenzionale marca il ricordo come visto. Errore di caricamento no.
- Rigioca resetta il run, non la campagna.

### Helper e binding
- `js/core/AssetPaths.js`: `story` e `levels` sul pack mondo; `worldLevelStoryPath`, `worldInterludeManifestPath`.
- `js/systems/InterludeRegistry.js`: solo `forest-memory-01`.
- `js/systems/Campaign.js`: modello campagna versionato.
- Cue di forest-01 caricati da `assets/worlds/forest/story/forest-01-story.json` senza cambiare i testi.
- Il loader asset non pre-carica fondali futuri.

### File modificati
- `js/core/Game.js`, `js/core/AssetPaths.js`, `js/render/Intro.js`, `js/render/Menu.js`
- `js/systems/Audio.js`, `js/main.js`, `index.html`
- `assets/shared/story/intro-player.js`, `assets/shared/menu/menu.js`
- `tests/run.js`, `tests/interlude.test.js` (nuovo), `README.md`

Prologo, forest-01, fisica, energia, nemici e chiusura esistente non sono stati riscritti.

---

## 3. Test automatici aggiunti (suite `interlude`, 9 test)

- Asset pilot presenti, storyboard solo in `base/`, niente manifest futuri.
- Manifest: 2 beat, somma 14 s, path risolvibili, etichette ricordo, `plannedNextScheme` non è target.
- Helper story e registro con un solo intermezzo.
- Prologo e cue forest-01 invariati.
- Completamento 3/3 sblocca il ricordo una sola volta; 2/3 no; forest-02 assente.
- Campagna: duplicati, ID sconosciuti, storage corrotto, versione futura, settings intatti.
- Idle Scintilla 0–3.
- Lettore: etichette ricordo vs prologo, pausa, skip, anti doppio callback, fallback caption/skip se immagine/hero mancano.
- Vittoria: Rivedi/Riprova ricordo, nessun Prossimo schema fittizio; stato `interlude` distinto da `_finishIntro`.

---

## 4. Collaudo browser

URL esclusivo: `http://emberfall.local`. Stessa scheda/origine. Nessun `Page.reload`, nessun localhost, nessun riavvio Laragon/Apache.

| Prova | Esito |
|---|---|
| Prologo replay da Opzioni | OK: etichette «Prologo» / «Salta intro», skip torna al menu |
| forest-01 first run dopo integrazione | OK: cue «Foresta dei Sussurri — Il risveglio della foresta.» |
| Vittoria reale 3/3 + portale | OK: completamento salvato, un solo avvio automatico del ricordo |
| Visione naturale del pilot | OK: 2 beat, caption ufficiali, Ember Scintilla sul muschio, idle animato, pan verso la galleria |
| Pausa / Riprendi | OK: elapsed fermo; `game.time`, energia e nemici fermi |
| Fine naturale | OK: torna a Schema completato 3/3 con frase originale |
| Rivedi ricordo | OK |
| Salta ricordo | OK |
| ESC durante il ricordo | OK: salta il ricordo, non apre la pausa di gioco |
| Rigioca | OK: run azzerato, campagna conservata, input di nuovo attivo |
| Seconda vittoria | OK: nessun autoplay del ricordo già visto; Rivedi resta disponibile |
| Reduced motion | OK: controlli e caption leggibili, camera ferma |
| Viewport 960×540 | OK: caption e controlli dentro il quadro, fondale non distorto |
| Reload pagina | OK: `emberfall.campaign` conserva completamento e ricordo visto; menu mostra forest-01 Completato |
| Seleziona schema | OK: solo forest-01, nessuno schema non registrato |

Durante l’intermezzo: HUD nascosto, input di combattimento spento, `gameplayEnabled` falso, loop `menu_theme` senza forest beds. Dopo l’uscita restano solo `forest_music` e `forest_ambience`.

Anchor Ember `(0.26, 0.685)` collaudato a schermo: i piedi restano sul muschio della radice sinistra, senza fluttuare.

---

## 5. Conferme richieste

- Prologo esistente terminabile (replay verificato; first-time invariato nel codice e nei test).
- forest-01 terminabile: vittoria reale eseguita due volte in browser.
- Nessuno schema non registrato è avviabile. forest-02 non compare in catalogo né in menu.
- Le sei tavole dello storyboard non sono dichiarate animazioni runtime complete.

---

## 6. Limiti e azioni residue

- I ricordi 02–06 e l’epilogo non hanno fondali runtime; arriveranno nelle fasi dei rispettivi schemi / fase 26.
- La mappa mondo e lo sblocco di forest-02 restano fase 20. Oggi, dopo il ricordo, si torna alla schermata di vittoria.
- Su viewport bassi la dialog di vittoria può scorrere: i tre pulsanti restano raggiungibili (`overflow: auto` già presente nella skin).
- Reset campagna non implementato (previsto in fase 20 con conferma).
- Nessuna nuova musica: il lettore resta muto; si riusano le tracce esistenti.

**Fase 19 in attesa di conferma prima della fase 20.**
