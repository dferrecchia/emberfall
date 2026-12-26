import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EmberVFX } from '../assets/shared/vfx/ember-vfx.js';
import { beamVisual, viewportMegaRadius } from '../js/render/MagicVfx.js';
import { SHARED_ASSETS } from '../js/core/AssetPaths.js';
import { CONFIG } from '../js/config.js';
import { beamRect, clipBeamByWalls } from '../js/systems/Combat.js';
import { interpolateWave, maxChargeTimeForEnergy } from '../js/systems/LightEnergy.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function mockCanvas() {
  let draws = 0;
  const ctx = {
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    drawImage() {
      draws += 1;
    },
    fillRect() {},
    beginPath() {},
    arc() {},
    stroke() {},
    createRadialGradient() {
      return { addColorStop() {} };
    },
    createLinearGradient() {
      return { addColorStop() {} };
    },
  };
  return { ctx, draws: () => draws };
}

export async function runVfxTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  global.Image = class {
    constructor() {
      this.complete = true;
      this.naturalWidth = 1254;
    }
    set src(_value) {
      this.onload?.();
    }
  };

  check('asset VFX condivisi e manifest con rettangoli assoluti', () => {
    const files = [
      `${SHARED_ASSETS.vfx}/vfx.json`,
      `${SHARED_ASSETS.vfx}/magic-atlas.png`,
      `${SHARED_ASSETS.vfx}/particle-atlas.png`,
      `${SHARED_ASSETS.vfx}/ember-vfx.js`,
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const manifest = JSON.parse(readFileSync(join(root, `${SHARED_ASSETS.vfx}/vfx.json`), 'utf8'));
    assert(manifest.shared === true, 'shared');
    assert(manifest.sprites.ring.rect.join(',') === '45,63,331,321', 'ring rect');
    assert(manifest.sprites.doubleRing.rect[0] === 424, 'doubleRing non a griglia cieca');
    assert(manifest.palette.length === 4, 'palette 4 forme');
    assert(CONFIG.energy.names[1] === 'Scintilla' && CONFIG.energy.names[4] === 'Nova', 'forme Ember');
  });

  check('raggio visivo e mega onda seguono le aree di danno', () => {
    const ember = { x: 100, y: 200, w: 28, h: 36, facing: 1 };
    const right = beamRect(ember, 1);
    const visualRight = beamVisual(right, 1);
    assert(visualRight.x === ember.x + ember.w, 'origine destra');
    assert(visualRight.xEnd === right.x + right.w, 'estensione destra');
    assert(visualRight.height === CONFIG.beam.width, 'spessore destro');
    const left = beamRect({ ...ember, facing: -1 }, -1);
    const visualLeft = beamVisual(left, -1);
    assert(visualLeft.x === ember.x, 'origine sinistra');
    assert(visualLeft.xEnd === left.x, 'estensione sinistra');
    const wall = { x: 220, y: 180, w: 40, h: 80, blocksBeam: true };
    const clipped = clipBeamByWalls(right, [wall], 1);
    const visualClip = beamVisual(clipped, 1);
    assert(visualClip.xEnd === clipped.x + clipped.w, 'fascio tagliato dal muro');
    assert(visualClip.xEnd < right.x + right.w, 'piu corto del raggio pieno');

    const view = { x: 0, y: 0, w: 960, h: 540 };
    const mega = viewportMegaRadius(120, 300, view);
    assert(mega >= Math.hypot(960 - 120, 300), 'copre angolo lontano');
    const mini = interpolateWave(0);
    const mid = interpolateWave(1);
    const full = interpolateWave(2);
    assert(mini.radius === 75 && mid.radius === 185 && full.mega, 'raggi onda invariati');
    assert(maxChargeTimeForEnergy(10) < 2, 'carica limitata dall energia');
  });

  const vfx = new EmberVFX({ maxParticles: 80, maxEffects: 16 });
  await vfx.ready;
  const canvas = mockCanvas();

  check('il renderer resta solo grafico e rispetta i tetti', () => {
    assert(!('damage' in vfx) && !('energy' in vfx) && !('input' in vfx), 'niente gameplay');
    vfx.setCharge({ x: 40, y: 50, ratio: 0.6, level: 2 });
    for (let i = 0; i < 20; i += 1) vfx.update(1 / 60);
    assert(vfx.particles.length > 0, 'particelle di carica');
    assert(vfx.particles.some((p) => p.attract), 'attrazione verso il nucleo');
    vfx.setCharge(null);
    for (const type of Object.keys(EmberVFX.manifest.defaultDurations)) {
      assert(vfx.emit(type, { x: 10, y: 12, level: 4, radius: 120, xEnd: 200, height: 28 }), type);
    }
    assert(!vfx.emit('unsupported'), 'evento ignoto');
    assert(vfx.particles.length <= 80, 'tetto particelle');
    assert(vfx.events.length <= 16, 'tetto effetti');
    for (let i = 0; i < 90; i += 1) {
      vfx.update(1 / 60);
      vfx.drawWorld(canvas.ctx);
      vfx.drawScreen(canvas.ctx, 960, 540);
    }
    assert(vfx.particles.length === 0 && vfx.events.length === 0, 'pulizia a fine vita');
  });

  check('reduced motion riduce particelle e spegne il flash', () => {
    const quiet = new EmberVFX({ reducedMotion: true, maxParticles: 80 });
    quiet.emit('mega', { x: 0, y: 0, radius: 200, level: 3 });
    const loud = new EmberVFX({ reducedMotion: false, maxParticles: 80 });
    loud.emit('mega', { x: 0, y: 0, radius: 200, level: 3 });
    assert(quiet.particles.length < loud.particles.length, 'meno particelle');
    quiet.drawScreen(canvas.ctx, 960, 540);
    quiet.reset();
    assert(quiet.charge == null, 'reset carica');
  });

  return results;
}
