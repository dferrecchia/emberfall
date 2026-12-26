import { CONFIG } from '../config.js';

export class Particles {
  constructor() {
    this.items = [];
    this.reduced = false;
  }

  get cap() {
    return this.reduced ? Math.floor(CONFIG.particles.max * 0.4) : CONFIG.particles.max;
  }

  spawn(p) {
    if (this.items.length >= this.cap) this.items.shift();
    this.items.push({
      x: p.x,
      y: p.y,
      vx: p.vx || 0,
      vy: p.vy || 0,
      life: p.life || 0.4,
      maxLife: p.life || 0.4,
      size: p.size || 2,
      color: p.color || '#FFD76B',
      gravity: p.gravity || 0,
      drag: p.drag || 0.98,
      glow: p.glow !== false,
      shrink: p.shrink !== false,
    });
  }

  burst(x, y, count, opts = {}) {
    const n = this.reduced ? Math.ceil(count * 0.4) : count;
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = (opts.speed || 80) * (0.4 + Math.random());
      this.spawn({
        x,
        y,
        vx: Math.cos(a) * s + (opts.vx || 0),
        vy: Math.sin(a) * s + (opts.vy || 0),
        life: (opts.life || 0.45) * (0.6 + Math.random() * 0.6),
        size: (opts.size || 2.4) * (0.6 + Math.random()),
        color: opts.color || '#FFD76B',
        gravity: opts.gravity ?? 40,
      });
    }
  }

  attract(x, y, tx, ty) {
    this.spawn({
      x,
      y,
      vx: (tx - x) * 2.4,
      vy: (ty - y) * 2.4,
      life: 0.28,
      size: 2,
      color: '#FFE7A0',
      drag: 0.9,
    });
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      const p = this.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.items.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx, camera) {
    for (const p of this.items) {
      const a = Math.max(0, p.life / p.maxLife);
      const size = p.shrink ? p.size * a : p.size;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - camera.x, p.y - camera.y, size, 0, Math.PI * 2);
      ctx.fill();
      if (p.glow) {
        ctx.globalAlpha = a * 0.28;
        ctx.beginPath();
        ctx.arc(p.x - camera.x, p.y - camera.y, size * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    this.items.length = 0;
  }
}
