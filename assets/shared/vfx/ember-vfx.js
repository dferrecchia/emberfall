/* EMBERFALL — VFX renderer, Canvas 2D; visual only.
 * World coordinates, time in seconds. No energy, damage, input, collisions or audio.
 * Sprite rects come from vfx.json when provided; otherwise the packed atlas table.
 */

const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const TAU = Math.PI * 2;
const palette = ["#ff985d", "#ffc45d", "#fff1a8", "#9af6f1"];

const atlas = {
  magic: {
    file: "magic-atlas.png",
    size: [1254, 1254],
    sprites: {
      ring: [0, 0, 45, 63, 331, 321],
      doubleRing: [0, 1, 6, 19, 405, 391],
      burst: [0, 2, 7, 17, 404, 392],
      charge: [1, 0, 22, 36, 371, 337],
      beam: [1, 1, 5, 134, 394, 145],
      muzzle: [1, 2, 4, 12, 390, 355],
      pillar: [2, 0, 28, 12, 360, 360],
      halo: [2, 1, 8, 11, 385, 365],
      fragments: [2, 2, 4, 10, 395, 339],
    },
  },
  particles: {
    file: "particle-atlas.png",
    size: [1254, 1254],
    sprites: {
      ember: [0, 0, 136, 82, 199, 264],
      spark: [0, 1, 47, 45, 326, 341],
      shard: [0, 2, 95, 64, 192, 298],
      glow: [1, 0, 80, 74, 265, 264],
      ribbon: [1, 1, 32, 90, 338, 204],
      streak: [1, 2, 26, 135, 360, 120],
      flame: [2, 0, 85, 8, 248, 354],
      shadow: [2, 1, 52, 20, 307, 336],
      mint: [2, 2, 36, 23, 330, 337],
    },
  },
};

function packedSprites() {
  const sprites = {};
  for (const [sheet, pack] of Object.entries(atlas)) {
    for (const [id, cell] of Object.entries(pack.sprites)) {
      const [row, col, x, y, w, h] = cell;
      sprites[id] = { sheet, rect: [col * 418 + x, row * 418 + y, w, h] };
    }
  }
  return sprites;
}

function spritesFromManifest(manifest) {
  if (!manifest?.sprites) return packedSprites();
  const sprites = {};
  for (const [id, spec] of Object.entries(manifest.sprites)) {
    if (!spec?.rect || spec.rect.length < 4) continue;
    sprites[id] = { sheet: spec.sheet, rect: spec.rect.slice(0, 4) };
  }
  return Object.keys(sprites).length ? sprites : packedSprites();
}

const defaults = {
  pulse: 0.52,
  mega: 0.72,
  beam: 0.32,
  levelUp: 0.85,
  levelDown: 0.5,
  enemyDissolve: 0.6,
  pickup: 0.42,
  sanctuary: 0.95,
  land: 0.3,
  hurt: 0.25,
  extinguish: 0.75,
  denied: 0.28,
};

export class EmberVFX {
  constructor({
    base = "./",
    reducedMotion = false,
    maxParticles = 220,
    maxEffects = 40,
    images = null,
    manifest = null,
  } = {}) {
    this.images = {};
    this.events = [];
    this.particles = [];
    this.charge = null;
    this.clock = 0;
    this.chargeSpawn = 0;
    this.reducedMotion = Boolean(reducedMotion);
    this.maxParticles = Math.max(0, maxParticles);
    this.maxEffects = Math.max(1, maxEffects);
    this.sprites = spritesFromManifest(manifest);
    this.palette = manifest?.palette?.length ? manifest.palette : palette;
    this.durations = { ...defaults, ...(manifest?.defaultDurations || {}) };

    if (images?.magic || images?.particles) {
      this.images.magic = images.magic || null;
      this.images.particles = images.particles || null;
      this.ready = Promise.resolve([
        Boolean(this.images.magic),
        Boolean(this.images.particles),
      ]);
    } else {
      this.ready = Promise.all(
        Object.entries(atlas).map(
          ([id, pack]) =>
            new Promise((resolve) => {
              if (typeof Image === "undefined") {
                resolve(false);
                return;
              }
              const img = new Image();
              this.images[id] = img;
              img.onload = () => resolve(true);
              img.onerror = () => resolve(false);
              img.src = `${base}${pack.file}`;
            }),
        ),
      );
    }
  }

