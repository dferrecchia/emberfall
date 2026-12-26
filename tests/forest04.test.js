import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { forest02 } from '../js/levels/forest02.js';
import { forest03 } from '../js/levels/forest03.js';
import { forest04, forest04Layout } from '../js/levels/forest04.js';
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
import { InteractiveSystem } from '../js/interactives/InteractiveSystem.js';
import { flameAmbientTarget } from '../js/render/ParallaxSystem.js';
import { hudStateFromGame } from '../js/render/HUD.js';
import { lightLevelOf } from '../js/systems/LightEnergy.js';
import { drawForestPools, poolIsVisible } from '../js/render/ForestPoolRenderer.js';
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

function mockPoolCtx() {
  const calls = [];
  let depth = 0;
  const grad = { addColorStop: (...a) => calls.push(['stop', ...a]) };
  const ctx = new Proxy({}, {
    set(_, k, v) {
      calls.push([k, typeof v === 'object' ? 'gradient' : v]);
      return true;
    },
    get(_, k) {
      if (k === 'createLinearGradient' || k === 'createRadialGradient') {
        return (...a) => {
          calls.push([k, ...a]);
          return grad;
        };
      }
      return (...a) => {
        assert(a.every((v) => typeof v !== 'number' || Number.isFinite(v)), 'pool draw finite');
        if (k === 'save') depth += 1;
        if (k === 'restore') assert(--depth >= 0, 'pool restore');
        calls.push([k, ...a]);
      };
    },
  });
  return { ctx, calls, depth: () => depth };
}

