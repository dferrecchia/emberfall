# EMBERFALL — Verifica geometrica preliminare

**Non è un playtest della fisica reale.** Controllo dati, appoggi, salti teorici a velocità costante, margine geometrico nominale, presenza di percorsi alternativi ed economia dei frammenti. Non verifica accelerazione, ostacoli durante le traiettorie, collisioni dinamiche, camera reale o difficoltà percepita.

- Apice teorico: 92.0 px; distanza teorica stessa quota: 184.0 px; margine per bordo: 18 px.
- 17 piattaforme (inclusa una mobile), 7 interattivi, 35 pickup, 9 nemici, 3 fiammelle.
- Risorse sul percorso principale: 475 unità; deviazioni: 180; totale potenziale: 655 (non simultaneo, cap 400).
- Energia iniziale + pickup nominali prima del primo incontro: 115; prima del raggio: 210 (senza spese/danni).
- Riserva immediata prima del coro: 100 (mega onda di riferimento 80, nessun obbligo di usarla).
- Checkpoint: supporti, margini e intervalli di pattuglia terrestri controllati. Spawn sicuro reale da validare nel motore.
- Percorso con il ponte già crollato: connesso tramite bridgeRecovery. Fiammelle raggiungibili senza il ramo opzionale.
- Inquadratura mega di riferimento contiene tutti e quattro i nemici e i loro intervalli orizzontali; la camera effettiva può differire.

| Da | A | Tipo | Gap | Salita | Portata teorica | Gap + margini | Margine residuo |
|---|---|---|---:|---:|---:|---:|---:|
| g01 | g02 | main | 90 | 0 | 184 | 126 | 58 |
| g02 | g03 | main | 90 | 0 | 184 | 126 | 58 |
| g03 | g04 | main | 90 | 0 | 184 | 126 | 58 |
| g04 | bridge-center | main | 0 | 0 | 184 | 36 | 148 |
| bridge-center | g05 | main | 0 | 0 | 184 | 36 | 148 |
| g04 | bridgeRecovery | recovery | 0 | -65 | 212 | 36 | 176 |
| bridgeRecovery | g05 | recovery | 0 | 65 | 142 | 36 | 106 |
| g05 | g06 | main | 90 | 0 | 184 | 126 | 58 |
| g06 | g07 | main | 90 | 0 | 184 | 126 | 58 |
| g02 | u01 | optional | 0 | 55 | 150 | 36 | 114 |
| u01 | u02 | optional | 40 | 50 | 154 | 76 | 78 |
| u02 | u03 | optionalGate | 30 | 50 | 154 | 66 | 88 |
| u03 | u04 | optional | 40 | -50 | 206 | 76 | 130 |
| u04 | u05 | optional | 35 | -50 | 206 | 71 | 135 |
| u05 | g03 | optional | 0 | -55 | 208 | 36 | 172 |
| g05 | spikeBypassLeft | optional | 0 | 50 | 154 | 36 | 118 |
| spikeBypassLeft | spikeBypassRight | optional | 105 | 0 | 184 | 141 | 43 |
| spikeBypassRight | g05 | optional | 0 | -50 | 206 | 36 | 170 |
| g06 | movingExit | optionalMoving | 0 | 55 | 150 | 36 | 114 |
| movingExit | g07 | optionalMoving | 35 | -55 | 208 | 71 | 137 |

Tutti i controlli sopra superati. Rami facoltativi: verificare l'apertura reale del varco, la quota della pianta fotosensibile, la traiettoria della piattaforma mobile e il bypass delle spine. Non modificare la fisica per forzare il layout: adeguare il layout se l'engine diverge.