import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { forest02 } from '../js/levels/forest02.js';
import { forest03 } from '../js/levels/forest03.js';
import { forest04 } from '../js/levels/forest04.js';
import { forest05 } from '../js/levels/forest05.js';
import { forest06 } from '../js/levels/forest06.js';
import { forest07, forest07Layout } from '../js/levels/forest07.js';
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
import { createEnergyState, maxChargeTimeForEnergy } from '../js/systems/LightEnergy.js';
import { createProgression, lightFlame } from '../js/systems/Progression.js';
import { LevelStory } from '../js/systems/LevelStory.js';
import { AudioSystem } from '../js/systems/Audio.js';
import { Camera } from '../js/core/Camera.js';
import { isSafeRespawn } from '../js/systems/Checkpoint.js';
import { flameAmbientTarget } from '../js/render/ParallaxSystem.js';
import { hudStateFromGame } from '../js/render/HUD.js';
import { lightLevelOf } from '../js/systems/LightEnergy.js';
import {
  advancePortalEntryMotion,
  createPortalEntryMotion,
  portalEntryContact,
  portalEntryGeometry,
} from '../js/portals/PortalEntryMotion.js';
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
import { buildMapProgress } from '../js/worlds/WorldMapModel.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function pngSize(rel) {
  const buf = readFileSync(join(root, rel));
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), colorType: buf[25] };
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

function flood(layout, kinds) {
  const graph = new Map(layout.platforms.map((p) => [p.id, new Set()]));
  for (const link of layout.routeLinks) {
    if (kinds && !kinds.includes(link.kind)) continue;
    graph.get(link.from).add(link.to);
    graph.get(link.to).add(link.from);
  }
  const found = new Set([layout.spawn.supportId]);
  const queue = [layout.spawn.supportId];
  while (queue.length) {
    const current = queue.pop();
    for (const next of graph.get(current) || []) {
      if (!found.has(next)) {
        found.add(next);
        queue.push(next);
      }
    }
  }
  return { graph, found };
}

