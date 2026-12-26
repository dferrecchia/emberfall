import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { forest02, forest02Layout } from '../js/levels/forest02.js';
import { compileForestLevel } from '../js/levels/compileForestLevel.js';
import { forestWorld } from '../js/worlds/forest/world.js';
import { LevelManager } from '../js/worlds/LevelManager.js';
import { WorldManager } from '../js/worlds/WorldManager.js';
import { EnemyRegistry } from '../js/enemies/EnemyRegistry.js';
import { registerForestEnemies } from '../js/enemies/forestEnemies.js';
import { CONFIG, aabbOverlap } from '../js/config.js';
import { LightPickup, clearPickupFromSolids } from '../js/entities/LightPickup.js';
import { createEnergyState } from '../js/systems/LightEnergy.js';
import { createProgression } from '../js/systems/Progression.js';
import { LevelStory } from '../js/systems/LevelStory.js';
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
  return levels;
}

export async function runForest02Tests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  const layout = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/levels/forest-02.json'), 'utf8'));
  const story = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-02-story.json'), 'utf8'));
  const memory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-02/manifest.json'), 'utf8'));
  const memory01 = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-01/manifest.json'), 'utf8'));

  check('file fase 21 presenti, mockup solo reference, PNG ricordo 1672x941', () => {
    const files = [
      'base/EMBERFALL_FASE_21_LAYOUT_E_PROMPT.md',
      'base/forest-02-mockup.png',
      'assets/worlds/forest/levels/forest-02.json',
      'assets/worlds/forest/levels/validate-forest-02.cjs',
      'assets/worlds/forest/story/forest-02-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-02/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-02/memories-of-light.png',
      'js/levels/forest02.js',
      'js/levels/compileForestLevel.js',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const mockup = pngSize('base/forest-02-mockup.png');
    assert(mockup.width === 1774 && mockup.height === 887, 'mockup reference');
    const art = pngSize('assets/worlds/forest/story/interludes/forest-memory-02/memories-of-light.png');
    assert(art.width === 1672 && art.height === 941, 'fondale ricordo 1672x941');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-02/manifest.json')), 'memory02 conservato');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-04/manifest.json')), 'memory04 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-05/manifest.json')), 'memory05 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-06/manifest.json')), 'memory06 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-07/manifest.json')), 'memory07 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-08/manifest.json')), 'memory08 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-09/manifest.json')), 'memory09 presente');
    assert(!existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-10')), 'nessun memory10');
  });

  check('runtime forest-02 allineato al JSON: 21 piattaforme, 10 nemici, 42 pickup, 3 santuari', () => {
    assert(forest02.schemeId === 'forest-02' && forest02.worldId === 'forest', 'id');
    assert(forest02.title === 'Il labirinto delle radici', 'titolo');
    assert(forest02.size.width === 5160 && forest02.size.height === 720, 'dimensioni');
    assert(forest02.startingEnergy === 50 && forest02.startingEnergy === CONFIG.energy.start, 'energia 50');
    assert(forest02.spawn.x === 106 && forest02.spawn.y === 524, 'spawn piedi 120,560');
    assert(layout.platforms.length === 21, '21 piattaforme JSON');
    assert(forest02.platforms.filter((p) => p.type === 'ground').length === 8, '8 solidi');
    assert(forest02.platforms.filter((p) => p.oneWay).length === 13, '13 one-way');
    assert(forest02.enemies.length === 10, '10 nemici');
    assert(forest02.pickups.length === 42, '42 pickup');
    assert(forest02.sanctuaries.length === 3 && forest02.flames.length === 3, '3 santuari');
    assert(forest02.movers.length === 0 && forest02.mechanisms.length === 0, 'nulla mobile');
    assert(!forest02.interactives.some((item) => item.type === 'fragile-bridge'), 'niente ponte fragile');
    assert(forest02.portal.x === 5030 && forest02.portal.y === 560 && forest02.portal.supportId === 'g08', 'portale');
    assert(forest02.next?.schemeId === 'forest-03', 'next verso forest-03');
    assert(forest02Layout.id === layout.id, 'layout esportato');
    const compiled = compileForestLevel(layout, { next: null, hints: forest02.hints });
    assert(compiled.platforms.length === forest02.platforms.length, 'compilatore riusabile');
  });

  check('coordinate runtime derivate dal JSON, sigillo e varco senza override forest-01', () => {
    const sigilJson = layout.interactives.find((item) => item.id === 'sigil01');
    const gateJson = layout.interactives.find((item) => item.id === 'gate01');
    const sigil = forest02.interactives.find((item) => item.id === 'sigil01');
    const gate = forest02.interactives.find((item) => item.id === 'gate01');
    assert(sigil.x === sigilJson.x && sigil.x === 1146, 'sigillo da item.x');
    assert(sigil.y === 485 && sigil.floorY === 485, 'sigillo su sigilShelf');
    assert(sigil.gateIds.join(',') === 'gate01', 'gateId');
    assert(gate.x === gateJson.x && gate.x === 1304, 'varco da item.x');
    assert(gate.sigilId === 'sigil01' && gate.floorY === 455, 'linkedSigilId');
    assert(sigil.x !== 1036, 'non copia SIGIL_X forest-01');
    const shelf = forest02.platforms.find((p) => p.id === 'sigilShelf');
    assert(shelf.x === 1126 && shelf.y === 485, 'sigilShelf dal JSON');
    for (const flame of layout.flames) {
      const runtime = forest02.flames.find((item) => item.id === flame.id);
      assert(runtime.x === flame.x && runtime.y === flame.y, `${flame.id} posizione`);
      assert(runtime.checkpoint.x === flame.checkpoint.x - CONFIG.ember.width / 2, `${flame.id} checkpoint x`);
      assert(runtime.checkpoint.y === flame.checkpoint.y - CONFIG.ember.height, `${flame.id} checkpoint y`);
    }
    for (const pickup of layout.pickups) {
      const runtime = forest02.pickups.find((item) => item.id === pickup.id);
      assert(runtime && runtime.value === pickup.value, `${pickup.id} valore`);
    }
    const src = readFileSync(join(root, 'js/levels/forest02.js'), 'utf8');
    const compiler = readFileSync(join(root, 'js/levels/compileForestLevel.js'), 'utf8');
    assert(!src.includes('SIGIL_X') && !compiler.includes('1036'), 'niente coordinate forest-01');
    assert(!compiler.includes('SIGIL_SHELF_X'), 'niente SIGIL_SHELF_X');
  });

  check('pickup fuori dai solidi, checkpoint respawn, safeZone senza hazard', () => {
    const solids = forest02.platforms.filter((p) => !p.oneWay);
    for (const data of forest02.pickups) {
      const pickup = clearPickupFromSolids(new LightPickup(data), forest02.platforms, forest02.world);
      const hit = solids.find((p) => aabbOverlap(pickup.hitbox(), p));
      assert(!hit, `${data.id} dentro ${hit?.id || hit?.type}`);
    }
    const progress = createProgression(forest02);
    assert(progress.requiredCount === 3 && progress.litCount === 0, '0/3 all avvio');
    const energy = createEnergyState(forest02.startingEnergy);
    assert(energy.energy === 50, 'energia iniziale 50');
    const zero = createEnergyState(0);
    assert(zero.energy === 0, 'stato energia zero rappresentabile');
    for (const flame of layout.flames) {
      const [a, b] = flame.checkpoint.safeZone;
      for (const enemy of layout.enemies) {
        assert(enemy.patrolMax + 30 < a || enemy.patrolMin - 30 > b, `nemico vicino ${flame.id}`);
      }
      for (const item of layout.interactives.filter((entry) => ['bramble', 'shadow-spikes', 'root-gate'].includes(entry.type))) {
        assert(item.x < a - 65 || item.x > b + 65, `hazard vicino ${flame.id}`);
      }
      const support = forest02.platforms.find((p) => p.id === flame.supportId);
      const body = forest02.flames.find((item) => item.id === flame.id).checkpoint;
      assert(body.x >= support.x && body.x + CONFIG.ember.width <= support.x + support.w, `${flame.id} checkpoint sul supporto`);
    }
  });

  check('forest-01 invariato salvo next, campagna e sblocco 1-2 solo dopo vittoria 1-1', () => {
    assert(forest01.size.width === 4320 && forest01.enemies.length === 9 && forest01.pickups.length === 37, 'geometria 01');
    assert(forest01.portal.x === 4170 && forest01.mechanisms.length === 1, 'portale e mover 01');
    assert(forest01.interactives.find((item) => item.id === 'sigil01').x === 1036, 'sigillo 01 invariato');
    assert(forest01.next.schemeId === 'forest-02', 'next 01');
    const levels = createLevels();
    assert(!levels.canStart('forest', 'forest-02', { completed: new Set() }), 'nuovo profilo: 02 locked');
    assert(levels.canStart('forest', 'forest-02', { completed: new Set(['forest-01']) }), 'dopo 01');
    assert(!levels.canStart('forest', 'forest-03', { completed: new Set(['forest-01']) }), '03 locked senza 02');
    assert(levels.next(forest01) === forest02, 'next oggetto 02');
    assert(levels.next(forest02) === null, 'fixture senza forest-03: next assente');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: ['forest-01'] });
    const isolatedRegistry = new EnemyRegistry();
    registerForestEnemies(isolatedRegistry);
    const isolated = new LevelManager(isolatedWorlds, isolatedRegistry);
    isolated.register(forest01);
    assert(!isolated.canStart('forest', 'forest-02', { completed: new Set(['forest-01']) }), 'fixture 02 mancante');
  });

  check('ricordo 02: manifest, timing, hero, unlock solo dopo vittoria, replay, niente 1-3', () => {
    assert(memory.id === 'forest-memory-02', 'id');
    assert(memory.afterScheme === 'forest-02', 'dopo 1-2');
    assert(memory.plannedNextScheme === 'forest-03', 'plannedNextScheme relazione');
    assert(memory.durationSeconds === 15 && memory.scenes.length === 2, '15 s due beat');
    assert(memory.scenes[0].duration === 7 && memory.scenes[1].duration === 8, '0-7 e 7-15');
    assert(memory.scenes[0].caption.includes('echi di un tempo lontano'), 'caption 1');
    assert(memory.scenes[1].caption.includes('migliaia di piccole luci'), 'caption 2');
    assert(memory.hero.anchor.x === 0.26 && memory.hero.anchor.y === 0.685, 'anchor');
    assert(memory.hero.lightLevel === 1 && memory.audio.voice === false, 'Scintilla muta');
    assert(memory.scenes.every((scene) => scene.image === 'assets/worlds/forest/story/interludes/forest-memory-02/memories-of-light.png'), 'path PNG');
    assert(existsSync(join(root, memory.scenes[0].image)), 'PNG risolvibile');
    assert(worldInterludeManifestPath('forest', 'forest-memory-02').endsWith('forest-memory-02/manifest.json'), 'manifest path');
    assert(memory01.id === 'forest-memory-01' && memory01.durationSeconds === 14, 'memory01 identico');
    const registry = createInterludeRegistry();
    assert(registry.ids().includes('forest-memory-02'), 'ricordo 02 registrato');
    assert(registry.ids().includes('forest-memory-04'), 'ricordo 04 registrato');
    assert(registry.ids().includes('forest-memory-05'), 'ricordo 05 registrato');
    assert(registry.ids().includes('forest-memory-06'), 'ricordo 06 registrato');
    assert(registry.ids().includes('forest-memory-07'), 'ricordo 07 registrato');
    assert(registry.ids().includes('forest-memory-08'), 'ricordo 08 registrato');
    assert(registry.ids().includes('forest-memory-09'), 'ricordo 09 registrato');
    assert(!registry.ids().includes('forest-memory-10'), 'nessun ricordo 10');
    assert(canTriggerSchemeCompletion({ portalCrossed: true, litCount: 3, requiredCount: 3 }), '3/3');
    const known = { schemeIds: ['forest-01', 'forest-02'], memoryIds: ['forest-memory-01', 'forest-memory-02'] };
    let campaign = createDefaultCampaign();
    campaign = completeSchemeInCampaign(campaign, 'forest-01', 'forest-memory-01', known);
    campaign = markMemoryViewed(campaign, 'forest-memory-01', known);
    assert(!campaign.unlockedMemoryIds.includes('forest-memory-02'), '02 non sbloccato dopo 01');
    campaign = completeSchemeInCampaign(campaign, 'forest-02', 'forest-memory-02', known);
    assert(campaign.unlockedMemoryIds.includes('forest-memory-02'), 'sblocco dopo vittoria 02');
    assert(shouldAutoplayMemory({
      memory: { id: 'forest-memory-02' },
      unlocked: true,
      viewed: false,
      available: true,
    }), 'autoplay prima visione');
    campaign = markMemoryViewed(campaign, 'forest-memory-02', known);
    assert(!shouldAutoplayMemory({
      memory: { id: 'forest-memory-02' },
      unlocked: true,
      viewed: true,
      available: true,
    }), 'niente autoplay se visto');
    assert(campaign.viewedMemoryIds.includes('forest-memory-01'), 'memory01 conservato');
  });

  check('cue forest-02 non bloccanti, distinte da forest-01, path senza 404 spurî', () => {
    assert(story.levelId === 'forest-02', 'levelId');
    assert(story.narrativePresentation.blocking === false, 'non blocca');
    assert(story.events.length === 5, '5 cue');
    assert(worldLevelStoryPath('forest', 'forest-02') === 'assets/worlds/forest/story/forest-02-story.json', 'path cue');
    const cues = new LevelStory();
    cues.load(story);
    cues.emit('levelEnter', { freshEntry: true, litCount: 0 });
    assert(cues.active?.text.includes('labirinto delle radici'), 'arrivo 02');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    assert(cues.queue[0].text.includes('sentieri si risvegliavano'), 'prima luce');
    const finale = cues.emit('levelComplete', { portalCrossed: true, litCount: 3 });
    assert(finale.includes('memorie di un altro tempo'), 'frase finale');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes('this.levels.list().map'), 'loadStories da catalogo');
    assert(gameSrc.includes('_canLaunchScheme'), 'avvio protetto');
    const introSrc = readFileSync(join(root, 'js/render/Intro.js'), 'utf8');
    assert(introSrc.includes('levelStoryFor'), 'binding per schemeId');
  });

  return results;
}
