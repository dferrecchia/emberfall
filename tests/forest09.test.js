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
import { forest09, forest09Layout } from '../js/levels/forest09.js';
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
import { InteractiveSystem, beamHitsSigil } from '../js/interactives/InteractiveSystem.js';
import { sample } from '../js/interactives/InteractiveAnimator.js';
import { beamRect, clipBeamByWalls } from '../js/systems/Combat.js';
import { flameAmbientTarget } from '../js/render/ParallaxSystem.js';
import { hudStateFromGame } from '../js/render/HUD.js';
import { lightLevelOf } from '../js/systems/LightEnergy.js';
import {
  CORRUPTION_CROP,
  CORRUPTION_KEY,
  corruptionRootRect,
  drawForestCorruption,
} from '../js/render/ForestCorruptionRenderer.js';
import { drawTempleAimMarks } from '../js/render/ForestTempleRenderer.js';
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
    if (link.requiresOpenGate) continue;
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

function fakeEmber(x, y) {
  return { x: x - 14, y: y - 36, w: 28, h: 36, grounded: true };
}

function mockCorruptionCtx() {
  let depth = 0;
  let alpha = 1;
  const stack = [];
  const calls = [];
  const ctx = {
    get globalAlpha() { return alpha; },
    set globalAlpha(v) { alpha = v; calls.push(['globalAlpha', v]); },
    save() { depth += 1; stack.push(alpha); calls.push(['save']); },
    restore() { depth -= 1; alpha = stack.pop() ?? 1; calls.push(['restore']); },
    createRadialGradient(...args) {
      calls.push(['createRadialGradient', ...args]);
      return { addColorStop(...stop) { calls.push(['stop', ...stop]); } };
    },
    fillRect(...args) { calls.push(['fillRect', ...args]); },
    drawImage(...args) { calls.push(['drawImage', args.length]); },
    translate(...args) { calls.push(['translate', ...args]); },
    scale(...args) { calls.push(['scale', ...args]); },
    set imageSmoothingEnabled(v) { calls.push(['imageSmoothingEnabled', v]); },
  };
  return { ctx, calls, depth: () => depth };
}

