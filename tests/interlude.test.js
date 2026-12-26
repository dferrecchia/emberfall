import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHARED_ASSETS, worldAssetPaths, worldInterludeManifestPath, worldLevelStoryPath } from '../js/core/AssetPaths.js';
import {
  CAMPAIGN_SCHEMA_VERSION,
  completeSchemeInCampaign,
  createDefaultCampaign,
  loadCampaign,
  markMemoryViewed,
  normalizeCampaign,
  saveCampaign,
} from '../js/systems/Campaign.js';
import {
  canTriggerSchemeCompletion,
  createInterludeRegistry,
  REGISTERED_INTERLUDES,
  shouldAutoplayMemory,
} from '../js/systems/InterludeRegistry.js';
import { loadSettings, saveSettings } from '../js/systems/Settings.js';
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
import { LevelManager } from '../js/worlds/LevelManager.js';
import { WorldManager } from '../js/worlds/WorldManager.js';
import { EnemyRegistry } from '../js/enemies/EnemyRegistry.js';
import { registerForestEnemies } from '../js/enemies/forestEnemies.js';
import { forestWorld } from '../js/worlds/forest/world.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function memoryStorage(initial = {}) {
  const memory = new Map(Object.entries(initial));
  return {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, String(value)),
    removeItem: (key) => memory.delete(key),
    memory,
  };
}

function createFakeDocument() {
  const listeners = { keydown: [], visibilitychange: [] };
  const elements = [];
  function createElement(tag) {
    const el = {
      tagName: String(tag).toUpperCase(),
      className: '',
      children: [],
      style: {},
      hidden: false,
      tabIndex: 0,
      textContent: '',
      attributes: {},
      parent: null,
      width: 0,
      height: 0,
      ownerDocument: null,
      classList: { toggle() {}, add() {}, remove() {} },
      setAttribute(name, value) { this.attributes[name] = String(value); },
      getAttribute(name) { return this.attributes[name]; },
      append(...nodes) { for (const node of nodes) { node.parent = this; this.children.push(node); } },
      replaceChildren() { this.children = []; },
      addEventListener() {},
      removeEventListener() {},
      remove() { this.parent = null; },
      focus() { doc.activeElement = this; },
      getContext() {
        return {
          setTransform() {},
          clearRect() {},
          fillRect() {},
          drawImage() { el._drawn = (el._drawn || 0) + 1; },
          save() {},
          restore() {},
          beginPath() {},
          arc() {},
          fill() {},
          createRadialGradient() { return { addColorStop() {} }; },
        };
      },
      querySelector(sel) {
        if (sel === 'button') return this.children.flatMap(walk).find((node) => node.tagName === 'BUTTON') || null;
        return null;
      },
    };
    el.ownerDocument = doc;
    elements.push(el);
    return el;
  }
  function walk(node) {
    return [node, ...(node.children || []).flatMap(walk)];
  }
  const doc = {
    hidden: false,
    activeElement: null,
    defaultView: null,
    createElement,
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
    removeEventListener(type, fn) {
      listeners[type] = (listeners[type] || []).filter((item) => item !== fn);
    },
    dispatch(type, event) {
      for (const fn of listeners[type] || []) fn(event);
    },
    elements,
    listeners,
  };
  return doc;
}

function installPlayerDom({ imageOk = true, heroOk = true } = {}) {
  const doc = createFakeDocument();
  const win = {
    devicePixelRatio: 1,
    Image: class {
      constructor() {
        this.naturalWidth = 0;
        this.onload = null;
        this.onerror = null;
      }
      set src(value) {
        this._src = value;
        const hero = String(value).includes('ember-');
        const ok = hero ? heroOk : imageOk;
        queueMicrotask(() => {
          if (!ok) {
            this.onerror?.();
            return;
          }
          this.naturalWidth = hero ? 1024 : 1672;
          this.naturalHeight = hero ? 1536 : 941;
          this.onload?.();
        });
      }
      decode() { return Promise.resolve(); }
    },
    requestAnimationFrame(fn) { return setTimeout(() => fn(performance.now()), 16); },
    cancelAnimationFrame(id) { clearTimeout(id); },
    setTimeout,
    clearTimeout,
    addEventListener(type, fn, opts) { doc.defaultView._listeners.push({ type, fn, opts }); },
    removeEventListener(type, fn) {
      doc.defaultView._listeners = doc.defaultView._listeners.filter((item) => item.fn !== fn);
    },
    ResizeObserver: class { observe() {} disconnect() {} },
    _listeners: [],
  };
  doc.defaultView = win;
  const host = doc.createElement('div');
  host.ownerDocument = doc;
  return { doc, win, host };
}

