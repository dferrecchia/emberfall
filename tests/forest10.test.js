import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { forest02 } from '../js/levels/forest02.js';
import { forest03 } from '../js/levels/forest03.js';
import { forest04 } from '../js/levels/forest04.js';
import { forest05 } from '../js/levels/forest05.js';
import { forest06 } from '../js/levels/forest06.js';
import { forest07 } from '../js/levels/forest07.js';
import { forest08 } from '../js/levels/forest08.js';
import { forest09 } from '../js/levels/forest09.js';
import { forest10, forest10Layout } from '../js/levels/forest10.js';
import { forestWorld } from '../js/worlds/forest/world.js';
import { LevelManager } from '../js/worlds/LevelManager.js';
import { WorldManager } from '../js/worlds/WorldManager.js';
import { EnemyRegistry } from '../js/enemies/EnemyRegistry.js';
import { registerForestEnemies } from '../js/enemies/forestEnemies.js';
import { CONFIG } from '../js/config.js';
import { Ember } from '../js/entities/Ember.js';
import { LightPickup, clearPickupFromSolids } from '../js/entities/LightPickup.js';
import { createEnergyState, interpolateWave } from '../js/systems/LightEnergy.js';
import { createProgression, lightFlame } from '../js/systems/Progression.js';
import { beamRect, clipBeamByWalls } from '../js/systems/Combat.js';
import { isSafeStand } from '../js/core/Physics.js';
import {
  ForestGuardian,
  GUARDIAN,
  GUARDIAN_ASSET,
  GUARDIAN_EXTRA_ASSET,
  GUARDIAN_ID,
  guardianBoundary,
} from '../js/bosses/ForestGuardian.js';
import { guardianForLevel as legacyGuardianForLevel } from '../js/bosses/ForestGuardianAdapter.js';
import { guardianForLevel, updateForestGuardian } from '../js/bosses/ForestGuardianAnimatedAdapter.js';
import {
  animatedGuardianBoundary,
  GUARDIAN_RIG_BODY,
  GUARDIAN_RIG_LIMBS,
} from '../js/bosses/ForestGuardianMotion.js';
import {
  drawForestGuardianBody,
  drawForestGuardianHazards,
  drawForestGuardianHud,
} from '../js/render/ForestGuardianRenderer.js';
import {
  drawAnimatedGuardianBody,
  drawAnimatedGuardianHazards,
  drawAnimatedGuardianHud,
} from '../js/render/ForestGuardianRigRenderer.js';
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
import { worldInterludeManifestPath } from '../js/core/AssetPaths.js';
import { buildMapProgress } from '../js/worlds/WorldMapModel.js';
import { createCatalog } from '../js/worlds/catalog.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dt = 1 / 60;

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

function body(x, y) {
  return { x: x - CONFIG.ember.width / 2, y: y - CONFIG.ember.height, w: CONFIG.ember.width, h: CONFIG.ember.height };
}

function mockGame(overrides = {}) {
  const ember = new Ember(forest10.spawn.x, forest10.spawn.y);
  ember.grounded = true;
  const energy = createEnergyState(50);
  const pickups = forest10.pickups.map((p) => new LightPickup(p));
  return {
    state: 'playing',
    ember,
    energy,
    pickups,
    platforms: [...forest10.platforms],
    level: forest10,
    guardian: guardianForLevel(forest10),
    audio: {
      hurt() {},
      play() {},
      enemyDissolve() {},
    },
    magicVfx: { emit() {}, ready: true },
    particles: { burst() {} },
    showToast() {},
    reducedFx: false,
    _syncPlatforms() {
      this.platforms = [...forest10.platforms, ...animatedGuardianBoundary(this.guardian)];
    },
    _applyEnergy(delta) {
      energy.energy = Math.max(0, energy.energy + delta);
      return { previousEnergy: energy.energy - delta };
    },
    _extinguish() { this.state = 'dying'; },
    ...overrides,
  };
}

