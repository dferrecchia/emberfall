import { Enemy } from './Enemy.js';
import { findGroundBelow } from '../core/Physics.js';

export class GroundEnemy extends Enemy {
  constructor(data) {
    super(data);
    this.w = data.w ?? (data.type === 'guscio' ? 46 : 26);
    this.h = data.h ?? (data.type === 'guscio' ? 28 : 24);
    this.speed = data.speed ?? (data.type === 'guscio' ? 28 : 46);
    this.vx = this.speed;
    this.moving = true;
  }

  update(dt, platforms) {
    this.anim += dt;
    this.updateDissolve(dt);
    if (!this.alive) {
      this.moving = false;
      return;
    }

    this.moving = true;
    this.x += this.facing * this.speed * dt;

    const footX = this.x + this.w / 2 + this.facing * (this.w / 2 + 2);
    const groundAhead = findGroundBelow(footX, this.y + this.h - 4, platforms, 18);
    const blocked =
      this.x <= this.patrolMin ||
      this.x + this.w >= this.patrolMax ||
      !groundAhead;

    if (blocked) {
      this.facing *= -1;
      this.x += this.facing * this.speed * dt * 2;
    }

    const stand = findGroundBelow(this.x + this.w / 2, this.y + this.h - 6, platforms, 24);
    if (stand) this.y = stand.y - this.h;
  }
}
