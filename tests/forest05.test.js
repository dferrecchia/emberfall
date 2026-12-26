import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { forest02 } from '../js/levels/forest02.js';
import { forest03 } from '../js/levels/forest03.js';
import { forest04 } from '../js/levels/forest04.js';
import { forest05, forest05Layout } from '../js/levels/forest05.js';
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
import { InteractiveSystem, beamHitsSigil } from '../js/interactives/InteractiveSystem.js';
import { sample } from '../js/interactives/InteractiveAnimator.js';
import { beamRect, clipBeamByWalls, enemiesInBeam } from '../js/systems/Combat.js';
import { flameAmbientTarget } from '../js/render/ParallaxSystem.js';
import { hudStateFromGame } from '../js/render/HUD.js';
import { lightLevelOf } from '../js/systems/LightEnergy.js';
import {
  TEMPLE_ARCH_CROP,
  TEMPLE_ARCH_KEY,
  drawForestTempleRuins,
  drawTempleAimMarks,
  templeArchRect,
} from '../js/render/ForestTempleRenderer.js';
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

function mockTempleCtx() {
  const calls = [];
  let depth = 0;
  let alpha = 1;
  const ctx = new Proxy({}, {
    set(_, k, v) {
      calls.push([k, v]);
      if (k === 'globalAlpha') alpha = v;
      return true;
    },
    get(_, k) {
      if (k === 'globalAlpha') return alpha;
      return (...a) => {
        assert(a.every((v) => typeof v !== 'number' || Number.isFinite(v)), 'temple draw finite');
        if (k === 'save') depth += 1;
        if (k === 'restore') {
          assert(--depth >= 0, 'temple restore');
          alpha = 1;
        }
        calls.push([k, ...a.map((v) => (typeof v === 'object' ? 'image' : v))]);
      };
    },
  });
  return { ctx, calls, depth: () => depth };
}

function fakeEmber(x, y) {
  return { x: x - 14, y: y - 36, w: 28, h: 36, grounded: true };
}

