import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Input } from '../js/core/Input.js';
import { Ember } from '../js/entities/Ember.js';
import { CONFIG } from '../js/config.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function installWindow() {
  const listeners = { keydown: [], keyup: [], blur: [] };
  globalThis.window = {
    addEventListener(type, fn) {
      (listeners[type] ||= []).push(fn);
    },
    removeEventListener(type, fn) {
      listeners[type] = (listeners[type] || []).filter((item) => item !== fn);
    },
  };
  return listeners;
}

function keyEvent(code, extras = {}) {
  return {
    code,
    repeat: false,
    preventDefault() {},
    ...extras,
  };
}

function fakeInput({ pressed = false, held = false } = {}) {
  return {
    axisX: () => 0,
    jumpPressed: () => pressed,
    jumpHeld: () => held,
  };
}

export async function runInputTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('il loop di gioco conserva salto e rilascio fino allo step di fisica', () => {
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes('this.input.endFrame();'), 'endFrame presente');
    assert(gameSrc.includes('if (!stepped && this.state !== \'playing\') this.input.endFrame();'), 'in play gli edge restano se non c\'e\' step');
    assert(gameSrc.includes('this.input.wasReleased(\'KeyX\') || !chargeDown'), 'rilascio onda anche se l\'edge e\' perso');
    assert(gameSrc.includes('jumpHeld') === false, 'Game non duplica il salto');
  });

  check('un repeat recupera un tasto tenuto se il keydown iniziale e\' andato perso', () => {
    const listeners = installWindow();
    const input = new Input();
    listeners.keydown[0](keyEvent('Space', { repeat: true }));
    assert(input.jumpHeld(), 'salto tenuto dopo repeat');
    assert(input.jumpPressed(), 'salto considerato appena premuto');
    listeners.keydown[0](keyEvent('Space', { repeat: true }));
    input.endFrame();
    assert(input.jumpHeld(), 'resta tenuto');
    assert(!input.jumpPressed(), 'il repeat successivo non ripreme');
    listeners.keyup[0](keyEvent('Space'));
    assert(input.wasReleased('Space'), 'rilascio registrato');
    input.destroy();
  });

  check('X tenuto ricarica lo stato held anche dopo un edge perso', () => {
    const listeners = installWindow();
    const input = new Input();
    listeners.keydown[0](keyEvent('KeyX'));
    input.endFrame();
    assert(input.isDown('KeyX'), 'X resta premuto');
    assert(!input.wasPressed('KeyX'), 'pressed azzerato a fine frame');
    listeners.keyup[0](keyEvent('KeyX'));
    assert(!input.isDown('KeyX'), 'X rilasciato');
    assert(input.wasReleased('KeyX'), 'edge di rilascio');
    input.destroy();
  });

  check('tenere il salto recupera il comando se il pressed e\' andato perso', () => {
    const ember = new Ember(40, 100);
    const ground = { x: 0, y: 140, w: 400, h: 40 };
    const world = { width: 800, height: 400 };
    ember.grounded = true;
    ember.update(CONFIG.physics.dt, fakeInput({ pressed: false, held: true }), [ground], world);
    assert(ember.jumped, 'salta mentre il tasto e\' tenuto');
    ember.update(CONFIG.physics.dt, fakeInput({ pressed: false, held: true }), [ground], world);
    assert(!ember.jumped, 'non risalta finche\' il tasto resta giu\'');
    ember.update(CONFIG.physics.dt, fakeInput({ pressed: false, held: false }), [ground], world);
    ember.grounded = true;
    ember.y = 104;
    ember.vy = 0;
    ember.update(CONFIG.physics.dt, fakeInput({ pressed: true, held: true }), [ground], world);
    assert(ember.jumped, 'un nuovo press torna a saltare');
  });

  return results;
}
