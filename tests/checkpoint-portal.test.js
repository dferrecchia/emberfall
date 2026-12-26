import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { forestWorld } from '../js/worlds/forest/world.js';
import { CONFIG } from '../js/config.js';
import { sample } from '../js/interactives/InteractiveAnimator.js';
import {
  allFlamesLit,
  createProgression,
  lightFlame,
  remainingFlames,
} from '../js/systems/Progression.js';
import {
  findSafeSpawn,
  isSafeRespawn,
  resolveCheckpointSpawn,
} from '../js/systems/Checkpoint.js';
import { CheckpointAura } from '../js/systems/CheckpointAura.js';
import {
  emberOverlapsPortal,
  PortalSystem,
  portalEntryCompleted,
  portalLogicalEnteringDuration,
  portalSpriteRect,
  portalTriggerRect,
} from '../js/portals/PortalSystem.js';
import {
  advancePortalEntryMotion,
  createPortalEntryMotion,
  portalEntryContact,
  portalEntryGeometry,
  samplePortalEntryMotion,
} from '../js/portals/PortalEntryMotion.js';
import { drawEmber } from '../js/render/CharacterRenderer.js';
import {
  drawPortalEntryVeil,
  drawPortalFallback,
  drawPortalSprite,
} from '../js/render/PortalRenderer.js';
import { EmberAnimator } from '../js/render/EmberAnimator.js';
import { forest02 } from '../js/levels/forest02.js';
import { forest03 } from '../js/levels/forest03.js';
import { forest04 } from '../js/levels/forest04.js';
import { forest05 } from '../js/levels/forest05.js';
import { LevelManager } from '../js/worlds/LevelManager.js';
import { WorldManager } from '../js/worlds/WorldManager.js';
import { EnemyRegistry } from '../js/enemies/EnemyRegistry.js';
import { registerForestEnemies } from '../js/enemies/forestEnemies.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const portalManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/portals/portal.json'), 'utf8'));
const auraManifest = JSON.parse(readFileSync(join(root, 'assets/shared/vfx/checkpoint/checkpoint.json'), 'utf8'));
const emberManifest = JSON.parse(readFileSync(join(root, 'assets/shared/sprites/ember/sprites.json'), 'utf8'));

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function spawnCtx(overrides = {}) {
  return {
    w: CONFIG.ember.width,
    h: CONFIG.ember.height,
    platforms: forest01.platforms,
    world: forest01.world,
    hazards: [],
    enemies: [],
    ...overrides,
  };
}

function groundEmber(x, groundY = 560, extras = {}) {
  return {
    x,
    y: groundY - CONFIG.ember.height,
    w: CONFIG.ember.width,
    h: CONFIG.ember.height,
    grounded: true,
    facing: 1,
    energy: 50,
    ...extras,
    hitbox() {
      return { x: this.x, y: this.y, w: this.w, h: this.h };
    },
  };
}

function mockCanvas() {
  const stack = [];
  const calls = [];
  const ctx = {
    globalAlpha: 1,
    imageSmoothingEnabled: false,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    shadowColor: '',
    shadowBlur: 0,
    save() {
      stack.push(this.globalAlpha);
      calls.push(['save']);
    },
    restore() {
      this.globalAlpha = stack.pop() ?? 1;
      calls.push(['restore']);
    },
    translate() { calls.push(['translate']); },
    scale(x, y) { calls.push(['scale', x, y]); },
    drawImage() { calls.push(['drawImage', this.globalAlpha]); },
    fillRect() { calls.push(['fillRect', this.globalAlpha]); },
    beginPath() {},
    closePath() {},
    rect() {},
    arc() {},
    ellipse() { calls.push(['ellipse']); },
    fill() { calls.push(['fill', this.globalAlpha]); },
    stroke() { calls.push(['stroke']); },
    clip() { calls.push(['clip']); },
    moveTo() {},
    lineTo() {},
    setTransform() {},
    clearRect() {},
    createRadialGradient() {
      return { addColorStop() {} };
    },
  };
  return { ctx, calls, depth: () => stack.length };
}

