(async () => {
  const { EmberVFX } = await import('./ember-vfx.js');
  const assert = require('node:assert/strict');
  let draws = 0;
  global.Image = class {
    constructor() {
      this.complete = true;
      this.naturalWidth = 1254;
    }
    set src(v) {
      this.onload();
    }
  };
  const ctx = {
    save() {},
    restore() {},
    translate(...args) {
      assert(args.every(Number.isFinite));
    },
    rotate(a) {
      assert(Number.isFinite(a));
    },
    drawImage(...a) {
      assert(a.slice(1).every(Number.isFinite));
      draws += 1;
    },
    fillRect(...a) {
      assert(a.every(Number.isFinite));
    },
    beginPath() {},
    arc(...a) {
      assert(a.every(Number.isFinite));
    },
    stroke() {},
    createRadialGradient() {
      return { addColorStop() {} };
    },
    createLinearGradient() {
      return { addColorStop() {} };
    },
  };
  for (const reducedMotion of [false, true]) {
    const v = new EmberVFX({ reducedMotion, maxParticles: 65, maxEffects: 15 });
    assert((await v.ready).every(Boolean));
    for (let level = 1; level <= 4; level++) {
      v.setCharge({ x: 100, y: 100, level, ratio: 0.7 });
      for (const type of Object.keys(EmberVFX.manifest.defaultDurations)) {
        assert(v.emit(type, { x: 100, y: 100, level, radius: 290, xEnd: level % 2 ? 700 : -300, height: 28 }));
      }
      assert(v.particles.length <= 65);
      assert(v.events.length <= 15);
      v.setCharge(null);
      for (let i = 0; i < 80; i++) {
        v.update(1 / 60);
        v.drawWorld(ctx);
        v.drawScreen(ctx, 960, 540);
      }
      assert.equal(v.particles.length, 0);
      assert.equal(v.events.length, 0);
    }
    v.reset();
    assert.equal(v.charge, null);
    assert(!v.emit('unsupported'));
  }
  assert(draws > 100);
  console.log('All 13 effect types, 4 levels, reduced motion, lifetime cleanup, texture drawing and particle caps verified; ' + draws + ' draws.');
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
