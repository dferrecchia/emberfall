# EMBERFALL — Fase 23: La palude delle ombre (1-4)

## Stato e obiettivo

Fase 22 (1-3), 22.1 (ingresso fisico nel portale), 22.2 (mappa viva): completate e verificate nei rispettivi report presenti nel progetto. Implementare ora esclusivamente **forest-04**, quarto schema dei dieci della Foresta dei Sussurri (quattro mondi, dieci schemi ciascuno, boss sul decimo). Non iniziare 1-5, altri mondi o boss.

La palude è una **zona bassa della stessa Foresta dei Sussurri**, non un bioma nuovo. Identici tileset, parallax, vegetazione, nemici, portale, animazioni, HUD, palette, fisica, musica e ambienti audio. L'immagine `base/forest-04-mockup.png` è un concept panoramico, non un fondale da importare, non una mappa collisioni e non un nuovo spritesheet. Le posizioni canoniche sono nel JSON. Riutilizzare le animazioni complete originali, comprese avvertenza/crollo del ponte e avvertenza/estensione delle spine. Fluidità continua a delta-time, nessun timer indipendente o animazione a scatti.

**Focus di game design:** tempismo, risparmio di luce, ripari e percorsi permanenti. Il riferimento V2 attribuisce 2/5 e quattro santuari a forest-04; mantieni 2/5 inizialmente, calibra col playtest senza alterare la mappa. Il vecchio master design proponeva di studiare nebbia drenante e affondamento; non introdurli ora. Le due pozze sono **decorazioni**, non acqua fisica, non piattaforme, non drenaggio. Niente nuova regola energetica; eventuali meccaniche nuove saranno decise separatamente. Difficoltà deve crescere dal tempismo, non dall'obbligo di consumare energia.

## Dati del nuovo schema

| Voce | Valore |
|---|---|
| ID / mondo | `forest-04` / `forest` |
| Dimensioni | 5600 × 800 pixel logici, viewport 960 × 540 |
| Energia iniziale | 50, Scintilla |
| Santuari | 4, tutti su terreno permanente; checkpoint sicuri |
| Terreno e supporti | 7 segmenti solidi, 19 one-way statiche (incluse 2 di recupero) |
| Meccanismi | 2 ponti fragili, 4 gruppi di spine sfalsate, 2 piante foglia facoltative |
| Nemici | 6 terrestri, 4 volanti, solo nemici della foresta già registrati |
| Frammenti | 41 pickup (10/25/50), alcuni facoltativi sui rami o in recupero |
| Vegetazione | 33 decorazioni esistenti, riuso animazioni |
| Portale | x 5450, y 600, scala .74, supporto g07, 4/4 richiesto |
| Ricordo | forest-memory-04: Il riflesso, 16 secondi, due riquadri/caption |

### Ritmo e sezioni (x in pixel mondo)

1. **0–1150 — La riva delle radici.** Partenza sicura x120/y600; luce prima dei nemici e normale varco 100 px. Ripiani bassi consentono di evitare Ombre/Guscio. Prima fiammella x1080, checkpoint x1015.
2. **1150–1640 — Il ponte che scricchiola.** Bridge A x1465 (varco 1390..1540). Il centro è dinamico, supporto reale da manifest; non duplicarlo. Dopo preavviso e crollo, scendi sul ramo permanente r01, x1390..1540 a y665, poi risali 65 px. Il ponte non è obbligatorio per la progressione. Nessun nemico o pericolo sul recupero.
3. **1640–2530 — Il respiro delle spine.** Spikes A x1785 e B x2140 con fasi sfalsate. Appoggi statici u01..u05, piano sicuro dei rami sopra le punte estese (u02/u04 a y530). Attendi in aree protette o usa i ripiani alti; nessun attraversamento forzato durante una finestra di danno. Se sei tornato indietro per una luce, tutto è percorribile in senso inverso.
4. **2530–3460 — L'isola delle fiammelle.** Seconda luce x2700, checkpoint x2635, pickup da 50 x2795; pattuglie dopo il rifugio, due rami facoltativi. Bridge B x3385 (varco 3310..3460), recupero r02 identico. Nessuna dipendenza dagli attacchi, nessuna trappola sovrapposta al ponte.
5. **3460–4390 — Il riflesso nascosto.** Terza luce x3660, checkpoint x3585 su g05. Spikes C x4010 con bypass b01..b03, riserve in zona sicura. Ultimo salto ordinario 110 px.
6. **4390–5600 — La riva silenziosa.** Spikes D x4560, bypass c01..c03. Quarta luce x4870, checkpoint x4810; varco semplice 100 px, poi g07 completamente senza nemici o trappole. Portale fisico 22.1 a x5450, vittoria solo con ingresso reale e 4/4.

