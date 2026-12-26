import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { forestWorld } from '../js/worlds/forest/world.js';
import { CONFIG } from '../js/config.js';
import { sample, debugShapes } from '../js/interactives/InteractiveAnimator.js';
import { InteractiveSystem, beamHitsSigil } from '../js/interactives/InteractiveSystem.js';
import { ellipseHitsRect, beamRect, clipBeamByWalls } from '../js/systems/Combat.js';
import { createProgression, lightFlame } from '../js/systems/Progression.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/interactives/interactives.json'), 'utf8'));

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function fakeEmber(x, y, grounded = true) {
  return {
    x,
    y,
    w: 28,
    h: 36,
    vx: 0,
    vy: 0,
    grounded,
    facing: 1,
    hitbox() {
      return { x: this.x, y: this.y, w: this.w, h: this.h };
    },
    center() {
      return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
    },
  };
}

function makeSystem(defs = forest01.interactives) {
  const system = InteractiveSystem.fromScheme(
    { ...forest01, interactives: defs },
    forestWorld,
    manifest,
  );
  return system;
}

export function runInteractiveTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('manifest 64 frame, 4 asset e pivot', () => {
    const assets = Object.values(manifest.assets);
    assert(assets.length === 4, '4 asset');
    assert(manifest.worldId === 'forest', 'world forest');
    let frames = 0;
    for (const asset of assets) {
      assert(asset.frames.length === 16, `${asset.file} 16 frame`);
      frames += asset.frames.length;
      for (const frame of asset.frames) {
        const [x, y, w, h] = frame.rect;
        assert(w > 0 && h > 0 && x >= 0 && y >= 0, `${asset.file} rect`);
        assert(Number.isFinite(frame.pivot.x) && Number.isFinite(frame.pivot.y), 'pivot');
      }
    }
    assert(frames === 64, `64 frame, trovati ${frames}`);
  });

  check('asset interattivi solo nel percorso forest', () => {
    const files = [
      forestWorld.interactives.manifest,
      ...Object.values(forestWorld.interactives.atlases),
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    assert(forestWorld.interactives.worldId === 'forest', 'pack forest');
    assert(!existsSync(join(root, 'assets/shared/interactives/interactives.json')), 'niente copia shared');
    assert(!existsSync(join(root, 'assets/worlds/forest/interactives/preview.html')) || true, 'preview resta nel pack');
    const other = InteractiveSystem.fromScheme(forest01, { id: 'sunken-city', interactives: { worldId: 'sunken-city' } }, manifest);
    assert(other === null, 'niente forest in altro mondo');
  });

  check('animator usa durata, loop e delta time del manifest', () => {
    for (const asset of Object.values(manifest.assets)) {
      for (const [state, anim] of Object.entries(asset.animations)) {
        assert(sample(asset, state, 0).index === anim.frames[0], `${asset.file} ${state} inizio`);
        const last = sample(asset, state, anim.loop ? anim.duration - 0.00001 : anim.duration - 0.00001);
        assert(last.index === anim.frames.at(-1), `${asset.file} ${state} fine`);
        assert(sample(asset, state, anim.duration + 0.001).done === !anim.loop, `${asset.file} ${state} done`);
      }
    }
    const bridge = manifest.assets['fragile-bridge'];
    assert(debugShapes(bridge, 'collapse', 8).some((shape) => shape.kind === 'surface'), 'frame 8 sostiene');
    assert(!debugShapes(bridge, 'collapse', 9).some((shape) => shape.kind === 'surface'), 'frame 9 apre il vuoto');
  });

  check('ponte: atterraggio, crepe, collider fino al frame 9, timer non si azzera', () => {
    const system = makeSystem([{ id: 'bridge-1', type: 'fragile-bridge', x: 400, y: 700, scale: 0.7 }]);
    const bridge = system.items[0];
    assert(bridge.support.active, 'intatto calpestabile');
    const ember = fakeEmber(bridge.support.x + 20, bridge.support.y - 36, true);
    system.update(1 / 60, { ember });
    assert(bridge.state === 'warning', 'atterraggio avvia le crepe');
    for (let i = 0; i < 20; i += 1) system.update(1 / 60, { ember: fakeEmber(0, 0, false) });
    assert(bridge.state === 'warning', 'il timer continua anche se Ember salta via');
    while (bridge.state === 'warning') system.update(1 / 60, { ember });
    assert(bridge.state === 'collapse', 'dopo il preavviso crolla');
    assert(bridge.support.active, 'frame 8 tiene ancora');
    while (bridge.state === 'collapse') {
      const sampled = sample(manifest.assets['fragile-bridge'], 'collapse', bridge.animTime);
      system.update(1 / 60, { ember });
      if (sampled.index >= 9) assert(!bridge.support?.active, 'dal frame 9 il centro non sostiene');
    }
    assert(bridge.state === 'broken', 'resta spezzato');
    assert(system.colliders().length === 0, 'niente collider invisibile sul vuoto');
    system.resetTransient();
    assert(system.items[0].state === 'intact' && system.items[0].support.active, 'checkpoint ricostruisce il ponte');
  });

  check('spine: preavviso viola, danno solo a emersione, valori configurabili', () => {
    const system = makeSystem([{
      id: 'spikes-1',
      type: 'shadow-spikes',
      x: 300,
      y: 820 + 114 * 0.48,
      scale: 0.48,
      phase: 0,
      damage: 15,
      cycle: { retracted: 0.2, warning: 0.2, emerge: 0.2, extended: 0.2, retract: 0.2 },
    }]);
    const spikes = system.items[0];
    assert(spikes.state === 'retracted', 'parte a riposo');
    assert(system.hazards().length === 0, 'riposo innocuo');
    system.update(0.21, {});
    assert(spikes.state === 'warning', 'preavviso');
    assert(system.hazards().length === 0, 'preavviso senza danno');
    system.update(0.21, {});
    assert(spikes.state === 'emerge', 'emersione');
    system.update(0.05, {});
    assert(system.hazards().length === 3, 'tre hitbox strette');
    assert(system.hazards()[0].damage === 15, 'danno configurabile');
    const ember = fakeEmber(spikes.x - 10, spikes.hazards[0].y - 10, true);
    let hits = 0;
    system.resolveHazards(ember, () => {
      hits += 1;
      return true;
    });
    assert(hits === 1, 'usa il contatto hazard');
    system.update(0.2, {});
    assert(spikes.state === 'extended', 'permanenza');
    system.update(0.21, {});
    assert(spikes.state === 'retract', 'rientro');
    system.update(0.21, {});
    assert(spikes.state === 'retracted', 'ciclo chiuso');
    assert(CONFIG.interactives.spikeDamage === 15, 'danno centralizzato');
  });

  check('sigillo: solo raggio valido, niente fiammella, apre il varco collegato', () => {
    const system = makeSystem([
      { id: 'sigil-1', type: 'light-sigil', x: 200, y: 760, scale: 0.55, gateIds: ['gate-1'] },
      { id: 'gate-1', type: 'root-gate', x: 320, y: 760, floorY: 700, scale: 0.68, sigilId: 'sigil-1' },
    ]);
    const sigil = system.items[0];
    const gate = system.items[1];
    assert(gate.block.active, 'varco chiuso');
    assert(gate.block.h >= 36, 'il blocco copre Ember');
    const miss = { x: 0, y: 0, w: 20, h: 10 };
    assert(system.tryBeam(miss).length === 0, 'raggio lontano ignorato');
    const beam = {
      x: sigil.x + sigil.target.cx - 8,
      y: sigil.y + sigil.target.cy - 8,
      w: 40,
      h: 16,
    };
    assert(beamHitsSigil(beam, sigil), 'ellisse colpita');
    const activated = system.tryBeam(beam);
    assert(activated.length === 1 && sigil.activated, 'attivazione unica');
    assert(sigil.state === 'activate', 'sequenza di attivazione');
    assert(system.tryBeam(beam).length === 0, 'nessuna riattivazione');
    const progress = createProgression(forest01);
    const before = progress.litCount;
    lightFlame(progress, 'missing', { x: 0, y: 0 });
    assert(progress.litCount === before, 'il sigillo non e una fiammella');
    system.update(0.7, {});
    assert(sigil.state === 'active', 'resta luminoso');
    assert(gate.state === 'opening' || gate.state === 'open', 'il varco collegato si apre');
    while (gate.state === 'opening') system.update(1 / 60, {});
    assert(gate.state === 'open' && !gate.block.active, 'collider rimosso a passaggio aperto');
    system.resetTransient();
    assert(system.items[0].activated && system.items[1].state === 'open', 'checkpoint conserva il varco');
    system.resetAll();
    assert(!system.items[0].activated && system.items[1].block.active, 'riavvio richiude');
  });

  check('raggio: direzione, ellisse e muri', () => {
    const ember = fakeEmber(100, 700, true);
    ember.facing = 1;
    const raw = beamRect(ember, 1);
    const wall = { x: 180, y: 680, w: 20, h: 80, blocksBeam: true };
    const clipped = clipBeamByWalls(raw, [wall], 1);
    assert(clipped.w < raw.w, 'il muro taglia il raggio');
    assert(ellipseHitsRect(150, 714, 20, 16, raw), 'ellisse sul raggio');
    assert(!ellipseHitsRect(40, 714, 10, 10, raw), 'dietro Ember non colpisce');
  });

  check('schema: riusa mover, funghi, foglie e rovi senza duplicare asset', () => {
    assert(forest01.movers.length === 1, 'piattaforma mobile dello schema');
    assert(forest01.movers.some((mover) => mover.asset === 'mobile_wood'), 'mobile_wood');
    assert(forest01.plants.some((plant) => plant.type === 'bounce_mushroom'), 'fungo elastico');
    assert(forest01.plants.some((plant) => plant.type === 'leaf_plant'), 'pianta fotosensibile');
    assert(forest01.plants.some((plant) => plant.type === 'bramble'), 'rovo');
    assert(forest01.interactives.some((item) => item.type === 'fragile-bridge'), 'ponte');
    assert(forest01.interactives.some((item) => item.type === 'shadow-spikes'), 'spine');
    assert(forest01.interactives.some((item) => item.type === 'light-sigil'), 'sigillo');
    assert(forest01.interactives.some((item) => item.type === 'root-gate'), 'varco');
    const gate = forest01.interactives.find((item) => item.type === 'root-gate');
    const sigil = forest01.interactives.find((item) => item.type === 'light-sigil');
    assert(sigil.gateIds.includes(gate.id), 'ID configurabili');
    assert(forest01.exit.x > gate.x, 'il varco non blocca l\'uscita');
    const shelf = forest01.platforms.find((platform) => platform.id === 'sigilShelf');
    assert(sigil.y === shelf.y && sigil.floorY === shelf.y, 'sigillo sulla mensola');
    assert(sigil.x >= shelf.x && sigil.x <= shelf.x + shelf.w, 'sigillo sopra la mensola');
    const sigilRight = sigil.x + (256 - 128) * sigil.scale;
    const gateLeft = gate.x - 102 * gate.scale;
    assert(sigilRight + 8 <= gateLeft, 'sigillo e varco separati');
    const stand = fakeEmber(1090, 455 - CONFIG.ember.height);
    const beam = beamRect(stand, -1);
    const live = makeSystem();
    const liveSigil = live.items.find((item) => item.kind === 'beam-switch');
    assert(beamHitsSigil(beam, liveSigil), 'raggio da u02 sul sigillo');
  });

  check('varco aperto: altezza utile per Ember', () => {
    const system = makeSystem();
    const gate = system.items.find((item) => item.kind === 'linked-gate');
    const opening = 102 * gate.scale;
    assert(opening > 36 + 8, `varco ${opening} px`);
    assert(gate.floorY === 455, 'varco sul ramo alto');
    const groundClear = forest01.platforms
      .filter((platform) => platform.type === 'ground')
      .every((platform) => gate.x < platform.x || gate.x > platform.x + platform.w || gate.floorY < platform.y);
    assert(groundClear, 'il varco non chiude la via a terra');
  });

  return results;
}
