import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { CONFIG } from '../js/config.js';
import { isSafeStand } from '../js/core/Physics.js';
import { SanctuaryAnimator, clipDuration } from '../js/render/SanctuaryAnimator.js';
import { createProgression, lightFlame } from '../js/systems/Progression.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'assets/shared/sprites/sanctuaries/sprites.json'), 'utf8'));

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

export function runSanctuaryTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('manifest 30 frame e tre stati', () => {
    assert(manifest.frames.length === 30, '30 frame');
    assert(manifest.animations.dormant.frames.length === 6, 'dormant 6');
    assert(manifest.animations.ignition.frames.length === 12, 'ignition 12');
    assert(manifest.animations.active.frames.length === 12, 'active 12');
    const used = new Set([
      ...manifest.animations.dormant.frames,
      ...manifest.animations.ignition.frames,
      ...manifest.animations.active.frames,
    ]);
    assert(used.size === 30, 'usa tutti i frame');
    for (const frame of manifest.frames) {
      assert(frame.pivot && frame.lightAnchor, `pivot/lightAnchor ${frame.index}`);
    }
  });

  check('animator dormant ignition active', () => {
    const anim = new SanctuaryAnimator(0);
    const seen = new Set();
    for (let i = 0; i < 90; i += 1) {
      anim.update(1 / 60, manifest);
      seen.add(anim.frameIndex);
    }
    assert(anim.state === 'dormant', 'resta dormant');
    assert([...seen].every((f) => f >= 0 && f <= 5), 'solo dormant');

    assert(anim.beginIgnition(), 'ignition');
    assert(!anim.beginIgnition(), 'no doppia ignition');
    const ign = new Set();
    const steps = Math.ceil(clipDuration(manifest.animations.ignition) * 60) + 4;
    for (let i = 0; i < steps; i += 1) {
      anim.update(1 / 60, manifest);
      if (anim.state === 'ignition') ign.add(anim.frameIndex);
    }
    assert(anim.state === 'active', 'passa ad active');
    assert(manifest.animations.ignition.frames.every((f) => ign.has(f)), 'ignition percorsa');

    const act = new Set();
    for (let i = 0; i < 90; i += 1) {
      anim.update(1 / 60, manifest);
      act.add(anim.frameIndex);
    }
    assert(anim.state === 'active', 'loop active');
    assert([...act].every((f) => f >= 18 && f <= 29), 'solo active');
  });

  check('checkpoint sicuri e fuori dal basamento', () => {
    for (const flame of forest01.flames) {
      const cp = flame.checkpoint;
      assert(
        isSafeStand(cp.x, cp.y, CONFIG.ember.width, CONFIG.ember.height, forest01.platforms, forest01.world),
        `${flame.id} checkpoint sicuro`,
      );
      const emberRight = cp.x + CONFIG.ember.width;
      const sanctuaryLeft = flame.x - CONFIG.sanctuary.width / 2;
      const sanctuaryRight = flame.x + CONFIG.sanctuary.width / 2;
      const overlap = cp.x < sanctuaryRight && emberRight > sanctuaryLeft;
      assert(!overlap, `${flame.id} checkpoint fuori dal santuario`);
    }
  });

  check('progressione santuario unica', () => {
    const p = createProgression(forest01);
    assert(lightFlame(p, 'flame01', forest01.flames[0].checkpoint), 'prima');
    assert(!lightFlame(p, 'flame01', { x: 0, y: 0 }), 'non ripetuta');
    assert(p.litCount === 1, 'conta 1');
    assert(p.checkpoint.x === forest01.flames[0].checkpoint.x, 'checkpoint registrato');
  });

  return results;
}
