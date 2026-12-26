import { CONFIG, lerp } from '../config.js?v=sanctuary3';
import { SanctuaryAnimator } from '../render/SanctuaryAnimator.js?v=sanctuary3';
import { sanctuaryLightWorld, trailPoint } from '../render/SanctuaryRenderer.js?v=glowfix4';

export class Flame {
  constructor(data) {
    this.id = data.id;
    this.x = data.x;
    this.y = data.y;
    this.w = CONFIG.sanctuary.width;
    this.h = CONFIG.sanctuary.worldHeight;
    this.lit = false;
    this.near = false;
    this.anim = Math.random() * 6;
    this.glow = 0.05;
    this.spark = 0;
    this.rite = null;
    this.events = [];
    this.checkpoint = data.checkpoint || { x: data.x - 48, y: data.y - 36 };
    this.animator = new SanctuaryAnimator(this.anim);
  }

  hitbox() {
    return {
      x: this.x - this.w / 2,
      y: this.y - this.h,
      w: this.w,
      h: this.h,
    };
  }

  center() {
    return { x: this.x, y: this.y - this.h * 0.48 };
  }

  interactPoint() {
    return { x: this.x, y: this.y - this.h * 0.42 };
  }

  lightPoint(manifest) {
    return sanctuaryLightWorld(this, manifest);
  }

  canActivate() {
    return !this.lit;
  }

  beginIgnition(fromX, fromY, manifest) {
    if (this.lit) return false;
    this.lit = true;
    this.near = false;
    const target = this.lightPoint(manifest);
    const cx = (fromX + target.x) * 0.5;
    const cy = Math.min(fromY, target.y) - 78;
    this.rite = {
      phase: 'trail',
      time: 0,
      duration: CONFIG.sanctuary.trailDuration,
      fromX,
      fromY,
      toX: target.x,
      toY: target.y,
      cx,
      cy,
      sparkFired: false,
      waveFired: false,
    };
    this.events.push('trail');
    return true;
  }

  settleIfLit() {
    if (!this.lit) return;
    this.rite = { phase: 'done', time: 0 };
    this.animator.settleActive();
    this.glow = 1;
    this.spark = 0;
  }

  consumeEvent(name) {
    const idx = this.events.indexOf(name);
    if (idx < 0) return false;
    this.events.splice(idx, 1);
    return true;
  }

  update(dt, manifest) {
    this.anim += dt;
    this.spark = Math.max(0, this.spark - dt * 1.8);
    this.animator.update(dt, manifest);
    this._updateRite(dt, manifest);
    this._updateGlow(dt, manifest);
  }

  trailHead() {
    if (!this.rite || this.rite.phase !== 'trail') return null;
    const t = this.rite.time / this.rite.duration;
    return trailPoint(this.rite, t);
  }

  _updateRite(dt, manifest) {
    const rite = this.rite;
    if (!rite || rite.phase === 'done') return;

    rite.time += dt;
    const light = this.lightPoint(manifest);
    rite.toX = light.x;
    rite.toY = light.y;

    if (rite.phase === 'trail' && rite.time >= rite.duration) {
      rite.phase = 'ignite';
      rite.time = 0;
      this.spark = 1;
      this.animator.beginIgnition();
      this.events.push('spark');
    }

    if (rite.phase === 'ignite') {
      const progress = this.animator.ignitionProgress(manifest);
      if (!rite.waveFired && progress >= 0.42) {
        rite.waveFired = true;
        this.events.push('wave');
      }
      if (this.animator.state === 'active') {
        rite.phase = 'done';
        this.events.push('active');
      }
    }
  }

  _updateGlow(dt, manifest) {
    let target = 0.05;
    if (this.rite?.phase === 'trail') target = 0.12;
    else if (this.animator.state === 'ignition') {
      target = 0.22 + this.animator.ignitionProgress(manifest) * 0.78;
    } else if (this.animator.state === 'active' || this.lit) {
      target = 1;
    }
    const k = 1 - Math.exp(-dt / 0.18);
    this.glow = lerp(this.glow, target, k);
  }
}
