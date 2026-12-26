import { Enemy } from './Enemy.js';

export class FlyingEnemy extends Enemy {
  constructor(data) {
    super(data);
    this.originX = data.x;
    this.originY = data.y;
    this.amp = data.amp ?? (data.type === 'pipistrello' ? 28 : 18);
    this.freq = data.freq ?? (data.type === 'pipistrello' ? 2.2 : 1.3);
    this.speed = data.speed ?? (data.type === 'pipistrello' ? 52 : 36);
    this.phase = data.phase ?? Math.random() * Math.PI * 2;
    this.throughWalls = data.throughWalls ?? data.type === 'spettro';
    this.w = data.w ?? (data.type === 'pipistrello' ? 32 : 30);
    this.h = data.h ?? (data.type === 'pipistrello' ? 22 : 26);
    this.facing = 1;
    this.moving = true;
  }

  update(dt) {
    this.anim += dt;
    this.updateDissolve(dt);
    if (!this.alive) {
      this.moving = false;
      return;
    }

    this.x += this.facing * this.speed * dt;
    if (this.x <= this.patrolMin || this.x + this.w >= this.patrolMax) {
      this.facing *= -1;
      this.x += this.facing * this.speed * dt * 2;
    }
    this.y = this.originY + Math.sin(this.anim * this.freq + this.phase) * this.amp;
    this.moving = this.type === 'pipistrello' || Math.abs(this.speed) > 1;
  }
}
