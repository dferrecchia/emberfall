import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHARED_ASSETS } from '../js/core/AssetPaths.js';
import { CONFIG } from '../js/config.js';
import { forest01 } from '../js/levels/forest01.js';
import { forest02 } from '../js/levels/forest02.js';
import { forest03 } from '../js/levels/forest03.js';
import { forest04 } from '../js/levels/forest04.js';
import { forest05 } from '../js/levels/forest05.js';
import { forest06 } from '../js/levels/forest06.js';
import { forest07 } from '../js/levels/forest07.js';
import { forest08 } from '../js/levels/forest08.js';
import { forest09 } from '../js/levels/forest09.js';
import { forest10 } from '../js/levels/forest10.js';
import { forestWorld } from '../js/worlds/forest/world.js';
import { LevelManager } from '../js/worlds/LevelManager.js';
import { WorldManager } from '../js/worlds/WorldManager.js';
import { EnemyRegistry } from '../js/enemies/EnemyRegistry.js';
import { registerForestEnemies } from '../js/enemies/forestEnemies.js';
import { createDefaultSettings, normalizeSettings } from '../js/systems/Settings.js';

import { AudioSystem } from '../js/systems/Audio.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

export async function runMenuTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  const EmberMenu = require('../assets/shared/menu/menu.js');
  const EmberMenuScene = require('../assets/shared/menu/menu-scene.js');

  check('asset menu condivisi, niente preview-assets, sprite Ember non duplicati', () => {
    const files = [
      `${SHARED_ASSETS.menu}/emberfall-logo.png`,
      `${SHARED_ASSETS.menu}/menu-forest.png`,
      `${SHARED_ASSETS.menu}/menu-panels.png`,
      `${SHARED_ASSETS.menu}/menu.json`,
      `${SHARED_ASSETS.menu}/menu.js`,
      `${SHARED_ASSETS.menu}/menu-scene.js`,
      `${SHARED_ASSETS.menu}/menu.css`,
      `${SHARED_ASSETS.ember}/ember-scintilla.png`,
      `${SHARED_ASSETS.ember}/sprites.json`,
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    assert(!existsSync(join(root, 'assets/shared/menu/preview-assets')), 'preview-assets non importati');
    assert(!existsSync(join(root, 'assets/shared/menu/ember-scintilla.png')), 'sprite Ember non duplicato nel menu');
    assert(!existsSync(join(root, 'assets/worlds/forest/menu/menu.json')), 'menu non duplicato nella foresta');
    assert(!existsSync(join(root, 'assets/worlds/forest/backgrounds/menu-forest.png')), 'fondale menu non usato come parallax');
    const manifest = JSON.parse(readFileSync(join(root, `${SHARED_ASSETS.menu}/menu.json`), 'utf8'));
    assert(manifest.scope === 'shared', 'scope shared');
    assert(manifest.logo.width === 2172 && manifest.logo.height === 724, 'logo originale');
    assert(manifest.backdrop.file === 'menu-forest.png', 'fondale menu');
    assert(manifest.frames.normal.join(',') === '18,72,730,178', 'cornice normale misurata');
    assert(manifest.frames.hover[0] === 786 && manifest.frames.pressed[1] === 389, 'stati hover e pressione');
    assert(EmberMenu.manifest.frames.panel[2] === 730, 'skin usa rettangoli individuali');
    assert(typeof EmberMenu.mount === 'function' && typeof EmberMenuScene.create === 'function', 'API skin');
  });

  check('Level Manager espone solo gli schemi realmente registrati', () => {
    const worlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    worlds.register(forestWorld);
    const registry = new EnemyRegistry();
    registerForestEnemies(registry);
    const levels = new LevelManager(worlds, registry);
    levels.register(forest01);
    levels.register(forest02);
    levels.register(forest03);
    levels.register(forest04);
    levels.register(forest05);
    levels.register(forest06);
    levels.register(forest07);
    levels.register(forest08);
    levels.register(forest09);
    levels.register(forest10);
    const entries = levels.menuEntries();
    assert(entries.length === 10, 'dieci schemi reali');
    assert(entries[0].id === 'forest-01', 'id reale');
    assert(entries[0].worldId === 'forest', 'mondo reale');
    assert(entries[0].worldName === 'Foresta dei Sussurri', 'nome mondo');
    assert(entries[0].available && entries[0].unlocked, 'disponibile');
    assert(entries[1].id === 'forest-02' && entries[1].title === 'Il labirinto delle radici', 'secondo schema');
    assert(entries[1].available && entries[1].unlocked === false, '02 bloccato senza 01');
    assert(levels.findById('forest-01') === forest01, 'ricerca per id');
    assert(levels.findById('forest-02') === forest02, 'forest-02 registrato');
    assert(levels.findById('forest-03') === forest03, 'forest-03 registrato');
    assert(entries[2].id === 'forest-03' && entries[2].title === 'Le chiome danzanti', 'terzo schema');
    assert(entries[2].available && entries[2].unlocked === false, '03 bloccato senza 01+02');
    assert(levels.findById('forest-04') === forest04, 'forest-04 registrato');
    assert(entries[3].id === 'forest-04' && entries[3].title === 'La palude delle ombre', 'quarto schema');
    assert(entries[3].available && entries[3].unlocked === false, '04 bloccato senza 01+02+03');
    assert(levels.findById('forest-05') === forest05, 'forest-05 registrato');
    assert(entries[4].id === 'forest-05' && entries[4].title === 'Il tempio dimenticato', 'quinto schema');
    assert(entries[4].available && entries[4].unlocked === false, '05 bloccato senza 01..04');
    assert(levels.findById('forest-06') === forest06, 'forest-06 registrato');
    assert(entries[5].id === 'forest-06' && entries[5].title === 'Il Sentiero delle Ombre', 'sesto schema');
    assert(entries[5].available && entries[5].unlocked === false, '06 bloccato senza 01..05');
    assert(levels.findById('forest-07') === forest07, 'forest-07 registrato');
    assert(entries[6].id === 'forest-07' && entries[6].title === 'La Radura Perduta', 'settimo schema');
    assert(entries[6].available && entries[6].unlocked === false, '07 bloccato senza 01..06');
    assert(levels.findById('forest-08') === forest08, 'forest-08 registrato');
    assert(entries[7].id === 'forest-08' && entries[7].title === 'La Selva Spezzata', 'ottavo schema');
    assert(entries[7].available && entries[7].unlocked === false, '08 bloccato senza 01..07');
    assert(levels.findById('forest-09') === forest09, 'forest-09 registrato');
    assert(entries[8].id === 'forest-09' && entries[8].title === 'Il Cuore Corrotto', 'nono schema');
    assert(entries[8].available && entries[8].unlocked === false, '09 bloccato senza 01..08');
    assert(levels.findById('forest-10') === forest10, 'forest-10 registrato');
    assert(entries[9].id === 'forest-10' && entries[9].unlocked === false, '10 bloccato senza 01..09');
    assert(levels.next(forest01)?.schemeId === 'forest-02', 'successivo reale');
    assert(levels.next(forest02)?.schemeId === 'forest-03', 'successivo verso 03');
    assert(levels.next(forest03)?.schemeId === 'forest-04', 'successivo verso 04');
    assert(levels.next(forest04)?.schemeId === 'forest-05', 'successivo verso 05');
    assert(levels.next(forest05)?.schemeId === 'forest-06', 'successivo verso 06');
    assert(levels.next(forest06)?.schemeId === 'forest-07', 'successivo verso 07');
    assert(levels.next(forest07)?.schemeId === 'forest-08', 'successivo verso 08');
    assert(levels.next(forest08)?.schemeId === 'forest-09', 'successivo verso 09');
    assert(levels.next(forest09)?.schemeId === 'forest-10', 'successivo verso 10');
    assert(levels.next(forest10) === null, 'nessun successivo dopo 10');
    assert(levels.canStart('forest', 'forest-01'), 'forest-01 avviabile');
    assert(!levels.canStart('forest', 'forest-02'), 'forest-02 non avviabile senza 01');
    assert(levels.canStart('forest', 'forest-02', { completed: new Set(['forest-01']) }), 'forest-02 dopo 01');
    assert(!levels.canStart('forest', 'forest-03', { completed: new Set(['forest-01']) }), 'forest-03 non avviabile senza 02');
    assert(levels.canStart('forest', 'forest-03', { completed: new Set(['forest-01', 'forest-02']) }), 'forest-03 dopo 01+02');
    assert(!levels.canStart('forest', 'forest-04', { completed: new Set(['forest-01', 'forest-02']) }), 'forest-04 non avviabile senza 03');
    assert(levels.canStart('forest', 'forest-04', { completed: new Set(['forest-01', 'forest-02', 'forest-03']) }), 'forest-04 dopo 01+02+03');
    assert(!levels.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03']) }), 'forest-05 non avviabile senza 04');
    assert(levels.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04']) }), 'forest-05 dopo 01..04');
    assert(!levels.canStart('forest', 'forest-06', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04']) }), 'forest-06 non avviabile senza 05');
    assert(levels.canStart('forest', 'forest-06', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05']) }), 'forest-06 dopo 01..05');
    assert(!levels.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05']) }), 'forest-07 non avviabile senza 06');
    assert(levels.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06']) }), 'forest-07 dopo 01..06');
    assert(!levels.canStart('forest', 'forest-08', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06']) }), 'forest-08 non avviabile senza 07');
    assert(levels.canStart('forest', 'forest-08', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07']) }), 'forest-08 dopo 01..07');
    assert(!levels.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07']) }), 'forest-09 non avviabile senza 08');
    assert(levels.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), 'forest-09 dopo 01..08');
    const completed = levels.menuEntries({ completed: new Set(['forest-01']) });
    assert(completed[0].completed === true, 'completamento di sessione');
    assert(completed[1].unlocked === true, '02 sbloccato dopo 01');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: ['forest-01'] });
    const isolated = new LevelManager(isolatedWorlds, registry);
    isolated.register(forest01);
    assert(isolated.menuEntries().length === 1, 'fixture isolata un solo schema');
    assert(!isolated.canStart('forest', 'forest-02', { completed: new Set(['forest-01']) }), 'fixture 02 assente');
  });

  check('preferenze musica, effetti e movimento ridotto restano in 0–1', () => {
    const defaults = createDefaultSettings();
    assert(defaults.music === CONFIG.audio.music, 'musica default');
    assert(defaults.effects === CONFIG.audio.sfx, 'effetti default');
    const clamped = normalizeSettings({ music: 4, effects: -1, reducedMotion: 1 }, defaults);
    assert(clamped.music === 1 && clamped.effects === 0 && clamped.reducedMotion === true, 'clamp');
    const audio = new AudioSystem();
    audio.setMusicVolume(0.2);
    audio.setSfxVolume(0.9);
    assert(audio.musicVolume === 0.2 && audio.sfxVolume === 0.9, 'volumi separati');
    const skin = EmberMenu.normalizeSettings({ music: 0.42, effects: 0.1, reducedMotion: true });
    assert(skin.music === 0.42 && skin.effects === 0.1 && skin.reducedMotion, 'skin settings');
  });

  check('la UI non sblocca schemi e nasconde il successivo se assente', () => {
    const levels = EmberMenu.normalizeLevels([
      { id: 'forest-01', title: 'Schema 1', worldId: 'forest', worldName: 'Foresta dei Sussurri', available: true, unlocked: true },
    ]);
    assert(EmberMenu.firstPlayable(levels).id === 'forest-01', 'primo giocabile');
    assert(!EmberMenu.playable({ id: 'x', available: false, unlocked: true }), 'non disponibile');
    assert(!EmberMenu.playable({ id: 'y', available: true, unlocked: false }), 'bloccato');
  });

  return results;
}
