import { lightLevelOf } from '../systems/LightEnergy.js';

const IDLE_CYCLE = [0, 1, 3, 1];

export class EmberAnimator {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = 'idle';
    this.level = 1;
    this.time = 0;
    this.frameIndex = 0;
    this.chargeRatio = 0;
    this.blinkWait = 2.2;
    this.blinkLeft = 0;
    this.extinguishAlpha = 1;
    this.beamFrame = 0;
  }

  update(dt, ember, energy, manifest) {
    const level = Math.max(1, lightLevelOf(energy));
    this.level = level;
    this.chargeRatio = ember.charging
      ? Math.min(1, ember.chargeTime / 2)
      : this.chargeRatio;

    const next = resolveState(ember, energy);
    if (next !== this.state) {
      this.state = next;
      this.time = 0;
      if (next !== 'extinguish') this.extinguishAlpha = 1;
    }

    this.time += dt;
    this._updateBlink(dt);
    this.frameIndex = this._pickFrame(ember, manifest);
    if (this.state === 'extinguish') {
      this.extinguishAlpha = Math.max(0.12, 1 - this.time / 0.45);
    }
  }

  isBeamEmitting() {
    return this.state === 'beam' && (this.frameIndex === 17 || this.frameIndex === 18);
  }

  sheetFile(manifest) {
    return manifest.lightForms[String(this.level)] || 'ember-scintilla.png';
  }

  _updateBlink(dt) {
    if (this.state !== 'idle') {
      this.blinkLeft = 0;
      return;
    }
    if (this.blinkLeft > 0) {
      this.blinkLeft -= dt;
      return;
    }
    this.blinkWait -= dt;
    if (this.blinkWait <= 0) {
      this.blinkLeft = 0.12;
      this.blinkWait = 2.1 + Math.random() * 1.8;
    }
  }

  _pickFrame(ember, manifest) {
    const anims = manifest.animations;
    if (this.state === 'idle') {
      if (this.blinkLeft > 0) return anims.idle.blinkFrame ?? 2;
      const fps = Math.max(8, anims.idle.fps || 6);
      return IDLE_CYCLE[Math.floor(this.time * fps) % IDLE_CYCLE.length];
    }
    if (this.state === 'run') {
      const frames = anims.run.frames;
      const fps = anims.run.fps || 11;
      return frames[Math.floor(this.time * fps) % frames.length];
    }
    if (this.state === 'jump' || this.state === 'fall') {
      if (ember.landTimer > 0) return 8;
      if (ember.vy < -140) return 9;
      if (ember.vy < 90) return 10;
      return 11;
    }
    if (this.state === 'charge') {
      const frames = anims.charge.frames;
      const idx = Math.min(frames.length - 1, Math.floor(this.chargeRatio * frames.length));
      return frames[this.chargeRatio >= 0.999 ? frames.length - 1 : idx];
    }
    if (this.state === 'beam') {
      return pickTimed(anims.beam, this.time);
    }
    if (this.state === 'pulse') {
      return pickTimed(anims.pulse, this.time);
    }
    if (this.state === 'hurt') return anims.hurt.frames[0];
    if (this.state === 'extinguish') return anims.extinguish.frames[0];
    return 0;
  }
}

function resolveState(ember, energy) {
  if (ember.extinguishing || energy < 0) return 'extinguish';
  if (ember.hurtTimer > 0) return 'hurt';
  if (ember.charging) return 'charge';
  if (ember.beamTimer > 0) return 'beam';
  if (ember.waveFlash > 0 || ember.downgradeTimer > 0) return 'pulse';
  if (!ember.grounded) return ember.vy < 0 ? 'jump' : 'fall';
  if (Math.abs(ember.vx) > 8) return 'run';
  return 'idle';
}

function pickTimed(anim, time) {
  const frames = anim.frames;
  const durations = anim.durationsMs || frames.map(() => 100);
  let acc = 0;
  const ms = time * 1000;
  for (let i = 0; i < frames.length; i += 1) {
    acc += durations[i] || 100;
    if (ms < acc) return frames[i];
  }
  return frames[frames.length - 1];
}
