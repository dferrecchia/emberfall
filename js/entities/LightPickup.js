import { CONFIG, aabbOverlap } from '../config.js?v=pickup3';
import { PickupAnimator } from '../render/PickupAnimator.js?v=globe1';

const TYPE_BY_VALUE = {
  10: 'scintilla',
  25: 'nucleo',
  50: 'cristallo',
};

export class LightPickup {
  constructor(data) {
    this.id = data.id;
    this.x = data.x;
    this.y = data.y;
    this.originX = data.x;
    this.originY = data.y;
    this.value = data.value;
    this.type = data.type || TYPE_BY_VALUE[data.value] || 'scintilla';
    this.w = pickupSize(data.value);
    this.h = this.w;
    this.alive = true;
    this.granted = false;
    this.vx = 0;
    this.vy = 0;
    this.flash = 0;
    this.sparkle = 0;
    this.absorbFrom = null;
    this.absorbT = 0;
    this.trailAngle = 0;
    this.phase = hashId(this.id);
    this.anim = this.phase;
    this.animator = new PickupAnimator(this.phase);
  }

  hitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  center() {
    return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
  }

  get visualDone() {
    return this.animator.visualDone;
  }

  beginCollect(sheet) {
    if (!this.alive || this.granted) return false;
    this.alive = false;
    this.granted = true;
    this.vx = 0;
    this.vy = 0;
    this.flash = 0.22;
    this.absorbFrom = this.center();
    this.animator.playCollect(sheet);
    return true;
  }

  update(dt, ember, platforms, sheet) {
    this.anim += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.sparkle = Math.max(0, this.sparkle - dt);

    if (this.alive && ember) this._magnet(dt, ember, platforms);
    if (!this.alive && this.animator.state === 'absorb' && ember) {
      this._absorbMove(dt, ember, sheet);
    }

    this.animator.update(dt, sheet);
  }

  consumeSparkle() {
    if (!this.alive || this.sparkle > 0) return false;
    this.sparkle = 0.22 + (this.phase % 0.2);
    return true;
  }

  _magnet(dt, ember, platforms) {
    const c = this.center();
    const e = ember.center();
    const dx = e.x - c.x;
    const dy = e.y - c.y;
    const dist = Math.hypot(dx, dy);
    const radius = CONFIG.energy.magnetRadius;
    if (dist > radius || dist < 0.001) {
      this.vx *= Math.max(0, 1 - 8 * dt);
      this.vy *= Math.max(0, 1 - 8 * dt);
      return;
    }
    if (blockedByWall(c.x, c.y, e.x, e.y, platforms)) return;

    const pull = (1 - dist / radius) * CONFIG.energy.magnetAccel;
    this.vx += (dx / dist) * pull * dt;
    this.vy += (dy / dist) * pull * dt;
    const speed = Math.hypot(this.vx, this.vy);
    const max = CONFIG.energy.magnetMaxSpeed;
    if (speed > max) {
      this.vx = (this.vx / speed) * max;
      this.vy = (this.vy / speed) * max;
    }

    const next = { x: this.x + this.vx * dt, y: this.y + this.vy * dt, w: this.w, h: this.h };
    if (hitsSolid(next, platforms)) {
      this.vx = 0;
      this.vy = 0;
      return;
    }
    this.x = next.x;
    this.y = next.y;
  }

  _absorbMove(dt, ember, sheet) {
    const anim = sheet?.animations?.absorb;
    const duration = anim ? anim.frames.length / (anim.fps || 20) : 0.3;
    this.absorbT = Math.min(1, this.absorbT + dt / duration);
    const ease = 1 - (1 - this.absorbT) * (1 - this.absorbT);
    const from = this.absorbFrom || this.center();
    const to = ember.center();
    const x = from.x + (to.x - from.x) * ease;
    const y = from.y + (to.y - from.y) * ease;
    this.trailAngle = Math.atan2(to.y - from.y, to.x - from.x);
    this.x = x - this.w / 2;
    this.y = y - this.h / 2;
  }
}

export function pickupSize(value) {
  return value >= 50 ? 18 : value >= 25 ? 14 : 11;
}

export function clearPickupFromSolids(pickup, platforms, world) {
  if (!pickup || !platforms?.length) return pickup;
  const solids = platforms.filter((p) => !p.oneWay);
  const maxX = Math.max(8, (world?.width || 4320) - pickup.w - 8);
  const gap = 8;

  for (let i = 0; i < 8; i += 1) {
    const box = pickup.hitbox();
    const hits = solids.filter((p) => aabbOverlap(box, p));
    if (!hits.length) break;
    const top = Math.min(...hits.map((p) => p.y));
    pickup.y = top - pickup.h - gap;
    pickup.x = Math.max(8, Math.min(maxX, pickup.x));
    const lifted = pickup.hitbox();
    const still = solids.filter((p) => aabbOverlap(lifted, p));
    if (!still.length) break;
    const block = still[0];
    const leftX = block.x - pickup.w - 6;
    const rightX = block.x + block.w + 6;
    const preferLeft = Math.abs(pickup.x - leftX) <= Math.abs(pickup.x - rightX);
    pickup.x = Math.max(8, Math.min(maxX, preferLeft ? leftX : rightX));
  }

  pickup.originX = pickup.x;
  pickup.originY = pickup.y;
  return pickup;
}

function hitsSolid(box, platforms) {
  if (!platforms) return false;
  for (const p of platforms) {
    if (p.oneWay) continue;
    if (aabbOverlap(box, p)) return true;
  }
  return false;
}

function blockedByWall(x1, y1, x2, y2, platforms) {
  if (!platforms) return false;
  const minX = Math.min(x1, x2);
  const minY = Math.min(y1, y2);
  const span = {
    x: minX,
    y: minY,
    w: Math.abs(x2 - x1) || 1,
    h: Math.abs(y2 - y1) || 1,
  };
  for (const p of platforms) {
    if (p.oneWay || p.type === 'ground') continue;
    if (!aabbOverlap(span, p)) continue;
    if (p.type === 'wall' || p.blocksBeam) return true;
  }
  return false;
}

function hashId(id) {
  const text = String(id);
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967296) * Math.PI * 2;
}
