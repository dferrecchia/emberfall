import { runEnergyTests } from './energy.test.js';
import { runCombatTests } from './combat.test.js';
import { runProgressionTests } from './progression.test.js';
import { runSanctuaryTests } from './sanctuary.test.js';
import { runTilesetTests } from './tileset.test.js';
import { runWorldTests } from './worlds.test.js';
import { runVegetationTests } from './vegetation.test.js';
import { runParallaxTests } from './parallax.test.js';
import { runVfxTests } from './vfx.test.js';
import { runHudTests } from './hud.test.js';
import { runInteractiveTests } from './interactives.test.js';
import { runCheckpointPortalTests } from './checkpoint-portal.test.js';
import { runMenuTests } from './menu.test.js';
import { runAudioTests } from './audio.test.js';
import { runStoryTests } from './story.test.js';
import { runInterludeTests } from './interlude.test.js';
import { runMapTests } from './map.test.js';
import { runForest02Tests } from './forest02.test.js';
import { runForest03Tests } from './forest03.test.js';
import { runForest04Tests } from './forest04.test.js';
import { runForest05Tests } from './forest05.test.js';
import { runForest06Tests } from './forest06.test.js';
import { runForest07Tests } from './forest07.test.js';
import { runForest08Tests } from './forest08.test.js';
import { runForest09Tests } from './forest09.test.js';
import { runForest10Tests } from './forest10.test.js';
import { runForestVerticalityTests } from './forest-verticality.test.js';
import { runInputTests } from './input.test.js';

const suites = [
  ['energy', runEnergyTests],
  ['combat', runCombatTests],
  ['progression', runProgressionTests],
  ['sanctuary', runSanctuaryTests],
  ['tileset', runTilesetTests],
  ['worlds', runWorldTests],
  ['vegetation', runVegetationTests],
  ['parallax', runParallaxTests],
  ['vfx', runVfxTests],
  ['hud', runHudTests],
  ['interactives', runInteractiveTests],
  ['checkpoint-portal', runCheckpointPortalTests],
  ['menu', runMenuTests],
  ['audio', runAudioTests],
  ['story', runStoryTests],
  ['interlude', runInterludeTests],
  ['map', runMapTests],
  ['forest02', runForest02Tests],
  ['forest03', runForest03Tests],
  ['forest04', runForest04Tests],
  ['forest05', runForest05Tests],
  ['forest06', runForest06Tests],
  ['forest07', runForest07Tests],
  ['forest08', runForest08Tests],
  ['forest09', runForest09Tests],
  ['forest10', runForest10Tests],
  ['forest-verticality', runForestVerticalityTests],
  ['input', runInputTests],
];

let failed = 0;
for (const [name, run] of suites) {
  try {
    const passed = await run();
    console.log(`OK  ${name}: ${passed.length} test`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL ${name}: ${err.message}`);
  }
}

if (failed) {
  process.exitCode = 1;
} else {
  console.log('Tutti i test sono passati.');
}