Salti verificati offline con fisica esistente: 32 collegamenti statici, 64 direzioni, margine orizzontale nominale minimo 38 px (margine piedi 18 per lato). Controllato con il vero compilatore dati e gli InteractiveSystem/PortalEntryMotion attualmente installati. Il calcolo geometrico non sostituisce la prova giocata: verifica salti reali, astuzie, hitbox, clipping, animazioni e posizione effettiva dei rami. I danni e la velocità restano quelli esistenti.

## Frammento di storia (1-4 → 1-5)

**Il riflesso**. Piccolo specchio d'acqua nella stessa foresta, luce lontana nel riflesso scuro. Nuova illustrazione originale 1672×941 senza Ember dipinto; il player di ricordi sovrappone il vero sprite di Ember (idle Scintilla) sul ripiano a x=.26 y=.685. Parte solo dopo vittoria reale; stesso playback, audio e skip, nessuna voce o nuovo brano. I due beat sono 7,5 s e 8,5 s:

> Nel riflesso, Ember intravide una luce dentro l'ombra.

> Forse non tutto ciò che si era spento era perduto.

Lore invariata: la causa del Grande Silenzio resta ignota; Ember muto, non predestinato, nessun antagonista definito. Il prossimo luogo è il Tempio Dimenticato, ma non registrarlo né implementarlo ora. Le caption in-game fornite in `forest-04-story.json` sono non bloccanti e associate a eventi reali.

## Installazione manuale (utente)

Estrarre lo ZIP direttamente in `D:\work\emberfall`. I nove file sono già disposti nelle rispettive cartelle; nessuna sottocartella wrapper; nessun file originale sovrascritto. Cursor non deve estrarli o spostarli.

| Percorso | Funzione |
|---|---|
| `base/EMBERFALL_FASE_23_LAYOUT_E_PROMPT.md` | Documento di fase e prompt |
| `base/forest-04-mockup.png` | Concept 2172×724, riferimento visivo soltanto |
| `assets/worlds/forest/levels/forest-04.json` | Layout canonico |
| `assets/worlds/forest/story/forest-04-story.json` | Cue storia in-game |
| `assets/worlds/forest/story/interludes/forest-memory-04/manifest.json` | Ricordo 04 |
| `assets/worlds/forest/story/interludes/forest-memory-04/reflection-in-shadow.png` | Fondale del ricordo |
| `js/levels/forest04.js` | Adattatore compilatore, next null |
| `js/render/ForestPoolRenderer.js` | Effetto 2D decorativo locale, culling/reducedMotion |
| `tools/validate-forest-04.mjs` | Controlli automatici su engine e dati reali |

## Prompt operativo dettagliato per Cursor

### 1 — Controlli preliminari

Lavora esclusivamente nel progetto esistente. Leggi README, `PLAYTEST.md`, i report 22, 22.1 e 22.2. Non ripristinare file vecchi: portale ingresso fisico e mappa viva sono già integrate. Esegui `node tests/run.js` come baseline prima di aggiornare gli assert. Esegui `node tools/validate-forest-04.mjs` dalla root; devono risultare **83 controlli** dopo estrazione (82 in staging contro progetto originale + uno import del nuovo modulo), con 64 salti in doppio senso. Se qualcosa fallisce, risolvi l'incompatibilità, non disabilitare test.

### 2 — Integrazione livello e meccanismi

Riusa `compileForestLevel` e l'adattatore `forest04.js` fornito. Non riscrivere il motore e non usare coordinate hardcoded ricopiate da 1-1. Ogni piattaforma deve corrispondere al campo collisione; supporti r01/r02 statici, bridgeA/bridgeB tramite `InteractiveSystem` e atlas originali, virtualSupport nel JSON per verifica e non per collider aggiuntivo. Usa phaseOffsetSeconds dei quattro gruppi di spine, manifest originale, danno e invulnerabilità esistenti, preavviso non dannoso, estensione in sincrono con sprite. I rami che bypassano le spine devono restare raggiungibili anche da fermo su terreno, in entrambi i sensi. Le piante leaf sono opzionali: non renderle obbligatorie.