export function runCheckpointPortalTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('asset portale forest e aura shared, 40 frame', () => {
    assert(existsSync(join(root, 'assets/worlds/forest/portals/forest-portal.png')), 'png portale');
    assert(existsSync(join(root, 'assets/worlds/forest/portals/portal.json')), 'manifest portale');
    assert(existsSync(join(root, 'assets/shared/vfx/checkpoint/checkpoint-aura.png')), 'png aura');
    assert(existsSync(join(root, 'assets/shared/vfx/checkpoint/checkpoint.json')), 'manifest aura');
    assert(!existsSync(join(root, 'assets/worlds/forest/portals/checkpoint-aura.png')), 'aura non resta nella foresta');
    assert(!existsSync(join(root, 'assets/worlds/forest/portals/checkpoint.json')), 'manifest aura non resta nella foresta');
    assert(!existsSync(join(root, 'assets/worlds/forest/portals/preview-assets')), 'preview-assets non importata');
    assert(!existsSync(join(root, 'assets/shared/vfx/checkpoint/preview-assets')), 'preview-assets shared assente');
    assert(portalManifest.frames.length === 24, '24 frame portale');
    assert(auraManifest.frames.length === 16, '16 frame aura');
    assert(portalManifest.worldId === 'forest', 'portale forest');
    assert(auraManifest.scope === 'shared', 'aura shared');
    const portalUsed = new Set(Object.values(portalManifest.animations).flatMap((clip) => clip.frames));
    const auraUsed = new Set(Object.values(auraManifest.animations).flatMap((clip) => clip.frames));
    assert(portalUsed.size === 24, 'portale usa tutti i frame');
    assert(auraUsed.size === 16, 'aura usa tutti i frame');
    for (const frame of [...portalManifest.frames, ...auraManifest.frames]) {
      const [x, y, w, h] = frame.rect;
      assert(w > 0 && h > 0 && frame.pivot, `pivot/rect ${frame.index}`);
      assert(x >= 0 && y >= 0, `rect ${frame.index}`);
    }
    assert(forestWorld.portals.manifest.endsWith('portal.json'), 'world pack portale');
  });

  check('sample percorre locked unlocking open entering', () => {
    for (const state of ['locked', 'unlocking', 'open', 'entering']) {
      const seen = new Set();
      const clip = portalManifest.animations[state];
      const steps = Math.ceil(clip.duration * 60) + 2;
      for (let i = 0; i <= steps; i += 1) {
        seen.add(sample(portalManifest, state, (i / 60)).index);
      }
      assert(clip.frames.every((frame) => seen.has(frame)), `portale ${state}`);
    }
    for (const state of ['activation', 'active', 'respawn']) {
      const seen = new Set();
      const clip = auraManifest.animations[state];
      const steps = Math.ceil(clip.duration * 60) + 2;
      for (let i = 0; i <= steps; i += 1) {
        seen.add(sample(auraManifest, state, (i / 60)).index);
      }
      assert(clip.frames.every((frame) => seen.has(frame)), `aura ${state}`);
    }
  });

  check('accensione unica, checkpoint solo se sicuro, portale a totale reale', () => {
    const p = createProgression(forest01);
    assert(p.requiredCount === 3, 'totale autorevole');
    assert(remainingFlames(p) === 3, '0/3');
    assert(lightFlame(p, 'flame01', forest01.flames[0].checkpoint), 'prima');
    assert(!lightFlame(p, 'flame01', { x: 1, y: 1 }), 'non ripetuta');
    assert(p.checkpointFlameId === 'flame01', 'aura sul checkpoint registrato');
    assert(p.litCount === 1, '1/3');
    assert(lightFlame(p, 'flame02', null), 'f2 senza spawn sicuro');
    assert(p.checkpoint.x === forest01.flames[0].checkpoint.x, 'conserva ultimo checkpoint valido');
    assert(p.checkpointFlameId === 'flame01', 'aura resta sul precedente');
    assert(!p.portalOpen, '2/3 chiuso');
    lightFlame(p, 'flame03', forest01.flames[2].checkpoint);
    assert(p.portalOpen, '3/3 sbloccato');
    assert(allFlamesLit(p), 'tutte accese');
    assert(remainingFlames(p) === 0, 'nessuna mancante');
  });

  check('spawn sicuro evita hazard e nemici, fallback allo start', () => {
    const safe = findSafeSpawn(forest01.flames[0].checkpoint, spawnCtx());
    assert(safe && isSafeRespawn(safe.x, safe.y, spawnCtx()), 'f1 sicuro');
    const blocked = findSafeSpawn(forest01.flames[0].checkpoint, spawnCtx({
      hazards: [{ x: safe.x - 4, y: safe.y - 4, w: 40, h: 44 }],
    }));
    assert(!blocked || blocked.x !== safe.x || blocked.y !== safe.y, 'hazard sposta o rifiuta');
    const enemySafe = findSafeSpawn(forest01.spawn, spawnCtx({
      enemies: [{ x: forest01.spawn.x, y: forest01.spawn.y, w: 28, h: 36 }],
    }));
    assert(!enemySafe || enemySafe.x !== forest01.spawn.x, 'nemico sullo spawn');
    const resolved = resolveCheckpointSpawn(
      { x: -80, y: -80 },
      forest01.flames[1].checkpoint,
      forest01.spawn,
      spawnCtx(),
    );
    assert(resolved.x === forest01.flames[1].checkpoint.x, 'fallback checkpoint precedente');
    const start = resolveCheckpointSpawn({ x: -80, y: 0 }, { x: -90, y: 0 }, forest01.spawn, spawnCtx());
    assert(start.x === forest01.spawn.x, 'fallback inizio');
  });

  check('portale locked unlocking open entering una sola volta', () => {
    const portal = PortalSystem.fromScheme(forest01, forestWorld, portalManifest);
    assert(portal.state === 'locked', 'locked');
    assert(!portal.tryEnter(true), 'niente ingresso locked');
    portal.update(0.2, { allLit: false, overlap: true });
    assert(portal.state === 'locked', 'resta locked');
    portal.update(0.016, { allLit: true, overlap: true });
    assert(portal.state === 'unlocking', 'unlocking');
    portal.update(0.2, { allLit: true, overlap: true });
    assert(portal.state === 'unlocking', 'overlap durante unlocking ignorato');
    portal.update(1, { allLit: true, overlap: false });
    assert(portal.state === 'open', 'open');
    portal.restoreUnlocked();
    assert(portal.state === 'open', 'respawn conserva open');
    assert(portal.tryEnter(true), 'ingresso');
    assert(!portal.tryEnter(true), 'niente doppio ingresso');
    const early = portal.update(0.68, { allLit: true, overlap: true });
    assert(!early.finishedEntering, 'clip entering 0.68 non chiude la cinematica');
    const done = portal.update(0.4, { allLit: true, overlap: true });
    assert(done.finishedEntering, 'entering logico approach+absorb finito');
    portal.markCompleted();
    assert(!portal.tryEnter(true), 'niente completamento multiplo');
  });

  check('ingresso centrato sul passaggio reale, supporto e sicurezza', () => {
    const trigger = portalTriggerRect(forest01.portal, portalManifest);
    const geometry = portalEntryGeometry(forest01.portal, portalManifest, CONFIG.ember.height);
    const sprite = portalSpriteRect(forest01.portal, portalManifest);
    const ember = groundEmber(forest01.portal.x - CONFIG.ember.width / 2);
    assert(emberOverlapsPortal(ember, forest01.portal, portalManifest), 'overlap da terra al centro');
    assert(Math.abs(trigger.x + trigger.w / 2 - forest01.portal.x) < 0.01, 'trigger centrato sul portale');
    assert(Math.abs(trigger.y + trigger.h - forest01.portal.y) < 0.01, 'trigger a terra');
    assert(trigger.x < sprite.x + sprite.w && trigger.x + trigger.w > sprite.x, 'trigger nel passaggio visivo');
    const support = forest01.platforms.find((p) => p.id === 'g07');
    assert(trigger.x >= support.x && trigger.x + trigger.w <= support.x + support.w, 'trigger sul supporto');
    const wall = forest01.platforms.find((p) => p.type === 'wall' && p.x > 4000);
    assert(trigger.x + trigger.w <= wall.x + 1, 'trigger prima del muro');
    const stand = {
      x: forest01.portal.x - 14,
      y: 560 - CONFIG.ember.height,
    };
    assert(isSafeRespawn(stand.x, stand.y, spawnCtx()), 'suolo all\'apertura');
    assert(geometry.thresholdFeetY < forest01.portal.y, 'soglia sopra il suolo');
    assert(Math.abs(portalLogicalEnteringDuration(portalManifest) - 0.98) < 1e-9, 'durata logica 0.30+0.68');
    assert(portalManifest.animations.entering.duration === 0.68, 'clip atlas invariata');
  });

  check('contratto ingresso: locked unlocking luci contatto lati energia hitbox', () => {
    const schemes = [forest01, forest02, forest03, forest04, forest05];
    for (const scheme of schemes) {
      const portal = PortalSystem.fromScheme(scheme, forestWorld, portalManifest);
      const geometry = portalEntryGeometry(scheme.portal, portalManifest, CONFIG.ember.height);
      const groundY = scheme.portal.y;
      const center = groundEmber(scheme.portal.x - CONFIG.ember.width / 2, groundY);
      const left = groundEmber(scheme.portal.x - geometry.trigger.w * 0.4 - CONFIG.ember.width / 2, groundY, { facing: 1 });
      const right = groundEmber(scheme.portal.x + geometry.trigger.w * 0.4 - CONFIG.ember.width / 2, groundY, { facing: -1 });
      const oldCircleX = scheme.portal.x - portalManifest.frames[0].pivot.x * scheme.portal.scale - 8 - 28;
      const remote = groundEmber(oldCircleX - CONFIG.ember.width / 2, groundY);
      const edge = groundEmber(geometry.trigger.x - 1 - CONFIG.ember.width / 2, groundY);
      const air = groundEmber(scheme.portal.x - CONFIG.ember.width / 2, groundY, { grounded: false });
      air.y -= 35;
      const flying = { ...air, grounded: false };
      const zero = groundEmber(scheme.portal.x - CONFIG.ember.width / 2, groundY, { energy: 0 });

      portal.update(0.016, { allLit: false, overlap: portalEntryContact(center, portal, portalManifest) });
      assert(portal.state === 'locked', `${scheme.schemeId} locked non entra`);
      portal.update(0.016, { allLit: true, overlap: true });
      assert(portal.state === 'unlocking', `${scheme.schemeId} unlocking`);
      portal.update(0.2, { allLit: true, overlap: true });
      assert(portal.state === 'unlocking' && !portal.entered, `${scheme.schemeId} unlocking ignora contatto`);
      portal.update(1, { allLit: false, overlap: true });
      assert(portal.state === 'open', `${scheme.schemeId} open`);
      portal.update(0.016, { allLit: false, overlap: true });
      assert(!portal.entered, `${scheme.schemeId} progresso mancante non entra`);

      assert(!portalEntryContact(remote, scheme.portal, portalManifest), `${scheme.schemeId} vecchio cerchio`);
      assert(!portalEntryContact(edge, scheme.portal, portalManifest), `${scheme.schemeId} bordo`);
      assert(!portalEntryContact(flying, scheme.portal, portalManifest), `${scheme.schemeId} volo`);
      assert(portalEntryContact(center, scheme.portal, portalManifest), `${scheme.schemeId} centro`);
      assert(portalEntryContact(left, scheme.portal, portalManifest), `${scheme.schemeId} sinistra`);
      assert(portalEntryContact(right, scheme.portal, portalManifest), `${scheme.schemeId} destra`);
      assert(portalEntryContact(zero, scheme.portal, portalManifest), `${scheme.schemeId} energia 0`);
      assert(center.w === CONFIG.ember.width && center.h === CONFIG.ember.height, 'hitbox invariata');

      const fresh = PortalSystem.fromScheme(scheme, forestWorld, portalManifest);
      fresh.restoreUnlocked();
      fresh.update(0.016, { allLit: true, overlap: portalEntryContact(center, fresh, portalManifest) });
      assert(fresh.entered && fresh.state === 'entering', `${scheme.schemeId} open+allLit+centro`);
    }
  });

  check('motion one-shot, 30/60/144Hz, arrivo interno, complete rifiuta senza arrivo', () => {
    const body = groundEmber(forest01.portal.x - 18, forest01.portal.y, { facing: 1 });
    for (const hz of [30, 60, 144]) {
      const motion = createPortalEntryMotion(body, forest01.portal, portalManifest);
      assert(motion, `motion ${hz}`);
      let absorbed = 0;
      let arrived = 0;
      let pose = samplePortalEntryMotion(motion);
      assert(pose.phase === 'approach' && pose.alpha === 1 && pose.scale === 1, 'posa iniziale');
      assert(!pose.arrived, 'niente arrivo anticipato');
      for (let i = 0; i < Math.ceil((motion.duration + 0.2) * hz); i += 1) {
        pose = advancePortalEntryMotion(motion, 1 / hz);
        absorbed += Number(pose.justAbsorbed);
        arrived += Number(pose.justArrived);
      }
      assert(absorbed === 1 && arrived === 1, `one-shot ${hz}`);
      assert(pose.arrived && pose.alpha === 0, `alpha finale ${hz}`);
      assert(Math.abs(pose.feetX - forest01.portal.x) < 1e-6, `centro ${hz}`);
      const ember = {
        ...body,
        x: pose.feetX - body.w / 2,
        y: pose.feetY - body.h,
      };
      assert(portalEntryCompleted({
        portal: { entered: true },
        motion,
        pose,
        ember,
        progress: { litCount: 3, requiredCount: 3, portalOpen: true },
      }), `complete dopo arrivo ${hz}`);
    }
    const idle = samplePortalEntryMotion(createPortalEntryMotion(body, forest01.portal, portalManifest), 0.1);
    assert(!portalEntryCompleted({
      portal: { entered: true },
      motion: createPortalEntryMotion(body, forest01.portal, portalManifest),
      pose: idle,
      ember: body,
      progress: { litCount: 3, requiredCount: 3, portalOpen: true },
    }), 'complete rifiuta senza arrivo');
    assert(!portalEntryCompleted({
      portal: { entered: false },
      motion: null,
      pose: null,
      progress: { litCount: 3, requiredCount: 3, portalOpen: true },
    }), 'complete rifiuta senza ingresso');
    const resetMotion = createPortalEntryMotion(body, forest01.portal, portalManifest);
    const mid = advancePortalEntryMotion(resetMotion, 0.2);
    assert(mid.phase === 'approach' && !mid.arrived, 'reset a metà non è arrivo');
  });

  check('renderer: niente bersaglio, clip, alpha/scale, fallback, contesto', () => {
    const portal = PortalSystem.fromScheme(forest01, forestWorld, portalManifest);
    portal.restoreUnlocked();
    portal.time = 0.2;
    const camera = { x: forest01.portal.x - 200, y: forest01.portal.y - 300 };
    const assets = {
      portalReady: true,
      portalManifest,
      get: () => ({ width: 1024, height: 1536 }),
    };
    const openMock = mockCanvas();
    const drawn = drawPortalSprite(openMock.ctx, portal, camera, assets, false, null);
    assert(drawn && drawn.state === 'open', 'clip open');
    assert(!openMock.calls.some((call) => call[0] === 'stroke'), 'nessun cerchio obiettivo');
    assert(openMock.depth() === 0, 'contesto portale ripristinato');

    const body = groundEmber(forest01.portal.x - 20, forest01.portal.y);
    const motion = createPortalEntryMotion(body, forest01.portal, portalManifest);
    portal.entryOpenTime = 0.2;
    const approach = samplePortalEntryMotion(motion, 0.1);
    const approachMock = mockCanvas();
    const approachSample = drawPortalSprite(approachMock.ctx, portal, camera, assets, false, approach);
    assert(approach.portalClip === 'open' && approachSample.state === 'open', 'approach tiene open');

    const absorb = samplePortalEntryMotion(motion, 0.3 + 0.2);
    const absorbMock = mockCanvas();
    const absorbSample = drawPortalSprite(absorbMock.ctx, portal, camera, assets, false, absorb);
    assert(absorb.portalClip === 'entering', 'absorb usa entering');
    assert(absorbSample.index >= 16 && absorbSample.index <= 23, 'frame entering 16-23');

    const arrived = samplePortalEntryMotion(motion, motion.duration);
    const fadeMock = mockCanvas();
    const fadeSample = drawPortalSprite(fadeMock.ctx, portal, camera, assets, false, arrived);
    assert(fadeSample.index === 23, 'ultimo frame in fade');

    const veilMock = mockCanvas();
    drawPortalEntryVeil(veilMock.ctx, portal, camera, portalManifest, absorb, false);
    assert(veilMock.calls.some((call) => call[0] === 'clip'), 'velo ritagliato');
    assert(veilMock.depth() === 0 && veilMock.ctx.globalAlpha === 1, 'velo ripristina contesto');

    const fallback = mockCanvas();
    drawPortalFallback(fallback.ctx, forest01.portal, camera, portalManifest, true, 0.2);
    assert(fallback.calls.some((call) => call[0] === 'ellipse'), 'fallback centrato');
    assert(fallback.depth() === 0, 'fallback ripristina');

    const animator = new EmberAnimator();
    const ember = {
      ...body,
      animator,
      charging: false,
      extinguishing: false,
      invuln: 0,
      collectPulse: 0,
      vx: 40,
      state: 'run',
      chargeRatio: () => 0,
    };
    animator.update(0.016, ember, 50, emberManifest);
    const emberAssets = {
      emberReady: true,
      manifest: emberManifest,
      emberSheet: () => ({ width: 64, height: 64 }),
    };
    const runMock = mockCanvas();
    drawEmber(runMock.ctx, ember, 50, camera, 0.2, emberAssets, approach);
    assert(runMock.calls.some((call) => call[0] === 'scale' && call[1] === approach.facing * approach.scale), 'scale posa');
    assert(runMock.calls.some((call) => call[0] === 'drawImage'), 'sprite originale');
    assert(runMock.depth() === 0 && runMock.ctx.globalAlpha === 1, 'ember ripristina');

    const gone = mockCanvas();
    drawEmber(gone.ctx, ember, 50, camera, 0.2, emberAssets, arrived);
    assert(!gone.calls.some((call) => call[0] === 'drawImage'), 'alpha 0 non disegna');

    const dim = mockCanvas();
    const fadingPose = { ...absorb, alpha: 0.4, scale: 0.5 };
    drawEmber(dim.ctx, ember, 0, camera, 0.2, emberAssets, fadingPose);
    const drawnAlpha = dim.calls.find((call) => call[0] === 'drawImage')?.[1];
    assert(drawnAlpha <= 0.4 * 0.78 + 1e-6, 'alpha posa moltiplica energia 0');
    assert(ember.w === CONFIG.ember.width && ember.h === CONFIG.ember.height, 'hitbox non scalata');
  });

  check('aura activation poi active, respawn distinto', () => {
    const aura = new CheckpointAura();
    aura.register('flame01', auraManifest);
    assert(aura.mode === 'activation' && aura.flameId === 'flame01', 'activation');
    aura.update(0.7, auraManifest);
    assert(aura.mode === 'active', 'active');
    aura.register('flame02', auraManifest);
    assert(aura.previous?.flameId === 'flame01', 'attenua aura precedente');
    aura.playRespawn(100, 524);
    aura.update(0.2, auraManifest);
    assert(aura.respawn, 'respawn in corso');
    aura.update(0.4, auraManifest);
    assert(!aura.respawn, 'respawn terminato');
  });

  check('nessuno schema successivo e energia iniziale 50', () => {
    const worlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    worlds.register(forestWorld);
    const registry = new EnemyRegistry();
    registerForestEnemies(registry);
    const levels = new LevelManager(worlds, registry);
    levels.register(forest01);
    assert(levels.next(forest01) === null, 'next assente');
    assert(levels.startingEnergy(forest01) === 50, 'energia respawn/start');
    assert(forest01.portal.y === 560, 'pivot a terra');
  });

  return results;
}