export async function runInterludeTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };
  const checkAsync = async (name, fn) => {
    await fn();
    results.push(name);
  };

  const EmberIntro = require('../assets/shared/story/intro-player.js');
  const EmberMenu = require('../assets/shared/menu/menu.js');
  const intro = JSON.parse(readFileSync(join(root, 'assets/shared/story/intro.json'), 'utf8'));
  const memory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-01/manifest.json'), 'utf8'));
  const forestStory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-01-story.json'), 'utf8'));
  const emberManifest = JSON.parse(readFileSync(join(root, `${SHARED_ASSETS.ember}/sprites.json`), 'utf8'));

  check('asset pilota presenti, storyboard solo in base, niente manifest finti', () => {
    const files = [
      'assets/worlds/forest/story/interludes/forest-memory-01/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-01/whisper-beneath-roots.png',
      'base/forest-storyboard-01-06.png',
      'base/EMBERFALL_FASE_19_STORYBOARD_E_PROMPT.md',
      'assets/shared/story/intro.json',
      'assets/worlds/forest/story/forest-01-story.json',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-02/manifest.json')), 'ricordo 02 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-02.json')), 'forest-02 registrato');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-03/manifest.json')), 'ricordo 03 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-03.json')), 'forest-03 registrato');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-04/manifest.json')), 'ricordo 04 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-04.json')), 'forest-04 registrato');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-05/manifest.json')), 'ricordo 05 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-05.json')), 'forest-05 registrato');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-06/manifest.json')), 'ricordo 06 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-06.json')), 'forest-06 registrato');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-07/manifest.json')), 'ricordo 07 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-07.json')), 'forest-07 registrato');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-08/manifest.json')), 'ricordo 08 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-08.json')), 'forest-08 registrato');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-09/manifest.json')), 'ricordo 09 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-09.json')), 'forest-09 registrato');
    assert(!existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-10')), 'nessun ricordo 10+');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-10.json')), 'forest-10 registrato');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-epilogue/manifest.json')), 'epilogo presente');
    assert(!existsSync(join(root, 'assets/shared/story/whisper-beneath-roots.png')), 'fondale non duplicato nello shared');
    const png = readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-01/whisper-beneath-roots.png'));
    assert(png.readUInt32BE(16) === 1672 && png.readUInt32BE(20) === 941, 'fondale 1672x941');
    const board = readFileSync(join(root, 'base/forest-storyboard-01-06.png'));
    assert(board.readUInt32BE(16) === 1448 && board.readUInt32BE(20) === 1086, 'storyboard reference');
  });

  check('manifest pilota: 2 beat, 14 s, etichette ricordo, plannedNextScheme non è target', () => {
    assert(memory.id === 'forest-memory-01', 'id');
    assert(memory.kind === 'interlude', 'kind');
    assert(memory.afterScheme === 'forest-01', 'dopo forest-01');
    assert(memory.plannedNextScheme === 'forest-02', 'metadato piano');
    assert(memory.targetLevel == null, 'nessun targetLevel da caricare');
    assert(memory.durationSeconds === 14, '14 secondi');
    assert(memory.scenes.length === 2, 'due beat');
    const total = memory.scenes.reduce((sum, scene) => sum + scene.duration, 0);
    assert(Math.abs(total - 14) < 1e-9, 'somma 14');
    const tl = EmberIntro.timeline(memory);
    assert(tl.total === 14, 'timeline 14');
    assert(tl.at(0).scene.id === 'the-whisper', 'primo beat');
    assert(tl.at(6.5).scene.id === 'the-path', 'secondo beat');
    assert(memory.scenes[0].image === memory.scenes[1].image, 'unico fondale');
    assert(memory.scenes.every((scene) => scene.image.startsWith('assets/worlds/forest/story/interludes/forest-memory-01/')), 'path root');
    assert(existsSync(join(root, memory.scenes[0].image)), 'fondale risolvibile');
    assert(memory.presentation.skipLabel === 'Salta ricordo', 'salta ricordo');
    assert(memory.presentation.label.includes('sussurro delle radici'), 'etichetta ricordo');
    assert(intro.presentation == null, 'prologo senza presentation custom');
    assert(memory.hero.lightLevel === 1 && memory.hero.animation === 'idle', 'Scintilla idle');
    assert(memory.hero.anchor.x === 0.26 && memory.hero.anchor.y === 0.685, 'anchor stimato');
    assert(memory.audio.voice === false, 'muto');
  });

  check('helper story mondo e registro per gli otto ricordi reali', () => {
    const paths = worldAssetPaths('forest');
    assert(paths.story === 'assets/worlds/forest/story', 'story root');
    assert(paths.levels === 'assets/worlds/forest/levels', 'levels root');
    assert(worldLevelStoryPath('forest', 'forest-01') === 'assets/worlds/forest/story/forest-01-story.json', 'cue forest-01');
    assert(worldLevelStoryPath('forest', 'forest-02') === 'assets/worlds/forest/story/forest-02-story.json', 'cue forest-02');
    assert(worldLevelStoryPath('forest', 'forest-03') === 'assets/worlds/forest/story/forest-03-story.json', 'cue forest-03');
    assert(worldLevelStoryPath('forest', 'forest-04') === 'assets/worlds/forest/story/forest-04-story.json', 'cue forest-04');
    assert(worldLevelStoryPath('forest', 'forest-05') === 'assets/worlds/forest/story/forest-05-story.json', 'cue forest-05');
    assert(worldLevelStoryPath('forest', 'forest-06') === 'assets/worlds/forest/story/forest-06-story.json', 'cue forest-06');
    assert(worldLevelStoryPath('forest', 'forest-07') === 'assets/worlds/forest/story/forest-07-story.json', 'cue forest-07');
    assert(worldLevelStoryPath('forest', 'forest-08') === 'assets/worlds/forest/story/forest-08-story.json', 'cue forest-08');
    assert(worldInterludeManifestPath('forest', 'forest-memory-01').endsWith('forest-memory-01/manifest.json'), 'manifest path');
    assert(worldInterludeManifestPath('forest', 'forest-memory-02').endsWith('forest-memory-02/manifest.json'), 'manifest 02');
    assert(worldInterludeManifestPath('forest', 'forest-memory-03').endsWith('forest-memory-03/manifest.json'), 'manifest 03');
    assert(worldInterludeManifestPath('forest', 'forest-memory-04').endsWith('forest-memory-04/manifest.json'), 'manifest 04');
    assert(worldInterludeManifestPath('forest', 'forest-memory-05').endsWith('forest-memory-05/manifest.json'), 'manifest 05');
    assert(worldInterludeManifestPath('forest', 'forest-memory-06').endsWith('forest-memory-06/manifest.json'), 'manifest 06');
    assert(worldInterludeManifestPath('forest', 'forest-memory-07').endsWith('forest-memory-07/manifest.json'), 'manifest 07');
    assert(worldInterludeManifestPath('forest', 'forest-memory-08').endsWith('forest-memory-08/manifest.json'), 'manifest 08');
    assert(worldLevelStoryPath('forest', 'forest-09') === 'assets/worlds/forest/story/forest-09-story.json', 'cue forest-09');
    assert(worldInterludeManifestPath('forest', 'forest-memory-09').endsWith('forest-memory-09/manifest.json'), 'manifest 09');
    const registry = createInterludeRegistry();
    assert(registry.ids().join(',') === 'forest-memory-01,forest-memory-02,forest-memory-03,forest-memory-04,forest-memory-05,forest-memory-06,forest-memory-07,forest-memory-08,forest-memory-09,forest-epilogue', 'nove ricordi e epilogo');
    assert(registry.afterScheme('forest-01')?.id === 'forest-memory-01', 'dopo 1-1');
    assert(registry.afterScheme('forest-02')?.id === 'forest-memory-02', 'dopo 1-2');
    assert(registry.afterScheme('forest-03')?.id === 'forest-memory-03', 'dopo 1-3');
    assert(registry.afterScheme('forest-04')?.id === 'forest-memory-04', 'dopo 1-4');
    assert(registry.afterScheme('forest-05')?.id === 'forest-memory-05', 'dopo 1-5');
    assert(registry.afterScheme('forest-06')?.id === 'forest-memory-06', 'dopo 1-6');
    assert(registry.afterScheme('forest-07')?.id === 'forest-memory-07', 'dopo 1-7');
    assert(registry.afterScheme('forest-08')?.id === 'forest-memory-08', 'dopo 1-8');
    assert(registry.afterScheme('forest-09')?.id === 'forest-memory-09', 'dopo 1-9');
    assert(registry.afterScheme('forest-10')?.id === 'forest-epilogue', 'epilogo dopo 1-10');
    assert(REGISTERED_INTERLUDES.length === 10, 'nove ricordi e epilogo');
    assert(forest01.next?.schemeId === 'forest-02', 'forest-01 punta a forest-02');
    assert(forest02.next?.schemeId === 'forest-03', 'forest-02 punta a forest-03');
    assert(forest03.next?.schemeId === 'forest-04', 'forest-03 punta a forest-04');
    assert(forest04.next?.schemeId === 'forest-05', 'forest-04 punta a forest-05');
    assert(forest05.next?.schemeId === 'forest-06', 'forest-05 punta a forest-06');
    assert(forest06.next?.schemeId === 'forest-07', 'forest-06 punta a forest-07');
    assert(forest07.next?.schemeId === 'forest-08', 'forest-07 punta a forest-08');
    assert(forest08.next?.schemeId === 'forest-09', 'forest-08 punta a forest-09');
    assert(forest09.next?.schemeId === 'forest-10', 'forest-09 punta a forest-10');
  });

  check('prologo e cue forest-01 restano invariati', () => {
    assert(intro.id === 'emberfall-prologue' && intro.targetLevel === 'forest-01', 'prologo');
    assert(intro.durationSeconds === 25.5 && intro.scenes.length === 4, '4 passaggi');
    assert(forestStory.events.length === 5, '5 cue');
    assert(forestStory.events[4].text.includes('riaccendere le altre'), 'frase finale');
    const prologuePlayer = readFileSync(join(root, 'assets/shared/story/intro-player.js'), 'utf8');
    assert(prologuePlayer.includes('Prologo di Emberfall'), 'aria prologo default');
    assert(prologuePlayer.includes('Salta intro'), 'salta intro default');
    assert(prologuePlayer.includes('idle.frames'), 'idle originale');
  });

  check('completamento 3/3 sblocca il ricordo, 2/3 no, nessuno schema futuro', () => {
    assert(canTriggerSchemeCompletion({ portalCrossed: true, litCount: 3, requiredCount: 3 }), '3/3');
    assert(!canTriggerSchemeCompletion({ portalCrossed: true, litCount: 2, requiredCount: 3 }), '2/3');
    assert(!canTriggerSchemeCompletion({ portalCrossed: false, litCount: 3, requiredCount: 3 }), 'portale non attraversato');
    const known = { schemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07'], memoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07'] };
    let campaign = createDefaultCampaign();
    campaign = completeSchemeInCampaign(campaign, 'forest-01', 'forest-memory-01', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-01', 'forest-memory-01', known);
    assert(campaign.completedSchemeIds.join(',') === 'forest-01', 'un solo completamento');
    assert(campaign.unlockedMemoryIds.join(',') === 'forest-memory-01', 'ricordo sbloccato');
    assert(campaign.viewedMemoryIds.length === 0, 'non ancora visto');
    assert(shouldAutoplayMemory({
      memory: { id: 'forest-memory-01' },
      unlocked: true,
      viewed: false,
      available: true,
    }), 'autoplay prima visione');
    campaign = markMemoryViewed(campaign, 'forest-memory-01', known);
    assert(campaign.viewedMemoryIds.join(',') === 'forest-memory-01', 'visto dopo skip/fine');
    assert(!shouldAutoplayMemory({
      memory: { id: 'forest-memory-01' },
      unlocked: true,
      viewed: true,
      available: true,
    }), 'niente autoplay se già visto');
    campaign = completeSchemeInCampaign(campaign, 'forest-02', 'forest-memory-02', known);
    assert(campaign.completedSchemeIds.join(',') === 'forest-01,forest-02', 'completamento 02');
    assert(campaign.unlockedMemoryIds.join(',') === 'forest-memory-01,forest-memory-02', 'ricordo 02 sbloccato');
    assert(campaign.viewedMemoryIds.join(',') === 'forest-memory-01', 'memory01 resta vista');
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
    assert(levels.findById('forest-02') === forest02, 'forest-02 registrato');
    assert(levels.findById('forest-03') === forest03, 'forest-03 registrato');
    assert(levels.findById('forest-04') === forest04, 'forest-04 registrato');
    assert(levels.findById('forest-05') === forest05, 'forest-05 registrato');
    assert(levels.findById('forest-06') === forest06, 'forest-06 registrato');
    assert(levels.findById('forest-07') === forest07, 'forest-07 registrato');
    assert(levels.findById('forest-08') === forest08, 'forest-08 registrato');
    assert(levels.findById('forest-09') === forest09, 'forest-09 registrato');
    assert(levels.findById('forest-10') === forest10, 'forest-10 registrato');
    assert(levels.next(forest01)?.schemeId === 'forest-02', 'prossimo schema dopo 01');
    assert(levels.next(forest02)?.schemeId === 'forest-03', 'prossimo schema dopo 02');
    assert(levels.next(forest03)?.schemeId === 'forest-04', 'prossimo schema dopo 03');
    assert(levels.next(forest04)?.schemeId === 'forest-05', 'prossimo schema dopo 04');
    assert(levels.next(forest05)?.schemeId === 'forest-06', 'prossimo schema dopo 05');
    assert(levels.next(forest06)?.schemeId === 'forest-07', 'prossimo schema dopo 06');
    assert(levels.next(forest07)?.schemeId === 'forest-08', 'prossimo schema dopo 07');
    assert(levels.next(forest08)?.schemeId === 'forest-09', 'prossimo schema dopo 08');
    assert(levels.next(forest09)?.schemeId === 'forest-10', 'prossimo dopo 09');
    assert(levels.next(forest10) === null, 'nessun prossimo dopo 10');
    assert(levels.menuEntries().length === 10, 'dieci schemi in menu');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: ['forest-01'] });
    const isolated = new LevelManager(isolatedWorlds, registry);
    isolated.register(forest01);
    assert(isolated.findById('forest-02') === null, 'fixture 02 mancante');
    assert(isolated.next(forest01) === null, 'fixture senza next');
  });

  check('campagna versionata, duplicati, storage corrotto, versioni future, settings intatti', () => {
    const known = { schemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07'], memoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07'] };
    const cleaned = normalizeCampaign({
      schemaVersion: 1,
      completedSchemeIds: ['forest-01', 'forest-01', 'forest-99', 12],
      unlockedMemoryIds: ['forest-memory-01', 'ghost'],
      viewedMemoryIds: ['forest-memory-01', 'forest-memory-01'],
      selectedSchemeId: 'forest-08',
    }, createDefaultCampaign(), known);
    assert(cleaned.completedSchemeIds.join(',') === 'forest-01', 'id sconosciuti rimossi');
    assert(cleaned.unlockedMemoryIds.join(',') === 'forest-memory-01', 'memoria nota');
    assert(cleaned.viewedMemoryIds.length === 1, 'duplicati visti');
    assert(cleaned.selectedSchemeId === 'forest-01', 'schema selezionato valido');
    const selectedSix = normalizeCampaign({
      schemaVersion: 1,
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05'],
      selectedSchemeId: 'forest-06',
    }, createDefaultCampaign(), known);
    assert(selectedSix.selectedSchemeId === 'forest-06', 'forest-06 selezionabile se noto');
    const selectedFive = normalizeCampaign({
      schemaVersion: 1,
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04'],
      selectedSchemeId: 'forest-05',
    }, createDefaultCampaign(), known);
    assert(selectedFive.selectedSchemeId === 'forest-05', 'forest-05 selezionabile se noto');
    const selectedTwo = normalizeCampaign({
      schemaVersion: 1,
      completedSchemeIds: ['forest-01'],
      selectedSchemeId: 'forest-02',
    }, createDefaultCampaign(), known);
    assert(selectedTwo.selectedSchemeId === 'forest-02', 'forest-02 selezionabile se noto');
    const store = memoryStorage({
      'emberfall.settings': JSON.stringify({ music: 0.4, effects: 0.5, reducedMotion: false, introSeen: true }),
    });
    globalThis.localStorage = store;
    saveSettings({ music: 0.4, effects: 0.5, reducedMotion: false, introSeen: true });
    saveCampaign(completeSchemeInCampaign(createDefaultCampaign(), 'forest-01', 'forest-memory-01', known), { known });
    const loaded = loadCampaign(known);
    assert(loaded.campaign.completedSchemeIds[0] === 'forest-01', 'persistito');
    assert(loadSettings().introSeen === true, 'settings conservati');
    store.setItem('emberfall.campaign', '{nope');
    const recovered = loadCampaign(known);
    assert(recovered.campaign.completedSchemeIds.length === 0, 'corrotto: default in memoria');
    store.setItem('emberfall.campaign', JSON.stringify({ schemaVersion: 9, completedSchemeIds: ['forest-01'] }));
    const future = loadCampaign(known);
    assert(future.future === true && future.writable === false, 'versione futura non sovrascrivibile');
    saveCampaign(createDefaultCampaign(), { writable: future.writable, known });
    assert(JSON.parse(store.getItem('emberfall.campaign')).schemaVersion === 9, 'futuro intatto');
    delete globalThis.localStorage;
    const noStore = loadCampaign(known);
    assert(noStore.writable === false, 'storage assente');
    assert(CAMPAIGN_SCHEMA_VERSION === 1, 'schema 1');
  });

  check('idle Scintilla: frame 0-3 validi per il lettore', () => {
    const sheet = emberManifest.lightForms['1'];
    const frames = emberManifest.sheets[sheet].frames;
    const idle = emberManifest.animations.idle.frames.filter((index) => frames[index]);
    assert(idle.join(',') === '0,1,2,3', 'idle 0-3');
    assert(idle.length === 4, 'ciclo continuo');
  });

  await checkAsync('lettore: etichette ricordo, skip, pausa, anti doppio callback, fallback asset', async () => {
    const memoryDom = installPlayerDom({ imageOk: true, heroOk: true });
    const finishes = [];
    const player = EmberIntro.create(memoryDom.host, {
      story: memory,
      heroManifest: emberManifest,
      heroSrc: 'assets/shared/sprites/ember/ember-scintilla.png',
      onComplete: (result) => finishes.push(result),
    });
    await player.ready;
    player.start();
    const labels = memoryDom.host.children[0].children.flatMap(function walk(node) {
      return [node, ...(node.children || []).flatMap(walk)];
    }).map((node) => node.textContent).filter(Boolean);
    assert(labels.includes('Emberfall · Il sussurro delle radici'), 'etichetta ricordo');
    assert(labels.includes('Salta ricordo'), 'salta ricordo');
    assert(!labels.includes('Salta intro'), 'non usa etichetta prologo');
    assert(memoryDom.host.children[0].attributes['aria-label'].includes('sussurro'), 'aria ricordo');
    player.setPaused(true);
    assert(player.getState().paused === true, 'pausa');
    player.setPaused(false);
    assert(player.getState().paused === false, 'ripresa');
    player.next();
    assert(player.getState().index === 1, 'avanti al secondo beat');
    player.skip();
    player.skip();
    assert(finishes.length === 1 && finishes[0].reason === 'skip', 'skip una sola volta');
    assert(finishes[0].kind === 'interlude', 'kind interlude');
    assert(finishes[0].plannedNextScheme === 'forest-02', 'metadato conservato');
    assert(finishes[0].targetLevel == null, 'nessun target da avviare');

    const prologueDom = installPlayerDom();
    const prologue = EmberIntro.create(prologueDom.host, {
      story: intro,
      heroManifest: emberManifest,
      heroSrc: 'assets/shared/sprites/ember/ember-scintilla.png',
    });
    await prologue.ready;
    prologue.start();
    const prologueLabels = prologueDom.host.children[0].children.flatMap(function walk(node) {
      return [node, ...(node.children || []).flatMap(walk)];
    }).map((node) => node.textContent).filter(Boolean);
    assert(prologueLabels.includes('Emberfall · Prologo'), 'etichetta prologo');
    assert(prologueLabels.includes('Salta intro'), 'salta intro');
    prologue.destroy();

    const broken = installPlayerDom({ imageOk: false, heroOk: false });
    const errors = [];
    const brokenPlayer = EmberIntro.create(broken.host, {
      story: memory,
      heroManifest: null,
      heroSrc: 'assets/shared/sprites/ember/ember-scintilla.png',
      onAssetError: (src) => errors.push(src),
    });
    await brokenPlayer.ready;
    brokenPlayer.start();
    const caption = broken.host.children[0].children.flatMap(function walk(node) {
      return [node, ...(node.children || []).flatMap(walk)];
    }).find((node) => node.className === 'ef-intro-caption');
    assert(caption?.textContent.includes('muschio') || caption?.textContent.includes('ricordo'), 'caption di fallback');
    const skip = broken.host.children[0].children.flatMap(function walk(node) {
      return [node, ...(node.children || []).flatMap(walk)];
    }).find((node) => node.tagName === 'BUTTON' && node.textContent === 'Salta ricordo');
    assert(skip, 'salta disponibile');
    brokenPlayer.skip();
    assert(errors.length >= 1, 'errori segnalati');
  });

  check('schermata vittoria: Rivedi ricordo senza Prossimo schema fittizio', () => {
    const menuSrc = readFileSync(join(root, 'assets/shared/menu/menu.js'), 'utf8');
    assert(menuSrc.includes('Rivedi ricordo'), 'azione rivedi');
    assert(menuSrc.includes('Riprova ricordo'), 'azione riprova');
    assert(menuSrc.includes('onReplayMemory'), 'callback replay');
    assert(menuSrc.includes('payload.nextLevelId'), 'prossimo solo se presente');
    assert(typeof EmberMenu.mount === 'function', 'skin menu');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes("this.state = 'interlude'"), 'stato interlude');
    assert(gameSrc.includes('_finishInterlude'), 'handler fine ricordo');
    assert(gameSrc.includes('_finishIntro'), 'prologo invariato');
    assert(!gameSrc.includes('plannedNextScheme &&'), 'plannedNextScheme non avvia schemi');
    assert(gameSrc.includes('shouldAutoplayMemory'), 'autoplay solo se non visto');
  });

  return results;
}