  setReducedMotion(value) {
    this.reducedMotion = Boolean(value);
  }

  reset() {
    this.events.length = 0;
    this.particles.length = 0;
    this.charge = null;
    this.clock = 0;
    this.chargeSpawn = 0;
  }

  setCharge(data) {
    this.charge = data && data.ratio > 0 ? { ...data, ratio: clamp(data.ratio) } : null;
    if (!this.charge) this.chargeSpawn = 0;
  }

  emit(type, data = {}) {
    if (!(type in this.durations) && !(type in defaults)) return false;
    const durationDefault = this.durations[type] || defaults[type];
    const e = {
      ...data,
      type,
      t: 0,
      duration: Math.max(0.05, Number(data.duration) || durationDefault),
      x: Number(data.x) || 0,
      y: Number(data.y) || 0,
      level: clamp(Math.round(data.level || 1), 1, 4),
    };
    if (type === "pulse" || type === "mega") e.radius = Math.max(0, Number(data.radius) || 0);
    if (type === "beam") {
      e.xEnd = Number.isFinite(data.xEnd) ? data.xEnd : e.x;
      e.height = Math.max(4, Number(data.height) || 28);
    }
    if (this.events.length >= this.maxEffects) this.events.shift();
    this.events.push(e);

    const counts = {
      pulse: 18,
      mega: 44,
      beam: 18,
      levelUp: 32,
      levelDown: 15,
      enemyDissolve: 18,
      pickup: 9,
      sanctuary: 35,
      land: 7,
      hurt: 9,
      extinguish: 20,
      denied: 3,
    };
    const n = Math.floor((counts[type] || 0) * (this.reducedMotion ? 0.35 : 1));
    for (let i = 0; i < n && this.particles.length < this.maxParticles; i += 1) {
      const a = Math.random() * TAU;
      const speed = 30 + Math.random() * (type === "mega" ? 255 : 135);
      const life = 0.28 + Math.random() * 0.62;
      const choices =
        type === "enemyDissolve" || type === "extinguish"
          ? ["shadow", "ember", "spark"]
          : e.level === 4
            ? ["mint", "spark", "shard"]
            : ["ember", "spark", "shard", "ribbon"];
      const x = type === "beam" ? e.x + (e.xEnd - e.x) * Math.random() : e.x;
      this.particles.push({
        x,
        y: e.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 15,
        t: 0,
        life,
        size: 6 + Math.random() * 18,
        angle: a,
        spin: (Math.random() - 0.5) * 5,
        name: choices[i % choices.length],
        level: e.level,
        attract: false,
      });
    }
    return true;
  }

  update(dt) {
    dt = clamp(Number(dt) || 0, 0, 0.1);
    this.clock += dt;
    for (let i = this.events.length - 1; i >= 0; i -= 1) {
      const e = this.events[i];
      e.t += dt;
      if (e.t >= e.duration + 1e-8) this.events.splice(i, 1);
    }
    this._spawnChargeParticles(dt);
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.t += dt;
      if (p.t >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.attract && this.charge) {
        const dx = this.charge.x - p.x;
        const dy = this.charge.y - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        const pull = 90 + this.charge.ratio * 220;
        p.vx += (dx / dist) * pull * dt;
        p.vy += (dy / dist) * pull * dt;
        p.vx *= Math.exp(-1.4 * dt);
        p.vy *= Math.exp(-1.4 * dt);
        if (dist < 7) {
          this.particles.splice(i, 1);
          continue;
        }
      } else {
        p.vx *= Math.exp(-2 * dt);
        p.vy = p.vy * Math.exp(-dt) - 4 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
    }
  }

