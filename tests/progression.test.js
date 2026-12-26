import { forest01 } from '../js/levels/forest01.js';
import {
  allFlamesLit,
  createProgression,
  lightFlame,
  resetProgression,
} from '../js/systems/Progression.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

export function runProgressionTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('tre fiammelle, portale chiuso', () => {
    const p = createProgression(forest01);
    assert(p.flames.length === 3, '3 fiammelle');
    assert(!p.portalOpen, 'portale chiuso');
    assert(!allFlamesLit(p), 'non completo');
  });

  check('accensione unica e checkpoint', () => {
    const p = createProgression(forest01);
    assert(lightFlame(p, 'flame01', { x: 10, y: 20 }), 'prima');
    assert(!lightFlame(p, 'flame01', { x: 99, y: 99 }), 'non due volte');
    assert(p.litCount === 1, 'conta 1');
    assert(p.checkpoint.x === 10, 'checkpoint');
    assert(!p.portalOpen, 'ancora chiuso');
  });

  check('portale solo a 3/3', () => {
    const p = createProgression(forest01);
    lightFlame(p, 'flame01');
    lightFlame(p, 'flame02');
    assert(!p.portalOpen, '2/3 chiuso');
    lightFlame(p, 'flame03');
    assert(p.portalOpen, '3/3 aperto');
    assert(allFlamesLit(p), 'completo');
  });

  check('reset schema', () => {
    const p = createProgression(forest01);
    lightFlame(p, 'flame01', { x: 1, y: 2 });
    const r = resetProgression(forest01);
    assert(r.litCount === 0, 'zero');
    assert(!r.portalOpen, 'chiuso');
    assert(r.checkpoint.x === forest01.spawn.x, 'spawn');
  });

  check('schema parte da energia 50 e livello 1', () => {
    assert(forest01.startingEnergy === 50, 'start 50');
    assert(forest01.flames.length === 3, '3 fiammelle');
    assert(forest01.enemies.some((e) => e.type === 'ombretto'), 'ombretto');
    assert(forest01.enemies.some((e) => e.type === 'guscio'), 'guscio');
    assert(forest01.enemies.some((e) => e.type === 'pipistrello'), 'pipistrello');
    assert(forest01.enemies.some((e) => e.type === 'spettro'), 'spettro');
  });

  return results;
}
