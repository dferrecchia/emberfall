# EMBERFALL — Pacchetto audio, fase 15

## Dove copiare lo ZIP

Estrai tutto il contenuto di EMBERFALL_AUDIO.zip direttamente nella cartella `assets/` di EMBERFALL.
Non creare una cartella audio aggiuntiva e non estrarre nella root del progetto.
Il pacchetto contiene già i percorsi `shared/audio/` e `worlds/forest/audio/`.

Conferma la struttura:

    EMBERFALL/
      assets/
        shared/audio/
          audio-manifest.json
          PROMPT_CURSOR_AUDIO.md
          README_AUDIO.md
          music/
          stingers/
          sfx/
        worlds/forest/audio/
          music/
          ambience/
          sfx/

Poi apri `assets/shared/audio/PROMPT_CURSOR_AUDIO.md` e consegnalo a Cursor.

## Contenuto

3 loop (tema menu, tema foresta, ambiente foresta), 2 stinger e 27 effetti:
32 WAV PCM16 stereo, 48000 Hz, con gain suggeriti e durate nel manifest.
I suoni di menu, Ember, combattimento e UI sono condivisi; quelli specifici di foresta
restano in worlds/forest. I loop hanno una breve sovrapposizione testa/coda incorporata.

## Provenienza e verifica

Tutti i suoni sono ottenuti esclusivamente dai WAV originali consegnati per Emberfall.
Le modifiche sono ritaglio temporale, dissolvenze, bilanciamento di picco, crossfade di loop
e una variante temporale dell'onda. Nessun suono è stato sintetizzato o ricostruito.

Controlli completati: ZIP sorgente leggibile, 8 WAV originali decodificabili; 32 WAV
di uscita integri con durata, sample rate e livelli misurati; riferimenti e hash del manifest verificati.
Non è stato possibile ascoltare i WAV in questa sessione: l'idoneità musicale, la corrispondenza
percettiva dei singoli suoni e le giunzioni dei loop restano da confermare nel browser.
Alcune code si sovrapponevano nelle sequenze originali; per questo i relativi ritagli sono
esplicitamente indicati nel manifest. La carica e l'onda forte sono varianti ricavate dall'onda
mega; alcuni suoni di movimento e UI sono molto simili. Nessuna falsa promessa di suoni indipendenti.

Il boss resta posticipato. La fase asset può essere integrata; il collaudo uditivo e il test
effettivo nel gioco sono ancora da effettuare.
