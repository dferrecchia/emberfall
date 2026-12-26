import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { forest02 } from '../js/levels/forest02.js';
import { forest03, forest03Layout } from '../js/levels/forest03.js';
import { forest04 } from '../js/levels/forest04.js';
import { forest05 } from '../js/levels/forest05.js';
import { forest06 } from '../js/levels/forest06.js';
import { forest07 } from '../js/levels/forest07.js';
import { forest08 } from '../js/levels/forest08.js';
import { forest09 } from '../js/levels/forest09.js';
import { forest10 } from '../js/levels/forest10.js';
import { compileForestLevel } from '../js/levels/compileForestLevel.js';
import { forestWorld } from '../js/worlds/forest/world.js';
import { LevelManager } from '../js/worlds/LevelManager.js';
import { WorldManager } from '../js/worlds/WorldManager.js';
import { EnemyRegistry } from '../js/enemies/EnemyRegistry.js';
import { registerForestEnemies } from '../js/enemies/forestEnemies.js';
import { CONFIG, aabbOverlap } from '../js/config.js';
import { LightPickup, clearPickupFromSolids } from '../js/entities/LightPickup.js';
import { createEnergyState } from '../js/systems/LightEnergy.js';
import { createProgression, lightFlame } from '../js/systems/Progression.js';
import { LevelStory } from '../js/systems/LevelStory.js';
import { AudioSystem } from '../js/systems/Audio.js';
import { Camera } from '../js/core/Camera.js';
import { isSafeRespawn } from '../js/systems/Checkpoint.js';
import { createMover, updateMover } from '../js/world/ForestTileset.js';
import { flameAmbientTarget } from '../js/render/ParallaxSystem.js';
import { hudStateFromGame } from '../js/render/HUD.js';
import { lightLevelOf } from '../js/systems/LightEnergy.js';
import {
  canTriggerSchemeCompletion,
  createInterludeRegistry,
  shouldAutoplayMemory,
} from '../js/systems/InterludeRegistry.js';
import {
  completeSchemeInCampaign,
  createDefaultCampaign,
  markMemoryViewed,
} from '../js/systems/Campaign.js';
import { worldInterludeManifestPath, worldLevelStoryPath } from '../js/core/AssetPaths.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function pngSize(rel) {
  const buf = readFileSync(join(root, rel));
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function createLevels() {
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
  return levels;
}

function mockHud(flames) {
  const litCount = flames.filter((f) => f.lit).length;
  return {
    state: 'playing',
    energy: { energy: 50, lightLevel: lightLevelOf(50) },
    ember: { charging: false, chargeTime: 0, beamCooldown: 0, x: 100, y: 200, w: 28, h: 36 },
    progress: { flames, litCount },
    flames,
    camera: { x: 0, y: 0 },
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) },
  };
}