Mantieni HUD 0/4, luce globale progressiva 1/4…4/4, checkpoint per ogni nuovo santuario sul suolo, 50 energia iniziale, raccolte una sola volta e reset/replay secondo comportamento già esistente. La riserva da 50 arriva dopo seconda fiammella, non spostarla prima del checkpoint. Non aggiungere trappole vicino ai checkpoint o all'uscita. Nessun boss, nessun sigillo obbligatorio, nessun attacco indispensabile. Il test a energia zero deve dimostrare che il movimento e i santuari non richiedono attacchi; evitare i nemici con un percorso reale. Se una situazione di contatto spegne Ember, il respawn deve funzionare come prima.

### 3 — Piccole pozze animate, solo estetica

`forest04` esporta `visualPools`, due rettangoli **dentro i recessi sotto i rami di recupero**, senza collider. Il JSON e il renderer non inventano meccaniche di nuoto o nebbia. Disegnare con camera X/Y, tempo già esistente e globalLight. In `Game.js` importa `drawForestPools` dal nuovo modulo e, subito dopo `this.world.drawPlatforms(...)` nell'attuale passaggio render e prima di `this.world.drawForeground(...)`, aggiungi:

```js
if (this.level?.schemeId === 'forest-04') {
  drawForestPools(ctx, camera, this.level.visualPools, {
    time: this.time,
    globalLight: light,
    reducedMotion: this.reducedFx,
    viewW: CONFIG.canvas.width,
    viewH: CONFIG.canvas.height,
  });
}
```

È un solo passaggio visuale (non inserire in tileCache statica né in un secondo RAF); deve essere cullato, nessun canvas su tutta la mappa né loop indipendenti. L'acqua resta dietro personaggi e effetti, non copre la superficie calpestabile dei rami o le punte. In modalità ridotta il frame è statico; controlla pause, replay e reset, illuminazione e camera. Se le pozze poco visibili o eccessivamente chiare, calibra soltanto il renderer visuale in base agli screenshot, senza spostare collider o rappresentarle come appoggi praticabili. Preserva gli altri schemi: nessuna pozza nel mondo fuori 1-4.

### 4 — Catalogo, mappa e ricordo

- `js/worlds/forest/world.js`: estendi `schemes` a `['forest-01','forest-02','forest-03','forest-04']`.
- `js/worlds/catalog.js`: importa e registra `forest04`; conserva i precedenti. In `forest03.js` cambia solo `next` in `{ worldId: 'forest', schemeId: 'forest-04' }`; `forest04.next` rimane `null`. No link runtime a 05.
- Registra `forest-memory-04` in `js/systems/InterludeRegistry.js` usando `worldInterludeManifestPath('forest','forest-memory-04')`, `afterScheme:'forest-04'`, `plannedNextScheme:'forest-05'`. Verifica che il loader storia esistente carichi il nuovo `forest-04-story.json` dal catalogo. Non cambiare schema versione dei salvataggi né creare nuove memorie finte.
- V2 10 nodi e 4 mondi invariati; non modificare PNG, atlas, coordinate, percorsi o CSS di mappa viva. Nuova campagna: 1-1 disponibile, 1-2..1-4 locked finché precedenti realmente completati. Salvataggio preesistente 3/10: 1-4 disponibile, dopo vittoria 4/10; 1-5..1-10 planned/non avviabili, boss solo 1-10. Il nuovo tratto di mappa si accende con la transizione 22.2, ma solo quando il nodo successivo realizzato è davvero raggiungibile. Non illuminare tratti verso 1-5 ancora non registrato.
- Alla vittoria 1-4 con ingresso reale nel portale, si sblocca il ricordo 04 soltanto dopo tutte e quattro le fiammelle, mantenendo il nuovo cinematismo 22.1 (approach, absorb, alpha zero, fade, commit una volta). Autoplay la prima volta, skip/fine coerenti, replay dalla mappa. Sola quarta fiammella non deve sbloccare ricordo o vittoria. Dopo 1-4 mostra Mappa/Rigioca/Menu, non Prossimo schema fittizio. Dopo 1-3 ora Prossimo schema reale 1-4. Doppio click non deve iniziare due run.
- Aggiorna i cache bust degli import modificati per catena `index.html` → main → Game/catalog → world/forest03/forest04/registry, senza perdere query string o link CSS delle fasi 22.1/22.2. Asset HTTP sul dominio già esistente. Non riavviare server.

### 5 — Regressioni e collaudo

