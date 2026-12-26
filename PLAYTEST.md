# Playtest EMBERFALL — regole per l'agente

Queste note servono a non ripetere gli errori già visti durante i test in browser.

## URL principale

Il gioco si testa **solo** su:

`http://emberfall.local`

Regole:

- Resta sempre su questo URL per tutta la sessione di playtest.
- Non passare a `http://localhost/emberfall/`, `http://localhost:8000`, `http://localhost:8080` o altri host, salvo richiesta esplicita dell'utente.
- Non cambiare scheda o origine a metà test.
- Prima di ogni controllo, verifica che `location.href` inizi con `http://emberfall.local`.
- Se la scheda non è su `http://emberfall.local`, torna lì e riparti da quella pagina.

## Server

- Laragon e Apache sono gestiti dall'utente.
- Non riavviare Apache, `httpd` o Laragon se l'utente non lo chiede.
- Se `http://emberfall.local` non risponde, fermati e dillo. Non cercare un altro URL di ripiego.

## Cache dei moduli

I file JS sono moduli ES. Il browser può tenere in memoria una versione vecchia anche dopo un reload normale.

Prima di dichiarare un test fallito:

1. Apri `http://emberfall.local` con `browser_navigate` sulla stessa URL, anche con un query param nuovo se serve.
2. Controlla che gli oggetti in partita corrispondano al codice sul server, per esempio che i nemici abbiano `animator`.
3. Se il server ha il codice nuovo e la partita no, è cache: ricarica la stessa URL principale, non cambiare host.

Divieto assoluto: non usare mai `browser_cdp` con `Page.reload`. Nel browser interno di Cursor quel comando ricarica tutta la finestra dell'IDE. Per un reload della sola pagina usa `browser_navigate` oppure `Runtime.evaluate` con `location.reload()`.

## Come chiudere un test

- Non interrompere un playtest dopo il menu. Entra in partita, esegui i controlli, poi fai il report.
- Non dichiarare i test finiti se manca la verifica in browser.
- Se un controllo si ferma, scrivi il punto esatto in cui si è fermato e riparti da lì sulla stessa URL.
- I test automatici (`node tests/run.js`) non sostituiscono il playtest su `http://emberfall.local`.
