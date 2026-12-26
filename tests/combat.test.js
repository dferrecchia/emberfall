import { CONFIG } from '../js/config.js';
import {
  beamRect,
  clipBeamByWalls,
  circleHitsRect,
  enemiesInBeam,
  enemiesInRadius,
  enemiesInViewport,
} from '../js/systems/Combat.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function enemy(id, x, y, w = 26, h = 24) {
  return {
    id,
    x,
    y,
    w,
    h,
    alive: true,
    hitbox() {
      return { x: this.x, y: this.y, w: this.w, h: this.h };
    },
  };
}

export function runCombatTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('onda colpisce nel raggio', () => {
    const e = enemy('a', 100, 100);
    assert(circleHitsRect(110, 110, 75, e.hitbox()), 'dentro');
    assert(!circleHitsRect(300, 300, 75, e.hitbox()), 'fuori');
    const hits = enemiesInRadius([e], 110, 110, 75, new Set());
    assert(hits.length === 1, 'un colpito');
  });

  check('raggio solo davanti e allineato', () => {
    const ember = { x: 100, y: 100, w: 28, h: 36 };
    const front = enemy('f', 180, 108);
    const back = enemy('b', 40, 108);
    const high = enemy('h', 180, 20);
    const beam = beamRect(ember, 1);
    const hits = enemiesInBeam([front, back, high], beam, new Set());
    assert(hits.length === 1 && hits[0].id === 'f', 'solo davanti allineato');
  });

  check('raggio attraversa piu nemici', () => {
    const ember = { x: 100, y: 100, w: 28, h: 36 };
    const a = enemy('a', 180, 108);
    const b = enemy('b', 260, 108);
    const hits = enemiesInBeam([a, b], beamRect(ember, 1), new Set());
    assert(hits.length === 2, 'due allineati');
  });

  check('muro blocca il raggio', () => {
    const ember = { x: 100, y: 100, w: 28, h: 36 };
    const beam = beamRect(ember, 1);
    const wall = { x: 200, y: 80, w: 24, h: 80, blocksBeam: true };
    const clipped = clipBeamByWalls(beam, [wall], 1);
    assert(clipped.w < beam.w, 'accorciato');
    const behind = enemy('z', 240, 108);
    const hits = enemiesInBeam([behind], clipped, new Set());
    assert(hits.length === 0, 'oltre il muro');
  });

  check('mega onda usa la viewport mondo', () => {
    const view = { x: 0, y: 0, w: 960, h: 540 };
    const inside = enemy('in', 400, 200);
    const outside = enemy('out', 1400, 200);
    const hits = enemiesInViewport([inside, outside], view, new Set());
    assert(hits.length === 1 && hits[0].id === 'in', 'solo visibili');
  });

  check('gia eliminati non vengono ricolpiti', () => {
    const e = enemy('a', 100, 100);
    const hit = new Set(['a']);
    const hits = enemiesInRadius([e], 110, 110, 75, hit);
    assert(hits.length === 0, 'skip');
  });

  check('costo raggio in config', () => {
    assert(CONFIG.beam.cost === 40, '40');
    assert(CONFIG.beam.length === 720, '720');
  });

  return results;
}
