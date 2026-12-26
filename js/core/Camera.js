import { CONFIG, clamp, lerp } from '../config.js';

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.lookAhead = 0;
    this.viewW = CONFIG.canvas.width;
    this.viewH = CONFIG.canvas.height;
  }

  reset(x, y, world) {
    this.lookAhead = 0;
    this.follow(x, y, 0, world, 1);
  }

  follow(targetX, targetY, facing, world, dt) {
    const desiredLook = facing * 70;
    this.lookAhead = lerp(this.lookAhead, desiredLook, 1 - Math.pow(0.001, dt));
    const desiredX = targetX + this.lookAhead - this.viewW * 0.42;
    const desiredY = targetY - this.viewH * 0.58;
    this.x = clamp(desiredX, 0, Math.max(0, world.width - this.viewW));
    this.y = clamp(desiredY, 0, Math.max(0, world.height - this.viewH));
  }

  worldRect() {
    return { x: this.x, y: this.y, w: this.viewW, h: this.viewH };
  }

  containsPoint(x, y, pad = 0) {
    return (
      x >= this.x - pad &&
      x <= this.x + this.viewW + pad &&
      y >= this.y - pad &&
      y <= this.y + this.viewH + pad
    );
  }

  containsRect(rect, pad = 0) {
    return (
      rect.x + rect.w >= this.x - pad &&
      rect.x <= this.x + this.viewW + pad &&
      rect.y + rect.h >= this.y - pad &&
      rect.y <= this.y + this.viewH + pad
    );
  }
}
