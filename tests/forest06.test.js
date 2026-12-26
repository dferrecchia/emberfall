import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { forest02 } from '../js/levels/forest02.js';
import { forest03 } from '../js/levels/forest03.js';
import { forest04 } from '../js/levels/forest04.js';
import { forest05 } from '../js/levels/forest05.js';
import { forest06, forest06Layout } from '../js/levels/forest06.js';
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
import { createEnergyState, interpolateWave, maxChargeTimeForEnergy } from '../js/systems/LightEnergy.js';
import { createProgression, lightFlame } from '../js/systems/Progression.js';
import { LevelStory } from '../js/systems/LevelStory.js';
import { AudioSystem } from '../js/systems/Audio.js';
import { Camera } from '../js/core/Camera.js';
import { isSafeRespawn } from '../js/systems/Checkpoint.js';
import { beamRect, clipBeamByWalls, enemiesInBeam, enemiesInRadius, enemiesInViewport } from '../js/systems/Combat.js';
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

function fakeEmber(x, y) {
  return { x: x - 14, y: y - 36, w: 28, h: 36, grounded: true };
}

function liveEnemies() {
  const registry = registerForestEnemies(new EnemyRegistry());
  return forest06.enemies.map((entry) => registry.create({ ...entry, phase: 0 }, forestWorld));
}