export async function runForest10Tests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };
  const checkAsync = async (name, fn) => {
    await fn();
    results.push(name);
  };

  const layout = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/levels/forest-10.json'), 'utf8'));
  const epilogue = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-epilogue/manifest.json'), 'utf8'));
  const mapManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/map/map-v2.json'), 'utf8'));

  check('file fase 29 presenti, atlanti RGBA, nessun mondo 2', () => {
    const files = [
      'base/EMBERFALL_FASE_29_LAYOUT_E_PROMPT.md',
      'base/EMBERFALL_FASE_29_1_ANIMAZIONE_GUARDIANO.md',
      'assets/worlds/forest/levels/forest-10.json',
      'assets/worlds/forest/bosses/guardian/guardian-poses.png',
      'assets/worlds/forest/bosses/guardian/guardian-extra.png',
      'assets/worlds/forest/bosses/guardian/rig/body-atlas.png',
      'assets/worlds/forest/bosses/guardian/rig/limbs-atlas.png',
      'assets/worlds/forest/story/interludes/forest-epilogue/manifest.json',
      'assets/worlds/forest/story/interludes/forest-epilogue/forest-awakening.png',
      'js/levels/forest10.js',
      'js/bosses/ForestGuardian.js',
      'js/bosses/ForestGuardianAdapter.js',
      'js/bosses/ForestGuardianAnimatedAdapter.js',
      'js/bosses/ForestGuardianMotion.js',
      'js/render/ForestGuardianRenderer.js',
      'js/render/ForestGuardianRigRenderer.js',
      'tools/validate-forest-10.mjs',
      'tools/validate-guardian-motion.mjs',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const poses = pngSize('assets/worlds/forest/bosses/guardian/guardian-poses.png');
    const extra = pngSize('assets/worlds/forest/bosses/guardian/guardian-extra.png');
    assert(poses.width === 1536 && poses.height === 1024 && poses.colorType === 6, 'poses RGBA');
    assert(extra.width === 1536 && extra.height === 1024 && extra.colorType === 6, 'extra RGBA');
    const body = pngSize('assets/worlds/forest/bosses/guardian/rig/body-atlas.png');
    const limbs = pngSize('assets/worlds/forest/bosses/guardian/rig/limbs-atlas.png');
    assert(body.width === 1536 && body.height === 1024 && body.colorType === 6, 'body atlas RGBA');
    assert(limbs.width === 1312 && limbs.height === 1199 && limbs.colorType === 6, 'limbs atlas RGBA');
    const art = pngSize('assets/worlds/forest/story/interludes/forest-epilogue/forest-awakening.png');
    assert(art.width === 1672 && art.height === 941, 'fondale epilogo');
    assert(!existsSync(join(root, 'assets/worlds/crystal')), 'nessun pack mondo 2');
    assert(!existsSync(join(root, 'js/levels/crystal01.js')), 'nessun livello mondo 2');
  });

  check('runtime forest-10: arena 960x540, 1 santuario, 5 pickup, 0 nemici, boss metadata', () => {
    assert(forest10.schemeId === 'forest-10' && forest10.worldId === 'forest', 'id');
    assert(forest10.title === 'Il Guardiano della Foresta', 'titolo');
    assert(forest10.size.width === 960 && forest10.size.height === 540, 'viewport');
    assert(forest10.startingEnergy === 50, 'energia 50');
    assert(forest10.spawn.x === 71 && forest10.spawn.y === 399, 'spawn piedi 85/435');
    assert(forest10.flames.length === 1 && forest10.flames[0].id === 'guardian-heart', '1 santuario');
    assert(forest10.flames[0].x === 740 && forest10.flames[0].y === 435, 'fiammella');
    assert(forest10.pickups.length === 5, '5 pickup');
    assert(forest10.pickups.reduce((sum, p) => sum + p.value, 0) === 200, '200 luce');
    assert(forest10.enemies.length === 0, 'nessun nemico ordinario');
    assert(forest10.difficulty === 5, 'difficoltà 5');
    assert(forest10.boss?.id === GUARDIAN_ID && forest10.boss.required === true, 'boss required');
    assert(forest10.next === null, 'nessun mondo 2');
    assert(forest10Layout.id === layout.id, 'layout esportato');
    assert(forest10.platforms.some((p) => p.id === 'p01') && forest10.platforms.some((p) => p.id === 'p02'), 'due rami');
    assert(isSafeStand(forest10.spawn.x, forest10.spawn.y, CONFIG.ember.width, CONFIG.ember.height, forest10.platforms, forest10.world), 'spawn sicuro');
  });

  check('catalogo, mondo, guardianPack, bosses metadata, next 09, nessun EnemyRegistry boss', () => {
    const catalog = createCatalog({});
    assert(catalog.levels.list().length === 10, 'dieci schemi');
    assert(catalog.levels.findById('forest-10')?.schemeId === 'forest-10', 'forest-10 registrato');
    assert(forestWorld.schemes.includes('forest-10'), 'world schemes');
    assert(forestWorld.bosses.join(',') === 'forest-guardian', 'metadata boss');
    assert(!forestWorld.enemies.includes('forest-guardian'), 'boss non è nemico');
    assert(forestWorld.guardianPack.poses.key === GUARDIAN_ASSET, 'poses key');
    assert(forestWorld.guardianPack.extra.key === GUARDIAN_EXTRA_ASSET, 'extra key');
    assert(forestWorld.guardianPack.rigBody.key === GUARDIAN_RIG_BODY, 'rig body key');
    assert(forestWorld.guardianPack.rigLimbs.key === GUARDIAN_RIG_LIMBS, 'rig limbs key');
    assert(forestWorld.guardianPack.rigBody.file.endsWith('rig/body-atlas.png'), 'rig body file');
    assert(forestWorld.guardianPack.rigLimbs.file.endsWith('rig/limbs-atlas.png'), 'rig limbs file');
    assert(forest09.next?.schemeId === 'forest-10', '09 punta a 10');
    assert(forest10.next === null, '10 senza next');
    const registry = new EnemyRegistry();
    registerForestEnemies(registry);
    assert(typeof registry.create === 'function', 'registry nemici invariato');
  });

  check('campagna: 10 locked senza 09, avviabile dopo 01..09, fixture incompleta resta planned', () => {
    const levels = createLevels();
    const throughNine = new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08', 'forest-09']);
    assert(!levels.canStart('forest', 'forest-10', { completed: new Set() }), 'nuovo profilo');
    assert(!levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '10 locked senza 09');
    assert(levels.canStart('forest', 'forest-10', { completed: throughNine }), '10 dopo 01..09');
    assert(levels.next(forest09)?.schemeId === 'forest-10', 'next oggetto 10');
    assert(levels.next(forest10) === null, 'nessun next dopo 10');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: forestWorld.schemes.filter((id) => id !== 'forest-10') });
    const isolatedRegistry = new EnemyRegistry();
    registerForestEnemies(isolatedRegistry);
    const isolated = new LevelManager(isolatedWorlds, isolatedRegistry);
    isolated.register(forest01);
    isolated.register(forest02);
    isolated.register(forest03);
    isolated.register(forest04);
    isolated.register(forest05);
    isolated.register(forest06);
    isolated.register(forest07);
    isolated.register(forest08);
    isolated.register(forest09);
    assert(!isolated.canStart('forest', 'forest-10', { completed: throughNine }), 'fixture 10 mancante');
    const locked = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(locked.nodes[9].status === 'locked' && !locked.nodes[9].launchable, 'mappa 1-10 locked senza 09');
    const ready = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: [...throughNine],
      unlockedMemoryIds: ['forest-memory-09'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(ready.nodes[9].status === 'available' && ready.nodes[9].launchable, 'mappa 1-10 dopo 09');
    assert(ready.nodes[9].boss === true && ready.nodes[9].difficulty === 5 && ready.nodes[9].flames === 1, 'boss difficoltà fiammelle');
    assert(ready.completedCount === 9 && ready.totalCount === 10, '9/10');
    const won = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: [...throughNine, 'forest-10'],
      unlockedMemoryIds: ['forest-epilogue'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(won.completedCount === 10 && won.nodes[9].status === 'completed', '10/10');
    assert(won.nodes[9].memoryId === 'forest-epilogue', 'epilogo rivedibile');
    const planned = buildMapProgress(mapManifest, {
      registeredSchemes: isolated.list(),
      completedSchemeIds: [...throughNine],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(planned.nodes[9].status === 'planned', 'registro incompleto: 10 planned');
  });

  check('guardianForLevel solo forest-10, ward runtime, replay crea boss nuovo', () => {
    assert(guardianForLevel(forest09) === null, '09 senza boss');
    assert(guardianForLevel(forest01) === null, '01 senza boss');
    assert(guardianForLevel(forest05) === null, '05 senza boss');
    assert(legacyGuardianForLevel(forest09) === null, 'legacy 09 senza boss');
    const first = guardianForLevel(forest10);
    assert(first && first.remainingHP === 12 && first.phase === 0 && first.stage === 'intro', 'boss 12 HP');
    assert(first.motion && first.motion.x === 748, 'motion iniziale x748');
    const ward = animatedGuardianBoundary(first);
    assert(ward.length === 1 && ward[0].blocksBeam === false, 'ward non blocca beam');
    assert(ward[0].id === 'guardian-ward' && ward[0].type === 'bossWard', 'id runtime ward');
    assert(guardianBoundary(first).length === 1, 'legacy boundary resta per regressione');
    const replay = guardianForLevel(forest10);
    assert(replay !== first && replay.stage === 'intro' && replay.projectiles.length === 0, 'replay reset');
    assert(replay.motion.x === 748 && replay.lockedTarget === null, 'replay motion nuova');
  });

  check('Game.js: hook onda/raggio, niente downgrade, fiamma/portale fail-closed, reset tentativo', () => {
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    const assetsSrc = readFileSync(join(root, 'js/core/AssetManager.js'), 'utf8');
    const rendererSrc = readFileSync(join(root, 'js/render/WorldRenderer.js'), 'utf8');
    assert(gameSrc.includes('guardianForLevel(level)'), 'init guardian');
    assert(gameSrc.includes('this.guardian?.hitWave'), 'hitWave');
    assert(gameSrc.includes('this.guardian?.hitBeam(beam)'), 'hitBeam');
    assert(gameSrc.includes('updateForestGuardian(this, dt)'), 'update boss');
    assert(gameSrc.includes('guardianBoundary(this.guardian)'), 'ward collider');
    assert(gameSrc.includes("(!this.level?.boss?.required || this.guardian?.freed)"), 'fiamma fail-closed');
    assert(gameSrc.includes('portalAllowed'), 'portale fail-closed');
    assert(gameSrc.includes("showToast('Libera il Guardiano')"), 'avviso portale');
    assert(gameSrc.includes('drawForestGuardianBody'), 'body');
    assert(gameSrc.includes('drawForestGuardianHazards'), 'hazards');
    assert(gameSrc.includes('drawForestGuardianHud'), 'hud boss');
    assert(!gameSrc.includes('this.enemies.push') || !gameSrc.includes('forest-guardian'), 'boss non in enemies');
    const downgrade = gameSrc.slice(gameSrc.indexOf('emitDowngradeWave'), gameSrc.indexOf('emitDowngradeWave') + 900);
    assert(!downgrade.includes('hitWave'), 'downgrade non colpisce boss');
    assert(gameSrc.includes('if (this.guardian && !this.guardian.freed)'), 'respawn riavvia tentativo');
    assert(assetsSrc.includes('_loadWorldGuardianPack'), 'loader pack');
    assert(assetsSrc.includes("this.images.delete('forest-guardian-poses')"), 'clear poses');
    assert(assetsSrc.includes("this.images.delete('forest-guardian-extra')"), 'clear extra');
    assert(assetsSrc.includes("this.images.delete('forest-guardian-rig-body')"), 'clear rig body');
    assert(assetsSrc.includes("this.images.delete('forest-guardian-rig-limbs')"), 'clear rig limbs');
    assert(assetsSrc.includes('forest-guardian-rig-body'), 'loader rig body');
    assert(assetsSrc.includes('forest-guardian-rig-limbs'), 'loader rig limbs');
    assert(!assetsSrc.includes("pack.poses.key || 'forest-guardian-poses'"), 'niente load runtime pose legacy');
    assert(rendererSrc.includes("p.type === 'bossWard'"), 'fallback non disegna ward');
    assert(gameSrc.includes('ForestGuardianAnimatedAdapter.js?v=f291'), 'adapter animato');
    assert(gameSrc.includes('ForestGuardianMotion.js?v=f291'), 'modulo motion');
    assert(gameSrc.includes('ForestGuardianRigRenderer.js?v=f291'), 'renderer rig');
    assert(gameSrc.includes('GUARDIAN_RIG_BODY') && gameSrc.includes('GUARDIAN_RIG_LIMBS'), 'chiavi atlanti rig');
    assert(gameSrc.includes('this.guardian.core.x') && gameSrc.includes('this.guardian.mouth.x'), 'luce dinamica');
    assert(!gameSrc.includes('ForestGuardianAdapter.js'), 'niente adapter statico in Game');
    assert(!gameSrc.includes('ForestGuardianRenderer.js'), 'niente renderer statico in Game');
    assert(!gameSrc.includes('GUARDIAN.core') && !gameSrc.includes('GUARDIAN.mouth'), 'niente punti fissi');
    assert(!gameSrc.includes('GUARDIAN_ASSET') && !gameSrc.includes('GUARDIAN_EXTRA_ASSET'), 'niente sprite interi');
    assert(gameSrc.includes('?v=f291'), 'cache bust f291');
  });

  check('adapter: riserva vera, danno con applyHurt, niente vittoria automatica', () => {
    const game = mockGame();
    game.energy.energy = 0;
    updateForestGuardian(game, dt);
    const reserves = game.pickups.filter((p) => p.alive && String(p.id).startsWith('guardian-reserve-'));
    assert(reserves.length === 1 && reserves[0].value === 50, 'cristallo 50');
    updateForestGuardian(game, dt);
    assert(game.pickups.filter((p) => p.alive && String(p.id).startsWith('guardian-reserve-')).length === 1, 'non duplica');
    const collected = reserves[0];
    collected.alive = false;
    game.energy.energy = 80;
    const before = game.guardian.remainingHP;
    game.guardian.stage = 'exposed';
    game.guardian.hitWave({ x: game.guardian.core.x, y: game.guardian.core.y, ...interpolateWave(1) });
    assert(game.guardian.remainingHP === before - 2, 'colpo pagato');
    assert(game.state === 'playing', 'niente vittoria automatica');
    const pickup = clearPickupFromSolids(new LightPickup({ id: 't', x: 10, y: 10, value: 50, type: 'cristallo' }), forest10.platforms, forest10.world);
    assert(pickup.alive, 'pickup vero');
  });

  check('C da p02 colpisce il cuore esposto; da terra e verso sinistra no; chiuso rifiuta', () => {
    const boss = new ForestGuardian();
    const ctx = { player: body(295, 435), energy: 200, reserveAlive: true, onHurt() {} };
    for (let i = 0; i < 800 && !boss.vulnerable; i += 1) boss.update(dt, ctx);
    assert(boss.vulnerable, 'cuore esposto');
    const walls = forest10.platforms.filter((p) => p.blocksBeam);
    const ground = new Ember(530 - 14, 435 - 36);
    const ledge = new Ember(530 - 14, 360 - 36);
    assert(!boss.hitBeam(clipBeamByWalls(beamRect(ground, 1), walls, 1)), 'C da terra');
    assert(!boss.hitBeam(clipBeamByWalls(beamRect(ledge, -1), walls, -1)), 'C a sinistra');
    const closed = new ForestGuardian();
    assert(!closed.hitBeam({ x: 0, y: 300, w: 960, h: 40 }), 'cuore chiuso');
    assert(boss.hitBeam(clipBeamByWalls(beamRect(ledge, 1), walls, 1)), 'C da p02');
    assert(boss.hp === 1, 'C toglie 2');
  });

  check('epilogo: 22 s, 3 scene, afterScheme 10, plannedNextScheme null, unlock dopo portale', () => {
    assert(epilogue.id === 'forest-epilogue' && epilogue.kind === 'interlude', 'kind interlude');
    assert(epilogue.afterScheme === 'forest-10' && epilogue.plannedNextScheme === null, 'dopo 1-10');
    assert(epilogue.title === 'La foresta ricorda', 'titolo');
    assert(epilogue.durationSeconds === 22 && epilogue.scenes.length === 3, '22 s tre scene');
    assert(epilogue.scenes.reduce((n, s) => n + s.duration, 0) === 22, 'somma 22');
    assert(epilogue.scenes.every((scene) => scene.image.endsWith('forest-awakening.png')), 'stesso fondale');
    assert(worldInterludeManifestPath('forest', 'forest-epilogue').endsWith('forest-epilogue/manifest.json'), 'path');
    const registry = createInterludeRegistry();
    assert(registry.afterScheme('forest-10')?.id === 'forest-epilogue', 'registro epilogo');
    assert(registry.afterScheme('forest-09')?.id === 'forest-memory-09', 'memory 09 invariata');
    assert(registry.ids().includes('forest-memory-01') && registry.ids().length === 10, '9 ricordi + epilogo');
    const known = {
      schemeIds: forestWorld.schemes,
      memoryIds: registry.ids(),
    };
    let campaign = createDefaultCampaign();
    for (const id of forestWorld.schemes.slice(0, 9)) {
      campaign = completeSchemeInCampaign(campaign, id, `forest-memory-${id.slice(-2)}`, known);
    }
    assert(!campaign.unlockedMemoryIds.includes('forest-epilogue'), 'epilogo non sbloccato dopo 09');
    assert(!canTriggerSchemeCompletion({ portalCrossed: false, litCount: 1, requiredCount: 1 }), 'serve portale');
    campaign = completeSchemeInCampaign(campaign, 'forest-10', 'forest-epilogue', known);
    assert(campaign.completedSchemeIds.includes('forest-10'), '10 completato');
    assert(campaign.unlockedMemoryIds.includes('forest-epilogue'), 'epilogo sbloccato');
    assert(shouldAutoplayMemory({ memory: { id: 'forest-epilogue' }, unlocked: true, viewed: false, available: true }), 'autoplay');
    campaign = markMemoryViewed(campaign, 'forest-epilogue', known);
    assert(!shouldAutoplayMemory({ memory: { id: 'forest-epilogue' }, unlocked: true, viewed: true, available: true }), 'niente autoplay se visto');
    const progress = createProgression(forest10);
    assert(progress.requiredCount === 1, 'santuario 1/1');
    const flame = { id: 'guardian-heart' };
    lightFlame(progress, flame.id, forest10.flames[0].checkpoint);
    assert(progress.portalOpen, 'portale dopo 1/1');
  });

  check('renderer fallback e reducedMotion senza DOM', () => {
    const gradient = { addColorStop() {} };
    const ctx = new Proxy({ globalAlpha: 1, createRadialGradient: () => gradient, createLinearGradient: () => gradient }, {
      get: (t, k) => (k in t ? t[k] : () => {}),
    });
    const boss = new ForestGuardian();
    drawForestGuardianBody(ctx, { x: 0, y: 0 }, boss, [null, null], { reducedMotion: true });
    drawForestGuardianHazards(ctx, { x: 0, y: 0 }, boss, { reducedMotion: true });
    drawForestGuardianHud(ctx, boss);
  });

  check('rig animato: import reale, core/mouth dinamici, camminata, niente raggi', () => {
    const adapterSrc = readFileSync(join(root, 'js/bosses/ForestGuardianAnimatedAdapter.js'), 'utf8');
    const motionSrc = readFileSync(join(root, 'js/bosses/ForestGuardianMotion.js'), 'utf8');
    const rigSrc = readFileSync(join(root, 'js/render/ForestGuardianRigRenderer.js'), 'utf8');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(adapterSrc.includes('createAnimatedGuardianClass'), 'adapter usa classe animata');
    assert(adapterSrc.includes('syncGuardianContact'), 'adapter riallinea contatto');
    assert(motionSrc.includes('export function guardianRigPose'), 'posa condivisa');
    assert(rigSrc.includes('drawAnimatedGuardianBody'), 'renderer corpo rig');
    assert(!rigSrc.includes('setLineDash'), 'niente tratteggio di mira');
    assert(!rigSrc.includes("kind==='ray'") && !rigSrc.includes("kind === 'ray'"), 'niente raggi');
    assert(!gameSrc.includes('drawForestGuardianBody(ctx, camera, this.guardian, [\n        this.assets.get(GUARDIAN_ASSET)'), 'Game non passa sprite interi');
    const game = mockGame();
    const startX = game.guardian.motion.x;
    const startCore = { ...game.guardian.core };
    const startMouth = { ...game.guardian.mouth };
    for (let i = 0; i < 90; i += 1) updateForestGuardian(game, dt);
    assert(game.guardian.motion.x < startX - 40, 'boss cammina davvero');
    assert(Math.hypot(game.guardian.core.x - startCore.x, game.guardian.core.y - startCore.y) > 8, 'cuore segue il moto');
    assert(Math.hypot(game.guardian.mouth.x - startMouth.x, game.guardian.mouth.y - startMouth.y) > 8, 'bocca segue il moto');
    assert(game.platforms.some((p) => p.id === 'guardian-ward'), 'collider dinamico sincronizzato');
    const wall = animatedGuardianBoundary(game.guardian)[0];
    assert(Math.abs(wall.x - game.platforms.find((p) => p.id === 'guardian-ward').x) < 0.001, 'ward segue il busto');
    const ctxCalls = [];
    const gradient = { addColorStop() {} };
    const ctx = new Proxy({ globalAlpha: 1, createRadialGradient: () => gradient }, {
      get: (t, k) => (k in t ? t[k] : (...args) => { ctxCalls.push([k, ...args]); }),
    });
    const images = [{ width: 1536, height: 1024 }, { width: 1312, height: 1199 }];
    drawAnimatedGuardianBody(ctx, { x: 0, y: 0 }, game.guardian, images, { reducedMotion: true });
    drawAnimatedGuardianHazards(ctx, { x: 0, y: 0 }, game.guardian, { reducedMotion: true });
    drawAnimatedGuardianHud(ctx, game.guardian);
    assert(ctxCalls.some((c) => c[0] === 'drawImage'), 'rig disegna atlanti');
    assert(!ctxCalls.some((c) => c[0] === 'setLineDash' || c[0] === 'lineTo'), 'niente linee di previsione');
    assert(guardianForLevel(forest09) === null && guardianForLevel(forest05) === null, 'niente boss altri schemi');
  });

  check('C animato da p02 colpisce il cuore in moto; da terra manca', () => {
    const boss = guardianForLevel(forest10);
    const ctx = { player: body(295, 435), energy: 200, reserveAlive: true, onHurt() {} };
    for (let i = 0; i < 900 && !boss.vulnerable; i += 1) boss.update(dt, ctx);
    assert(boss.vulnerable, 'cuore esposto');
    for (let i = 0; i < 42; i += 1) boss.update(dt, ctx);
    const walls = [...forest10.platforms, ...animatedGuardianBoundary(boss)].filter((p) => p.blocksBeam);
    const ground = new Ember(506, 435 - 36);
    const ledge = new Ember(506, 360 - 36);
    assert(!boss.hitBeam(clipBeamByWalls(beamRect(ground, 1), walls, 1)), 'C da terra');
    assert(boss.hitBeam(clipBeamByWalls(beamRect(ledge, 1), walls, 1)), 'C da p02 sul cuore in moto');
    assert(boss.remainingHP === 10, 'C toglie 2');
  });

  await checkAsync('asset HTTP forest-10, atlanti, renderer e epilogo senza 404', async () => {
    const paths = [
      'assets/worlds/forest/levels/forest-10.json',
      'assets/worlds/forest/bosses/guardian/guardian-poses.png',
      'assets/worlds/forest/bosses/guardian/guardian-extra.png',
      'assets/worlds/forest/bosses/guardian/rig/body-atlas.png',
      'assets/worlds/forest/bosses/guardian/rig/limbs-atlas.png',
      'assets/worlds/forest/story/interludes/forest-epilogue/manifest.json',
      'assets/worlds/forest/story/interludes/forest-epilogue/forest-awakening.png',
      'js/levels/forest10.js',
      'js/bosses/ForestGuardian.js',
      'js/bosses/ForestGuardianAdapter.js',
      'js/bosses/ForestGuardianAnimatedAdapter.js',
      'js/bosses/ForestGuardianMotion.js',
      'js/render/ForestGuardianRenderer.js',
      'js/render/ForestGuardianRigRenderer.js',
      'js/core/Game.js',
    ];
    for (const rel of paths) {
      const res = await fetch(`http://emberfall.local/${rel}`);
      assert(res.ok, `${rel} HTTP ${res.status}`);
    }
  });

  return results;
}