export async function runForest09Tests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };
  const checkAsync = async (name, fn) => {
    await fn();
    results.push(name);
  };

  const layout = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/levels/forest-09.json'), 'utf8'));
  const story = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-09-story.json'), 'utf8'));
  const memory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-09/manifest.json'), 'utf8'));
  const interactivesManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/interactives/interactives.json'), 'utf8'));
  const portalManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/portals/portal.json'), 'utf8'));
  const mapManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/map/map-v2.json'), 'utf8'));
  const audioManifest = JSON.parse(readFileSync(join(root, 'assets/shared/audio/audio-manifest.json'), 'utf8'));

  check('file fase 28 presenti, mockup solo reference, PNG ricordo e radici', () => {
    const files = [
      'base/EMBERFALL_FASE_28_LAYOUT_E_PROMPT.md',
      'base/forest-09-mockup.png',
      'assets/worlds/forest/levels/forest-09.json',
      'assets/worlds/forest/story/forest-09-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-09/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-09/living-heart.png',
      'assets/worlds/forest/decorations/corruption/corrupted-roots.png',
      'js/levels/forest09.js',
      'js/render/ForestCorruptionRenderer.js',
      'tools/validate-forest-09.mjs',
      'js/levels/compileForestLevel.js',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const mockup = pngSize('base/forest-09-mockup.png');
    assert(mockup.width === 2172 && mockup.height === 724, 'mockup reference');
    const art = pngSize('assets/worlds/forest/story/interludes/forest-memory-09/living-heart.png');
    assert(art.width === 1672 && art.height === 941, 'fondale ricordo 1672x941');
    const roots = pngSize('assets/worlds/forest/decorations/corruption/corrupted-roots.png');
    assert(roots.width === 1536 && roots.height === 1024 && roots.colorType === 6, 'radici RGBA 1536x1024');
    assert(existsSync(join(root, 'js/levels/forest10.js')), 'modulo forest-10 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-10.json')), 'layout 10 presente');
    assert(!existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-10')), 'nessun memory10');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-epilogue/manifest.json')), 'epilogo presente');
  });

  check('runtime forest-09 allineato al JSON: 6 solidi, 17 one-way, 1 mover, ponte, spine, sigillo, 4 santuari, 58 pickup, 15 nemici', () => {
    assert(forest09.schemeId === 'forest-09' && forest09.worldId === 'forest', 'id');
    assert(forest09.title === 'Il Cuore Corrotto', 'titolo');
    assert(forest09.size.width === 7700 && forest09.size.height === 960, 'dimensioni');
    assert(forest09.startingEnergy === 50 && forest09.startingEnergy === CONFIG.energy.start, 'energia 50');
    assert(forest09.spawn.x === 106 && forest09.spawn.y === 644, 'spawn piedi 120,680');
    assert(layout.platforms.length === 24, '24 supporti JSON');
    assert(forest09.platforms.filter((p) => p.type === 'ground').length === 6, '6 solidi');
    assert(forest09.platforms.filter((p) => p.oneWay && !p.moverId).length === 17, '17 one-way statiche');
    assert(forest09.movers.length === 1 && forest09.mechanisms.length === 1, '1 mover');
    assert(forest09.interactives.length === 4, '4 interattivi');
    assert(forest09.enemies.length === 15, '15 nemici');
    assert(forest09.pickups.length === 58, '58 pickup');
    assert(forest09.pickups.reduce((sum, p) => sum + p.value, 0) === 1065, 'luce nominale 1065');
    assert(forest09.sanctuaries.length === 4 && forest09.flames.length === 4, '4 santuari');
    assert(forest09.plants.length === 44, '44 piante');
    assert(forest09.portal.x === 7540 && forest09.portal.y === 680 && forest09.portal.supportId === 'g06', 'portale');
    assert(forest09.portal.scale === 0.74, 'scala portale');
    assert(forest09.next?.schemeId === 'forest-10', 'next 10');
    assert(forest09.difficulty === 4, 'difficoltà 4');
    assert(forest09Layout.id === layout.id, 'layout esportato');
    assert(forest09.synthesis && forest09.synthesis.charged && forest09.synthesis.beam && forest09.synthesis.mega, 'synthesis reference');
    assert(forest09.lightPuzzles?.length === 1 && forest09.corruptionRoots?.length === 5, 'puzzle e radici');
    const compiled = compileForestLevel(layout, { next: null, hints: forest09.hints });
    assert(compiled.platforms.length === forest09.platforms.length, 'compilatore riusabile');
    const src = readFileSync(join(root, 'js/levels/forest09.js'), 'utf8');
    assert(src.includes('compileForestLevel'), 'usa compileForestLevel');
    assert(!src.includes('SIGIL_X'), 'niente coordinate hardcoded forest-01');
    assert(!forest09.visualPools, 'niente pozze su 09');
    assert(!forest09.templeRuins, 'niente tempio su 09');
    assert(!forest09.combatStaging, 'niente combatStaging su 09');
    assert(!forest09.exploration, 'niente exploration su 09');
    assert(!forest09.precision, 'niente precision su 09');
    assert(forest04.visualPools?.length === 2, 'pozze restano su 04');
    assert(forest05.templeRuins?.length === 4, 'tempio resta su 05');
    assert(forest06.combatStaging && forest06.combatStaging.tap, 'combatStaging resta su 06');
    assert(forest07.exploration && forest07.exploration.caches.length === 4, 'exploration resta su 07');
    assert(forest08.precision && forest08.precision.crossings.length === 5, 'precision resta su 08');
    assert(CONFIG.beam.cost === 40 && CONFIG.beam.length === 720 && CONFIG.beam.width === 28, 'costi raggio invariati');
    assert(CONFIG.wave.keys[0].cost === 10 && CONFIG.wave.keys[2].cost === 45 && CONFIG.wave.keys[4].cost === 80, 'costi onda invariati');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('synthesis'), 'Game non usa synthesis');
    assert(!forest09.platforms.some((p) => p.id === 'bridgeA' || p.id === 'bridgeA-center'), 'niente collider duplicato ponte');
    assert(!forest09.platforms.some((p) => p.id === 'moverA' || p.moverId), 'mover assente dai collider statici');
    assert(!forest09.platforms.some((p) => String(p.id || '').startsWith('corruption')), 'radici senza collider');
  });

  check('ponte fragile: warning, frame 8 attivo, frame 9 rimozione, recupero, reset', () => {
    const system = InteractiveSystem.fromScheme(forest09, forestWorld, interactivesManifest);
    assert(system, 'sistema interattivi');
    const bridges = system.items.filter((item) => item.kind === 'one-way-platform');
    assert(bridges.length === 1, 'un ponte');
    assert(interactivesManifest.assets['fragile-bridge'].behavior.disableCenterOnFrame === 9, 'frame 9');
    assert(interactivesManifest.assets['fragile-bridge'].behavior.warningSeconds === 0.72, 'warning 0.72s');
    system.resetAll();
    const item = system.items.find((entry) => entry.id === 'bridgeA');
    const def = layout.interactives.find((entry) => entry.id === 'bridgeA');
    const recovery = forest09.platforms.find((p) => p.id === def.recoveryPlatformId);
    assert(item.support?.active, 'bridgeA supporto attivo');
    assert(Math.abs(item.support.x - def.virtualSupport.x) < 1e-6, 'bridgeA virtualSupport x');
    assert(Math.abs(item.support.w - def.virtualSupport.width) < 1e-6, 'bridgeA virtualSupport w');
    assert(item.support.oneWay, 'bridgeA one-way');
    assert(recovery && recovery.oneWay && recovery.y > def.y, 'bridgeA recupero sotto');
    const fake = { x: def.x - 14, y: def.y - 36, w: 28, h: 36, grounded: true };
    system.update(dt, { ember: fake });
    assert(item.state === 'warning' && item.support.active, 'bridgeA warning');
    let sawFrame8 = false;
    let sawFrame9 = false;
    for (let i = 0; i < 180; i += 1) {
      system.update(dt, { ember: null });
      if (item.state === 'warning') assert(item.support.active, 'bridgeA warning tiene il supporto');
      if (item.state === 'collapse') {
        const frame = sample(interactivesManifest.assets['fragile-bridge'], 'collapse', item.animTime).index;
        if (frame < 9) {
          assert(item.support.active, `bridgeA frame ${frame} ancora attivo`);
          if (frame === 8) sawFrame8 = true;
        } else {
          assert(!item.support.active, `bridgeA frame ${frame} supporto rimosso`);
          sawFrame9 = true;
        }
      }
    }
    assert(sawFrame8 && sawFrame9, 'bridgeA frame 8/9 osservati');
    assert(item.state === 'broken' && !item.support.active, 'bridgeA broken');
    assert(!system.colliders().some((p) => p.interactiveId === 'bridgeA'), 'bridgeA niente collider dopo crollo');
    assert(forest09.platforms.some((p) => p.id === recovery.id && p.oneWay), 'bridgeA recupero resta');
    system.resetTransient();
    assert(item.state === 'intact' && item.support.active, 'bridgeA reset');
  });

  check('spine: preavviso innocuo, danno solo in fase prevista, bypass u01 libero', () => {
    const system = InteractiveSystem.fromScheme(forest09, forestWorld, interactivesManifest);
    const sp = layout.interactives.find((item) => item.id === 'spikesA');
    const item = system.items.find((entry) => entry.id === 'spikesA');
    const bypass = forest09.platforms.find((p) => p.id === 'u01');
    assert(sp.scale === 0.48 && item.scale === 0.48, 'scala 0.48');
    assert(item.phase === 0.15, 'fase 0.15');
    assert(bypass && bypass.oneWay && bypass.y === 610, 'u01 one-way 70 px sopra il terreno');
    const seen = new Set();
    let active = 0;
    for (let i = 0; i < 600; i += 1) {
      system.update(dt, { ember: null });
      seen.add(item.state);
      const hazards = item.hazards.filter((h) => h.active);
      if (item.state === 'warning' || item.state === 'retracted') assert(hazards.length === 0, 'preavviso innocuo');
      for (const hazard of hazards) {
        active += 1;
        assert(hazard.y >= bypass.y + 12, 'bypass libero');
      }
    }
    assert(seen.has('warning') && seen.has('extended') && active > 0, 'ciclo completo');
  });

  check('sigillo e gate: mira reale, clip, frame 11, reset, passaggio a terra', () => {
    const system = InteractiveSystem.fromScheme(forest09, forestWorld, interactivesManifest);
    const actual = (id) => system.items.find((item) => item.id === id);
    const cast = (x, y, facing) => clipBeamByWalls(
      beamRect(fakeEmber(x, y), facing),
      [...forest09.platforms, ...system.colliders()],
      facing,
    );
    const puzzle = layout.puzzles[0];
    system.resetAll();
    const sigil = actual(puzzle.sigilId);
    const gate = actual(puzzle.gateId);
    assert(sigil.gateIds.join(',') === puzzle.gateId, 'gateId esclusivo');
    assert(gate.block.active && gate.block.blocksBeam, 'varco chiuso');
    const ground = layout.platforms.find((p) => p.id === 'g03');
    assert(ground.y - (gate.block.y + gate.block.h) >= CONFIG.ember.height + 14, 'passaggio a terra');
    const aim = puzzle.stand;
    const raw = beamRect(fakeEmber(aim.x, aim.y), aim.facing);
    const clipped = cast(aim.x, aim.y, aim.facing);
    assert(clipped.w > 0 && clipped.w < raw.w, 'raggio tagliato dopo il disco');
    assert(Math.abs((raw.y + raw.h / 2) - (sigil.y + sigil.target.cy)) < 1, 'allineamento');
    assert(beamHitsSigil(clipped, sigil), 'colpo confermato');
    for (const [x, y, d] of [[aim.x, aim.y, -aim.facing], [aim.x, 680, aim.facing], [puzzle.wrongSide.x, puzzle.wrongSide.y, puzzle.wrongSide.facing]]) {
      const miss = cast(x, y, d);
      assert(!beamHitsSigil(miss, sigil), 'lato sbagliato');
      assert(system.tryBeam(miss).length === 0, 'nessun trigger falso');
    }
    const opened = system.tryBeam(clipped);
    assert(opened.map((item) => item.id).join(',') === sigil.id, 'un solo sigillo');
    assert(sigil.activated && gate.state === 'opening' && gate.block.active, 'apertura avviata');
    const asset = interactivesManifest.assets[gate.assetId];
    let sawLocked = false;
    let sawOpen = false;
    for (let i = 0; i < 180; i += 1) {
      if (gate.state === 'opening') {
        const frame = sample(asset, 'opening', gate.animTime).index;
        if (frame < asset.behavior.unlockOnFrame) {
          sawLocked = true;
          assert(gate.block.active, 'collider prima del frame 11');
        } else {
          sawOpen = true;
          assert(!gate.block.active, 'collider rimosso dal frame 11');
        }
      }
      system.update(dt, { ember: null });
    }
    assert(sawLocked && sawOpen && gate.state === 'open' && !gate.block.active, 'aperto');
    system.resetTransient();
    assert(sigil.activated && !gate.block.active, 'checkpoint conserva apertura');
    system.resetAll();
    assert(!sigil.activated && gate.block.active, 'replay ripristina');
    assert(interactivesManifest.assets['root-gate'].behavior.unlockOnFrame === 11, 'frame 11');
  });

  check('mover: origine, fine, periodo sinusoidale, collisione, carry/snap, niente trascinamento in aria', () => {
    const moverA = forest09.movers.find((m) => m.id === 'moverA');
    assert(moverA, 'id mover');
    assert(moverA.period === 5.8, 'periodo JSON');
    assert(moverA.asset === 'mobile_wood', 'sprite originale');
    const liveA = createMover(moverA);
    updateMover(liveA, 0);
    assert(Math.abs(liveA.collider.x - 4070) < 0.001 && Math.abs(liveA.collider.y - 665) < 0.001, 'moverA start');
    updateMover(liveA, 2.9);
    assert(Math.abs(liveA.collider.x - 4300) < 0.001, 'moverA end');
    updateMover(liveA, 5.8);
    assert(Math.abs(liveA.collider.x - 4070) < 0.001, 'moverA ritorno');
    assert(liveA.collider.oneWay, 'mover one-way');
    updateMover(liveA, 0);
    const rider = new Ember(liveA.collider.x + liveA.collider.w / 2 - 14, liveA.collider.y - 36);
    rider.grounded = true;
    const surfaces = [...forest09.platforms, liveA.collider];
    for (let f = 0; f < Math.round(liveA.period * 60); f += 1) {
      updateMover(liveA, (f + 1) * dt);
      carryRider(rider, [liveA], surfaces);
      rider.update(dt, input(0, false), surfaces, forest09.world);
      snapRider(rider, [liveA], surfaces);
      assert(onSupport(rider, liveA.collider, 8), 'rider resta a bordo');
    }
    assert(Math.abs(liveA.collider.x - 4070) < 0.001, 'ciclo completo');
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
    const progress = createProgression(forest09);
    assert(progress.requiredCount === 4 && progress.litCount === 0, '0/4 all avvio');
    const energy = createEnergyState(forest09.startingEnergy);
    assert(energy.energy === 50, 'energia iniziale 50');
    const solids = forest09.platforms.filter((p) => !p.oneWay);
    for (const data of forest09.pickups) {
      const pickup = clearPickupFromSolids(new LightPickup(data), forest09.platforms, forest09.world);
      const hit = solids.find((p) => aabbOverlap(pickup.hitbox(), p));
      assert(!hit, `${data.id} dentro ${hit?.id || hit?.type}`);
    }
    assert(layout.pickups.every((p) => !['moverA', 'bridgeA'].includes(p.supportId)), 'pickup non su superfici dinamiche');
    for (const flame of layout.flames) {
      const runtime = forest09.flames.find((item) => item.id === flame.id);
      const support = forest09.platforms.find((p) => p.id === flame.supportId);
      assert(runtime.x === flame.x && runtime.y === flame.y, `${flame.id} posizione`);
      assert(runtime.checkpoint.x === flame.checkpoint.x - CONFIG.ember.width / 2, `${flame.id} checkpoint x`);
      assert(runtime.checkpoint.y === flame.checkpoint.y - CONFIG.ember.height, `${flame.id} checkpoint y`);
      assert(support && support.type === 'ground', `${flame.id} su terreno permanente`);
      assert(flame.y === 680, `${flame.id} a terra`);
      const [a, b] = flame.checkpoint.safeZone;
      for (const enemy of layout.enemies) {
        assert(enemy.patrolMax + 2 <= a || enemy.patrolMin - 2 >= b, `nemico vicino ${flame.id}`);
      }
      assert(isSafeRespawn(runtime.checkpoint.x, runtime.checkpoint.y, {
        world: forest09.world,
        platforms: forest09.platforms,
        hazards: [],
        enemies: [],
      }), `${flame.id} respawn geometrico`);
    }
    assert(layout.flames[0].x === 970 && layout.flames[0].checkpoint.x === 910, 'S1');
    assert(layout.flames[1].x === 1660 && layout.flames[1].checkpoint.x === 1600, 'S2');
    assert(layout.flames[2].x === 3830 && layout.flames[2].checkpoint.x === 3770, 'S3');
    assert(layout.flames[3].x === 6815 && layout.flames[3].checkpoint.x === 6750, 'S4');
    const types = new Set(layout.enemies.map((e) => e.type));
    assert(['ombretto', 'guscio', 'pipistrello', 'spettro'].every((type) => types.has(type)), 'famiglie originali');
    assert(layout.enemies.filter((e) => e.anchor === 'center').length === 5, '5 volanti');
    assert(layout.enemies.filter((e) => e.anchor === 'feet').length === 10, '10 terrestri');
    assert(forest09.plants.filter((p) => p.type === 'lightvine').length === 4, '4 lightvine');
  });

  check('percorsi reversibili senza meccanismi, energia zero, rami alternativi', () => {
    const all = flood(layout);
    for (const flame of layout.flames) assert(all.found.has(flame.supportId), `${flame.id} raggiungibile`);
    assert(all.found.has(layout.exit.supportId), 'uscita raggiungibile');
    const recovery = flood(layout, ['recovery']);
    for (const flame of layout.flames) assert(recovery.found.has(flame.supportId), `${flame.id} senza ponti/mover`);
    assert(recovery.found.has(layout.exit.supportId), 'uscita senza meccanismi');
    assert(all.found.has('u01') && all.found.has('a03') && all.found.has('b04') && all.found.has('c03'), 'rami e bypass');
    assert(all.found.has('pReward'), 'premio raggiungibile anche da terra');
    const zero = createEnergyState(0);
    assert(zero.energy === 0 && !zero.attacksEnabled, 'fixture energia zero');
    assert(maxChargeTimeForEnergy(0) === 0, 'nessuna carica a zero');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('swim') && !gameSrc.includes('drain'), 'niente nuoto o drenaggio');
  });

  check('portale 22.1: geometria fisica, contatto a terra, assorbimento indipendente dai meccanismi', () => {
    const geometry = portalEntryGeometry(forest09.portal, portalManifest, CONFIG.ember.height);
    const support = forest09.platforms.find((p) => p.id === 'g06');
    assert(geometry.trigger.x > support.x && geometry.trigger.x + geometry.trigger.w < support.x + support.w, 'trigger su g06');
    assert(layout.exit.requiredFlameIds.length === 4, '4/4 richiesto');
    const make = (x, grounded = true) => ({ grounded, x: x - 14, y: forest09.portal.y - 36, w: 28, h: 36, facing: 1 });
    assert(!portalEntryContact(make(forest09.portal.x - 100), forest09.portal, portalManifest), 'lontano non entra');
    assert(!portalEntryContact(make(forest09.portal.x, false), forest09.portal, portalManifest), 'in aria non entra');
    for (const dx of [-20, 20]) {
      const ember = make(forest09.portal.x + dx);
      assert(portalEntryContact(ember, forest09.portal, portalManifest), `contatto ${dx}`);
      const motion = createPortalEntryMotion(ember, forest09.portal, portalManifest);
      let pose;
      for (let i = 0; i < 120; i += 1) pose = advancePortalEntryMotion(motion, dt);
      assert(pose.arrived && pose.alpha === 0 && Math.abs(pose.feetX - forest09.portal.x) < 1e-6, 'ingresso completo');
    }
    const p = createProgression(forest09);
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

  check('radici corrotte: renderer, fallback, culling, reducedMotion, loader, marker 05/09, arco solo 05', () => {
    assert(forest09.corruptionRoots.length === 5, 'cinque istanze');
    assert(CORRUPTION_KEY === 'forest-corruption-roots-09', 'chiave');
    assert(CORRUPTION_CROP.y === 140 && CORRUPTION_CROP.h === 780 && CORRUPTION_CROP.baseY === 884, 'crop');
    for (const item of forest09.corruptionRoots) {
      const rect = corruptionRootRect(item);
      const ground = layout.platforms.find((p) => p.id === item.supportId);
      assert(rect.x >= ground.x && rect.x + rect.w <= ground.x + ground.width, `${item.id} sul terreno`);
      assert(Math.abs(rect.y + (CORRUPTION_CROP.baseY - CORRUPTION_CROP.y) * rect.w / CORRUPTION_CROP.w - ground.y) < 1e-6, `${item.id} base a terra`);
    }
    const mock = mockCorruptionCtx();
    const img = { naturalWidth: 1536, naturalHeight: 1024 };
    assert(drawForestCorruption(mock.ctx, { x: 400, y: 310 }, forest09.corruptionRoots, null) === 0, 'senza immagine omesso');
    assert(drawForestCorruption(mock.ctx, { x: 400, y: 310 }, forest09.corruptionRoots, { width: 2, height: 2 }) === 0, 'dimensioni errate omesse');
    assert(drawForestCorruption(mock.ctx, { x: 400, y: 310 }, forest09.corruptionRoots, img) === 1, 'una radice in vista');
    assert(mock.depth() === 0, 'save/restore radici');
    const draw = (time, reduced, light) => {
      mock.calls.length = 0;
      const count = drawForestCorruption(mock.ctx, { x: 400, y: 310 }, forest09.corruptionRoots, img, {
        time, reducedMotion: reduced, globalLight: light,
      });
      return { count, calls: JSON.stringify(mock.calls) };
    };
    assert(draw(0, false, 0.25).calls !== draw(1, false, 0.25).calls, 'pulse a tempo');
    assert(draw(0, true, 0.25).calls === draw(1, true, 0.25).calls, 'reducedMotion statico');
    assert(draw(0, true, 0.25).calls !== draw(0, true, 0.85).calls, 'pulse si affievolisce con la luce');
    assert(drawForestCorruption(mock.ctx, { x: 1800, y: 0 }, forest09.corruptionRoots, img) === 0, 'culling fuori vista');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes("from '../render/ForestCorruptionRenderer.js"), 'import renderer corruzione');
    const backgroundAt = gameSrc.indexOf('this.world.drawBackground(ctx, camera, this.level.world, light, this.assets)');
    const rootsAt = gameSrc.indexOf('drawForestCorruption(');
    const platformsAt = gameSrc.indexOf('this.world.drawPlatforms(');
    const marksAt = gameSrc.indexOf('drawTempleAimMarks(');
    assert(backgroundAt >= 0 && rootsAt > backgroundAt && platformsAt > rootsAt, 'ordine fondale → radici → piattaforme');
    assert(marksAt > platformsAt, 'marker dopo piattaforme');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-09'"), 'radici solo forest-09');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-05' || this.level?.schemeId === 'forest-09'"), 'marker 05 e 09');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-05'"), 'arco resta su 05');
    assert(!gameSrc.includes('drawForestTempleRuins(ctx, camera, this.level.templeRuins') || gameSrc.includes("this.level?.schemeId === 'forest-05'"), 'niente arco su 09');
    const ruinsBlock = gameSrc.slice(gameSrc.indexOf("if (this.level?.schemeId === 'forest-05')"), gameSrc.indexOf('drawForestCorruption('));
    assert(ruinsBlock.includes('drawForestTempleRuins'), 'arco solo nel blocco 05');
    assert(!forest01.corruptionRoots && !forest02.corruptionRoots && !forest03.corruptionRoots && !forest04.corruptionRoots && !forest05.corruptionRoots && !forest06.corruptionRoots && !forest07.corruptionRoots && !forest08.corruptionRoots, 'niente radici sugli schemi precedenti');
    const rendererSrc = readFileSync(join(root, 'js/render/ForestCorruptionRenderer.js'), 'utf8');
    assert(!rendererSrc.includes('requestAnimationFrame') && !rendererSrc.includes('setInterval'), 'niente timer indipendente');
    const assetsSrc = readFileSync(join(root, 'js/core/AssetManager.js'), 'utf8');
    assert(assetsSrc.includes('_loadWorldCorruptionDecor'), 'loader corruzione');
    assert(assetsSrc.includes("this.images.delete('forest-corruption-roots-09')"), 'cleanup chiave radici');
    assert(forestWorld.corruptionDecor.roots.key === CORRUPTION_KEY, 'chiave mondo');
    assert(typeof drawTempleAimMarks === 'function', 'marker tempio riusabile');
  });

  check('illuminazione e HUD 0/4..4/4, camera mondo 960, schemi precedenti invariati', () => {
    for (const lit of [0, 1, 2, 3, 4]) {
      assert(Math.abs(flameAmbientTarget(lit, 4) - lit / 4) < 1e-9, `ambient ${lit}/4`);
      const flames = [1, 2, 3, 4].map((n) => ({ id: `f${n}`, lit: n <= lit }));
      const hud = hudStateFromGame(mockHud(flames));
      assert(hud.litFlames === lit && hud.totalFlames === 4, `HUD ${lit}/4`);
    }
    assert(forest01.flames.length === 3 && forest02.flames.length === 3 && forest03.flames.length === 4 && forest04.flames.length === 4 && forest05.flames.length === 4 && forest06.flames.length === 4 && forest07.flames.length === 4 && forest08.flames.length === 4, 'santuari precedenti');
    const audio = new AudioSystem();
    audio.worldMix = audioManifest.worldMix;
    audio.setLitTotal(4);
    assert(audio.mixForLit(4, 4).musicMultiplier === 1, 'mix pieno a 4/4');
    const cam = new Camera();
    cam.reset(120, 662, forest09.world);
    assert(forest09.world.height === 960, 'world.height 960');
    assert(cam.y >= 0 && cam.y <= forest09.world.height - cam.viewH, 'clamp camera');
    assert(Math.abs((forest09.world.height - cam.viewH) - 420) < 1e-9, 'camera terra y420');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-05'"), 'tempio resta su 05');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-04'"), 'pozze restano su 04');
    assert(gameSrc.includes('carryRider') && gameSrc.includes('snapRider'), 'trasporto mover originale');
  });

  check('campagna: 09 locked su profilo nuovo, disponibile dopo 01..08, next 08, niente 10', () => {
    assert(forest01.next.schemeId === 'forest-02', 'next 01');
    assert(forest02.next.schemeId === 'forest-03', 'next 02');
    assert(forest03.next.schemeId === 'forest-04', 'next 03');
    assert(forest04.next.schemeId === 'forest-05', 'next 04');
    assert(forest05.next.schemeId === 'forest-06', 'next 05');
    assert(forest06.next.schemeId === 'forest-07', 'next 06');
    assert(forest07.next.schemeId === 'forest-08', 'next 07');
    assert(forest08.next.schemeId === 'forest-09', 'next 08');
    const levels = createLevels();
    assert(!levels.canStart('forest', 'forest-09', { completed: new Set() }), 'nuovo profilo: 09 locked');
    assert(!levels.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07']) }), '09 locked senza 08');
    assert(levels.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '09 dopo 01..08');
    assert(!levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '10 locked senza 09');
    assert(levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08', 'forest-09']) }), '10 dopo 01..09');
    assert(levels.next(forest08) === forest09, 'next oggetto 09');
    assert(levels.next(forest09)?.schemeId === 'forest-10', 'next 10');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08'] });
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
    assert(!isolated.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), 'fixture 09 mancante');
    const locked = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(locked.nodes[8].status === 'locked' && !locked.nodes[8].launchable, 'mappa 1-9 locked senza 08');
    const progress = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07', 'forest-memory-08'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(progress.nodes[8].status === 'available' && progress.nodes[8].launchable, 'mappa 1-9 disponibile');
    assert(progress.nodes[8].title === 'Il Cuore Corrotto' && progress.nodes[8].difficulty === 4, 'titolo e difficoltà 1-9');
    assert(progress.nodes[9].status === 'locked', '1-10 locked senza 09');
    assert(progress.completedCount === 8 && progress.totalCount === 10, '8/10 prima della vittoria 09');
    assert(progress.routes[7].lit === true, 'tratto 08-09 acceso');
    const won = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08', 'forest-09'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07', 'forest-memory-08', 'forest-memory-09'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(won.completedCount === 9 && won.nodes[8].status === 'completed', '9/10 dopo vittoria');
    assert(won.nodes[9].status === 'available' && won.nodes[9].boss === true, '1-10 disponibile dopo 09');
    assert(won.routes[8].lit === true, 'tratto verso 1-10 acceso');
  });

  check('ricordo 09: manifest, timing, hero, unlock solo dopo 4/4 e portale, plannedNextScheme inerte', () => {
    assert(memory.id === 'forest-memory-09', 'id');
    assert(memory.afterScheme === 'forest-09', 'dopo 1-9');
    assert(memory.plannedNextScheme === 'forest-10', 'plannedNextScheme relazione');
    assert(memory.title === 'Un cuore ancora vivo', 'titolo');
    assert(memory.durationSeconds === 18 && memory.scenes.length === 2, '18 s due beat');
    assert(memory.scenes[0].duration === 8 && memory.scenes[1].duration === 10, '0-8 e 8-18');
    assert(memory.scenes[0].caption.includes('sembrava respirare'), 'caption 1');
    assert(memory.scenes[1].caption.includes('ancora una scintilla'), 'caption 2');
    assert(memory.hero.anchor.x === 0.26 && memory.hero.anchor.y === 0.685, 'anchor');
    assert(memory.hero.lightLevel === 1 && memory.audio.voice === false, 'Scintilla muta');
    assert(memory.scenes.every((scene) => scene.image === 'assets/worlds/forest/story/interludes/forest-memory-09/living-heart.png'), 'path PNG');
    assert(existsSync(join(root, memory.scenes[0].image)), 'PNG risolvibile');
    assert(worldInterludeManifestPath('forest', 'forest-memory-09').endsWith('forest-memory-09/manifest.json'), 'manifest path');
    const registry = createInterludeRegistry();
    assert(registry.ids().join(',') === 'forest-memory-01,forest-memory-02,forest-memory-03,forest-memory-04,forest-memory-05,forest-memory-06,forest-memory-07,forest-memory-08,forest-memory-09,forest-epilogue', 'nove ricordi');
    const known = {
      schemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08', 'forest-09'],
      memoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07', 'forest-memory-08', 'forest-memory-09'],
    };
    let campaign = createDefaultCampaign();
    campaign = completeSchemeInCampaign(campaign, 'forest-01', 'forest-memory-01', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-02', 'forest-memory-02', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-03', 'forest-memory-03', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-04', 'forest-memory-04', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-05', 'forest-memory-05', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-06', 'forest-memory-06', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-07', 'forest-memory-07', known);
    campaign = completeSchemeInCampaign(campaign, 'forest-08', 'forest-memory-08', known);
    assert(!campaign.unlockedMemoryIds.includes('forest-memory-09'), '09 non sbloccato dopo 08');
    campaign = completeSchemeInCampaign(campaign, 'forest-09', 'forest-memory-09', known);
    assert(campaign.unlockedMemoryIds.includes('forest-memory-09'), 'sblocco dopo vittoria 09');
    assert(shouldAutoplayMemory({
      memory: { id: 'forest-memory-09' },
      unlocked: true,
      viewed: false,
      available: true,
    }), 'autoplay prima visione');
    campaign = markMemoryViewed(campaign, 'forest-memory-09', known);
    assert(!shouldAutoplayMemory({
      memory: { id: 'forest-memory-09' },
      unlocked: true,
      viewed: true,
      available: true,
    }), 'niente autoplay se visto');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('plannedNextScheme &&'), 'plannedNextScheme non avvia schemi');
  });

  check('cue forest-09 non bloccanti, distinte, path catalogo', () => {
    assert(story.levelId === 'forest-09', 'levelId');
    assert(story.narrativePresentation.blocking === false, 'non blocca');
    assert(story.events.length === 6, '6 cue');
    assert(worldLevelStoryPath('forest', 'forest-09') === 'assets/worlds/forest/story/forest-09-story.json', 'path cue');
    const cues = new LevelStory();
    cues.load(story);
    cues.emit('levelEnter', { freshEntry: true, litCount: 0 });
    assert(cues.active?.text.includes('Cuore Corrotto'), 'arrivo 09');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    assert(cues.queue[0].text.includes('radici avvolte'), 'prima luce');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 4 });
    const finale = cues.emit('levelComplete', { portalCrossed: true, litCount: 4 });
    assert(finale.includes('oltre la soglia'), 'frase finale');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes('this.levels.list().map'), 'loadStories da catalogo');
  });

  await checkAsync('asset HTTP forest-09 senza 404, forest-10 presente', async () => {
    const paths = [
      'assets/worlds/forest/levels/forest-09.json',
      'assets/worlds/forest/story/forest-09-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-09/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-09/living-heart.png',
      'assets/worlds/forest/decorations/corruption/corrupted-roots.png',
      'js/levels/forest09.js',
      'js/render/ForestCorruptionRenderer.js',
      'js/worlds/catalog.js',
    ];
    for (const rel of paths) {
      const res = await fetch(`http://emberfall.local/${rel}`);
      assert(res.ok, `${rel} HTTP ${res.status}`);
    }
    const missing = await fetch('http://emberfall.local/assets/worlds/forest/levels/forest-10.json');
    assert(missing.ok, 'forest-10 servito');
  });

  return results;
}
