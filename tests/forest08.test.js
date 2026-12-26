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
import { forest08, forest08Layout } from '../js/levels/forest08.js';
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
import { Ember } from '../js/entities/Ember.js';
import { createEnergyState, maxChargeTimeForEnergy } from '../js/systems/LightEnergy.js';
import { createProgression, lightFlame } from '../js/systems/Progression.js';
import { LevelStory } from '../js/systems/LevelStory.js';
import { AudioSystem } from '../js/systems/Audio.js';
import { Camera } from '../js/core/Camera.js';
import { isSafeRespawn } from '../js/systems/Checkpoint.js';
import { carryRider, snapRider } from '../js/core/Physics.js';
import { createMover, updateMover } from '../js/world/ForestTileset.js';
import { InteractiveSystem } from '../js/interactives/InteractiveSystem.js';
import { sample } from '../js/interactives/InteractiveAnimator.js';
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

function input(axis, jump) {
  return { axisX: () => axis, jumpPressed: () => jump, jumpHeld: () => jump };
}

function toward(e, x) {
  return Math.abs(x - e.center().x) < CONFIG.physics.moveSpeed * dt ? 0 : Math.sign(x - e.center().x);
}

function onSupport(e, p, pad = 12) {
  return e.grounded && Math.abs(e.y + e.h - p.y) < 1e-6 && e.center().x >= p.x + pad && e.center().x <= p.x + (p.w ?? p.width) - pad;
}

