import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHARED_ASSETS } from '../js/core/AssetPaths.js';
import { createDefaultSettings, loadSettings, normalizeSettings, saveSettings } from '../js/systems/Settings.js';
import { LevelStory, matchesStoryCondition } from '../js/systems/LevelStory.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

export async function runStoryTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  const EmberIntro = require('../assets/shared/story/intro-player.js');
  const intro = JSON.parse(readFileSync(join(root, 'assets/shared/story/intro.json'), 'utf8'));
  const forestStory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-01-story.json'), 'utf8'));
  const emberManifest = JSON.parse(readFileSync(join(root, `${SHARED_ASSETS.ember}/sprites.json`), 'utf8'));

  check('asset del prologo presenti, niente demo HTML e sprite Ember non duplicati', () => {
    const files = [
      'assets/shared/story/intro.json',
      'assets/shared/story/intro-player.js',
      'assets/shared/story/intro.css',
      'assets/shared/story/LORE_EMBERFALL.md',
      'assets/shared/story/illustrations/01-cuore-del-mondo.png',
      'assets/shared/story/illustrations/02-grande-silenzio.png',
      'assets/shared/story/illustrations/03-risveglio.png',
      'assets/worlds/forest/story/forest-01-story.json',
      `${SHARED_ASSETS.ember}/ember-scintilla.png`,
      `${SHARED_ASSETS.ember}/sprites.json`,
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    assert(!existsSync(join(root, 'assets/shared/story/preview.html')), 'demo HTML non importata');
    assert(!existsSync(join(root, 'assets/shared/story/ember-scintilla.png')), 'sprite Ember non duplicato nella storia');
    assert(!existsSync(join(root, 'assets/EMBERFALL_STORIA_INTRO')), 'nessuna cartella zip residua');
  });

  check('prologo: 4 scene, 25,5 s, 3 fondali, ultime due sullo stesso sfondo', () => {
    assert(intro.id === 'emberfall-prologue', 'id prologo');
    assert(intro.targetLevel === 'forest-01', 'target forest-01');
    assert(intro.durationSeconds === 25.5, 'durata 25,5');
    assert(intro.scenes.length === 4, '4 passaggi');
    assert(intro.audio.musicId === 'menu_theme' && intro.audio.voice === false, 'menu_theme senza voce');
    assert(intro.hero.lightLevel === 1, 'forma Scintilla');
    assert(intro.hero.anchor.x === 0.5 && intro.hero.anchor.y === 0.681, 'anchor radura');
    const images = [...new Set(intro.scenes.map((scene) => scene.image))];
    assert(images.length === 3, '3 fondali');
    assert(intro.scenes[2].image === intro.scenes[3].image, 'risveglio e promessa stesso fondale');
    const total = intro.scenes.reduce((sum, scene) => sum + scene.duration, 0);
    assert(Math.abs(total - 25.5) < 1e-9, 'somma durate');
    const tl = EmberIntro.timeline(intro);
    assert(tl.total === 25.5, 'timeline 25,5');
    assert(tl.at(0).scene.id === 'the-heart', 'inizio Cuore');
    assert(tl.at(6.8).scene.id === 'the-silence', 'Grande Silenzio');
    assert(tl.at(13.4).scene.id === 'the-last-ember', 'Risveglio');
    assert(tl.at(21).scene.id === 'the-promise', 'Promessa');
    assert(typeof EmberIntro.create === 'function', 'EmberIntro.create');
  });

  check('sprite forma I schema v2 con idle 0-3 e pivot misurati', () => {
    assert(emberManifest.schemaVersion === 2, 'schema v2');
    assert(emberManifest.lightForms['1'] === 'ember-scintilla.png', 'forma I');
    assert(emberManifest.animations.idle.frames.join(',') === '0,1,2,3', 'idle 0-3');
    const frames = emberManifest.sheets['ember-scintilla.png'].frames;
    for (const index of [0, 1, 2, 3]) {
      const frame = frames[index];
      assert(frame && frame.pivot && Number.isFinite(frame.pivot.x) && Number.isFinite(frame.pivot.y), `pivot ${index}`);
      assert(frame.w > 0 && frame.h > 0, `ritaglio ${index}`);
    }
  });

  check('flag introSeen migra nel salvataggio impostazioni esistente', () => {
    const defaults = createDefaultSettings();
    assert(defaults.introSeen === false, 'default non visto');
    const migrated = normalizeSettings({ music: 0.4, effects: 0.5, reducedMotion: false }, defaults);
    assert(migrated.introSeen === false, 'campo assente resta false');
    const memory = new Map();
    globalThis.localStorage = {
      getItem: (key) => (memory.has(key) ? memory.get(key) : null),
      setItem: (key, value) => memory.set(key, String(value)),
    };
    saveSettings({ music: 0.3, effects: 0.4, reducedMotion: true, introSeen: true });
    const loaded = loadSettings();
    assert(loaded.introSeen === true, 'persistito');
    assert(loaded.music === 0.3 && loaded.reducedMotion === true, 'preferenze conservate');
    const raw = JSON.parse(memory.get('emberfall.settings'));
    assert(raw.introSeen === true, 'un solo storage impostazioni');
    delete globalThis.localStorage;
  });

  check('narrazione forest-01: eventi reali, oncePerRun, frase finale', () => {
    assert(forestStory.levelId === 'forest-01', 'solo forest-01');
    assert(forestStory.narrativePresentation.blocking === false, 'non blocca');
    assert(forestStory.events.length === 5, '5 messaggi');
    const story = new LevelStory();
    story.load(forestStory);
    story.emit('levelEnter', { freshEntry: false, litCount: 0 });
    assert(!story.active && story.queue.length === 0, 'respawn non è entrata fresca');
    story.emit('levelEnter', { freshEntry: true, litCount: 0 });
    assert(story.active?.id === 'arrival', 'arrivo');
    story.emit('levelEnter', { freshEntry: true, litCount: 0 });
    assert(story.active?.id === 'arrival' && story.queue.length === 0, 'arrivo una sola volta');
    story.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    story.emit('sanctuaryLit', { newlyLit: true, litCount: 2 });
    story.emit('sanctuaryLit', { newlyLit: false, litCount: 2 });
    story.emit('sanctuaryLit', { newlyLit: true, litCount: 3 });
    assert(story.active?.id === 'arrival', 'primo messaggio attivo');
    assert(story.queue.map((entry) => entry.id).join(',') === 'first-light,second-light,third-light', 'coda 1-2-3');
    const finale = story.emit('levelComplete', { portalCrossed: true, litCount: 3 });
    assert(finale.includes('riaccendere le altre'), 'frase finale');
    story.emit('levelComplete', { portalCrossed: true, litCount: 2 });
    assert(story.completeText === finale, 'completamento richiede 3 fiammelle');
    story.resetRun();
    story.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    assert(story.active?.id === 'first-light', 'nuovo run riparte');
    assert(matchesStoryCondition({ litCount: 2, newlyLit: true }, { litCount: 2, newlyLit: true }), 'condizione reale');
  });

  check('coda narrativa: un messaggio alla volta, delay e fade', () => {
    const story = new LevelStory();
    story.load(forestStory);
    story.emit('levelEnter', { freshEntry: true });
    story.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    let snap = story.snapshot();
    assert(snap.visible === false, 'delay iniziale');
    story.update(0.9);
    snap = story.snapshot();
    assert(snap.visible && snap.text.includes('Foresta dei Sussurri'), 'primo testo');
    story.update(3.8);
    snap = story.snapshot();
    assert(snap.text.includes('Foresta dei Sussurri'), 'ancora il primo in fade');
    story.update(0.25);
    story.update(0.9);
    snap = story.snapshot();
    assert(snap.text.includes('La foresta ricorda'), 'secondo messaggio dopo la coda');
    story.cancel();
    snap = story.snapshot();
    assert(!snap.visible && !snap.text, 'cambio scena svuota la coda');
  });

  return results;
}