  _spawnChargeParticles(dt) {
    const c = this.charge;
    if (!c) return;
    const rate = (this.reducedMotion ? 10 : 28) * (0.35 + c.ratio * 0.9);
    this.chargeSpawn += dt * rate;
    while (this.chargeSpawn >= 1 && this.particles.length < this.maxParticles) {
      this.chargeSpawn -= 1;
      const a = Math.random() * TAU;
      const radius = 26 + c.ratio * 78 + Math.random() * 18;
      const name = c.level === 4 ? (Math.random() < 0.45 ? "mint" : "spark") : Math.random() < 0.5 ? "ember" : "spark";
      this.particles.push({
        x: c.x + Math.cos(a) * radius,
        y: c.y + Math.sin(a) * radius,
        vx: -Math.cos(a) * (18 + c.ratio * 40),
        vy: -Math.sin(a) * (18 + c.ratio * 40),
        t: 0,
        life: 0.42 + Math.random() * 0.28,
        size: 5 + c.ratio * 10 + Math.random() * 6,
        angle: a,
        spin: (Math.random() - 0.5) * 4,
        name,
        level: clamp(Math.round(c.level || 1), 1, 4),
        attract: true,
      });
    }
  }

  sprite(ctx, id, x, y, w, h, alpha = 1, angle = 0, blend = "lighter") {
    const spec = this.sprites[id];
    const img = spec && this.images[spec.sheet];
    if (!img || !img.complete || !img.naturalWidth || alpha <= 0) return false;
    const [sx, sy, sw, sh] = spec.rect;
    h = h ?? (w * sh) / sw;
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    ctx.globalCompositeOperation = blend;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
    ctx.restore();
    return true;
  }