export async function runForest03Tests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };
  const checkAsync = async (name, fn) => {
    await fn();
    results.push(name);
  };

  const layout = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/levels/forest-03.json'), 'utf8'));
  const story = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-03-story.json'), 'utf8'));
  const memory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-03/manifest.json'), 'utf8'));
  const audioManifest = JSON.parse(readFileSync(join(root, 'assets/shared/audio/audio-manifest.json'), 'utf8'));

  check('file fase 22 presenti, mockup solo reference, PNG ricordo 1672x941', () => {
    const files = [
      'base/EMBERFALL_FASE_22_LAYOUT_E_PROMPT.md',
      'base/forest-03-mockup.png',
      'assets/worlds/forest/levels/forest-03.json',
      'assets/worlds/forest/levels/validate-forest-03.cjs',
      'assets/worlds/forest/story/forest-03-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-03/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-03/darkened-horizon.png',
      'js/levels/forest03.js',
      'js/levels/compileForestLevel.js',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const mockup = pngSize('base/forest-03-mockup.png');
    assert(mockup.width === 2172 && mockup.height === 724, 'mockup reference');
    const art = pngSize('assets/worlds/forest/story/interludes/forest-memory-03/darkened-horizon.png');
    assert(art.width === 1672 && art.height === 941, 'fondale ricordo 1672x941');
    assert(existsSync(join(root, 'js/levels/forest04.js')), 'forest-04 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-04/manifest.json')), 'memory04 presente');
    assert(existsSync(join(root, 'js/levels/forest05.js')), 'forest-05 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-05/manifest.json')), 'memory05 presente');
    assert(existsSync(join(root, 'js/levels/forest06.js')), 'forest-06 presente');
    assert(existsSync(join(root, 'js/levels/forest07.js')), 'forest-07 presente');
    assert(existsSync(join(root, 'js/levels/forest08.js')), 'forest-08 presente');
    assert(existsSync(join(root, 'js/levels/forest09.js')), 'forest-09 presente');
    assert(existsSync(join(root, 'js/levels/forest10.js')), 'modulo forest-10 presente');
  });

  check('runtime forest-03 allineato al JSON: 6 solidi, 24 one-way, 2 mover, 4 santuari, 50 pickup', () => {
    assert(forest03.schemeId === 'forest-03' && forest03.worldId === 'forest', 'id');
    assert(forest03.title === 'Le chiome danzanti', 'titolo');
    assert(forest03.size.width === 5400 && forest03.size.height === 900, 'dimensioni');
    assert(forest03.startingEnergy === 50 && forest03.startingEnergy === CONFIG.energy.start, 'energia 50');
    assert(forest03.spawn.x === 106 && forest03.spawn.y === 684, 'spawn piedi 120,720');
    assert(layout.platforms.length === 32, '32 supporti JSON');
    assert(forest03.platforms.filter((p) => p.type === 'ground').length === 6, '6 solidi');
    assert(forest03.platforms.filter((p) => p.oneWay && !p.moverId).length === 24, '24 one-way');
    assert(forest03.platforms.filter((p) => p.type === 'wall').length === 2, '2 wall');
    assert(forest03.movers.length === 2 && forest03.mechanisms.length === 2, '2 mover');
    assert(forest03.enemies.length === 12, '12 nemici');
    assert(forest03.pickups.length === 50, '50 pickup');
    assert(forest03.sanctuaries.length === 4 && forest03.flames.length === 4, '4 santuari');
    assert(forest03.portal.x === 5310 && forest03.portal.y === 720 && forest03.portal.supportId === 'g06', 'portale');
    assert(forest03.next?.schemeId === 'forest-04', 'next verso forest-04');
    assert(forest03Layout.id === layout.id, 'layout esportato');
    const compiled = compileForestLevel(layout, { next: forest03.next, hints: forest03.hints });
    assert(compiled.platforms.length === forest03.platforms.length, 'compilatore riusabile');
    const src = readFileSync(join(root, 'js/levels/forest03.js'), 'utf8');
    assert(src.includes('compileForestLevel'), 'usa compileForestLevel');
    assert(!src.includes('SIGIL_X'), 'niente coordinate hardcoded forest-01');
  });

  check('mover non sono collider statici; estremi, periodo e ritorno', () => {
    assert(!forest03.platforms.some((p) => p.id === 'moverA' || p.id === 'moverB'), 'mover assenti dai collider statici');
    const moverA = forest03.movers.find((m) => m.id === 'moverA');
    const moverB = forest03.movers.find((m) => m.id === 'moverB');
    assert(moverA && moverB, 'id mover');
    assert(moverA.period === 5.4 && moverB.period === 4.8, 'periodi JSON');
    assert(moverA.asset === 'mobile_wood' && moverB.asset === 'mobile_wood', 'sprite originale');
    const liveA = createMover(moverA);
    const liveB = createMover(moverB);
    updateMover(liveA, 0);
    updateMover(liveB, 0);
    assert(Math.abs(liveA.collider.x - 1855) < 0.001 && Math.abs(liveA.collider.y - 445) < 0.001, 'moverA start');
    assert(Math.abs(liveB.collider.x - 4460) < 0.001 && Math.abs(liveB.collider.y - 500) < 0.001, 'moverB start');
    updateMover(liveA, 2.7);
    updateMover(liveB, 2.4);
    assert(Math.abs(liveA.collider.x - 2120) < 0.001, 'moverA end');
    assert(Math.abs(liveB.collider.x - 4635) < 0.001, 'moverB end');
    updateMover(liveA, 5.4);
    updateMover(liveB, 4.8);
    assert(Math.abs(liveA.collider.x - 1855) < 0.001, 'moverA ritorno');
    assert(Math.abs(liveB.collider.x - 4460) < 0.001, 'moverB ritorno');
    assert(liveA.collider.oneWay && liveB.collider.oneWay, 'mover one-way');
  });

  check('santuari, checkpoint in quota, one-way, nessuna falsa porta/ponte/hazard', () => {
    const progress = createProgression(forest03);
    assert(progress.requiredCount === 4 && progress.litCount === 0, '0/4 all avvio');
    const energy = createEnergyState(forest03.startingEnergy);
    assert(energy.energy === 50, 'energia iniziale 50');
    const solids = forest03.platforms.filter((p) => !p.oneWay);
    for (const data of forest03.pickups) {
      const pickup = clearPickupFromSolids(new LightPickup(data), forest03.platforms, forest03.world);
      const hit = solids.find((p) => aabbOverlap(pickup.hitbox(), p));
      assert(!hit, `${data.id} dentro ${hit?.id || hit?.type}`);
    }
    const firstPickup = layout.pickups.find((p) => p.id === 'l01');
    assert(firstPickup.x === 210, 'primo pickup oltre magnete');
    assert(Math.abs(firstPickup.x - layout.spawn.x) > CONFIG.energy.magnetRadius, 'magnete non ruba l01');
    for (const flame of layout.flames) {
      const runtime = forest03.flames.find((item) => item.id === flame.id);
      const support = forest03.platforms.find((p) => p.id === flame.supportId);
      assert(runtime.x === flame.x && runtime.y === flame.y, `${flame.id} posizione`);
      assert(runtime.checkpoint.x === flame.checkpoint.x - CONFIG.ember.width / 2, `${flame.id} checkpoint x`);
      assert(runtime.checkpoint.y === flame.checkpoint.y - CONFIG.ember.height, `${flame.id} checkpoint y`);
      assert(support, `${flame.id} supporto statico`);
      assert(!['moverA', 'moverB'].includes(flame.supportId), `${flame.id} non su mover`);
      const [a, b] = flame.checkpoint.safeZone;
      for (const enemy of layout.enemies) {
        assert(enemy.patrolMax + 30 < a || enemy.patrolMin - 30 > b, `nemico vicino ${flame.id}`);
      }
      assert(isSafeRespawn(runtime.checkpoint.x, runtime.checkpoint.y, {
        world: forest03.world,
        platforms: forest03.platforms,
        hazards: [],
        enemies: [],
      }), `${flame.id} respawn geometrico`);
    }
    const elevated = layout.flames.filter((flame) => flame.y < 720);
    assert(elevated.length === 3, 'tre checkpoint in alto');
    assert(layout.flames[1].y === 445 && layout.flames[2].y === 390 && layout.flames[3].y === 500, 'quote checkpoint');
    assert(forest03.interactives.length === 0, 'nessun sigillo/varco/ponte/spine');
    assert(!layout.interactives.some((item) => ['fragile-bridge', 'shadow-spikes', 'light-sigil', 'root-gate', 'bramble'].includes(item.type)), 'niente hazard extra');
    const types = new Set(layout.enemies.map((e) => e.type));
    assert(['ombretto', 'guscio', 'pipistrello', 'spettro'].every((type) => types.has(type)), 'famiglie originali');
    assert(layout.enemies.filter((e) => !e.supportId).length === 5, '5 volanti');
  });

  check('illuminazione e HUD 0/4..4/4, portale solo a 4 luci, primi schemi restano 3', () => {
    const lightMin = CONFIG.lighting.min;
    const lightMax = CONFIG.lighting.max;
    for (const lit of [0, 1, 2, 3, 4]) {
      const target = lightMin + (lightMax - lightMin) * (lit / 4);
      assert(Number.isFinite(target), `luce ${lit}/4`);
      assert(Math.abs(flameAmbientTarget(lit, 4) - lit / 4) < 1e-9, `ambient ${lit}/4`);
      const flames = [1, 2, 3, 4].map((n) => ({ id: `f${n}`, lit: n <= lit }));
      const hud = hudStateFromGame(mockHud(flames));
      assert(hud.litFlames === lit && hud.totalFlames === 4, `HUD ${lit}/4`);
    }
    const p = createProgression(forest03);
    lightFlame(p, 'flame01');
    lightFlame(p, 'flame02');
    lightFlame(p, 'flame03');
    assert(!p.portalOpen && p.litCount === 3, '3/4 portale chiuso');
    lightFlame(p, 'flame04');
    assert(p.portalOpen && p.litCount === 4, '4/4 portale aperto');
    assert(forest01.flames.length === 3 && forest02.flames.length === 3, '01 e 02 restano 3');
    const audio = new AudioSystem();
    audio.worldMix = audioManifest.worldMix;
    audio.setLitTotal(4);
    assert(audio.mixForLit(4, 4).musicMultiplier === 1, 'mix pieno a 4/4');
    assert(audio.mixForLit(3, 3).cutoffHz === 12000, '3/3 invariato');
  });

  check('camera Y da terra a corona B, mondo 900, nessuna porta finta', () => {
    const cam = new Camera();
    cam.reset(120, 702, forest03.world);
    const yGround = cam.y;
    cam.reset(2425, 372, forest03.world);
    assert(forest03.world.height === 900, 'world.height 900');
    assert(cam.y < yGround && cam.y >= 0, 'camera sale');
    assert(yGround <= forest03.world.height - cam.viewH, 'clamp terra');
    assert(Math.abs(yGround - 360) < 0.001, 'camera terra y360');
    assert(Math.abs(cam.y - 58.8) < 0.05, 'camera corona B');
  });

  check('campagna: 03 locked su profilo nuovo, disponibile dopo 01+02, next 02 verso 04', () => {
    assert(forest01.size.width === 4320 && forest01.enemies.length === 9, 'geometria 01');
    assert(forest02.size.width === 5160 && forest02.flames.length === 3, 'geometria 02');
    assert(forest01.next.schemeId === 'forest-02', 'next 01');
    assert(forest02.next.schemeId === 'forest-03', 'next 02');
    const levels = createLevels();
    assert(!levels.canStart('forest', 'forest-02', { completed: new Set() }), 'nuovo profilo: 02 locked');
    assert(!levels.canStart('forest', 'forest-03', { completed: new Set() }), 'nuovo profilo: 03 locked');
    assert(!levels.canStart('forest', 'forest-03', { completed: new Set(['forest-01']) }), '03 locked senza 02');
    assert(levels.canStart('forest', 'forest-03', { completed: new Set(['forest-01', 'forest-02']) }), '03 dopo 01+02');
    assert(!levels.canStart('forest', 'forest-04', { completed: new Set(['forest-01', 'forest-02']) }), '04 locked senza 03');
    assert(levels.canStart('forest', 'forest-04', { completed: new Set(['forest-01', 'forest-02', 'forest-03']) }), '04 dopo 01+02+03');
    assert(!levels.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03']) }), '05 locked senza 04');
    assert(levels.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04']) }), '05 dopo 01..04');
    assert(levels.next(forest02) === forest03, 'next oggetto 03');
    assert(levels.next(forest03) === forest04, 'next oggetto 04');
    assert(levels.next(forest04)?.schemeId === 'forest-05', 'next 05');
    assert(levels.next(forest05)?.schemeId === 'forest-06', 'next 06');
    assert(levels.next(forest06)?.schemeId === 'forest-07', 'next 07');
    assert(levels.next(forest07)?.schemeId === 'forest-08', 'next 08');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: ['forest-01', 'forest-02'] });
    const isolatedRegistry = new EnemyRegistry();
    registerForestEnemies(isolatedRegistry);
    const isolated = new LevelManager(isolatedWorlds, isolatedRegistry);
    isolated.register(forest01);
    isolated.register(forest02);
    assert(!isolated.canStart('forest', 'forest-03', { completed: new Set(['forest-01', 'forest-02']) }), 'fixture 03 mancante');
  });

  check('ricordo 03: manifest, timing, hero, unlock solo dopo 4/4 e portale, plannedNextScheme inerte', () => {
    assert(memory.id === 'forest-memory-03', 'id');
    assert(memory.afterScheme === 'forest-03', 'dopo 1-3');
    assert(memory.plannedNextScheme === 'forest-04', 'plannedNextScheme relazione');
    assert(memory.durationSeconds === 16 && memory.scenes.length === 2, '16 s due beat');
    assert(memory.scenes[0].duration === 7.5 && memory.scenes[1].duration === 8.5, '0-7.5 e 7.5-16');
    assert(memory.scenes[0].caption.includes('quanto fosse grande il silenzio'), 'caption 1');
    assert(memory.scenes[1].caption.includes('stelle sembravano essersi spente'), 'caption 2');
    assert(memory.hero.anchor.x === 0.26 && memory.hero.anchor.y === 0.685, 'anchor');
    assert(memory.hero.lightLevel === 1 && memory.audio.voice === false, 'Scintilla muta');
    assert(memory.scenes.every((scene) => scene.image === 'assets/worlds/forest/story/interludes/forest-memory-03/darkened-horizon.png'), 'path PNG');
    assert(existsSync(join(root, memory.scenes[0].image)), 'PNG risolvibile');
    assert(worldInterludeManifestPath('forest', 'forest-memory-03').endsWith('forest-memory-03/manifest.json'), 'manifest path');
    const registry = createInterludeRegistry();
    assert(registry.ids().join(',') === 'forest-memory-01,forest-memory-02,forest-memory-03,forest-memory-04,forest-memory-05,forest-memory-06,forest-memory-07,forest-memory-08,forest-memory-09,forest-epilogue', 'nove ricordi');
    assert(!canTriggerSchemeCompletion({ portalCrossed: false, litCount: 4, requiredCount: 4 }), '4 luci senza portale');
    assert(!canTriggerSchemeCompletion({ portalCrossed: true, litCount: 3, requiredCount: 4 }), '3/4');
    assert(canTriggerSchemeCompletion({ portalCrossed: true, litCount: 4, requiredCount: 4 }), '4/4 e portale');
    const known = {
      schemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04'],
      memoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04'],
    };
    let campaign = createDefaultCampaign();
    campaign = completeSchemeInCampaign(campaign, 'forest-01', 'forest-memory-01', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-02', 'forest-memory-02', known);
    assert(!campaign.unlockedMemoryIds.includes('forest-memory-03'), '03 non sbloccato dopo 02');
    campaign = completeSchemeInCampaign(campaign, 'forest-03', 'forest-memory-03', known);
    assert(campaign.unlockedMemoryIds.includes('forest-memory-03'), 'sblocco dopo vittoria 03');
    assert(shouldAutoplayMemory({
      memory: { id: 'forest-memory-03' },
      unlocked: true,
      viewed: false,
      available: true,
    }), 'autoplay prima visione');
    campaign = markMemoryViewed(campaign, 'forest-memory-03', known);
    assert(!shouldAutoplayMemory({
      memory: { id: 'forest-memory-03' },
      unlocked: true,
      viewed: true,
      available: true,
    }), 'niente autoplay se visto');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('plannedNextScheme &&'), 'plannedNextScheme non avvia schemi');
  });

  check('cue forest-03 non bloccanti, distinte, path catalogo', () => {
    assert(story.levelId === 'forest-03', 'levelId');
    assert(story.narrativePresentation.blocking === false, 'non blocca');
    assert(story.events.length === 6, '6 cue');
    assert(worldLevelStoryPath('forest', 'forest-03') === 'assets/worlds/forest/story/forest-03-story.json', 'path cue');
    const cues = new LevelStory();
    cues.load(story);
    cues.emit('levelEnter', { freshEntry: true, litCount: 0 });
    assert(cues.active?.text.includes('chiome danzanti'), 'arrivo 03');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    assert(cues.queue[0].text.includes('fronde tremavano'), 'prima luce');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 4 });
    const finale = cues.emit('levelComplete', { portalCrossed: true, litCount: 4 });
    assert(finale.includes('orizzonte'), 'frase finale');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes('this.levels.list().map'), 'loadStories da catalogo');
    const introSrc = readFileSync(join(root, 'js/render/Intro.js'), 'utf8');
    assert(introSrc.includes('levelStoryFor'), 'binding per schemeId');
  });

  await checkAsync('asset HTTP forest-03 senza 404', async () => {
    const paths = [
      'assets/worlds/forest/levels/forest-03.json',
      'assets/worlds/forest/story/forest-03-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-03/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-03/darkened-horizon.png',
      'js/levels/forest03.js',
      'js/levels/forest02.js',
      'js/worlds/catalog.js',
    ];
    for (const rel of paths) {
      const res = await fetch(`http://emberfall.local/${rel}`);
      assert(res.ok, `${rel} HTTP ${res.status}`);
    }
    const served = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-04.json');
    assert(served.ok, 'forest-04 servito');
    const served05 = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-05.json');
    assert(served05.ok, 'forest-05 servito');
    const served06 = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-06.json');
    assert(served06.ok, 'forest-06 servito');
    const served07 = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-07.json');
    assert(served07.ok, 'forest-07 servito');
    const served08 = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-08.json');
    assert(served08.ok, 'forest-08 servito');
    const served09 = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-09.json');
    assert(served09.ok, 'forest-09 servito');
    const missing = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-10.json');
    assert(missing.ok, 'forest-10 servito');
  });

  return results;
}
