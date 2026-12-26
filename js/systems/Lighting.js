import { CONFIG, lerp } from '../config.js?v=sanctuary3';

export class Lighting {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.rules = { ...CONFIG.lighting };
    this.globalLight = this.rules.min;
    this.targetLight = this.rules.min;
    this.resize(CONFIG.canvas.width, CONFIG.canvas.height);
  }

  setRules(rules) {
    this.rules = { ...CONFIG.lighting, ...(rules || {}) };
    this.reset();
  }

  resize(w, h) {
    this.canvas.width = w;
    this.canvas.height = h;
  }

  setFlameProgress(lit, total) {
    const t = total <= 0 ? 0 : lit / total;
    this.targetLight = lerp(this.rules.min, this.rules.max, t);
  }

  update(dt) {
    const k = 1 - Math.exp(-dt / Math.max(0.05, this.rules.transition / 3));
    this.globalLight = lerp(this.globalLight, this.targetLight, k);
  }

  reset() {
    this.globalLight = this.rules.min;
    this.targetLight = this.rules.min;
  }

  apply(destCtx, camera, lights) {
    const ambient = Array.isArray(lights) ? lights.filter((light) => light.kind !== 'dynamic') : lights.ambient || [];
    const dynamic = Array.isArray(lights) ? lights.filter((light) => light.kind === 'dynamic') : lights.dynamic || [];
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    const darkness = 1 - this.globalLight;
    ctx.fillStyle = `rgba(10, 12, 32, ${0.1 + darkness * 0.34})`;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'destination-out';
    this._punchLights(ctx, camera, ambient, w, h);
    this._punchLights(ctx, camera, dynamic, w, h);

    destCtx.drawImage(this.canvas, 0, 0);

    destCtx.save();
    destCtx.globalCompositeOperation = 'lighter';
    this._drawGlows(destCtx, camera, ambient);
    this._drawGlows(destCtx, camera, dynamic);
    destCtx.restore();
  }

  _punchLights(ctx, camera, lights, w, h) {
    for (const light of lights) {
      const x = light.x - camera.x;
      const y = light.y - camera.y;
      const r = light.radius;
      if (x + r < 0 || y + r < 0 || x - r > w || y - r > h) continue;
      const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${light.strength ?? 0.95})`);
      g.addColorStop(0.45, `rgba(0,0,0,${(light.strength ?? 0.95) * 0.55})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawGlows(destCtx, camera, lights) {
    for (const light of lights) {
      if (!light.glow) continue;
      const x = light.x - camera.x;
      const y = light.y - camera.y;
      const r = light.radius * 0.55;
      const g = destCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, light.glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      destCtx.fillStyle = g;
      destCtx.beginPath();
      destCtx.arc(x, y, r, 0, Math.PI * 2);
      destCtx.fill();
    }
  }
}