  ring(ctx, x, y, r, color, width, alpha) {
    if (r <= 0 || alpha <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = clamp(alpha);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  glow(ctx, x, y, r, color, alpha) {
    if (r <= 0 || alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  drawWorld(ctx) {
    for (const e of this.events) {
      const p = clamp(e.t / e.duration);
      const fade = 1 - p;
      const col = this.palette[e.level - 1] || palette[e.level - 1];
      const s = 1 - (1 - p) ** 2;
      if (e.type === "pulse" || e.type === "mega") {
        const r = e.radius * (e.progress == null ? p : clamp(e.progress));
        const big = e.type === "mega";
        this.ring(ctx, e.x, e.y, r, col, (big ? 9 : 5) * (1 - 0.55 * p), fade * 0.85);
        this.ring(ctx, e.x, e.y, r * 0.96, col, big ? 2.5 : 1.5, fade * 0.9);
        this.sprite(ctx, big ? "doubleRing" : "ring", e.x, e.y, 2 * r, 2 * r, fade * 0.55);
        this.glow(ctx, e.x, e.y, Math.min(105, r + 20), col, fade * 0.12);
        if (p < 0.32) this.sprite(ctx, "burst", e.x, e.y, 48 + 90 * s, 48 + 90 * s, (1 - p / 0.32) * 0.65);
      } else if (e.type === "beam") {
        const a = Math.sin(Math.PI * Math.min(1, p * 2));
        const strength = p < 0.12 ? p / 0.12 : fade ** 0.5;
        const thickness = Math.max(4, Number(e.height) || 28);
        const x1 = e.x;
        const x2 = e.xEnd;
        const y = e.y;
        const left = Math.min(x1, x2);
        const len = Math.abs(x2 - x1);
        if (len > 0) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = strength * 0.75;
          const g = ctx.createLinearGradient(0, y - thickness / 2, 0, y + thickness / 2);
          g.addColorStop(0, "rgba(0,0,0,0)");
          g.addColorStop(0.38, col);
          g.addColorStop(0.5, "#ffffff");
          g.addColorStop(0.62, col);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(left, y - thickness / 2, len, thickness);
          ctx.globalAlpha = strength;
          ctx.fillStyle = "#fffbe7";
          ctx.fillRect(left, y - thickness * 0.14, len, thickness * 0.28);
          ctx.restore();
          this.sprite(ctx, "beam", (x1 + x2) / 2, y, len, thickness * 1.15, strength * 0.46, x2 < x1 ? Math.PI : 0);
        }
        this.sprite(ctx, "muzzle", x1, y, 65 + 25 * a, 65 + 25 * a, strength * 0.85);
        this.glow(ctx, x1, y, 85, col, strength * 0.24);
      } else if (e.type === "levelUp" || e.type === "sanctuary") {
        this.sprite(ctx, "pillar", e.x, e.y - 65 - 28 * s, 110 + 85 * s, 140 + 110 * s, fade * 0.8);
        this.sprite(ctx, "halo", e.x, e.y, 40 + 155 * s, 40 + 155 * s, fade * 0.75, p * 0.7);
        this.glow(ctx, e.x, e.y - 20 * s, 105 + 70 * s, col, fade * 0.27);
        this.sprite(ctx, "burst", e.x, e.y, 70 + 65 * s, 70 + 65 * s, fade * 0.35);
      } else if (e.type === "levelDown") {
        this.sprite(ctx, "fragments", e.x, e.y, 55 + 100 * s, 55 + 100 * s, fade * 0.65, p * 0.8);
        this.sprite(ctx, "halo", e.x, e.y, 70 + 40 * (1 - s), 70 + 40 * (1 - s), fade * 0.35, -p);
        this.glow(ctx, e.x, e.y, 70, col, fade * 0.18);
      } else if (e.type === "enemyDissolve" || e.type === "extinguish") {
        this.sprite(ctx, "shadow", e.x, e.y - 35 * s, 45 + 50 * s, 65 + 40 * s, fade * 0.65, p * 0.25, "source-over");
        this.sprite(ctx, "fragments", e.x, e.y, 48 + 70 * s, 48 + 70 * s, fade * 0.45);
      } else if (e.type === "pickup") {
        this.sprite(ctx, e.level === 4 ? "mint" : "spark", e.x, e.y, 43 + 26 * s, 43 + 26 * s, fade * 0.8);
      } else if (e.type === "land") {
        this.sprite(ctx, "ribbon", e.x, e.y, 32 + 68 * s, 14 + 7 * s, fade * 0.45);
      } else if (e.type === "hurt") {
        this.sprite(ctx, "burst", e.x, e.y, 44 + 39 * s, 44 + 39 * s, fade * 0.65);
      } else if (e.type === "denied") {
        this.ring(ctx, e.x, e.y, 22 + 10 * s, "#b7acbf", 2, fade * 0.3);
      }
    }

    const c = this.charge;
    if (c) {
      const q = c.ratio;
      const col = this.palette[clamp(Math.round(c.level || 1), 1, 4) - 1] || palette[0];
      const t = this.clock;
      const size = 40 + q * 65 + Math.sin(t * 7) * 2;
      this.glow(ctx, c.x, c.y, size, col, 0.1 + q * 0.17);
      this.sprite(ctx, "charge", c.x, c.y, size, size, 0.28 + q * 0.46, t * 0.6);
      this.sprite(ctx, "halo", c.x, c.y, size * 1.13, size * 1.13, q * 0.48, -t * 0.5);
      const count = this.reducedMotion ? 5 : 12;
      for (let i = 0; i < count; i += 1) {
        const f = (t * (0.65 + q * 0.45) + i / count) % 1;
        const a = (i * TAU) / count + t * 0.9;
        const r = (20 + q * 68) * (1 - f) + 8;
        this.sprite(
          ctx,
          c.level === 4 ? "mint" : "spark",
          c.x + Math.cos(a) * r,
          c.y + Math.sin(a) * r,
          5 + q * 9,
          5 + q * 9,
          Math.sin(Math.PI * f) * 0.9,
          a,
        );
      }
    }

    for (const p of this.particles) {
      const q = p.t / p.life;
      const f = (1 - q) * Math.min(1, q * 10 + 0.35);
      const size = p.size * (0.6 + 0.4 * (1 - q));
      if (!this.sprite(ctx, p.name, p.x, p.y, size, undefined, f, p.angle, p.name === "shadow" ? "source-over" : "lighter")) {
        this.glow(ctx, p.x, p.y, Math.max(3, size / 3), this.palette[p.level - 1] || palette[0], f * 0.5);
      }
    }
  }

  drawScreen(ctx, w, h) {
    if (this.reducedMotion) return;
    let a = 0;
    for (const e of this.events) {
      if (e.type === "mega" || e.type === "levelUp") {
        const p = e.t / e.duration;
        a = Math.max(a, Math.max(0, 1 - p * 5) * (e.type === "mega" ? 0.1 : 0.055));
      }
    }
    if (a > 0) {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = "#fff1ce";
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }
}

EmberVFX.manifest = {
  schemaVersion: 1,
  shared: true,
  atlases: atlas,
  sprites: packedSprites(),
  palette,
  defaultDurations: defaults,
  units: "world px; seconds",
  note: "Visual only. Radius, beam extent, timing and charge ratio supplied by gameplay. Absolute source rectangles in sprites.",
};

export default EmberVFX;