export async function runForest05Tests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };
  const checkAsync = async (name, fn) => {
    await fn();
    results.push(name);
  };

  const layout = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/levels/forest-05.json'), 'utf8'));
  const story = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-05-story.json'), 'utf8'));
  const memory = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-05/manifest.json'), 'utf8'));
  const interactivesManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/interactives/interactives.json'), 'utf8'));
  const portalManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/portals/portal.json'), 'utf8'));
  const mapManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/map/map-v2.json'), 'utf8'));
  const audioManifest = JSON.parse(readFileSync(join(root, 'assets/shared/audio/audio-manifest.json'), 'utf8'));

  check('file fase 24 presenti, mockup solo reference, PNG ricordo e arco', () => {
    const files = [
      'base/EMBERFALL_FASE_24_LAYOUT_E_PROMPT.md',
      'base/forest-05-mockup.png',
      'assets/worlds/forest/levels/forest-05.json',
      'assets/worlds/forest/story/forest-05-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-05/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-05/ancient-guardians.png',
      'assets/worlds/forest/decorations/temple/ancient-arch.png',
      'js/levels/forest05.js',
      'js/render/ForestTempleRenderer.js',
      'tools/validate-forest-05.mjs',
      'js/levels/compileForestLevel.js',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const mockup = pngSize('base/forest-05-mockup.png');
    assert(mockup.width === 2172 && mockup.height === 724, 'mockup reference');
    const art = pngSize('assets/worlds/forest/story/interludes/forest-memory-05/ancient-guardians.png');
    assert(art.width === 1672 && art.height === 941, 'fondale ricordo 1672x941');
    const arch = pngSize('assets/worlds/forest/decorations/temple/ancient-arch.png');
    assert(arch.width === 1254 && arch.height === 1254 && arch.colorType === 6, 'arco RGBA 1254');
    assert(existsSync(join(root, 'js/levels/forest06.js')), 'forest-06 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-06.json')), 'layout 06 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-06/manifest.json')), 'memory06 presente');
    assert(existsSync(join(root, 'js/levels/forest07.js')), 'forest-07 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-07.json')), 'layout 07 presente');
    assert(existsSync(join(root, 'js/levels/forest08.js')), 'forest-08 presente');
    assert(existsSync(join(root, 'js/levels/forest09.js')), 'forest-09 presente');
    assert(existsSync(join(root, 'js/levels/forest10.js')), 'modulo forest-10 presente');
  });

  check('runtime forest-05 allineato al JSON: 5 solidi, 24 one-way, 4 santuari, 43 pickup, 6 interattivi', () => {
    assert(forest05.schemeId === 'forest-05' && forest05.worldId === 'forest', 'id');
    assert(forest05.title === 'Il tempio dimenticato', 'titolo');
    assert(forest05.size.width === 5580 && forest05.size.height === 900, 'dimensioni');
    assert(forest05.startingEnergy === 50 && forest05.startingEnergy === CONFIG.energy.start, 'energia 50');
    assert(forest05.spawn.x === 106 && forest05.spawn.y === 644, 'spawn piedi 120,680');
    assert(layout.platforms.length === 29, '29 supporti JSON');
    assert(forest05.platforms.filter((p) => p.type === 'ground').length === 5, '5 solidi');
    assert(forest05.platforms.filter((p) => p.oneWay).length === 24, '24 one-way');
    assert(forest05.movers.length === 0 && forest05.mechanisms.length === 0, 'niente mover');
    assert(forest05.enemies.length === 10, '10 nemici');
    assert(forest05.pickups.length === 43, '43 pickup');
    assert(forest05.sanctuaries.length === 4 && forest05.flames.length === 4, '4 santuari');
    assert(forest05.interactives.length === 6, '3 sigilli + 3 varchi');
    assert(forest05.portal.x === 5430 && forest05.portal.y === 680 && forest05.portal.supportId === 'g05', 'portale');
    assert(forest05.portal.scale === 0.74, 'scala portale');
    assert(forest05.next?.schemeId === 'forest-06', 'next verso forest-06');
    assert(forest05.difficulty === 3, 'difficoltà 3');
    assert(forest05Layout.id === layout.id, 'layout esportato');
    assert(Array.isArray(forest05.templeRuins) && forest05.templeRuins.length === 4, 'quattro archi');
    assert(Array.isArray(forest05.lightPuzzles) && forest05.lightPuzzles.length === 3, 'tre puzzle');
    const compiled = compileForestLevel(layout, { next: null, hints: forest05.hints });
    assert(compiled.platforms.length === forest05.platforms.length, 'compilatore riusabile');
    const src = readFileSync(join(root, 'js/levels/forest05.js'), 'utf8');
    assert(src.includes('compileForestLevel'), 'usa compileForestLevel');
    assert(!src.includes('SIGIL_X'), 'niente coordinate hardcoded forest-01');
    assert(!forest05.platforms.some((p) => String(p.id || '').startsWith('arch')), 'archi senza collider');
    assert(!forest05.visualPools, 'niente pozze su 05');
    assert(forest04.visualPools?.length === 2, 'pozze restano su 04');
    assert(CONFIG.beam.cost === 40 && CONFIG.beam.length === 720 && CONFIG.beam.width === 28, 'costi raggio invariati');
  });

  check('santuari, checkpoint in quota e a terra, pickup, famiglie originali', () => {
    const progress = createProgression(forest05);
    assert(progress.requiredCount === 4 && progress.litCount === 0, '0/4 all avvio');
    const energy = createEnergyState(forest05.startingEnergy);
    assert(energy.energy === 50, 'energia iniziale 50');
    const solids = forest05.platforms.filter((p) => !p.oneWay);
    for (const data of forest05.pickups) {
      const pickup = clearPickupFromSolids(new LightPickup(data), forest05.platforms, forest05.world);
      const hit = solids.find((p) => aabbOverlap(pickup.hitbox(), p));
      assert(!hit, `${data.id} dentro ${hit?.id || hit?.type}`);
    }
    for (const flame of layout.flames) {
      const runtime = forest05.flames.find((item) => item.id === flame.id);
      const support = forest05.platforms.find((p) => p.id === flame.supportId);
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
        world: forest05.world,
        platforms: forest05.platforms,
        hazards: [],
        enemies: [],
      }), `${flame.id} respawn geometrico`);
    }
    assert(layout.flames[0].y === 680 && layout.flames[3].y === 680, 'S1 e S4 a terra');
    assert(layout.flames[1].y === 520 && layout.flames[1].supportId === 'bReward', 'S2 in quota');
    assert(layout.flames[2].y === 550 && layout.flames[2].supportId === 'cReward', 'S3 in quota');
    const types = new Set(layout.enemies.map((e) => e.type));
    assert(['ombretto', 'guscio', 'pipistrello', 'spettro'].every((type) => types.has(type)), 'famiglie originali');
    assert(layout.enemies.filter((e) => e.anchor === 'center').length === 3, '3 volanti');
    assert(layout.enemies.filter((e) => e.anchor === 'feet').length === 7, '7 terrestri');
    assert(layout.enemies.every((e) => e.patrolMin > 920 && e.patrolMax < 4470), 'prima camera senza nemici');
  });

  check('tre sigilli indipendenti: mira reale, clip del varco, frame 11, reset', () => {
    const system = InteractiveSystem.fromScheme(forest05, forestWorld, interactivesManifest);
    assert(system, 'sistema interattivi');
    const actual = (id) => system.items.find((item) => item.id === id);
    const cast = (x, y, facing) => clipBeamByWalls(
      beamRect(fakeEmber(x, y), facing),
      [...forest05.platforms, ...system.colliders()],
      facing,
    );
    for (const puzzle of layout.puzzles) {
      system.resetAll();
      const sigil = actual(puzzle.sigilId);
      const gate = actual(puzzle.gateId);
      assert(sigil.gateIds.join(',') === puzzle.gateId, `${puzzle.id} gateId esclusivo`);
      assert(gate.block.active && gate.block.blocksBeam, `${puzzle.id} varco chiuso`);
      const ground = layout.platforms.find((p) => p.type === 'solid' && p.x < gate.x && p.x + p.width > gate.x);
      assert(ground.y - (gate.block.y + gate.block.h) >= CONFIG.ember.height + 14, `${puzzle.id} passaggio a terra`);
      const aim = puzzle.stand;
      const raw = beamRect(fakeEmber(aim.x, aim.y), aim.facing);
      const clipped = cast(aim.x, aim.y, aim.facing);
      assert(clipped.w > 0 && clipped.w < raw.w, `${puzzle.id} raggio tagliato dopo il disco`);
      assert(Math.abs((raw.y + raw.h / 2) - (sigil.y + sigil.target.cy)) < 1, `${puzzle.id} allineamento`);
      assert(beamHitsSigil(clipped, sigil), `${puzzle.id} colpo confermato`);
      for (const [x, y, d] of [[aim.x, aim.y, -aim.facing], [aim.x, 680, aim.facing], [puzzle.wrongSide.x, puzzle.wrongSide.y, puzzle.wrongSide.facing]]) {
        const miss = cast(x, y, d);
        assert(!beamHitsSigil(miss, sigil), `${puzzle.id} lato sbagliato`);
        assert(system.tryBeam(miss).length === 0, `${puzzle.id} nessun trigger falso`);
      }
      const opened = system.tryBeam(clipped);
      assert(opened.map((item) => item.id).join(',') === sigil.id, `${puzzle.id} un solo sigillo`);
      assert(sigil.activated && gate.state === 'opening' && gate.block.active, `${puzzle.id} apertura avviata`);
      const others = system.items.filter((item) => item.kind === 'linked-gate' && item.id !== gate.id);
      assert(others.every((item) => item.state === 'closed' && item.block.active), `${puzzle.id} altri varchi chiusi`);
      const asset = interactivesManifest.assets[gate.assetId];
      let sawLocked = false;
      let sawOpen = false;
      for (let i = 0; i < 180; i += 1) {
        if (gate.state === 'opening') {
          const frame = sample(asset, 'opening', gate.animTime).index;
          if (frame < asset.behavior.unlockOnFrame) {
            sawLocked = true;
            assert(gate.block.active, `${puzzle.id} collider prima del frame 11`);
          } else {
            sawOpen = true;
            assert(!gate.block.active, `${puzzle.id} collider rimosso dal frame 11`);
          }
        }
        system.update(1 / 60, { ember: null });
      }
      assert(sawLocked && sawOpen && gate.state === 'open' && !gate.block.active, `${puzzle.id} aperto`);
      system.resetTransient();
      assert(sigil.activated && !gate.block.active, `${puzzle.id} checkpoint conserva apertura`);
      system.resetAll();
      assert(!sigil.activated && gate.block.active, `${puzzle.id} replay ripristina`);
    }
    assert(interactivesManifest.assets['root-gate'].behavior.unlockOnFrame === 11, 'frame 11');
  });

  check('bypass energia zero: tutti i santuari raggiungibili a porte chiuse', () => {
    const graph = new Map(layout.platforms.map((p) => [p.id, new Set()]));
    for (const link of layout.routeLinks.filter((edge) => !edge.requiresOpenGate)) {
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
    for (const flame of layout.flames) assert(found.has(flame.supportId), `${flame.id} raggiungibile a porte chiuse`);
    assert(found.has(layout.exit.supportId), 'uscita raggiungibile');
    assert(layout.routeLinks.filter((edge) => edge.requiresOpenGate).length === 3, 'tre collegamenti opzionali');
    for (const puzzle of layout.puzzles) {
      for (let i = 1; i < puzzle.closedFallback.length; i += 1) {
        assert(graph.get(puzzle.closedFallback[i - 1]).has(puzzle.closedFallback[i]), `${puzzle.id} fallback`);
      }
    }
    const zero = createEnergyState(0);
    assert(zero.energy === 0, 'fixture energia zero');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('swim') && !gameSrc.includes('drain'), 'niente nuoto o drenaggio');
  });

  check('gruppo in linea: riserva 100 e raggio reale sui tre terrestri', () => {
    const system = InteractiveSystem.fromScheme(forest05, forestWorld, interactivesManifest);
    system.resetAll();
    const stand = layout.staging.combat.stand;
    const beam = clipBeamByWalls(
      beamRect(fakeEmber(stand.x, stand.y), stand.facing),
      [...forest05.platforms, ...system.colliders()],
      stand.facing,
    );
    const sizes = { ombretto: [26, 24], guscio: [46, 28], pipistrello: [32, 22], spettro: [30, 26] };
    const enemies = layout.enemies.map((enemy) => {
      const [w, h] = sizes[enemy.type];
      return {
        id: enemy.id,
        alive: true,
        hitbox: () => ({
          x: enemy.x - w / 2,
          y: enemy.anchor === 'feet' ? enemy.y - h : enemy.y - h / 2,
          w,
          h,
        }),
      };
    });
    assert(enemiesInBeam(enemies, beam, new Set()).map((item) => item.id).join(',') === layout.staging.combat.enemyIds.join(','), 'tre nemici allineati');
    assert(layout.pickups.filter((p) => layout.staging.combat.reserveXs.includes(p.x)).reduce((sum, p) => sum + p.value, 0) === 100, 'riserva 100');
  });

  check('portale 22.1: geometria fisica, contatto a terra, assorbimento e alpha zero', () => {
    const geometry = portalEntryGeometry(forest05.portal, portalManifest, CONFIG.ember.height);
    const support = forest05.platforms.find((p) => p.id === 'g05');
    assert(geometry.trigger.x > support.x && geometry.trigger.x + geometry.trigger.w < support.x + support.w, 'trigger su g05');
    assert(layout.exit.requiredFlameIds.length === 4, '4/4 richiesto');
    const make = (x, grounded = true) => ({ grounded, x: x - 14, y: forest05.portal.y - 36, w: 28, h: 36, facing: 1 });
    assert(!portalEntryContact(make(forest05.portal.x - 100), forest05.portal, portalManifest), 'lontano non entra');
    assert(!portalEntryContact(make(forest05.portal.x, false), forest05.portal, portalManifest), 'in aria non entra');
    for (const dx of [-20, 20]) {
      const ember = make(forest05.portal.x + dx);
      assert(portalEntryContact(ember, forest05.portal, portalManifest), `contatto ${dx}`);
      const motion = createPortalEntryMotion(ember, forest05.portal, portalManifest);
      let pose;
      for (let i = 0; i < 120; i += 1) pose = advancePortalEntryMotion(motion, 1 / 60);
      assert(pose.arrived && pose.alpha === 0 && Math.abs(pose.feetX - forest05.portal.x) < 1e-6, 'ingresso completo');
    }
    const p = createProgression(forest05);
    lightFlame(p, 'flame01');
    lightFlame(p, 'flame02');
    lightFlame(p, 'flame03');
    assert(!p.portalOpen && p.litCount === 3, '3/4 portale chiuso');
    lightFlame(p, 'flame04');
    assert(p.portalOpen && p.litCount === 4, '4/4 portale aperto');
    assert(!canTriggerSchemeCompletion({ portalCrossed: false, litCount: 4, requiredCount: 4 }), '4 luci senza portale');
    assert(canTriggerSchemeCompletion({ portalCrossed: true, litCount: 4, requiredCount: 4 }), '4/4 e portale');
    const system = InteractiveSystem.fromScheme(forest05, forestWorld, interactivesManifest);
    system.resetAll();
    assert(!canTriggerSchemeCompletion({
      portalCrossed: true,
      litCount: 0,
      requiredCount: 4,
    }), 'sigilli attivati non completano');
  });

  check('rovine e marker: culling, reducedMotion, Game.js un solo passaggio, altri schemi puliti', () => {
    assert(forest05.templeRuins.length === 4, 'quattro archi');
    for (const ruin of forest05.templeRuins) {
      const rect = templeArchRect(ruin);
      const ground = layout.platforms.find((p) => p.id === ruin.supportId);
      assert(rect.x >= ground.x && rect.x + rect.w <= ground.x + ground.width, `${ruin.id} sul terreno`);
      assert(Math.abs(rect.y + rect.h - ground.y) < 1e-6, `${ruin.id} base a terra`);
    }
    assert(TEMPLE_ARCH_CROP.x === 44 && TEMPLE_ARCH_CROP.w === 1170, 'crop misurato');
    const mock = mockTempleCtx();
    const img = { naturalWidth: 1254, naturalHeight: 1254 };
    assert(drawForestTempleRuins(mock.ctx, { x: 0, y: 360 }, forest05.templeRuins, null) === 0, 'senza immagine omesso');
    assert(drawForestTempleRuins(mock.ctx, { x: 0, y: 360 }, forest05.templeRuins, img) === 1, 'un arco in vista');
    assert(mock.depth() === 0, 'save/restore rovine');
    const system = InteractiveSystem.fromScheme(forest05, forestWorld, interactivesManifest);
    const draw = (time, reduced) => {
      mock.calls.length = 0;
      const count = drawTempleAimMarks(mock.ctx, { x: 0, y: 360 }, forest05.lightPuzzles, system.items, {
        time,
        reducedMotion: reduced,
      });
      assert(mock.depth() === 0, 'save/restore marker');
      return { count, calls: JSON.stringify(mock.calls) };
    };
    assert(draw(0, false).count === 1, 'marker A in vista');
    assert(draw(0, true).calls === draw(1, true).calls, 'reducedMotion statico');
    assert(draw(0, false).calls !== draw(1, false).calls, 'pulse a tempo');
    assert(drawTempleAimMarks(mock.ctx, { x: 0, y: 360 }, forest05.lightPuzzles, []) === 0, 'niente marker senza interattivi');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes("from '../render/ForestTempleRenderer.js"), 'import renderer tempio');
    const backgroundAt = gameSrc.indexOf('this.world.drawBackground(ctx, camera, this.level.world, light, this.assets)');
    const ruinsAt = gameSrc.indexOf('drawForestTempleRuins(');
    const platformsAt = gameSrc.indexOf('this.world.drawPlatforms(');
    const poolsAt = gameSrc.indexOf('drawForestPools(');
    const marksAt = gameSrc.indexOf('drawTempleAimMarks(');
    const foregroundAt = gameSrc.indexOf('this.world.drawForeground(ctx, camera, this.assets)');
    assert(backgroundAt >= 0 && ruinsAt > backgroundAt && platformsAt > ruinsAt, 'ordine fondale → rovine → piattaforme');
    assert(poolsAt > platformsAt && marksAt > poolsAt && foregroundAt > marksAt, 'ordine piattaforme → pozze → marker → foreground');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-05'"), 'solo forest-05');
    assert(gameSrc.includes("this.level?.schemeId === 'forest-04'"), 'pozze restano su 04');
    assert(!forest01.templeRuins && !forest02.templeRuins && !forest03.templeRuins && !forest04.templeRuins, 'niente archi sugli schemi precedenti');
    const rendererSrc = readFileSync(join(root, 'js/render/ForestTempleRenderer.js'), 'utf8');
    assert(!rendererSrc.includes('requestAnimationFrame'), 'niente RAF indipendente');
    const assetsSrc = readFileSync(join(root, 'js/core/AssetManager.js'), 'utf8');
    assert(assetsSrc.includes('_loadWorldTempleDecor'), 'loader tempio');
    assert(assetsSrc.includes("this.images.delete('forest-temple-ancient-arch')"), 'cleanup chiave arco');
    assert(forestWorld.templeDecor.arch.key === TEMPLE_ARCH_KEY, 'chiave mondo');
  });

  check('illuminazione e HUD 0/4..4/4, camera mondo 900, schemi precedenti invariati', () => {
    for (const lit of [0, 1, 2, 3, 4]) {
      assert(Math.abs(flameAmbientTarget(lit, 4) - lit / 4) < 1e-9, `ambient ${lit}/4`);
      const flames = [1, 2, 3, 4].map((n) => ({ id: `f${n}`, lit: n <= lit }));
      const hud = hudStateFromGame(mockHud(flames));
      assert(hud.litFlames === lit && hud.totalFlames === 4, `HUD ${lit}/4`);
    }
    assert(forest01.flames.length === 3 && forest02.flames.length === 3 && forest03.flames.length === 4 && forest04.flames.length === 4, 'santuari precedenti');
    const audio = new AudioSystem();
    audio.worldMix = audioManifest.worldMix;
    audio.setLitTotal(4);
    assert(audio.mixForLit(4, 4).musicMultiplier === 1, 'mix pieno a 4/4');
    const cam = new Camera();
    cam.reset(120, 662, forest05.world);
    assert(forest05.world.height === 900, 'world.height 900');
    assert(cam.y >= 0 && cam.y <= forest05.world.height - cam.viewH, 'clamp camera');
    assert(Math.abs((forest05.world.height - cam.viewH) - 360) < 1e-9, 'camera terra y360');
    cam.reset(1790, 502, forest05.world);
    assert(cam.y < 360 && cam.y >= 0, 'camera sale su S2');
  });

  check('campagna: 05 locked su profilo nuovo, disponibile dopo 01..04, next 04 verso 06', () => {
    assert(forest01.next.schemeId === 'forest-02', 'next 01');
    assert(forest02.next.schemeId === 'forest-03', 'next 02');
    assert(forest03.next.schemeId === 'forest-04', 'next 03');
    assert(forest04.next.schemeId === 'forest-05', 'next 04');
    const levels = createLevels();
    assert(!levels.canStart('forest', 'forest-05', { completed: new Set() }), 'nuovo profilo: 05 locked');
    assert(!levels.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03']) }), '05 locked senza 04');
    assert(levels.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04']) }), '05 dopo 01..04');
    assert(!levels.canStart('forest', 'forest-06', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04']) }), '06 locked senza 05');
    assert(levels.canStart('forest', 'forest-06', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05']) }), '06 dopo 01..05');
    assert(!levels.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05']) }), '07 locked senza 06');
    assert(levels.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06']) }), '07 dopo 01..06');
    assert(levels.canStart('forest', 'forest-08', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07']) }), '08 dopo 01..07');
    assert(levels.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '09 dopo 01..08');
    assert(!levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '10 locked senza 09');
    assert(levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08', 'forest-09']) }), '10 dopo 01..09');
    assert(levels.next(forest04) === forest05, 'next oggetto 05');
    assert(levels.next(forest05)?.schemeId === 'forest-06', 'next 06');
    assert(levels.next(forest06)?.schemeId === 'forest-07', 'next 07');
    assert(levels.next(forest07)?.schemeId === 'forest-08', 'next 08');
    const isolatedWorlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    isolatedWorlds.register({ ...forestWorld, schemes: ['forest-01', 'forest-02', 'forest-03', 'forest-04'] });
    const isolatedRegistry = new EnemyRegistry();
    registerForestEnemies(isolatedRegistry);
    const isolated = new LevelManager(isolatedWorlds, isolatedRegistry);
    isolated.register(forest01);
    isolated.register(forest02);
    isolated.register(forest03);
    isolated.register(forest04);
    assert(!isolated.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04']) }), 'fixture 05 mancante');
    const progress = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(progress.nodes[4].status === 'available' && progress.nodes[4].launchable, 'mappa 1-5 disponibile');
    assert(progress.nodes[5].status === 'locked', '1-6 locked senza 05');
    assert(progress.completedCount === 4 && progress.totalCount === 10, '4/10 prima della vittoria 05');
    assert(progress.routes[3].lit === true, 'tratto 04-05 acceso');
    const won = buildMapProgress(mapManifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05'],
      registeredMemoryIds: createInterludeRegistry().ids(),
    });
    assert(won.completedCount === 5 && won.nodes[4].status === 'completed', '5/10 dopo vittoria');
    assert(won.nodes[5].status === 'available' && won.nodes[5].launchable, '1-6 disponibile dopo 05');
    assert(won.nodes[6].status === 'locked', '1-7 locked senza 06');
    assert(won.routes[4].lit === true, 'tratto verso 1-6 acceso');
    assert(won.routes[5].lit === false, 'tratto verso 1-7 spento');
  });

  check('ricordo 05: manifest, timing, hero, unlock solo dopo 4/4 e portale, plannedNextScheme inerte', () => {
    assert(memory.id === 'forest-memory-05', 'id');
    assert(memory.afterScheme === 'forest-05', 'dopo 1-5');
    assert(memory.plannedNextScheme === 'forest-06', 'plannedNextScheme relazione');
    assert(memory.durationSeconds === 17 && memory.scenes.length === 2, '17 s due beat');
    assert(memory.scenes[0].duration === 8 && memory.scenes[1].duration === 9, '0-8 e 8-17');
    assert(memory.scenes[0].caption.includes('antichi custodi vegliavano'), 'caption 1');
    assert(memory.scenes[1].caption.includes('persino i suoi custodi caddero'), 'caption 2');
    assert(memory.hero.anchor.x === 0.26 && memory.hero.anchor.y === 0.685, 'anchor');
    assert(memory.hero.lightLevel === 1 && memory.audio.voice === false, 'Scintilla muta');
    assert(memory.scenes.every((scene) => scene.image === 'assets/worlds/forest/story/interludes/forest-memory-05/ancient-guardians.png'), 'path PNG');
    assert(existsSync(join(root, memory.scenes[0].image)), 'PNG risolvibile');
    assert(worldInterludeManifestPath('forest', 'forest-memory-05').endsWith('forest-memory-05/manifest.json'), 'manifest path');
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
    assert(!campaign.unlockedMemoryIds.includes('forest-memory-05'), '05 non sbloccato dopo 04');
    campaign = completeSchemeInCampaign(campaign, 'forest-05', 'forest-memory-05', known);
    assert(campaign.unlockedMemoryIds.includes('forest-memory-05'), 'sblocco dopo vittoria 05');
    assert(shouldAutoplayMemory({
      memory: { id: 'forest-memory-05' },
      unlocked: true,
      viewed: false,
      available: true,
    }), 'autoplay prima visione');
    campaign = markMemoryViewed(campaign, 'forest-memory-05', known);
    assert(!shouldAutoplayMemory({
      memory: { id: 'forest-memory-05' },
      unlocked: true,
      viewed: true,
      available: true,
    }), 'niente autoplay se visto');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(!gameSrc.includes('plannedNextScheme &&'), 'plannedNextScheme non avvia schemi');
  });

  check('cue forest-05 non bloccanti, distinte, path catalogo', () => {
    assert(story.levelId === 'forest-05', 'levelId');
    assert(story.narrativePresentation.blocking === false, 'non blocca');
    assert(story.events.length === 6, '6 cue');
    assert(worldLevelStoryPath('forest', 'forest-05') === 'assets/worlds/forest/story/forest-05-story.json', 'path cue');
    const cues = new LevelStory();
    cues.load(story);
    cues.emit('levelEnter', { freshEntry: true, litCount: 0 });
    assert(cues.active?.text.includes('tempio dimenticato'), 'arrivo 05');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 1 });
    assert(cues.queue[0].text.includes('antiche pietre'), 'prima luce');
    cues.emit('sanctuaryLit', { newlyLit: true, litCount: 4 });
    const finale = cues.emit('levelComplete', { portalCrossed: true, litCount: 4 });
    assert(finale.includes('incisioni'), 'frase finale');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes('this.levels.list().map'), 'loadStories da catalogo');
  });

  await checkAsync('asset HTTP forest-05 senza 404, forest-06, forest-07, forest-08, forest-09 e forest-10 presenti', async () => {
    const paths = [
      'assets/worlds/forest/levels/forest-05.json',
      'assets/worlds/forest/story/forest-05-story.json',
      'assets/worlds/forest/story/interludes/forest-memory-05/manifest.json',
      'assets/worlds/forest/story/interludes/forest-memory-05/ancient-guardians.png',
      'assets/worlds/forest/decorations/temple/ancient-arch.png',
      'js/levels/forest05.js',
      'js/render/ForestTempleRenderer.js',
      'js/worlds/catalog.js',
    ];
    for (const rel of paths) {
      const res = await fetch(`http://emberfall.local/${rel}`);
      assert(res.ok, `${rel} HTTP ${res.status}`);
    }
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