export async function runForest07Tests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };
  const checkAsync = async (name, fn) => {
    await fn();
    results.push(name);
  };

  const layout = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/levels/forest-07.json'), 'utf8'));
  const story = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-07-story.json'), 'utf8'));
  const memory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-07/manifest.json'), 'utf8'));
  const portalManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/portals/portal.json'), 'utf8'));
  const mapManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/map/map-v2.json'), 'utf8'));
  const audioManifest = JSON.parse(readFileSync(join(root, 'assets/shared/audio/audio-manifest.json'), 'utf8'));

  check('file fase 26 presenti, mockup solo reference, PNG ricordo', () => {
    const files = [
      'base/EMBERFALL_FASE_26_LAYOUT_E_PROMPT.md',
      'base/forest-07-mockup.png',
      'assets/worlds/forest/levels/forest-07.json',
      'assets/worlds/forest/story/forest-07-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-07/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-07/remembering-glade.png',
      'js/levels/forest07.js',
      'tools/validate-forest-07.mjs',
      'js/levels/compileForestLevel.js',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const mockup = pngSize('base/forest-07-mockup.png');
    assert(mockup.width === 2172 && mockup.height === 724, 'mockup reference');
    const art = pngSize('assets/worlds/forest/story/interludes/forest-memory-07/remembering-glade.png');
    assert(art.width === 1672 && art.height === 941, 'fondale ricordo 1672x941');
    assert(existsSync(join(root, 'js/levels/forest08.js')), 'forest-08 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-08.json')), 'layout 08 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-08/manifest.json')), 'memory08 presente');
    assert(existsSync(join(root, 'js/levels/forest09.js')), 'forest-09 presente');
    assert(existsSync(join(root, 'js/levels/forest10.js')), 'modulo forest-10 presente');
  });

  check('runtime forest-07 allineato al JSON: 5 solidi, 25 one-way, 4 santuari, 54 pickup, 11 nemici', () => {
    assert(forest07.schemeId === 'forest-07' && forest07.worldId === 'forest', 'id');
    assert(forest07.title === 'La Radura Perduta', 'titolo');
    assert(forest07.size.width === 6300 && forest07.size.height === 960, 'dimensioni');
    assert(forest07.startingEnergy === 50 && forest07.startingEnergy === CONFIG.energy.start, 'energia 50');
    assert(forest07.spawn.x === 106 && forest07.spawn.y === 664, 'spawn piedi 120,700');
    assert(layout.platforms.length === 30, '30 supporti JSON');
    assert(forest07.platforms.filter((p) => p.type === 'ground').length === 5, '5 solidi');
    assert(forest07.platforms.filter((p) => p.oneWay).length === 25, '25 one-way');
    assert(forest07.movers.length === 0 && forest07.mechanisms.length === 0, 'niente mover');
    assert(forest07.enemies.length === 11, '11 nemici');
    assert(forest07.pickups.length === 54, '54 pickup');
    assert(forest07.pickups.reduce((sum, p) => sum + p.value, 0) === 1060, 'luce nominale 1060');
    assert(forest07.sanctuaries.length === 4 && forest07.flames.length === 4, '4 santuari');
    assert(forest07.interactives.length === 0, 'nessun interattivo');
    assert(forest07.plants.length === 44, '44 piante');
    assert(forest07.portal.x === 6140 && forest07.portal.y === 700 && forest07.portal.supportId === 'g05', 'portale');
    assert(forest07.portal.scale === 0.74, 'scala portale');
    assert(forest07.next?.schemeId === 'forest-08', 'next verso forest-08');
    assert(forest07.difficulty === 3, 'difficoltà 3');
    assert(forest07Layout.id === layout.id, 'layout esportato');
    assert(forest07.exploration && forest07.exploration.caches.length === 4, 'exploration reference');
    const compiled = compileForestLevel(layout, { next: null, hints: forest07.hints });
    assert(compiled.platforms.length === forest07.platforms.length, 'compilatore riusabile');
    const src = readFileSync(join(root, 'js/levels/forest07.js'), 'utf8');
    assert(src.includes('compileForestLevel'), 'usa compileForestLevel');
    assert(!src.includes('SIGIL_X'), 'niente coordinate hardcoded forest-01');
    assert(!forest07.visualPools, 'niente pozze su 07');
    assert(!forest07.templeRuins, 'niente tempio su 07');
    assert(!forest07.combatStaging, 'niente combatStaging su 07');
    assert(forest04.visualPools?.length === 2, 'pozze restano su 04');
    assert(forest05.templeRuins?.length === 4, 'tempio resta su 05');
    assert(forest06.combatStaging && forest06.combatStaging.tap, 'combatStaging resta su 06');
    assert(CONFIG.beam.cost === 40 && CONFIG.beam.length === 720 && CONFIG.beam.width === 28, 'costi raggio invariati');
    assert(CONFIG.wave.keys[0].cost === 10 && CONFIG.wave.keys[2].cost === 45 && CONFIG.wave.keys[4].cost === 80, 'costi onda invariati');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('exploration'), 'Game non usa exploration');
  });

  check('quattro depositi standard, 75 ciascuno, facoltativi e senza nuova valuta', () => {
    const caches = layout.exploration.caches;
    assert(caches.length === 4, 'quattro depositi');
    const rewardIds = [];
    for (const cache of caches) {
      assert(cache.optional && !cache.requiresAttack && !cache.affectsCompletion, `${cache.id} facoltativo`);
      assert(cache.nominalLight === 75, `${cache.id} 75 luce`);
      const rewards = layout.pickups.filter((p) => cache.pickupIds.includes(p.id));
      assert(rewards.length === 2, `${cache.id} due pickup`);
      assert(rewards.map((p) => p.value).sort((a, b) => a - b).join(',') === '25,50', `${cache.id} 50+25`);
      assert(rewards.every((p) => p.optional && p.collectOnce && p.cacheId === cache.id), `${cache.id} pickup standard`);
      rewardIds.push(...cache.pickupIds);
    }
    assert(new Set(rewardIds).size === 8, 'otto pickup cache');
    assert(layout.pickups.filter((p) => p.cacheId).length === 8, 'solo otto cacheId');
    assert(!layout.flames.some((f) => caches.some((c) => c.supportId === f.supportId)), 'nessun santuario sul deposito');
    const solids = forest07.platforms.filter((p) => !p.oneWay);
    for (const data of forest07.pickups) {
      const pickup = clearPickupFromSolids(new LightPickup(data), forest07.platforms, forest07.world);
      const hit = solids.find((p) => aabbOverlap(pickup.hitbox(), p));
      assert(!hit, `${data.id} dentro ${hit?.id || hit?.type}`);
    }
  });

  check('santuari in quota, checkpoint, pickup, famiglie originali', () => {
    const progress = createProgression(forest07);
    assert(progress.requiredCount === 4 && progress.litCount === 0, '0/4 all avvio');
    const energy = createEnergyState(forest07.startingEnergy);
    assert(energy.energy === 50, 'energia iniziale 50');
    for (const flame of layout.flames) {
      const runtime = forest07.flames.find((item) => item.id === flame.id);
      const support = forest07.platforms.find((p) => p.id === flame.supportId);
      assert(runtime.x === flame.x && runtime.y === flame.y, `${flame.id} posizione`);
      assert(runtime.checkpoint.x === flame.checkpoint.x - CONFIG.ember.width / 2, `${flame.id} checkpoint x`);
      assert(runtime.checkpoint.y === flame.checkpoint.y - CONFIG.ember.height, `${flame.id} checkpoint y`);
      assert(support, `${flame.id} supporto statico`);
      const [a, b] = flame.checkpoint.safeZone;
      for (const enemy of layout.enemies) {
        const width = { ombretto: 26, guscio: 46, pipistrello: 32, spettro: 30 }[enemy.type];
        assert(enemy.patrolMax + width <= a || enemy.patrolMin >= b, `nemico vicino ${flame.id}`);
      }
      assert(isSafeRespawn(runtime.checkpoint.x, runtime.checkpoint.y, {
        world: forest07.world,
        platforms: forest07.platforms,
        hazards: [],
        enemies: [],
      }), `${flame.id} respawn geometrico`);
    }
    assert(layout.flames[0].y === 700 && layout.flames[0].supportId === 'g01', 'S1 a terra');
    assert(layout.flames[1].y === 510 && layout.flames[1].supportId === 'b04', 'S2 in quota');
    assert(layout.flames[1].checkpoint.x === 1920 && layout.flames[1].checkpoint.y === 510, 'checkpoint S2');
    assert(layout.flames[2].y === 500 && layout.flames[2].supportId === 'c04', 'S3 in quota');
    assert(layout.flames[2].checkpoint.x === 3245 && layout.flames[2].checkpoint.y === 500, 'checkpoint S3');
    assert(layout.flames[3].y === 700 && layout.flames[3].supportId === 'g04', 'S4 a terra');
    const types = new Set(layout.enemies.map((e) => e.type));
    assert(['ombretto', 'guscio', 'pipistrello', 'spettro'].every((type) => types.has(type)), 'famiglie originali');
    assert(layout.enemies.filter((e) => e.anchor === 'center').length === 4, '4 volanti');
    assert(layout.enemies.filter((e) => e.anchor === 'feet').length === 7, '7 terrestri');
    assert(forest07.plants.filter((p) => p.type === 'lightvine').length === 4, '4 lightvine');
  });

  check('percorsi reversibili: due salite per S2 e S3, cache saltabili, energia zero', () => {
    const all = flood(layout);
    for (const flame of layout.flames) assert(all.found.has(flame.supportId), `${flame.id} raggiungibile`);
    assert(all.found.has(layout.exit.supportId), 'uscita raggiungibile');
    assert(all.found.size === layout.platforms.length, 'grafo connesso');
    const mandatory = flood(layout, ['main', 'sanctuary-approach']);
    for (const flame of layout.flames) assert(mandatory.found.has(flame.supportId), `${flame.id} senza cache`);
    assert(mandatory.found.has(layout.exit.supportId), 'uscita senza cache');
    assert(!mandatory.found.has('a03') && !mandatory.found.has('b09') && !mandatory.found.has('c08') && !mandatory.found.has('d03'), 'depositi fuori dal percorso obbligatorio');
    for (const approach of layout.exploration.alternateApproaches) {
      const flame = layout.flames.find((f) => f.id === approach.sanctuaryId);
      assert(flame && approach.left.at(-1) === flame.supportId && approach.right.at(-1) === flame.supportId, `${approach.sanctuaryId} due arrivi`);
      assert(approach.left.slice(1, -1).every((id) => !approach.right.includes(id)), `${approach.sanctuaryId} vie indipendenti`);
      for (const path of [approach.left, approach.right]) {
        for (let i = 1; i < path.length; i += 1) {
          assert(all.graph.get(path[i - 1]).has(path[i]), `${path[i - 1]}->${path[i]}`);
        }
      }
    }
    assert(layout.routeLinks.filter((edge) => edge.kind === 'main').length === 4, 'quattro salti principali');
    const zero = createEnergyState(0);
    assert(zero.energy === 0 && !zero.attacksEnabled, 'fixture energia zero');
    assert(maxChargeTimeForEnergy(0) === 0, 'nessuna carica a zero');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('swim') && !gameSrc.includes('drain'), 'niente nuoto o drenaggio');
  });

  check('portale 22.1: geometria fisica, contatto a terra, assorbimento indipendente dai depositi', () => {
    const geometry = portalEntryGeometry(forest07.portal, portalManifest, CONFIG.ember.height);
    const support = forest07.platforms.find((p) => p.id === 'g05');
    assert(geometry.trigger.x > support.x && geometry.trigger.x + geometry.trigger.w < support.x + support.w, 'trigger su g05');
    assert(layout.exit.requiredFlameIds.length === 4, '4/4 richiesto');
    const make = (x, grounded = true) => ({ grounded, x: x - 14, y: forest07.portal.y - 36, w: 28, h: 36, facing: 1 });
    assert(!portalEntryContact(make(forest07.portal.x - 100), forest07.portal, portalManifest), 'lontano non entra');
    assert(!portalEntryContact(make(forest07.portal.x, false), forest07.portal, portalManifest), 'in aria non entra');
    for (const dx of [-20, 20]) {
      const ember = make(forest07.portal.x + dx);
      assert(portalEntryContact(ember, forest07.portal, portalManifest), `contatto ${dx}`);
      const motion = createPortalEntryMotion(ember, forest07.portal, portalManifest);
      let pose;
      for (let i = 0; i < 120; i += 1) pose = advancePortalEntryMotion(motion, 1 / 60);
      assert(pose.arrived && pose.alpha === 0 && Math.abs(pose.feetX - forest07.portal.x) < 1e-6, 'ingresso completo');
    }
    const p = createProgression(forest07);
    lightFlame(p, 'flame01');
    lightFlame(p, 'flame02');
    lightFlame(p, 'flame03');
    assert(!p.portalOpen && p.litCount === 3, '3/4 portale chiuso');
    lightFlame(p, 'flame04');
    assert(p.portalOpen && p.litCount === 4, '4/4 portale aperto');
    assert(!canTriggerSchemeCompletion({ portalCrossed: false, litCount: 4, requiredCount: 4 }), '4 luci senza portale');
    assert(canTriggerSchemeCompletion({ portalCrossed: true, litCount: 4, requiredCount: 4 }), '4/4 e portale');
    assert(layout.exploration.caches.every((cache) => cache.affectsCompletion === false), 'cache non completano');
  });

  check('illuminazione e HUD 0/4..4/4, camera mondo 960, schemi precedenti invariati', () => {
    for (const lit of [0, 1, 2, 3, 4]) {
      assert(Math.abs(flameAmbientTarget(lit, 4) - lit / 4) < 1e-9, `ambient ${lit}/4`);
      const flames = [1, 2, 3, 4].map((n) => ({ id: `f${n}`, lit: n <= lit }));
      const hud = hudStateFromGame(mockHud(flames));
      assert(hud.litFlames === lit && hud.totalFlames === 4, `HUD ${lit}/4`);
    }
    assert(forest01.flames.length === 3 && forest02.flames.length === 3 && forest03.flames.length === 4 && forest04.flames.length === 4 && forest05.flames.length === 4 && forest06.flames.length === 4, 'santuari precedenti');
    const audio = new AudioSystem();
    audio.worldMix = audioManifest.worldMix;
    audio.setLitTotal(4);
    assert(audio.mixForLit(4, 4).musicMultiplier === 1, 'mix pieno a 4/4');
    const cam = new Camera();
    cam.reset(120, 682, forest07.world);
    assert(forest07.world.height === 960, 'world.height 960');
    assert(cam.y >= 0 && cam.y <= forest07.world.height - cam.viewH, 'clamp camera');
    assert(Math.abs((forest07.world.height - cam.viewH) - 420) < 1e-9, 'camera terra y420');
    cam.reset(1435, 307, forest07.world);
    assert(cam.y < 420 && cam.y >= 0, 'camera sale sul ramo b09');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-05'"), 'tempio resta su 05');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-04'"), 'pozze restano su 04');
  });

  check('campagna: 07 locked su profilo nuovo, disponibile dopo 01..06, next 06 verso 08, niente 09', () => {
    assert(forest01.next.schemeId === 'forest-02', 'next 01');
    assert(forest02.next.schemeId === 'forest-03', 'next 02');
    assert(forest03.next.schemeId === 'forest-04', 'next 03');
    assert(forest04.next.schemeId === 'forest-05', 'next 04');
    assert(forest05.next.schemeId === 'forest-06', 'next 05');
    assert(forest06.next.schemeId === 'forest-07', 'next 06');
    const levels = createLevels();
    assert(!levels.canStart('forest', 'forest-07', { completed: new Set() }), 'nuovo profilo: 07 locked');
    assert(!levels.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05']) }), '07 locked senza 06');
    assert(levels.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06']) }), '07 dopo 01..06');
    assert(levels.canStart('forest', 'forest-08', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07']) }), '08 dopo 01..07');
    assert(levels.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '09 dopo 01..08');
    assert(!levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '10 locked senza 09');
    assert(levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08', 'forest-09']) }), '10 dopo 01..09');
    assert(levels.next(forest06) === forest07, 'next oggetto 07');
    assert(levels.next(forest07)?.schemeId === 'forest-08', 'next 08');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06'] });
    const isolatedRegistry = new EnemyRegistry();
    registerForestEnemies(isolatedRegistry);
    const isolated = new LevelManager(isolatedWorlds, isolatedRegistry);
    isolated.register(forest01);
    isolated.register(forest02);
    isolated.register(forest03);
    isolated.register(forest04);
    isolated.register(forest05);
    isolated.register(forest06);
    assert(!isolated.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06']) }), 'fixture 07 mancante');
    const locked = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(locked.nodes[6].status === 'locked' && !locked.nodes[6].launchable, 'mappa 1-7 locked senza 06');
    const progress = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(progress.nodes[6].status === 'available' && progress.nodes[6].launchable, 'mappa 1-7 disponibile');
    assert(progress.nodes[7].status === 'locked', '1-8 locked senza 07');
    assert(progress.completedCount === 6 && progress.totalCount === 10, '6/10 prima della vittoria 07');
    assert(progress.routes[5].lit === true, 'tratto 06-07 acceso');
    const won = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(won.completedCount === 7 && won.nodes[6].status === 'completed', '7/10 dopo vittoria');
    assert(won.nodes[7].status === 'available' && won.nodes[7].launchable, '1-8 disponibile dopo 07');
    assert(won.nodes[8].status === 'locked', '1-9 locked senza 08');
    assert(won.routes[6].lit === true, 'tratto verso 1-8 acceso');
  });

  check('ricordo 07: manifest, timing, hero, unlock solo dopo 4/4 e portale, plannedNextScheme inerte', () => {
    assert(memory.id === 'forest-memory-07', 'id');
    assert(memory.afterScheme === 'forest-07', 'dopo 1-7');
    assert(memory.plannedNextScheme === 'forest-08', 'plannedNextScheme relazione');
    assert(memory.durationSeconds === 17 && memory.scenes.length === 2, '17 s due beat');
    assert(memory.scenes[0].duration === 8 && memory.scenes[1].duration === 9, '0-8 e 8-17');
    assert(memory.scenes[0].caption.includes('non aveva dimenticato tutte le sue luci'), 'caption 1');
    assert(memory.scenes[1].caption.includes('albero più antico'), 'caption 2');
    assert(memory.hero.anchor.x === 0.26 && memory.hero.anchor.y === 0.685, 'anchor');
    assert(memory.hero.lightLevel === 1 && memory.audio.voice === false, 'Scintilla muta');
    assert(memory.scenes.every((scene) => scene.image === 'assets/worlds/forest/story/interludes/forest-memory-07/remembering-glade.png'), 'path PNG');
    assert(existsSync(join(root, memory.scenes[0].image)), 'PNG risolvibile');
    assert(worldInterludeManifestPath('forest', 'forest-memory-07').endsWith('forest-memory-07/manifest.json'), 'manifest path');
    const registry = createInterludeRegistry();
    assert(registry.ids().join(',') === 'forest-memory-01,forest-memory-02,forest-memory-03,forest-memory-04,forest-memory-05,forest-memory-06,forest-memory-07,forest-memory-08,forest-memory-09,forest-epilogue', 'nove ricordi');
    const known = {
      schemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07'],
      memoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07'],
    };
    let campaign = createDefaultCampaign();
    campaign = completeSchemeInCampaign(campaign, 'forest-01', 'forest-memory-01', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-02', 'forest-memory-02', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-03', 'forest-memory-03', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-04', 'forest-memory-04', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-05', 'forest-memory-05', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-06', 'forest-memory-06', known);
    assert(!campaign.unlockedMemoryIds.includes('forest-memory-07'), '07 non sbloccato dopo 06');
    campaign = completeSchemeInCampaign(campaign, 'forest-07', 'forest-memory-07', known);
    assert(campaign.unlockedMemoryIds.includes('forest-memory-07'), 'sblocco dopo vittoria 07');
    assert(shouldAutoplayMemory({
      memory: { id: 'forest-memory-07' },
      unlocked: true,
      viewed: false,
      available: true,
    }), 'autoplay prima visione');
    campaign = markMemoryViewed(campaign, 'forest-memory-07', known);
    assert(!shouldAutoplayMemory({
      memory: { id: 'forest-memory-07' },
      unlocked: true,
      viewed: true,
      available: true,
    }), 'niente autoplay se visto');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('plannedNextScheme &&'), 'plannedNextScheme non avvia schemi');
  });

  check('cue forest-07 non bloccanti, distinte, path catalogo', () => {
    assert(story.levelId === 'forest-07', 'levelId');
    assert(story.narrativePresentation.blocking === false, 'non blocca');
    assert(story.events.length === 6, '6 cue');
    assert(worldLevelStoryPath('forest', 'forest-07') === 'assets/worlds/forest/story/forest-07-story.json', 'path cue');
    const cues = new LevelStory();
    cues.load(story);
    cues.emit('levelEnter', { freshEntry: true, litCount: 0 });
    assert(cues.active?.text.includes('Radura Perduta'), 'arrivo 07');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    assert(cues.queue[0].text.includes('germogli'), 'prima luce');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 4 });
    const finale = cues.emit('levelComplete', { portalCrossed: true, litCount: 4 });
    assert(finale.includes('radici più antiche'), 'frase finale');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes('this.levels.list().map'), 'loadStories da catalogo');
  });

  await checkAsync('asset HTTP forest-07 senza 404, forest-08, forest-09 e forest-10 presenti', async () => {
    const paths = [
      'assets/worlds/forest/levels/forest-07.json',
      'assets/worlds/forest/story/forest-07-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-07/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-07/remembering-glade.png',
      'js/levels/forest07.js',
      'js/worlds/catalog.js',
    ];
    for (const rel of paths) {
      const res = await fetch(`http://emberfall.local/${rel}`);
      assert(res.ok, `${rel} HTTP ${res.status}`);
    }
    const served08 = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-08.json');
    assert(served08.ok, 'forest-08 servito');
    const served09 = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-09.json');
    assert(served09.ok, 'forest-09 servito');
    const missing = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-10.json');
    assert(missing.ok, 'forest-10 servito');
  });

  return results;
}
