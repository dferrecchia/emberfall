import { CONFIG } from '../config.js';
import { EnemyAnimator } from '../render/EnemyAnimator.js';

export class Enemy {
  constructor(data) {
    this.id = data.id;
    this.type = data.type;
    this.x = data.x;
    this.y = data.y;
    this.w = data.w || 28;
    this.h = data.h || 24;
    this.patrolMin = data.patrolMin ?? data.x - 60;
    this.patrolMax = data.patrolMax ?? data.x + 60;
    this.alive = true;
    this.facing = 1;
    this.vx = 40;
    this.vy = 0;
    this.speed = 40;
    this.moving = true;
    this.anim = Math.random() * 10;
    this.sprite = data.sprite || data.type;
    this.damage = data.damage ?? CONFIG.combat.damage[data.type] ?? 10;
    this.renderScale = data.renderScale;
    this.refSpeed = data.refSpeed;
    this.dissolve = 0;
    this.dropped = false;
    this.animator = new EnemyAnimator(this.type, this.refSpeed);
  }

  hitbox() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  center() {
    return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
  }

  kill() {
    if (!this.alive) return false;
    this.alive = false;
    this.moving = false;
    this.vx = 0;
    this.dissolve = 0.8;
    this.animator.playDefeat();
    return true;
  }

  applyHurt() {
    if (!this.alive) return;
    this.animator.playHurt();
  }

  updateDissolve(dt) {
    if (this.dissolve > 0) this.dissolve = Math.max(0, this.dissolve - dt);
  }

  updateAnimation(dt, manifest, ember) {
    const sheet = manifest?.enemies?.[this.sprite] || manifest?.enemies?.[this.type];
    if (!sheet) return;
    if (this.alive && ember) this._maybeSpecial(ember);
    this.animator.update(dt, this, sheet);
  }

  _maybeSpecial(ember) {
    if (this.animator.specialCool > 0) return;
    const c = this.center();
    const e = ember.center();
    const dist = Math.hypot(c.x - e.x, c.y - e.y);
    if (dist < 118) this.animator.playSpecial();
  }
}