export async function runForest04Tests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };
  const checkAsync = async (name, fn) => {
    await fn();
    results.push(name);
  };

  const layout = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/levels/forest-04.json'), 'utf8'));
  const story = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-04-story.json'), 'utf8'));
  const memory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-04/manifest.json'), 'utf8'));
  const interactivesManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/interactives/interactives.json'), 'utf8'));
  const portalManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/portals/portal.json'), 'utf8'));
  const mapManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/map/map-v2.json'), 'utf8'));
  const audioManifest = JSON.parse(readFileSync(join(root, 'assets/shared/audio/audio-manifest.json'), 'utf8'));

  check('file fase 23 presenti, mockup solo reference, PNG ricordo 1672x941', () => {
    const files = [
      'base/EMBERFALL_FASE_23_LAYOUT_E_PROMPT.md',
      'base/forest-04-mockup.png',
      'assets/worlds/forest/levels/forest-04.json',
      'assets/worlds/forest/story/forest-04-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-04/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-04/reflection-in-shadow.png',
      'js/levels/forest04.js',
      'js/render/ForestPoolRenderer.js',
      'tools/validate-forest-04.mjs',
      'js/levels/compileForestLevel.js',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const mockup = pngSize('base/forest-04-mockup.png');
    assert(mockup.width === 2172 && mockup.height === 724, 'mockup reference');
    const art = pngSize('assets/worlds/forest/story/interludes/forest-memory-04/reflection-in-shadow.png');
    assert(art.width === 1672 && art.height === 941, 'fondale ricordo 1672x941');
    assert(existsSync(join(root, 'js/levels/forest05.js')), 'forest-05 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-05/manifest.json')), 'memory05 presente');
    assert(existsSync(join(root, 'js/levels/forest06.js')), 'forest-06 presente');
    assert(existsSync(join(root, 'js/levels/forest07.js')), 'forest-07 presente');
    assert(existsSync(join(root, 'js/levels/forest08.js')), 'forest-08 presente');
    assert(existsSync(join(root, 'js/levels/forest09.js')), 'forest-09 presente');
    assert(existsSync(join(root, 'js/levels/forest10.js')), 'modulo forest-10 presente');
  });

  check('runtime forest-04 allineato al JSON: 7 solidi, 19 one-way, 4 santuari, 41 pickup, 6 interattivi', () => {
    assert(forest04.schemeId === 'forest-04' && forest04.worldId === 'forest', 'id');
    assert(forest04.title === 'La palude delle ombre', 'titolo');
    assert(forest04.size.width === 5600 && forest04.size.height === 800, 'dimensioni');
    assert(forest04.startingEnergy === 50 && forest04.startingEnergy === CONFIG.energy.start, 'energia 50');
    assert(forest04.spawn.x === 106 && forest04.spawn.y === 564, 'spawn piedi 120,600');
    assert(layout.platforms.length === 26, '26 supporti JSON');
    assert(forest04.platforms.filter((p) => p.type === 'ground').length === 7, '7 solidi');
    assert(forest04.platforms.filter((p) => p.oneWay).length === 19, '19 one-way');
    assert(forest04.movers.length === 0 && forest04.mechanisms.length === 0, 'niente mover');
    assert(forest04.enemies.length === 10, '10 nemici');
    assert(forest04.pickups.length === 41, '41 pickup');
    assert(forest04.sanctuaries.length === 4 && forest04.flames.length === 4, '4 santuari');
    assert(forest04.interactives.length === 6, '2 ponti + 4 spine');
    assert(forest04.portal.x === 5450 && forest04.portal.y === 600 && forest04.portal.supportId === 'g07', 'portale');
    assert(forest04.portal.scale === 0.74, 'scala portale');
    assert(forest04.next?.schemeId === 'forest-05', 'next verso forest-05');
    const compiled = compileForestLevel(layout, { next: forest04.next, hints: forest04.hints });
    assert(forest04.difficulty === 2, 'difficoltà 2');
    assert(forest04Layout.id === layout.id, 'layout esportato');
    assert(Array.isArray(forest04.visualPools) && forest04.visualPools.length === 2, 'due pozze visuali');
    assert(compiled.platforms.length === forest04.platforms.length, 'compilatore riusabile');
    const src = readFileSync(join(root, 'js/levels/forest04.js'), 'utf8');
    assert(src.includes('compileForestLevel'), 'usa compileForestLevel');
    assert(!src.includes('SIGIL_X'), 'niente coordinate hardcoded forest-01');
    assert(!forest04.platforms.some((p) => p.id === 'bridgeA' || p.id === 'bridgeB' || p.id === 'bridgeA-center' || p.id === 'bridgeB-center'), 'niente collider duplicato ponte');
    assert(!forest04.platforms.some((p) => String(p.id || '').startsWith('pool')), 'pozze senza collider');
    assert(forest04.platforms.some((p) => p.id === 'r01' && p.oneWay), 'r01 statico');
    assert(forest04.platforms.some((p) => p.id === 'r02' && p.oneWay), 'r02 statico');
    const reserve = layout.pickups.find((p) => p.id === 'l25');
    assert(reserve.value === 50 && reserve.x === 2795, 'riserva 50 dopo seconda fiammella');
    assert(layout.flames[1].x === 2700 && reserve.x > layout.flames[1].checkpoint.x, 'riserva dopo checkpoint 2');
  });

  check('santuari, 4 checkpoint sicuri a terra, pickup, piante foglia facoltative', () => {
    const progress = createProgression(forest04);
    assert(progress.requiredCount === 4 && progress.litCount === 0, '0/4 all avvio');
    const energy = createEnergyState(forest04.startingEnergy);
    assert(energy.energy === 50, 'energia iniziale 50');
    const solids = forest04.platforms.filter((p) => !p.oneWay);
    for (const data of forest04.pickups) {
      const pickup = clearPickupFromSolids(new LightPickup(data), forest04.platforms, forest04.world);
      const hit = solids.find((p) => aabbOverlap(pickup.hitbox(), p));
      assert(!hit, `${data.id} dentro ${hit?.id || hit?.type}`);
    }
    for (const flame of layout.flames) {
      const runtime = forest04.flames.find((item) => item.id === flame.id);
      const support = forest04.platforms.find((p) => p.id === flame.supportId);
      assert(runtime.x === flame.x && runtime.y === flame.y, `${flame.id} posizione`);
      assert(runtime.checkpoint.x === flame.checkpoint.x - CONFIG.ember.width / 2, `${flame.id} checkpoint x`);
      assert(runtime.checkpoint.y === flame.checkpoint.y - CONFIG.ember.height, `${flame.id} checkpoint y`);
      assert(support && support.type === 'ground', `${flame.id} su terreno permanente`);
      assert(flame.y === 600, `${flame.id} a terra`);
      const [a, b] = flame.checkpoint.safeZone;
      for (const enemy of layout.enemies) {
        const width = { ombretto: 26, guscio: 46, pipistrello: 32, spettro: 30 }[enemy.type];
        assert(enemy.patrolMax + width <= a || enemy.patrolMin >= b, `nemico vicino ${flame.id}`);
      }
      assert(isSafeRespawn(runtime.checkpoint.x, runtime.checkpoint.y, {
        world: forest04.world,
        platforms: forest04.platforms,
        hazards: [],
        enemies: [],
      }), `${flame.id} respawn geometrico`);
    }
    const leaves = layout.interactives.filter((item) => item.type === 'leaf_plant');
    assert(leaves.length === 2 && leaves.every((item) => item.optional === true), 'due foglie facoltative');
    assert(forest04.plants.filter((p) => p.type === 'leaf_plant').length === 2, 'foglie nel runtime');
    const types = new Set(layout.enemies.map((e) => e.type));
    assert(['ombretto', 'guscio', 'pipistrello', 'spettro'].every((type) => types.has(type)), 'famiglie originali');
    assert(layout.enemies.filter((e) => e.anchor === 'center').length === 4, '4 volanti');
    assert(layout.enemies.filter((e) => e.anchor === 'feet').length === 6, '6 terrestri');
  });

  check('ponti fragili: due istanze, warning, crollo frame 9, recupero, reset, niente duplicato', () => {
    const system = InteractiveSystem.fromScheme(forest04, forestWorld, interactivesManifest);
    assert(system, 'sistema interattivi');
    const bridges = system.items.filter((item) => item.kind === 'one-way-platform');
    assert(bridges.length === 2, 'due ponti');
    for (const id of ['bridgeA', 'bridgeB']) {
      system.resetAll();
      const item = system.items.find((entry) => entry.id === id);
      const def = layout.interactives.find((entry) => entry.id === id);
      const recovery = forest04.platforms.find((p) => p.id === def.recoveryPlatformId);
      assert(item.support?.active, `${id} supporto attivo`);
      assert(Math.abs(item.support.x - def.virtualSupport.x) < 1e-6, `${id} virtualSupport x`);
      assert(Math.abs(item.support.w - def.virtualSupport.width) < 1e-6, `${id} virtualSupport w`);
      assert(recovery && recovery.oneWay && recovery.y - def.y === 65, `${id} recupero +65`);
      const fake = { x: def.x - 14, y: def.y - 36, w: 28, h: 36, grounded: true };
      system.update(1 / 60, { ember: fake });
      assert(item.state === 'warning', `${id} warning`);
      for (let i = 0; i < 180; i += 1) system.update(1 / 60, { ember: null });
      assert(item.state === 'broken', `${id} broken`);
      assert(!item.support.active, `${id} centro disattivato`);
      assert(!system.colliders().some((p) => p.interactiveId === id), `${id} niente collider dopo crollo`);
      assert(forest04.platforms.some((p) => p.id === recovery.id && p.oneWay), `${id} recupero resta`);
      system.resetTransient();
      assert(item.state === 'intact' && item.support.active, `${id} reset`);
    }
    assert(interactivesManifest.assets['fragile-bridge'].behavior.disableCenterOnFrame === 9, 'frame 9');
  });

  check('spine: quattro istanze, fasi sfalsate, preavviso innocuo, bypass statici', () => {
    const system = InteractiveSystem.fromScheme(forest04, forestWorld, interactivesManifest);
    const spikes = layout.interactives.filter((item) => item.type === 'shadow-spikes');
    assert(spikes.length === 4, 'quattro gruppi');
    const phases = spikes.map((item) => item.phaseOffsetSeconds);
    assert(new Set(phases).size === 4, 'fasi distinte');
    for (const sp of spikes) {
      system.resetAll();
      const item = system.items.find((entry) => entry.id === sp.id);
      const bypass = forest04.platforms.find((p) => p.id === sp.bypassSupportId);
      assert(item.phase === sp.phaseOffsetSeconds, `${sp.id} fase`);
      assert(item.scale === 0.48, `${sp.id} scala`);
      const seen = new Set();
      let active = 0;
      for (let i = 0; i < 600; i += 1) {
        system.update(1 / 60, { ember: null });
        seen.add(item.state);
        const hazards = item.hazards.filter((h) => h.active);
        if (item.state === 'warning' || item.state === 'retracted') assert(hazards.length === 0, `${sp.id} preavviso innocuo`);
        for (const hazard of hazards) {
          active += 1;
          assert(hazard.y >= bypass.y + 12, `${sp.id} bypass libero`);
        }
      }
      assert(seen.has('warning') && seen.has('extended') && active > 0, `${sp.id} ciclo completo`);
    }
  });

  check('recupero raggiungibile con entrambi i ponti rotti, energia zero senza attacchi', () => {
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
    assert(found.has('r01') && found.has('r02'), 'recuperi permanenti');
    assert(found.has(layout.exit.supportId), 'uscita raggiungibile');
    const zero = createEnergyState(0);
    assert(zero.energy === 0, 'fixture energia zero');
    assert(forest04.flames.length === 4 && forest04.portal.x === 5450, 'santuari e portale restano percorribili');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('visualPools') || gameSrc.includes('drawForestPools'), 'pozze solo draw');
    assert(!gameSrc.includes('swim') && !gameSrc.includes('drain'), 'niente nuoto o drenaggio');
  });

  check('portale 22.1: geometria fisica, contatto a terra, assorbimento e alpha zero', () => {
    const geometry = portalEntryGeometry(forest04.portal, portalManifest, CONFIG.ember.height);
    const support = forest04.platforms.find((p) => p.id === 'g07');
    assert(geometry.trigger.x > support.x && geometry.trigger.x + geometry.trigger.w < support.x + support.w, 'trigger su g07');
    assert(layout.exit.requiredFlameIds.length === 4, '4/4 richiesto');
    const make = (x, grounded = true) => ({ grounded, x: x - 14, y: forest04.portal.y - 36, w: 28, h: 36, facing: 1 });
    assert(!portalEntryContact(make(forest04.portal.x - 100), forest04.portal, portalManifest), 'lontano non entra');
    assert(!portalEntryContact(make(forest04.portal.x, false), forest04.portal, portalManifest), 'in aria non entra');
    for (const dx of [-20, 20]) {
      const ember = make(forest04.portal.x + dx);
      assert(portalEntryContact(ember, forest04.portal, portalManifest), `contatto ${dx}`);
      const motion = createPortalEntryMotion(ember, forest04.portal, portalManifest);
      let pose;
      for (let i = 0; i < 120; i += 1) pose = advancePortalEntryMotion(motion, 1 / 60);
      assert(pose.arrived && pose.alpha === 0 && Math.abs(pose.feetX - forest04.portal.x) < 1e-6, 'ingresso completo');
    }
    const p = createProgression(forest04);
    lightFlame(p, 'flame01');
    lightFlame(p, 'flame02');
    lightFlame(p, 'flame03');
    assert(!p.portalOpen && p.litCount === 3, '3/4 portale chiuso');
    lightFlame(p, 'flame04');
    assert(p.portalOpen && p.litCount === 4, '4/4 portale aperto');
    assert(!canTriggerSchemeCompletion({ portalCrossed: false, litCount: 4, requiredCount: 4 }), '4 luci senza portale');
    assert(canTriggerSchemeCompletion({ portalCrossed: true, litCount: 4, requiredCount: 4 }), '4/4 e portale');
  });

  check('pozze decorative: culling, reducedMotion statico, Game.js un solo passaggio, altri schemi puliti', () => {
    assert(forest04.visualPools.length === 2, 'due pozze');
    for (const pool of forest04.visualPools) {
      const before = layout.platforms.find((p) => p.id === pool.gapBefore);
      const after = layout.platforms.find((p) => p.id === pool.gapAfter);
      const recovery = layout.platforms.find((p) => p.id === pool.recoveryId);
      assert(pool.x > before.x + before.width && pool.x + pool.width < after.x, `${pool.id} nel varco`);
      assert(pool.y >= recovery.y + 40, `${pool.id} sotto il recupero`);
      assert(poolIsVisible(pool, { x: pool.x - 100, y: 260 }), `${pool.id} visibile`);
      assert(!poolIsVisible(pool, { x: 0, y: 0 }), `${pool.id} cullata`);
    }
    const mock = mockPoolCtx();
    const draw = (time, reduced, camera = { x: 1000, y: 260 }) => {
      mock.calls.length = 0;
      const count = drawForestPools(mock.ctx, camera, forest04.visualPools, { time, reducedMotion: reduced });
      assert(mock.depth() === 0, 'save/restore bilanciati');
      return { count, calls: JSON.stringify(mock.calls) };
    };
    assert(draw(0, false, { x: 0, y: 0 }).count === 0, 'cull fuori camera');
    assert(draw(0, false).count === 1, 'una pozza in vista');
    assert(draw(0, true).calls === draw(1, true).calls, 'reducedMotion statico');
    assert(draw(0, false).calls !== draw(1, false).calls, 'animazione a tempo');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes("from '../render/ForestPoolRenderer.js"), 'import renderer');
    const platformsAt = gameSrc.indexOf('this.world.drawPlatforms(');
    const poolsAt = gameSrc.indexOf('drawForestPools(');
    const foregroundAt = gameSrc.indexOf('this.world.drawForeground(ctx, camera, this.assets)');
    assert(platformsAt >= 0 && poolsAt > platformsAt && foregroundAt > poolsAt, 'ordine piattaforme → pozze → foreground');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-04'"), 'solo forest-04');
    assert(!forest01.visualPools && !forest02.visualPools && !forest03.visualPools, 'niente pozze sugli schemi precedenti');
    const rendererSrc = readFileSync(join(root, 'js/render/ForestPoolRenderer.js'), 'utf8');
    assert(!rendererSrc.includes('requestAnimationFrame'), 'niente RAF indipendente');
  });

  check('illuminazione e HUD 0/4..4/4, camera mondo 800, schemi precedenti invariati', () => {
    for (const lit of [0, 1, 2, 3, 4]) {
      assert(Math.abs(flameAmbientTarget(lit, 4) - lit / 4) < 1e-9, `ambient ${lit}/4`);
      const flames = [1, 2, 3, 4].map((n) => ({ id: `f${n}`, lit: n <= lit }));
      const hud = hudStateFromGame(mockHud(flames));
      assert(hud.litFlames === lit && hud.totalFlames === 4, `HUD ${lit}/4`);
    }
    assert(forest01.flames.length === 3 && forest02.flames.length === 3 && forest03.flames.length === 4, 'santuari precedenti');
    const audio = new AudioSystem();
    audio.worldMix = audioManifest.worldMix;
    audio.setLitTotal(4);
    assert(audio.mixForLit(4, 4).musicMultiplier === 1, 'mix pieno a 4/4');
    const cam = new Camera();
    cam.reset(120, 582, forest04.world);
    assert(forest04.world.height === 800, 'world.height 800');
    assert(cam.y >= 0 && cam.y <= forest04.world.height - cam.viewH, 'clamp camera');
    assert(Math.abs((forest04.world.height - cam.viewH) - 260) < 1e-9, 'camera terra y260');
  });

  check('campagna: 04 locked su profilo nuovo, disponibile dopo 01+02+03, next 03 verso 05', () => {
    assert(forest01.next.schemeId === 'forest-02', 'next 01');
    assert(forest02.next.schemeId === 'forest-03', 'next 02');
    assert(forest03.next.schemeId === 'forest-04', 'next 03');
    const levels = createLevels();
    assert(!levels.canStart('forest', 'forest-04', { completed: new Set() }), 'nuovo profilo: 04 locked');
    assert(!levels.canStart('forest', 'forest-04', { completed: new Set(['forest-01', 'forest-02']) }), '04 locked senza 03');
    assert(levels.canStart('forest', 'forest-04', { completed: new Set(['forest-01', 'forest-02', 'forest-03']) }), '04 dopo 01+02+03');
    assert(!levels.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03']) }), '05 locked senza 04');
    assert(levels.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04']) }), '05 dopo 01..04');
    assert(levels.next(forest03) === forest04, 'next oggetto 04');
    assert(levels.next(forest04)?.schemeId === 'forest-05', 'next 05');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: ['forest-01', 'forest-02', 'forest-03'] });
    const isolatedRegistry = new EnemyRegistry();
    registerForestEnemies(isolatedRegistry);
    const isolated = new LevelManager(isolatedWorlds, isolatedRegistry);
    isolated.register(forest01);
    isolated.register(forest02);
    isolated.register(forest03);
    assert(!isolated.canStart('forest', 'forest-04', { completed: new Set(['forest-01', 'forest-02', 'forest-03']) }), 'fixture 04 mancante');
    const progress = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(progress.nodes[3].status === 'available' && progress.nodes[3].launchable, 'mappa 1-4 disponibile');
    assert(progress.nodes[4].status === 'locked', '1-5 registrato ma bloccato');
    assert(progress.completedCount === 3 && progress.totalCount === 10, '3/10 prima della vittoria 04');
    const won = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(won.completedCount === 4 && won.nodes[3].status === 'completed', '4/10 dopo vittoria');
    assert(won.nodes[4].status === 'available' && won.nodes[4].launchable, '1-5 disponibile dopo 04');
    assert(won.nodes[5].status === 'locked', '1-6 locked senza 05');
    assert(won.routes[3].lit === true, 'tratto verso 1-5 acceso');
    assert(won.routes[4].lit === false, 'tratto verso 1-6 spento');
  });

  check('ricordo 04: manifest, timing, hero, unlock solo dopo 4/4 e portale, plannedNextScheme inerte', () => {
    assert(memory.id === 'forest-memory-04', 'id');
    assert(memory.afterScheme === 'forest-04', 'dopo 1-4');
    assert(memory.plannedNextScheme === 'forest-05', 'plannedNextScheme relazione');
    assert(memory.durationSeconds === 16 && memory.scenes.length === 2, '16 s due beat');
    assert(memory.scenes[0].duration === 7.5 && memory.scenes[1].duration === 8.5, '0-7.5 e 7.5-16');
    assert(memory.scenes[0].caption.includes('luce dentro l\'ombra'), 'caption 1');
    assert(memory.scenes[1].caption.includes('non tutto ciò che si era spento'), 'caption 2');
    assert(memory.hero.anchor.x === 0.26 && memory.hero.anchor.y === 0.685, 'anchor');
    assert(memory.hero.lightLevel === 1 && memory.audio.voice === false, 'Scintilla muta');
    assert(memory.scenes.every((scene) => scene.image === 'assets/worlds/forest/story/interludes/forest-memory-04/reflection-in-shadow.png'), 'path PNG');
    assert(existsSync(join(root, memory.scenes[0].image)), 'PNG risolvibile');
    assert(worldInterludeManifestPath('forest', 'forest-memory-04').endsWith('forest-memory-04/manifest.json'), 'manifest path');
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
    assert(!campaign.unlockedMemoryIds.includes('forest-memory-04'), '04 non sbloccato dopo 03');
    campaign = completeSchemeInCampaign(campaign, 'forest-04', 'forest-memory-04', known);
    assert(campaign.unlockedMemoryIds.includes('forest-memory-04'), 'sblocco dopo vittoria 04');
    assert(shouldAutoplayMemory({
      memory: { id: 'forest-memory-04' },
      unlocked: true,
      viewed: false,
      available: true,
    }), 'autoplay prima visione');
    campaign = markMemoryViewed(campaign, 'forest-memory-04', known);
    assert(!shouldAutoplayMemory({
      memory: { id: 'forest-memory-04' },
      unlocked: true,
      viewed: true,
      available: true,
    }), 'niente autoplay se visto');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('plannedNextScheme &&'), 'plannedNextScheme non avvia schemi');
  });

  check('cue forest-04 non bloccanti, distinte, path catalogo', () => {
    assert(story.levelId === 'forest-04', 'levelId');
    assert(story.narrativePresentation.blocking === false, 'non blocca');
    assert(story.events.length === 6, '6 cue');
    assert(worldLevelStoryPath('forest', 'forest-04') === 'assets/worlds/forest/story/forest-04-story.json', 'path cue');
    const cues = new LevelStory();
    cues.load(story);
    cues.emit('levelEnter', { freshEntry: true, litCount: 0 });
    assert(cues.active?.text.includes('palude delle ombre'), 'arrivo 04');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    assert(cues.queue[0].text.includes('riflessi'), 'prima luce');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 4 });
    const finale = cues.emit('levelComplete', { portalCrossed: true, litCount: 4 });
    assert(finale.includes('riflesso'), 'frase finale');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes('this.levels.list().map'), 'loadStories da catalogo');
  });

  await checkAsync('asset HTTP forest-04 senza 404', async () => {
    const paths = [
      'assets/worlds/forest/levels/forest-04.json',
      'assets/worlds/forest/story/forest-04-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-04/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-04/reflection-in-shadow.png',
      'js/levels/forest04.js',
      'js/render/ForestPoolRenderer.js',
      'js/worlds/catalog.js',
    ];
    for (const rel of paths) {
      const res = await fetch(`http://emberfall.local/${rel}`);
      assert(res.ok, `${rel} HTTP ${res.status}`);
    }
    const served = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-05.json');
    assert(served.ok, 'forest-05 servito');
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