Esegui tutti i test originali, il validatore, e aggiungi test in `tests/forest04.test.js` + registrazione in `tests/run.js`. Verifica la nuova istanza export, quantità, 4 checkpoint safe, portal 22.1, bridge due instanze (quando attivo, warning/crollo/frame 9, niente collider duplicato, reset), spike quattro istanze e fasi, recupero dove entrambi sono rotti, pool visuali senza colliders, reducedMotion, energia iniziale, storia e mappa. Mantieni i test che provano registro incompleto, prerequisiti falsi/campagna non valida e livelli futuri non registrati. Aggiorna solo le affermazioni obsolete su catalogo reale, numero schemi e memorie, 1-4 planned → locked/available/completed, `forest03.next`, nessuna 1-5. Non eliminare assert di sicurezza della mappa viva e portale.

Playtest REALE secondo `PLAYTEST.md` (solo `http://emberfall.local`, stessa origine/scheda, NON Page.reload, niente localhost, niente restart server, non azzerare salvataggio reale). Controlla:

1. Apri mappa dopo campagna 3/10: 1-4 disponibile, tratto 1-3→1-4 acceso, selettore/animazioni nuovi; UI mostra quattro santuari e difficoltà. 1-5 fino a 1-10 non avviabili. Avvia 1-4 da mappa.
2. Spawn energia 50, HUD 0/4, asset e animazioni fluide, livello non ambientato in nuovo mondo, nessun falso collider; cue pertinenti e non bloccanti.
3. Raggiungi prima luce, fai crollare Bridge A camminandoci/sostando; verifica warning, realtà crollo e risalita r01 dopo centro rotto. Prova salto inverso, non teletrasportare Ember. Ripeti per Bridge B (r02). Verifica che le due pozze siano solo visuali e non causino danno/drenaggio o appoggi.
4. Attraversa A/B/C/D: osserva preavviso, fase retratta/estesa e danno soltanto quando tocca spike attiva; percorri i bypass statici (almeno una run o tratto usando tutti i bypass senza attacchi), prova anche almeno una traversata temporizzata a terra. Verifica zero energia mediante fixture non persistente e attraversamento in assenza di attacchi, non forzare stato vittoria. Il test geometrico offline non basta. Correggi localmente layout solo se un punto reale è ingiocabile; se modifichi, documenta misura e motivo e riesegui validatore/test. Non aumentare salto/velocità/danno/costi globali.
5. Santuari da 0/4 a 4/4; prova morte/respawn nei quattro checkpoint, sicurezza, raccolte ed energia coerenti con motore, ritorno a luce saltata, camera X/Y (nessun taglio/trappola invisibile), attacchi X e C facoltativi su nemici esistenti. Ritorno su ponte rotto prima del reset (non solo test fixture).
6. Portale locked se mancano fiammelle; dopo 4/4 ingresso fisico animato, dissolvenza dopo assorbimento, commit una volta, nuovo ricordo due beat, skip e replay; mappa 4/10, 1-5 planned, nessun Prossimo schema dopo 04. Rigioca 04: 50, HUD 0/4, bridge ricostruiti, effetti resettati. Rivedi 1-3 e verifica ora passaggio reale a 1-4; 1-1, 1-2, 1-3 restano integri.
7. Test riduci movimento/lampi e audio ambientale stesso mondo; nessun errore console/404, animazioni non bloccano input, mappa e portale mantenuti. Screenshot della pozza, warning ponti, ponte rotto/recupero, spine e bypass, 4 checkpoint, ingresso portale, ricordo e mappa. Indica test in browser versus fixture; non falsificare esiti e non chiamare fase completata se manca il collaudo.

### 6 — Consegna

Scrivi `base/EMBERFALL_FASE_23_REPORT.md` con file modificati, risultati del validatore e suite, playtest effettivi, screenshot e note su fluidità/camera, verifica ponti trappole e bypass, progressione mappa/ricordo, eventuali limiti o aggiustamenti. Aggiorna README solo dopo verifiche. Attendi conferma dell'utente prima di passare a 1-5 (fase 24).

## Prompt breve da incollare

Leggi integralmente `base/EMBERFALL_FASE_23_LAYOUT_E_PROMPT.md`. I file sono stati estratti manualmente nelle rispettive cartelle definitive. Implementa esclusivamente fase 23 forest-04, La palude delle ombre, riusando gli asset e la fisica della Foresta dei Sussurri. Integra i ponti fragili, le quattro spine temporizzate, i bypass e recuperi permanenti, le pozze animate puramente decorative e i quattro santuari. Registra schema e memoria 04, collega forest03.next a forest04, preserva 22.1 e 22.2. Esegui validatore, suite di regressione e playtest reale secondo PLAYTEST.md. Cura animazioni fluide, no nuovi biomi, niente dreni/nuoto/boss. Crea `base/EMBERFALL_FASE_23_REPORT.md`. Non procedere con fase 24.
