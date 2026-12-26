import { CONFIG } from '../config.js';
import { moveAndCollide } from '../core/Physics.js';
import { lightLevelOf } from '../systems/LightEnergy.js';
import { EmberAnimator } from '../render/EmberAnimator.js?v=emberflame4';


export class Ember {
  constructor(x, y) {
    this.w = CONFIG.ember.width;
    this.h = CONFIG.ember.height;
    this.reset(x, y);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.jumped = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this._jumpHoldUsed = false;
    this.invuln = 0;
    this.landTimer = 0;
    this.hurtTimer = 0;
    this.evolveTimer = 0;
    this.downgradeTimer = 0;
    this.beamTimer = 0;
    this.waveFlash = 0;
    this.collectPulse = 0;
    this.charging = false;
    this.chargeTime = 0;
    this.chargeCap = 0;
    this.waveCooldown = 0;
    this.beamCooldown = 0;
    this.anim = 0;
    this.state = 'idle';
    this.extinguishing = false;
    this.beamFired = false;
    if (!this.animator) this.animator = new EmberAnimator();
    else this.animator.reset();
  }

  chargeRatio() {
    return Math.min(1, this.chargeTime / 2);
  }

  hitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  center() {
    return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
  }

  update(dt, input, platforms, world) {
    this.anim += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.landTimer = Math.max(0, this.landTimer - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.evolveTimer = Math.max(0, this.evolveTimer - dt);
    this.downgradeTimer = Math.max(0, this.downgradeTimer - dt);
    this.beamTimer = Math.max(0, this.beamTimer - dt);
    this.waveFlash = Math.max(0, this.waveFlash - dt);
    this.collectPulse = Math.max(0, this.collectPulse - dt);
    this.waveCooldown = Math.max(0, this.waveCooldown - dt);
    this.beamCooldown = Math.max(0, this.beamCooldown - dt);

    const axis = input.axisX();
    if (axis !== 0) this.facing = axis;
    this.vx = axis * CONFIG.physics.moveSpeed;
    this.jumped = false;

    if (this.grounded) this.coyote = CONFIG.physics.coyoteTime;
    else this.coyote = Math.max(0, this.coyote - dt);

    const jumpHeld = input.jumpHeld();
    if (!jumpHeld) this._jumpHoldUsed = false;
    if (input.jumpPressed() || (jumpHeld && !this._jumpHoldUsed)) {
      this.jumpBuf = CONFIG.physics.jumpBuffer;
      this._jumpHoldUsed = true;
    } else this.jumpBuf = Math.max(0, this.jumpBuf - dt);

    if (this.jumpBuf > 0 && this.coyote > 0) {
      this.vy = CONFIG.physics.jumpImpulse;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      this.jumped = true;
    }

    const col = moveAndCollide(this, platforms, dt);
    if (col.landed) this.landTimer = 0.16;

    this.x = Math.max(0, Math.min(world.width - this.w, this.x));

    this._updateState(axis);
    return col;
  }

  updateAnimation(dt, energy, manifest) {
    if (manifest) this.animator.update(dt, this, energy, manifest);
  }

  _updateState(axis) {
    if (this.hurtTimer > 0) this.state = 'hurt';
    else if (this.evolveTimer > 0) this.state = 'evolve';
    else if (this.downgradeTimer > 0) this.state = 'downgrade';
    else if (this.charging) this.state = 'charge';
    else if (this.beamTimer > 0) this.state = 'beam';
    else if (this.waveFlash > 0) this.state = 'wave';
    else if (this.landTimer > 0) this.state = 'land';
    else if (!this.grounded && this.vy < 0) this.state = 'jump';
    else if (!this.grounded) this.state = 'fall';
    else if (axis !== 0) this.state = 'run';
    else this.state = 'idle';
  }

  applyHurt(fromX) {
    if (this.invuln > 0) return false;
    this.invuln = CONFIG.ember.invulnTime;
    this.hurtTimer = 0.18;
    const dir = this.x + this.w / 2 < fromX ? -1 : 1;
    this.vx = dir * CONFIG.ember.knockbackX;
    this.vy = CONFIG.ember.knockbackY;
    this.grounded = false;
    return true;
  }

  glowRadius(energy) {
    const level = lightLevelOf(energy);
    const base = CONFIG.lighting.emberGlow[level] || 110;
    if (energy <= 0) return 70;
    return base;
  }
}