export async function runForest08Tests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };
  const checkAsync = async (name, fn) => {
    await fn();
    results.push(name);
  };

  const layout = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/levels/forest-08.json'), 'utf8'));
  const story = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-08-story.json'), 'utf8'));
  const memory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-08/manifest.json'), 'utf8'));
  const interactivesManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/interactives/interactives.json'), 'utf8'));
  const portalManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/portals/portal.json'), 'utf8'));
  const mapManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/map/map-v2.json'), 'utf8'));
  const audioManifest = JSON.parse(readFileSync(join(root, 'assets/shared/audio/audio-manifest.json'), 'utf8'));

  check('file fase 27 presenti, mockup solo reference, PNG ricordo', () => {
    const files = [
      'base/EMBERFALL_FASE_27_LAYOUT_E_PROMPT.md',
      'base/forest-08-mockup.png',
      'assets/worlds/forest/levels/forest-08.json',
      'assets/worlds/forest/story/forest-08-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-08/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-08/distant-heartbeat.png',
      'js/levels/forest08.js',
      'tools/validate-forest-08.mjs',
      'js/levels/compileForestLevel.js',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const mockup = pngSize('base/forest-08-mockup.png');
    assert(mockup.width === 2172 && mockup.height === 724, 'mockup reference');
    const art = pngSize('assets/worlds/forest/story/interludes/forest-memory-08/distant-heartbeat.png');
    assert(art.width === 1672 && art.height === 941, 'fondale ricordo 1672x941');
    assert(existsSync(join(root, 'js/levels/forest09.js')), 'forest-09 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-09.json')), 'layout 09 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-09/manifest.json')), 'memory09 presente');
    assert(existsSync(join(root, 'js/levels/forest10.js')), 'modulo forest-10 presente');
  });

  check('runtime forest-08 allineato al JSON: 6 solidi, 15 one-way, 2 mover, 2 ponti, 4 santuari, 52 pickup, 9 nemici', () => {
    assert(forest08.schemeId === 'forest-08' && forest08.worldId === 'forest', 'id');
    assert(forest08.title === 'La Selva Spezzata', 'titolo');
    assert(forest08.size.width === 6900 && forest08.size.height === 920, 'dimensioni');
    assert(forest08.startingEnergy === 50 && forest08.startingEnergy === CONFIG.energy.start, 'energia 50');
    assert(forest08.spawn.x === 106 && forest08.spawn.y === 624, 'spawn piedi 120,660');
    assert(layout.platforms.length === 23, '23 supporti JSON');
    assert(forest08.platforms.filter((p) => p.type === 'ground').length === 6, '6 solidi');
    assert(forest08.platforms.filter((p) => p.oneWay && !p.moverId).length === 15, '15 one-way statiche');
    assert(forest08.movers.length === 2 && forest08.mechanisms.length === 2, '2 mover');
    assert(forest08.interactives.length === 2, '2 ponti');
    assert(forest08.enemies.length === 9, '9 nemici');
    assert(forest08.pickups.length === 52, '52 pickup');
    assert(forest08.pickups.reduce((sum, p) => sum + p.value, 0) === 910, 'luce nominale 910');
    assert(forest08.sanctuaries.length === 4 && forest08.flames.length === 4, '4 santuari');
    assert(forest08.plants.length === 42, '42 piante');
    assert(forest08.portal.x === 6750 && forest08.portal.y === 660 && forest08.portal.supportId === 'g06', 'portale');
    assert(forest08.portal.scale === 0.74, 'scala portale');
    assert(forest08.next.schemeId === 'forest-09', 'next 09');
    assert(forest08.difficulty === 4, 'difficoltà 4');
    assert(forest08Layout.id === layout.id, 'layout esportato');
    assert(forest08.precision && forest08.precision.crossings.length === 5, 'precision reference');
    const compiled = compileForestLevel(layout, { next: null, hints: forest08.hints });
    assert(compiled.platforms.length === forest08.platforms.length, 'compilatore riusabile');
    const src = readFileSync(join(root, 'js/levels/forest08.js'), 'utf8');
    assert(src.includes('compileForestLevel'), 'usa compileForestLevel');
    assert(!src.includes('SIGIL_X'), 'niente coordinate hardcoded forest-01');
    assert(!forest08.visualPools, 'niente pozze su 08');
    assert(!forest08.templeRuins, 'niente tempio su 08');
    assert(!forest08.combatStaging, 'niente combatStaging su 08');
    assert(!forest08.exploration, 'niente exploration su 08');
    assert(forest04.visualPools?.length === 2, 'pozze restano su 04');
    assert(forest05.templeRuins?.length === 4, 'tempio resta su 05');
    assert(forest06.combatStaging && forest06.combatStaging.tap, 'combatStaging resta su 06');
    assert(forest07.exploration && forest07.exploration.caches.length === 4, 'exploration resta su 07');
    assert(CONFIG.beam.cost === 40 && CONFIG.beam.length === 720 && CONFIG.beam.width === 28, 'costi raggio invariati');
    assert(CONFIG.wave.keys[0].cost === 10 && CONFIG.wave.keys[2].cost === 45 && CONFIG.wave.keys[4].cost === 80, 'costi onda invariati');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('precision'), 'Game non usa precision');
    assert(!forest08.platforms.some((p) => p.id === 'bridgeA' || p.id === 'bridgeB' || p.id === 'bridgeA-center' || p.id === 'bridgeB-center'), 'niente collider duplicato ponte');
    assert(!forest08.platforms.some((p) => p.id === 'moverA' || p.id === 'moverB' || p.moverId), 'mover assenti dai collider statici');
  });

  check('ponti fragili: warning, frame 8 attivo, frame 9 rimozione, recupero, reset', () => {
    const system = InteractiveSystem.fromScheme(forest08, forestWorld, interactivesManifest);
    assert(system, 'sistema interattivi');
    const bridges = system.items.filter((item) => item.kind === 'one-way-platform');
    assert(bridges.length === 2, 'due ponti');
    assert(interactivesManifest.assets['fragile-bridge'].behavior.disableCenterOnFrame === 9, 'frame 9');
    assert(interactivesManifest.assets['fragile-bridge'].behavior.warningSeconds === 0.72, 'warning 0.72s');
    for (const id of ['bridgeA', 'bridgeB']) {
      system.resetAll();
      const item = system.items.find((entry) => entry.id === id);
      const def = layout.interactives.find((entry) => entry.id === id);
      const recovery = forest08.platforms.find((p) => p.id === def.recoveryPlatformId);
      assert(item.support?.active, `${id} supporto attivo`);
      assert(Math.abs(item.support.x - def.virtualSupport.x) < 1e-6, `${id} virtualSupport x`);
      assert(Math.abs(item.support.w - def.virtualSupport.width) < 1e-6, `${id} virtualSupport w`);
      assert(item.support.oneWay, `${id} one-way`);
      assert(recovery && recovery.oneWay && recovery.y > def.y, `${id} recupero sotto`);
      const fake = { x: def.x - 14, y: def.y - 36, w: 28, h: 36, grounded: true };
      system.update(dt, { ember: fake });
      assert(item.state === 'warning' && item.support.active, `${id} warning`);
      let sawFrame8 = false;
      let sawFrame9 = false;
      for (let i = 0; i < 180; i += 1) {
        system.update(dt, { ember: null });
        if (item.state === 'warning') assert(item.support.active, `${id} warning tiene il supporto`);
        if (item.state === 'collapse') {
          const frame = sample(interactivesManifest.assets['fragile-bridge'], 'collapse', item.animTime).index;
          if (frame < 9) {
            assert(item.support.active, `${id} frame ${frame} ancora attivo`);
            if (frame === 8) sawFrame8 = true;
          } else {
            assert(!item.support.active, `${id} frame ${frame} supporto rimosso`);
            sawFrame9 = true;
          }
        }
      }
      assert(sawFrame8 && sawFrame9, `${id} frame 8/9 osservati`);
      assert(item.state === 'broken' && !item.support.active, `${id} broken`);
      assert(!system.colliders().some((p) => p.interactiveId === id), `${id} niente collider dopo crollo`);
      assert(forest08.platforms.some((p) => p.id === recovery.id && p.oneWay), `${id} recupero resta`);
      system.resetTransient();
      assert(item.state === 'intact' && item.support.active, `${id} reset`);
    }
  });

  check('mover: origine, fine, periodo sinusoidale, collisione, carry/snap, niente trascinamento in aria', () => {
    const moverA = forest08.movers.find((m) => m.id === 'moverA');
    const moverB = forest08.movers.find((m) => m.id === 'moverB');
    assert(moverA && moverB, 'id mover');
    assert(moverA.period === 5.6 && moverB.period === 6.2, 'periodi JSON');
    assert(moverA.asset === 'mobile_wood' && moverB.asset === 'mobile_wood', 'sprite originale');
    const liveA = createMover(moverA);
    const liveB = createMover(moverB);
    updateMover(liveA, 0);
    updateMover(liveB, 0);
    assert(Math.abs(liveA.collider.x - 2400) < 0.001 && Math.abs(liveA.collider.y - 645) < 0.001, 'moverA start');
    assert(Math.abs(liveB.collider.x - 5050) < 0.001 && Math.abs(liveB.collider.y - 645) < 0.001, 'moverB start');
    updateMover(liveA, 2.8);
    updateMover(liveB, 3.1);
    assert(Math.abs(liveA.collider.x - 2630) < 0.001, 'moverA end');
    assert(Math.abs(liveB.collider.x - 5310) < 0.001, 'moverB end');
    updateMover(liveA, 5.6);
    updateMover(liveB, 6.2);
    assert(Math.abs(liveA.collider.x - 2400) < 0.001, 'moverA ritorno');
    assert(Math.abs(liveB.collider.x - 5050) < 0.001, 'moverB ritorno');
    assert(liveA.collider.oneWay && liveB.collider.oneWay, 'mover one-way');
    updateMover(liveA, 0);
    const rider = new Ember(liveA.collider.x + liveA.collider.w / 2 - 14, liveA.collider.y - 36);
    rider.grounded = true;
    const surfaces = [...forest08.platforms, liveA.collider];
    for (let f = 0; f < Math.round(liveA.period * 60); f += 1) {
      updateMover(liveA, (f + 1) * dt);
      carryRider(rider, [liveA], surfaces);
      rider.update(dt, input(0, false), surfaces, forest08.world);
      snapRider(rider, [liveA], surfaces);
      assert(onSupport(rider, liveA.collider, 8), 'rider resta a bordo');
      assert(liveA.collider.x >= 2350 + 18 && liveA.collider.x + liveA.collider.w <= 2790 - 18, 'moverA nel gap');
    }
    assert(Math.abs(liveA.collider.x - 2400) < 0.001, 'ciclo completo');
    const airborne = new Ember(liveA.collider.x + 20, liveA.collider.y - 80);
    airborne.grounded = false;
    const beforeX = airborne.x;
    updateMover(liveA, 0.4);
    carryRider(airborne, [liveA], surfaces);
    assert(airborne.x === beforeX && airborne.riding == null, 'niente carry in aria');
    const below = new Ember(liveA.collider.x + 20, liveA.collider.y + 40);
    below.grounded = true;
    const belowX = below.x;
    carryRider(below, [liveA], surfaces);
    assert(below.x === belowX && below.riding == null, 'niente carry sotto');
  });

  check('santuari, checkpoint, pickup statici, famiglie originali, aree nemici sicure', () => {
    const progress = createProgression(forest08);
    assert(progress.requiredCount === 4 && progress.litCount === 0, '0/4 all avvio');
    const energy = createEnergyState(forest08.startingEnergy);
    assert(energy.energy === 50, 'energia iniziale 50');
    const solids = forest08.platforms.filter((p) => !p.oneWay);
    for (const data of forest08.pickups) {
      const pickup = clearPickupFromSolids(new LightPickup(data), forest08.platforms, forest08.world);
      const hit = solids.find((p) => aabbOverlap(pickup.hitbox(), p));
      assert(!hit, `${data.id} dentro ${hit?.id || hit?.type}`);
    }
    assert(layout.pickups.every((p) => !['moverA', 'moverB', 'bridgeA', 'bridgeB'].includes(p.supportId)), 'pickup non su superfici dinamiche');
    for (const flame of layout.flames) {
      const runtime = forest08.flames.find((item) => item.id === flame.id);
      const support = forest08.platforms.find((p) => p.id === flame.supportId);
      assert(runtime.x === flame.x && runtime.y === flame.y, `${flame.id} posizione`);
      assert(runtime.checkpoint.x === flame.checkpoint.x - CONFIG.ember.width / 2, `${flame.id} checkpoint x`);
      assert(runtime.checkpoint.y === flame.checkpoint.y - CONFIG.ember.height, `${flame.id} checkpoint y`);
      assert(support && support.type === 'ground', `${flame.id} su terreno permanente`);
      assert(flame.y === 660, `${flame.id} a terra`);
      const [a, b] = flame.checkpoint.safeZone;
      for (const enemy of layout.enemies) {
        const width = { ombretto: 26, guscio: 46, pipistrello: 32, spettro: 30 }[enemy.type];
        assert(enemy.patrolMax + width <= a || enemy.patrolMin >= b, `nemico vicino ${flame.id}`);
      }
      assert(isSafeRespawn(runtime.checkpoint.x, runtime.checkpoint.y, {
        world: forest08.world,
        platforms: forest08.platforms,
        hazards: [],
        enemies: [],
      }), `${flame.id} respawn geometrico`);
    }
    assert(layout.flames[0].x === 850 && layout.flames[0].checkpoint.x === 790, 'S1');
    assert(layout.flames[1].x === 3000 && layout.flames[1].checkpoint.x === 2950, 'S2');
    assert(layout.flames[2].x === 4280 && layout.flames[2].checkpoint.x === 4210, 'S3');
    assert(layout.flames[3].x === 5770 && layout.flames[3].checkpoint.x === 5700, 'S4');
    const types = new Set(layout.enemies.map((e) => e.type));
    assert(['ombretto', 'guscio', 'pipistrello', 'spettro'].every((type) => types.has(type)), 'famiglie originali');
    assert(layout.enemies.filter((e) => e.anchor === 'center').length === 3, '3 volanti');
    assert(layout.enemies.filter((e) => e.anchor === 'feet').length === 6, '6 terrestri');
    assert(forest08.plants.filter((p) => p.type === 'lightvine').length === 4, '4 lightvine');
    for (const crossing of layout.precision.crossings) {
      for (const enemy of layout.enemies) {
        assert(enemy.patrolMax + 2 <= crossing.gap[0] - 100 || enemy.patrolMin - 2 >= crossing.gap[1] + 100, `${enemy.id} lontano da ${crossing.id}`);
      }
    }
  });

  check('cinque gap reversibili senza meccanismi, otto appoggi inferiori, energia zero', () => {
    const all = flood(layout);
    for (const flame of layout.flames) assert(all.found.has(flame.supportId), `${flame.id} raggiungibile`);
    assert(all.found.has(layout.exit.supportId), 'uscita raggiungibile');
    const recovery = flood(layout, ['recovery']);
    for (const flame of layout.flames) assert(recovery.found.has(flame.supportId), `${flame.id} senza ponti/mover`);
    assert(recovery.found.has(layout.exit.supportId), 'uscita senza meccanismi');
    const lower = new Set(layout.precision.crossings.flatMap((w) => w.route.slice(1, -1)));
    assert(lower.size === 8, 'otto appoggi inferiori');
    for (const id of lower) assert(recovery.found.has(id), `${id} nel percorso di recupero`);
    assert(layout.precision.crossings.length === 5, 'cinque fenditure');
    for (const crossing of layout.precision.crossings) {
      for (let i = 1; i < crossing.route.length; i += 1) {
        assert(all.graph.get(crossing.route[i - 1]).has(crossing.route[i]), `${crossing.route[i - 1]}->${crossing.route[i]}`);
      }
    }
    const zero = createEnergyState(0);
    assert(zero.energy === 0 && !zero.attacksEnabled, 'fixture energia zero');
    assert(maxChargeTimeForEnergy(0) === 0, 'nessuna carica a zero');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('swim') && !gameSrc.includes('drain'), 'niente nuoto o drenaggio');
  });

  check('portale 22.1: geometria fisica, contatto a terra, assorbimento indipendente dai meccanismi', () => {
    const geometry = portalEntryGeometry(forest08.portal, portalManifest, CONFIG.ember.height);
    const support = forest08.platforms.find((p) => p.id === 'g06');
    assert(geometry.trigger.x > support.x && geometry.trigger.x + geometry.trigger.w < support.x + support.w, 'trigger su g06');
    assert(layout.exit.requiredFlameIds.length === 4, '4/4 richiesto');
    const make = (x, grounded = true) => ({ grounded, x: x - 14, y: forest08.portal.y - 36, w: 28, h: 36, facing: 1 });
    assert(!portalEntryContact(make(forest08.portal.x - 100), forest08.portal, portalManifest), 'lontano non entra');
    assert(!portalEntryContact(make(forest08.portal.x, false), forest08.portal, portalManifest), 'in aria non entra');
    for (const dx of [-20, 20]) {
      const ember = make(forest08.portal.x + dx);
      assert(portalEntryContact(ember, forest08.portal, portalManifest), `contatto ${dx}`);
      const motion = createPortalEntryMotion(ember, forest08.portal, portalManifest);
      let pose;
      for (let i = 0; i < 120; i += 1) pose = advancePortalEntryMotion(motion, dt);
      assert(pose.arrived && pose.alpha === 0 && Math.abs(pose.feetX - forest08.portal.x) < 1e-6, 'ingresso completo');
    }
    const p = createProgression(forest08);
    lightFlame(p, 'flame01');
    lightFlame(p, 'flame02');
    lightFlame(p, 'flame03');
    assert(!p.portalOpen && p.litCount === 3, '3/4 portale chiuso');
    lightFlame(p, 'flame04');
    assert(p.portalOpen && p.litCount === 4, '4/4 portale aperto');
    assert(!canTriggerSchemeCompletion({ portalCrossed: false, litCount: 4, requiredCount: 4 }), '4 luci senza portale');
    assert(canTriggerSchemeCompletion({ portalCrossed: true, litCount: 4, requiredCount: 4 }), '4/4 e portale');
    assert(layout.exit.noBoss === true, 'nessun boss');
  });

  check('illuminazione e HUD 0/4..4/4, camera mondo 920, schemi precedenti invariati', () => {
    for (const lit of [0, 1, 2, 3, 4]) {
      assert(Math.abs(flameAmbientTarget(lit, 4) - lit / 4) < 1e-9, `ambient ${lit}/4`);
      const flames = [1, 2, 3, 4].map((n) => ({ id: `f${n}`, lit: n <= lit }));
      const hud = hudStateFromGame(mockHud(flames));
      assert(hud.litFlames === lit && hud.totalFlames === 4, `HUD ${lit}/4`);
    }
    assert(forest01.flames.length === 3 && forest02.flames.length === 3 && forest03.flames.length === 4 && forest04.flames.length === 4 && forest05.flames.length === 4 && forest06.flames.length === 4 && forest07.flames.length === 4, 'santuari precedenti');
    const audio = new AudioSystem();
    audio.worldMix = audioManifest.worldMix;
    audio.setLitTotal(4);
    assert(audio.mixForLit(4, 4).musicMultiplier === 1, 'mix pieno a 4/4');
    const cam = new Camera();
    cam.reset(120, 642, forest08.world);
    assert(forest08.world.height === 920, 'world.height 920');
    assert(cam.y >= 0 && cam.y <= forest08.world.height - cam.viewH, 'clamp camera');
    assert(Math.abs((forest08.world.height - cam.viewH) - 380) < 1e-9, 'camera terra y380');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-05'"), 'tempio resta su 05');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-04'"), 'pozze restano su 04');
    assert(gameSrc.includes('carryRider') && gameSrc.includes('snapRider'), 'trasporto mover originale');
  });

  check('campagna: 08 locked su profilo nuovo, disponibile dopo 01..07, next 07 verso 09, niente 10', () => {
    assert(forest01.next.schemeId === 'forest-02', 'next 01');
    assert(forest02.next.schemeId === 'forest-03', 'next 02');
    assert(forest03.next.schemeId === 'forest-04', 'next 03');
    assert(forest04.next.schemeId === 'forest-05', 'next 04');
    assert(forest05.next.schemeId === 'forest-06', 'next 05');
    assert(forest06.next.schemeId === 'forest-07', 'next 06');
    assert(forest07.next.schemeId === 'forest-08', 'next 07');
    const levels = createLevels();
    assert(!levels.canStart('forest', 'forest-08', { completed: new Set() }), 'nuovo profilo: 08 locked');
    assert(!levels.canStart('forest', 'forest-08', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06']) }), '08 locked senza 07');
    assert(levels.canStart('forest', 'forest-08', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07']) }), '08 dopo 01..07');
    assert(levels.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '09 dopo 01..08');
    assert(!levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '10 locked senza 09');
    assert(levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08', 'forest-09']) }), '10 dopo 01..09');
    assert(levels.next(forest07) === forest08, 'next oggetto 08');
    assert(levels.next(forest08)?.schemeId === 'forest-09', 'next 09');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07'] });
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
    assert(!isolated.canStart('forest', 'forest-08', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07']) }), 'fixture 08 mancante');
    const locked = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(locked.nodes[7].status === 'locked' && !locked.nodes[7].launchable, 'mappa 1-8 locked senza 07');
    const progress = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(progress.nodes[7].status === 'available' && progress.nodes[7].launchable, 'mappa 1-8 disponibile');
    assert(progress.nodes[7].title === 'La Selva Spezzata' && progress.nodes[7].difficulty === 4, 'titolo e difficoltà 1-8');
    assert(progress.nodes[8].status === 'locked', '1-9 locked senza 08');
    assert(progress.completedCount === 7 && progress.totalCount === 10, '7/10 prima della vittoria 08');
    assert(progress.routes[6].lit === true, 'tratto 07-08 acceso');
    const won = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07', 'forest-memory-08'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(won.completedCount === 8 && won.nodes[7].status === 'completed', '8/10 dopo vittoria');
    assert(won.nodes[8].status === 'available' && won.nodes[8].launchable, '1-9 disponibile dopo 08');
    assert(won.nodes[9].status === 'locked' && won.nodes[9].boss === true, '1-10 locked senza 09');
    assert(won.routes[7].lit === true, 'tratto verso 1-9 acceso');
  });

  check('ricordo 08: manifest, timing, hero, unlock solo dopo 4/4 e portale, plannedNextScheme inerte', () => {
    assert(memory.id === 'forest-memory-08', 'id');
    assert(memory.afterScheme === 'forest-08', 'dopo 1-8');
    assert(memory.plannedNextScheme === 'forest-09', 'plannedNextScheme relazione');
    assert(memory.title === 'Il battito lontano', 'titolo');
    assert(memory.durationSeconds === 17 && memory.scenes.length === 2, '17 s due beat');
    assert(memory.scenes[0].duration === 8 && memory.scenes[1].duration === 9, '0-8 e 8-17');
    assert(memory.scenes[0].caption.includes('continuava a battere'), 'caption 1');
    assert(memory.scenes[1].caption.includes('sua origine'), 'caption 2');
    assert(memory.hero.anchor.x === 0.26 && memory.hero.anchor.y === 0.685, 'anchor');
    assert(memory.hero.lightLevel === 1 && memory.audio.voice === false, 'Scintilla muta');
    assert(memory.scenes.every((scene) => scene.image === 'assets/worlds/forest/story/interludes/forest-memory-08/distant-heartbeat.png'), 'path PNG');
    assert(existsSync(join(root, memory.scenes[0].image)), 'PNG risolvibile');
    assert(worldInterludeManifestPath('forest', 'forest-memory-08').endsWith('forest-memory-08/manifest.json'), 'manifest path');
    const registry = createInterludeRegistry();
    assert(registry.ids().join(',') === 'forest-memory-01,forest-memory-02,forest-memory-03,forest-memory-04,forest-memory-05,forest-memory-06,forest-memory-07,forest-memory-08,forest-memory-09,forest-epilogue', 'nove ricordi');
    const known = {
      schemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08'],
      memoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07', 'forest-memory-08'],
    };
    let campaign = createDefaultCampaign();
    campaign = completeSchemeInCampaign(campaign, 'forest-01', 'forest-memory-01', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-02', 'forest-memory-02', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-03', 'forest-memory-03', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-04', 'forest-memory-04', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-05', 'forest-memory-05', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-06', 'forest-memory-06', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-07', 'forest-memory-07', known);
    assert(!campaign.unlockedMemoryIds.includes('forest-memory-08'), '08 non sbloccato dopo 07');
    campaign = completeSchemeInCampaign(campaign, 'forest-08', 'forest-memory-08', known);
    assert(campaign.unlockedMemoryIds.includes('forest-memory-08'), 'sblocco dopo vittoria 08');
    assert(shouldAutoplayMemory({
      memory: { id: 'forest-memory-08' },
      unlocked: true,
      viewed: false,
      available: true,
    }), 'autoplay prima visione');
    campaign = markMemoryViewed(campaign, 'forest-memory-08', known);
    assert(!shouldAutoplayMemory({
      memory: { id: 'forest-memory-08' },
      unlocked: true,
      viewed: true,
      available: true,
    }), 'niente autoplay se visto');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('plannedNextScheme &&'), 'plannedNextScheme non avvia schemi');
  });

  check('cue forest-08 non bloccanti, distinte, path catalogo', () => {
    assert(story.levelId === 'forest-08', 'levelId');
    assert(story.narrativePresentation.blocking === false, 'non blocca');
    assert(story.events.length === 6, '6 cue');
    assert(worldLevelStoryPath('forest', 'forest-08') === 'assets/worlds/forest/story/forest-08-story.json', 'path cue');
    const cues = new LevelStory();
    cues.load(story);
    cues.emit('levelEnter', { freshEntry: true, litCount: 0 });
    assert(cues.active?.text.includes('Selva Spezzata'), 'arrivo 08');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    assert(cues.queue[0].text.includes('fratture'), 'prima luce');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 4 });
    const finale = cues.emit('levelComplete', { portalCrossed: true, litCount: 4 });
    assert(finale.includes('rispondere alla sua luce'), 'frase finale');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes('this.levels.list().map'), 'loadStories da catalogo');
  });

  await checkAsync('asset HTTP forest-08 senza 404, forest-09 e forest-10 presenti', async () => {
    const paths = [
      'assets/worlds/forest/levels/forest-08.json',
      'assets/worlds/forest/story/forest-08-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-08/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-08/distant-heartbeat.png',
      'js/levels/forest08.js',
      'js/worlds/catalog.js',
    ];
    for (const rel of paths) {
      const res = await fetch(`http://emberfall.local/${rel}`);
      assert(res.ok, `${rel} HTTP ${res.status}`);
    }
    const served09 = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-09.json');
    assert(served09.ok, 'forest-09 servito');
    const missing = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-10.json');
    assert(missing.ok, 'forest-10 servito');
  });

  return results;
}