export async function runForest06Tests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };
  const checkAsync = async (name, fn) => {
    await fn();
    results.push(name);
  };

  const layout = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/levels/forest-06.json'), 'utf8'));
  const story = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-06-story.json'), 'utf8'));
  const memory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-06/manifest.json'), 'utf8'));
  const portalManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/portals/portal.json'), 'utf8'));
  const mapManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/map/map-v2.json'), 'utf8'));
  const audioManifest = JSON.parse(readFileSync(join(root, 'assets/shared/audio/audio-manifest.json'), 'utf8'));

  check('file fase 25 presenti, mockup solo reference, PNG ricordo', () => {
    const files = [
      'base/EMBERFALL_FASE_25_LAYOUT_E_PROMPT.md',
      'base/forest-06-mockup.png',
      'assets/worlds/forest/levels/forest-06.json',
      'assets/worlds/forest/story/forest-06-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-06/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-06/forgotten-trail.png',
      'js/levels/forest06.js',
      'tools/validate-forest-06.mjs',
      'js/levels/compileForestLevel.js',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const mockup = pngSize('base/forest-06-mockup.png');
    assert(mockup.width === 2172 && mockup.height === 724, 'mockup reference');
    const art = pngSize('assets/worlds/forest/story/interludes/forest-memory-06/forgotten-trail.png');
    assert(art.width === 1672 && art.height === 941, 'fondale ricordo 1672x941');
    assert(existsSync(join(root, 'js/levels/forest07.js')), 'forest-07 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-07.json')), 'layout 07 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-07/manifest.json')), 'memory07 presente');
    assert(existsSync(join(root, 'js/levels/forest08.js')), 'forest-08 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-08.json')), 'layout 08 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-08/manifest.json')), 'memory08 presente');
    assert(existsSync(join(root, 'js/levels/forest09.js')), 'forest-09 presente');
    assert(existsSync(join(root, 'js/levels/forest10.js')), 'modulo forest-10 presente');
  });

  check('runtime forest-06 allineato al JSON: 6 solidi, 20 one-way, 4 santuari, 48 pickup, 17 nemici', () => {
    assert(forest06.schemeId === 'forest-06' && forest06.worldId === 'forest', 'id');
    assert(forest06.title === 'Il Sentiero delle Ombre', 'titolo');
    assert(forest06.size.width === 6000 && forest06.size.height === 900, 'dimensioni');
    assert(forest06.startingEnergy === 50 && forest06.startingEnergy === CONFIG.energy.start, 'energia 50');
    assert(forest06.spawn.x === 106 && forest06.spawn.y === 644, 'spawn piedi 120,680');
    assert(layout.platforms.length === 26, '26 supporti JSON');
    assert(forest06.platforms.filter((p) => p.type === 'ground').length === 6, '6 solidi');
    assert(forest06.platforms.filter((p) => p.oneWay).length === 20, '20 one-way');
    assert(forest06.movers.length === 0 && forest06.mechanisms.length === 0, 'niente mover');
    assert(forest06.enemies.length === 17, '17 nemici');
    assert(forest06.pickups.length === 48, '48 pickup');
    assert(forest06.pickups.reduce((sum, p) => sum + p.value, 0) === 850, 'luce nominale 850');
    assert(forest06.sanctuaries.length === 4 && forest06.flames.length === 4, '4 santuari');
    assert(forest06.interactives.length === 0, 'nessun interattivo');
    assert(forest06.portal.x === 5850 && forest06.portal.y === 680 && forest06.portal.supportId === 'g06', 'portale');
    assert(forest06.portal.scale === 0.74, 'scala portale');
    assert(forest06.next?.schemeId === 'forest-07', 'next verso forest-07');
    assert(forest06.difficulty === 3, 'difficoltà 3');
    assert(forest06Layout.id === layout.id, 'layout esportato');
    assert(forest06.combatStaging && forest06.combatStaging.tap && forest06.combatStaging.mega, 'combatStaging reference');
    const compiled = compileForestLevel(layout, { next: null, hints: forest06.hints });
    assert(compiled.platforms.length === forest06.platforms.length, 'compilatore riusabile');
    const src = readFileSync(join(root, 'js/levels/forest06.js'), 'utf8');
    assert(src.includes('compileForestLevel'), 'usa compileForestLevel');
    assert(!src.includes('SIGIL_X'), 'niente coordinate hardcoded forest-01');
    assert(!forest06.visualPools, 'niente pozze su 06');
    assert(!forest06.templeRuins, 'niente tempio su 06');
    assert(forest04.visualPools?.length === 2, 'pozze restano su 04');
    assert(forest05.templeRuins?.length === 4, 'tempio resta su 05');
    assert(CONFIG.beam.cost === 40 && CONFIG.beam.length === 720 && CONFIG.beam.width === 28, 'costi raggio invariati');
    assert(CONFIG.wave.keys[0].cost === 10 && CONFIG.wave.keys[2].cost === 45 && CONFIG.wave.keys[4].cost === 80, 'costi onda invariati');
  });

  check('santuari, checkpoint a terra, pickup, famiglie originali', () => {
    const progress = createProgression(forest06);
    assert(progress.requiredCount === 4 && progress.litCount === 0, '0/4 all avvio');
    const energy = createEnergyState(forest06.startingEnergy);
    assert(energy.energy === 50, 'energia iniziale 50');
    const solids = forest06.platforms.filter((p) => !p.oneWay);
    for (const data of forest06.pickups) {
      const pickup = clearPickupFromSolids(new LightPickup(data), forest06.platforms, forest06.world);
      const hit = solids.find((p) => aabbOverlap(pickup.hitbox(), p));
      assert(!hit, `${data.id} dentro ${hit?.id || hit?.type}`);
    }
    for (const flame of layout.flames) {
      const runtime = forest06.flames.find((item) => item.id === flame.id);
      const support = forest06.platforms.find((p) => p.id === flame.supportId);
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
        world: forest06.world,
        platforms: forest06.platforms,
        hazards: [],
        enemies: [],
      }), `${flame.id} respawn geometrico`);
    }
    assert(layout.flames.every((f) => f.y === 680), 'quattro fiammelle a terra');
    const types = new Set(layout.enemies.map((e) => e.type));
    assert(['ombretto', 'guscio', 'pipistrello', 'spettro'].every((type) => types.has(type)), 'famiglie originali');
    assert(layout.enemies.filter((e) => e.anchor === 'center').length === 6, '6 volanti');
    assert(layout.enemies.filter((e) => e.anchor === 'feet').length === 11, '11 terrestri');
  });

  check('combatStaging solo reference: X breve, X caricato, C, mega viewport', () => {
    const enemies = liveEnemies();
    const tap = layout.staging.tap;
    const tapHits = enemiesInRadius(enemies, tap.stand.x, tap.stand.y - CONFIG.ember.height / 2, tap.radius, new Set());
    assert(tapHits.map((e) => e.id).join(',') === 'e01', 'X breve colpisce e01');
    assert(!tapHits.some((e) => e.id === 'e02'), 'e02 fuori portata');
    const charged = layout.staging.charged;
    const chargedHits = enemiesInRadius(enemies, charged.stand.x, charged.stand.y - CONFIG.ember.height / 2, charged.radius, new Set());
    assert(chargedHits.map((e) => e.id).sort().join(',') === 'e03,e04,e05', 'X 1s tre bersagli');
    const beam = clipBeamByWalls(
      beamRect(fakeEmber(layout.staging.beam.stand.x, layout.staging.beam.stand.y), layout.staging.beam.stand.facing),
      forest06.platforms,
      layout.staging.beam.stand.facing,
    );
    const beamHits = enemiesInBeam(enemies, beam, new Set()).map((e) => e.id);
    assert(beamHits.join(',') === 'e06,e07,e08', 'C tre terrestri');
    assert(!beamHits.includes('e09'), 'pipistrello fuori fascio');
    const reverse = clipBeamByWalls(
      beamRect(fakeEmber(layout.staging.beam.stand.x, layout.staging.beam.stand.y), -1),
      forest06.platforms,
      -1,
    );
    const reverseHits = enemiesInBeam(enemies, reverse, new Set()).map((e) => e.id);
    assert(!reverseHits.includes('e06') && !reverseHits.includes('e07') && !reverseHits.includes('e08'), 'C direzione contraria manca il gruppo');
    const camera = new Camera();
    camera.reset(layout.staging.mega.stand.x, layout.staging.mega.stand.y - CONFIG.ember.height / 2, forest06.world);
    camera.follow(layout.staging.mega.stand.x, layout.staging.mega.stand.y - CONFIG.ember.height / 2, 1, forest06.world, 2);
    const view = camera.worldRect();
    const megaHits = enemiesInViewport(enemies, view, new Set()).map((e) => e.id);
    assert(megaHits.sort().join(',') === 'e10,e11,e12,e13,e14', 'mega solo viewport');
    assert(!megaHits.includes('e15'), 'e15 fuori schermo');
    const radiusHits = enemiesInRadius(enemies, layout.staging.mega.stand.x, layout.staging.mega.stand.y - CONFIG.ember.height / 2, layout.staging.mega.radius, new Set());
    assert(radiusHits.length < 5, 'raggio normale non copre i cinque');
    assert(interpolateWave(0).cost === 10 && interpolateWave(1).cost === 45 && interpolateWave(2).cost === 80, 'costi staging');
    assert(interpolateWave(2).mega === true && interpolateWave(1.5).mega === false, 'mega solo a 2s');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('combatStaging'), 'Game non usa combatStaging');
  });

  check('bypass energia zero: tutti i santuari raggiungibili senza attacchi', () => {
    const graph = new Map(layout.platforms.map((p) => [p.id, new Set()]));
    for (const link of layout.routeLinks) {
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
    for (const flame of layout.flames) assert(found.has(flame.supportId), `${flame.id} raggiungibile`);
    assert(found.has(layout.exit.supportId), 'uscita raggiungibile');
    assert(layout.routeLinks.filter((edge) => edge.kind === 'main').length === 5, 'cinque salti principali');
    assert(layout.routeLinks.filter((edge) => edge.kind === 'optional-bypass').length === 25, 'bypass statici');
    const zero = createEnergyState(0);
    assert(zero.energy === 0 && !zero.attacksEnabled, 'fixture energia zero');
    assert(maxChargeTimeForEnergy(0) === 0, 'nessuna carica a zero');
    assert(maxChargeTimeForEnergy(79) < 2 && maxChargeTimeForEnergy(80) === 2, 'soglia mega 80');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('swim') && !gameSrc.includes('drain'), 'niente nuoto o drenaggio');
  });

  check('portale 22.1: geometria fisica, contatto a terra, assorbimento e alpha zero', () => {
    const geometry = portalEntryGeometry(forest06.portal, portalManifest, CONFIG.ember.height);
    const support = forest06.platforms.find((p) => p.id === 'g06');
    assert(geometry.trigger.x > support.x && geometry.trigger.x + geometry.trigger.w < support.x + support.w, 'trigger su g06');
    assert(layout.exit.requiredFlameIds.length === 4, '4/4 richiesto');
    const make = (x, grounded = true) => ({ grounded, x: x - 14, y: forest06.portal.y - 36, w: 28, h: 36, facing: 1 });
    assert(!portalEntryContact(make(forest06.portal.x - 100), forest06.portal, portalManifest), 'lontano non entra');
    assert(!portalEntryContact(make(forest06.portal.x, false), forest06.portal, portalManifest), 'in aria non entra');
    for (const dx of [-20, 20]) {
      const ember = make(forest06.portal.x + dx);
      assert(portalEntryContact(ember, forest06.portal, portalManifest), `contatto ${dx}`);
      const motion = createPortalEntryMotion(ember, forest06.portal, portalManifest);
      let pose;
      for (let i = 0; i < 120; i += 1) pose = advancePortalEntryMotion(motion, 1 / 60);
      assert(pose.arrived && pose.alpha === 0 && Math.abs(pose.feetX - forest06.portal.x) < 1e-6, 'ingresso completo');
    }
    const p = createProgression(forest06);
    lightFlame(p, 'flame01');
    lightFlame(p, 'flame02');
    lightFlame(p, 'flame03');
    assert(!p.portalOpen && p.litCount === 3, '3/4 portale chiuso');
    lightFlame(p, 'flame04');
    assert(p.portalOpen && p.litCount === 4, '4/4 portale aperto');
    assert(!canTriggerSchemeCompletion({ portalCrossed: false, litCount: 4, requiredCount: 4 }), '4 luci senza portale');
    assert(canTriggerSchemeCompletion({ portalCrossed: true, litCount: 4, requiredCount: 4 }), '4/4 e portale');
  });

  check('illuminazione e HUD 0/4..4/4, camera mondo 900, schemi precedenti invariati', () => {
    for (const lit of [0, 1, 2, 3, 4]) {
      assert(Math.abs(flameAmbientTarget(lit, 4) - lit / 4) < 1e-9, `ambient ${lit}/4`);
      const flames = [1, 2, 3, 4].map((n) => ({ id: `f${n}`, lit: n <= lit }));
      const hud = hudStateFromGame(mockHud(flames));
      assert(hud.litFlames === lit && hud.totalFlames === 4, `HUD ${lit}/4`);
    }
    assert(forest01.flames.length === 3 && forest02.flames.length === 3 && forest03.flames.length === 4 && forest04.flames.length === 4 && forest05.flames.length === 4, 'santuari precedenti');
    const audio = new AudioSystem();
    audio.worldMix = audioManifest.worldMix;
    audio.setLitTotal(4);
    assert(audio.mixForLit(4, 4).musicMultiplier === 1, 'mix pieno a 4/4');
    const cam = new Camera();
    cam.reset(120, 662, forest06.world);
    assert(forest06.world.height === 900, 'world.height 900');
    assert(cam.y >= 0 && cam.y <= forest06.world.height - cam.viewH, 'clamp camera');
    assert(Math.abs((forest06.world.height - cam.viewH) - 360) < 1e-9, 'camera terra y360');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-05'"), 'tempio resta su 05');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-04'"), 'pozze restano su 04');
  });

  check('campagna: 06 locked su profilo nuovo, disponibile dopo 01..05, next 05 verso 07, niente 08', () => {
    assert(forest01.next.schemeId === 'forest-02', 'next 01');
    assert(forest02.next.schemeId === 'forest-03', 'next 02');
    assert(forest03.next.schemeId === 'forest-04', 'next 03');
    assert(forest04.next.schemeId === 'forest-05', 'next 04');
    assert(forest05.next.schemeId === 'forest-06', 'next 05');
    const levels = createLevels();
    assert(!levels.canStart('forest', 'forest-06', { completed: new Set() }), 'nuovo profilo: 06 locked');
    assert(!levels.canStart('forest', 'forest-06', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04']) }), '06 locked senza 05');
    assert(levels.canStart('forest', 'forest-06', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05']) }), '06 dopo 01..05');
    assert(!levels.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05']) }), '07 locked senza 06');
    assert(levels.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06']) }), '07 dopo 01..06');
    assert(levels.canStart('forest', 'forest-08', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07']) }), '08 dopo 01..07');
    assert(levels.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '09 dopo 01..08');
    assert(!levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '10 locked senza 09');
    assert(levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08', 'forest-09']) }), '10 dopo 01..09');
    assert(levels.next(forest05) === forest06, 'next oggetto 06');
    assert(levels.next(forest06)?.schemeId === 'forest-07', 'next 07');
    assert(levels.next(forest07)?.schemeId === 'forest-08', 'next 08');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05'] });
    const isolatedRegistry = new EnemyRegistry();
    registerForestEnemies(isolatedRegistry);
    const isolated = new LevelManager(isolatedWorlds, isolatedRegistry);
    isolated.register(forest01);
    isolated.register(forest02);
    isolated.register(forest03);
    isolated.register(forest04);
    isolated.register(forest05);
    assert(!isolated.canStart('forest', 'forest-06', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05']) }), 'fixture 06 mancante');
    const locked = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(locked.nodes[5].status === 'locked' && !locked.nodes[5].launchable, 'mappa 1-6 locked senza 05');
    const progress = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(progress.nodes[5].status === 'available' && progress.nodes[5].launchable, 'mappa 1-6 disponibile');
    assert(progress.nodes[6].status === 'locked', '1-7 locked senza 06');
    assert(progress.completedCount === 5 && progress.totalCount === 10, '5/10 prima della vittoria 06');
    assert(progress.routes[4].lit === true, 'tratto 05-06 acceso');
    const won = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(won.completedCount === 6 && won.nodes[5].status === 'completed', '6/10 dopo vittoria');
    assert(won.nodes[6].status === 'available' && won.nodes[6].launchable, '1-7 disponibile dopo 06');
    assert(won.nodes[7].status === 'locked', '1-8 locked senza 07');
    assert(won.nodes[8].status === 'locked', '1-9 locked senza 08');
    assert(won.routes[5].lit === true, 'tratto verso 1-7 acceso');
    assert(won.routes[6].lit === false, 'tratto verso 1-8 spento');
  });

  check('ricordo 06: manifest, timing, hero, unlock solo dopo 4/4 e portale, plannedNextScheme inerte', () => {
    assert(memory.id === 'forest-memory-06', 'id');
    assert(memory.afterScheme === 'forest-06', 'dopo 1-6');
    assert(memory.plannedNextScheme === 'forest-07', 'plannedNextScheme relazione');
    assert(memory.durationSeconds === 16 && memory.scenes.length === 2, '16 s due beat');
    assert(memory.scenes[0].duration === 7.5 && memory.scenes[1].duration === 8.5, '0-7.5 e 7.5-16');
    assert(memory.scenes[0].caption.includes('propria luce lungo quei sentieri'), 'caption 1');
    assert(memory.scenes[1].caption.includes('radura nascosta'), 'caption 2');
    assert(memory.hero.anchor.x === 0.26 && memory.hero.anchor.y === 0.685, 'anchor');
    assert(memory.hero.lightLevel === 1 && memory.audio.voice === false, 'Scintilla muta');
    assert(memory.scenes.every((scene) => scene.image === 'assets/worlds/forest/story/interludes/forest-memory-06/forgotten-trail.png'), 'path PNG');
    assert(existsSync(join(root, memory.scenes[0].image)), 'PNG risolvibile');
    assert(worldInterludeManifestPath('forest', 'forest-memory-06').endsWith('forest-memory-06/manifest.json'), 'manifest path');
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
    assert(!campaign.unlockedMemoryIds.includes('forest-memory-06'), '06 non sbloccato dopo 05');
    campaign = completeSchemeInCampaign(campaign, 'forest-06', 'forest-memory-06', known);
    assert(campaign.unlockedMemoryIds.includes('forest-memory-06'), 'sblocco dopo vittoria 06');
    assert(shouldAutoplayMemory({
      memory: { id: 'forest-memory-06' },
      unlocked: true,
      viewed: false,
      available: true,
    }), 'autoplay prima visione');
    campaign = markMemoryViewed(campaign, 'forest-memory-06', known);
    assert(!shouldAutoplayMemory({
      memory: { id: 'forest-memory-06' },
      unlocked: true,
      viewed: true,
      available: true,
    }), 'niente autoplay se visto');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('plannedNextScheme &&'), 'plannedNextScheme non avvia schemi');
  });

  check('cue forest-06 non bloccanti, distinte, path catalogo', () => {
    assert(story.levelId === 'forest-06', 'levelId');
    assert(story.narrativePresentation.blocking === false, 'non blocca');
    assert(story.events.length === 6, '6 cue');
    assert(worldLevelStoryPath('forest', 'forest-06') === 'assets/worlds/forest/story/forest-06-story.json', 'path cue');
    const cues = new LevelStory();
    cues.load(story);
    cues.emit('levelEnter', { freshEntry: true, litCount: 0 });
    assert(cues.active?.text.includes('Sentiero delle Ombre'), 'arrivo 06');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    assert(cues.queue[0].text.includes('varco tra le ombre'), 'prima luce');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 4 });
    const finale = cues.emit('levelComplete', { portalCrossed: true, litCount: 4 });
    assert(finale.includes('radura nascosta'), 'frase finale');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes('this.levels.list().map'), 'loadStories da catalogo');
  });

  await checkAsync('asset HTTP forest-06 senza 404, forest-07, forest-08, forest-09 e forest-10 presenti', async () => {
    const paths = [
      'assets/worlds/forest/levels/forest-06.json',
      'assets/worlds/forest/story/forest-06-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-06/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-06/forgotten-trail.png',
      'js/levels/forest06.js',
      'js/worlds/catalog.js',
    ];
    for (const rel of paths) {
      const res = await fetch(`http://emberfall.local/${rel}`);
      assert(res.ok, `${rel} HTTP ${res.status}`);
    }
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
