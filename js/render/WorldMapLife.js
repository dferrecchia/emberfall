/** EMBERFALL 22.2 — presentation only; uses the existing map state and atlas. */
const TAU = Math.PI * 2;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const mod = (x, n) => ((x % n) + n) % n;
const lerp = (a, b, t) => a + (b - a) * t;
const point = (p, fit) => ({ x: fit.left + p[0] * fit.width, y: fit.top + p[1] * fit.height });
const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const length = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const reached = (node) => node?.status === 'completed' || node?.status === 'available';
const routeKey = (route) => `${route.from}>${route.to}`;

/** Round the existing polyline corners by a few pixels. No change to endpoints. */
export function sampleRoute(points, fit) {
  const raw = (points || []).filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map(p => point(p, fit));
  if (!raw.length) return { points: [], total: 0 };
  const out = [raw[0]];
  const scale = fit.width / 960;
  for (let i = 1; i < raw.length - 1; i++) {
    const a = raw[i - 1], b = raw[i], c = raw[i + 1];
    const cap = Math.min(7 * scale, length(a, b) * .22, length(b, c) * .22);
    const p = mix(b, a, length(a, b) ? cap / length(a, b) : 0);
    const q = mix(b, c, length(b, c) ? cap / length(b, c) : 0);
    out.push(p);
    for (let j = 1; j <= 5; j++) {
      const t = j / 5;
      out.push(mix(mix(p, b, t), mix(b, q, t), t));
    }
  }
  if (raw.length > 1) out.push(raw.at(-1));
  let total = 0;
  const measured = out.map((p, i) => ({ ...p, d: (total += i ? length(out[i - 1], p) : 0) }));
  return { points: measured, total };
}

export function routePoint(path, distance) {
  const pts = path.points;
  if (!pts.length) return null;
  const d = clamp(distance, 0, path.total);
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].d >= d) {
      const a = pts[i - 1], b = pts[i];
      return mix(a, b, b.d > a.d ? (d - a.d) / (b.d - a.d) : 0);
    }
  }
  return { x: pts.at(-1).x, y: pts.at(-1).y };
}

export function revealFraction(start, clock, reducedMotion = false) {
  if (reducedMotion || !Number.isFinite(start)) return 1;
  const t = clamp((clock - start) / 1.15, 0, 1);
  return t * t * (3 - 2 * t);
}

function trace(ctx, path, upto = path.total) {
  if (path.points.length < 2 || upto <= 0) return false;
  const pts = path.points;
  const d = Math.min(upto, path.total);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length && pts[i].d <= d; i++) ctx.lineTo(pts[i].x, pts[i].y);
  const end = routePoint(path, d);
  ctx.lineTo(end.x, end.y);
  return true;
}

function glow(ctx, x, y, radius, rgb, alpha) {
  if (!(radius > 0) || !(alpha > 0)) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(.38, `rgba(${rgb},${alpha * .47})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill();
}

function spark(ctx, x, y, size, alpha, color) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1); ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - size * 1.65);
  ctx.quadraticCurveTo(x + size * .26, y - size * .26, x + size, y);
  ctx.quadraticCurveTo(x + size * .26, y + size * .26, x, y + size * 1.65);
  ctx.quadraticCurveTo(x - size * .26, y + size * .26, x - size, y);
  ctx.quadraticCurveTo(x - size * .26, y - size * .26, x, y - size * 1.65);
  ctx.fill(); ctx.restore();
}

// Anchors on the real forest-map-v2 illustration, in normalized image space.
// Narrow water highlight strips avoid drawing over the trail or node medals.
export const FOREST_WATER = Object.freeze([
  { x: .118, y: .319, w: .026, h: .063, lean: -.009 },
  { x: .301, y: .393, w: .018, h: .025, lean: -.004 },
  { x: .303, y: .419, w: .019, h: .049, lean: .005 },
  { x: .263, y: .612, w: .021, h: .037, lean: -.010 },
  { x: .277, y: .745, w: .036, h: .031, lean: -.012 },
  { x: .697, y: .549, w: .024, h: .037, lean: -.009 },
]);

export const FOREST_LIGHTS = Object.freeze([
  { x: .097, y: .677, r: 23, node: 'forest-01' }, // lantern
  { x: .159, y: .515, r: 12, node: 'forest-02' },
  { x: .219, y: .507, r: 21, node: 'forest-02' }, // hollow
  { x: .237, y: .244, r: 13, node: 'forest-03' },
  { x: .323, y: .143, r: 37, node: 'forest-03', cool: true },
  { x: .348, y: .464, r: 12, node: 'forest-04' },
  { x: .441, y: .464, r: 12, node: 'forest-04', cool: true },
  { x: .385, y: .680, r: 14, node: 'forest-05' },
  { x: .486, y: .669, r: 13, node: 'forest-05' },
  { x: .576, y: .260, r: 14, node: 'forest-07' },
  { x: .637, y: .264, r: 13, node: 'forest-07' },
  { x: .776, y: .397, r: 11, node: 'forest-08' },
  { x: .715, y: .676, r: 12, node: 'forest-09' },
  { x: .853, y: .674, r: 12, node: 'forest-09' },
  { x: .880, y: .245, r: 24, node: 'forest-10' }, // old tree
]);

const FOREST_LEAVES = [ [.065,.112], [.378,.119], [.526,.124], [.691,.12], [.949,.13], [.08,.66] ];

export class WorldMapLife {
  constructor() {
    this.worldId = null;
    this.previous = new Map();
    this.reveals = new Map();
    this.routeCache = new Map();
    this.progress = null;
    this.fitKey = '';
  }

  sync(progress, clock) {
    if (progress === this.progress) return;
    const sameWorld = this.worldId === progress?.worldId;
    if (!sameWorld) { this.previous.clear(); this.reveals.clear(); }
    this.worldId = progress?.worldId || null;
    const next = new Map();
    for (const route of progress?.routes || []) {
      const key = routeKey(route);
      const lit = route.lit === true;
      if (lit && sameWorld && this.previous.get(key) === false) this.reveals.set(key, clock);
      if (!lit) this.reveals.delete(key);
      next.set(key, lit);
    }
    this.previous = next;
    this.progress = progress;
    this.routeCache.clear();
  }

  paths(fit) {
    const key = [fit.left, fit.top, fit.width, fit.height].join('|');
    if (key !== this.fitKey) { this.routeCache.clear(); this.fitKey = key; }
    return (this.progress?.routes || []).map(route => {
      const k = routeKey(route);
      if (!this.routeCache.has(k)) this.routeCache.set(k, sampleRoute(route.points, fit));
      return { route, path: this.routeCache.get(k), key: k };
    });
  }

  drawRoutes(ctx, fit, clock, reducedMotion) {
    const s = fit.width / 960;
    for (const { route, path, key } of this.paths(fit)) {
      if (path.total <= 0) continue;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // The unlit portion is always visible as a quiet, cool trail.
      ctx.strokeStyle = 'rgba(160,182,214,.32)'; ctx.lineWidth = Math.max(.8, 1.5 * s);
      ctx.setLineDash([4 * s, 7 * s]);
      if (trace(ctx, path)) ctx.stroke();
      ctx.setLineDash([]);
      if (route.lit !== true) { ctx.restore(); continue; }
      const fraction = revealFraction(this.reveals.get(key), clock, reducedMotion);
      const max = fraction * path.total;
      if (fraction >= 1) this.reveals.delete(key);
      if (max > 0 && trace(ctx, path, max)) {
        // A feathered three-layer ribbon of amber light, not a neon line.
        ctx.strokeStyle = 'rgba(255,154,56,.14)'; ctx.lineWidth = 13 * s; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,185,69,.31)'; ctx.lineWidth = 7 * s; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,219,131,.90)'; ctx.lineWidth = 2.7 * s; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,247,205,.74)'; ctx.lineWidth = .9 * s; ctx.stroke();
        if (!reducedMotion) {
          const count = clamp(Math.ceil(path.total / (43 * s)), 2, 7);
          for (let i = 0; i < count; i++) {
            const d = mod(clock * 33 * s + i * path.total / count, path.total);
            if (d >= max) continue;
            const fade = clamp(Math.min(d, max - d) / (10 * s), 0, 1);
            const p = routePoint(path, d);
            const tail = routePoint(path, Math.max(0, d - 13 * s));
            ctx.strokeStyle = `rgba(255,231,157,${.46 * fade})`; ctx.lineWidth = 2.1 * s;
            ctx.beginPath(); ctx.moveTo(tail.x, tail.y); ctx.lineTo(p.x, p.y); ctx.stroke();
            glow(ctx, p.x, p.y, 8 * s, '255,195,86', .44 * fade);
            spark(ctx, p.x, p.y, 2.05 * s, fade, '#fff5cb');
          }
          if (fraction < 1) {
            const p = routePoint(path, max);
            glow(ctx, p.x, p.y, 19 * s, '255,211,113', .62);
            spark(ctx, p.x, p.y, 4 * s, .92, '#fff9df');
          }
        }
      }
      ctx.restore();
    }
  }

  drawEnvironment(ctx, fit, clock, reducedMotion) {
    if (this.worldId !== 'forest') return;
    const t = reducedMotion ? 0 : clock;
    const s = fit.width / 960;
    const nodes = new Map((this.progress?.nodes || []).map(n => [n.id, n]));
    ctx.save(); ctx.beginPath(); ctx.rect(fit.left, fit.top, fit.width, fit.height); ctx.clip();
    // Flow is restricted to hand-placed strips directly on the painted waterfalls.
    if (!reducedMotion) FOREST_WATER.forEach((f, index) => {
      ctx.save();
      const p = point([f.x, f.y], fit), w = f.w * fit.width, h = f.h * fit.height, dx = f.lean * fit.width;
      ctx.beginPath(); ctx.moveTo(p.x - w * .5, p.y); ctx.lineTo(p.x + w * .5, p.y);
      ctx.lineTo(p.x + dx + w * .39, p.y + h); ctx.lineTo(p.x + dx - w * .39, p.y + h); ctx.closePath(); ctx.clip();
      ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const q = mod(t * (.78 + (i % 3) * .12) + i * .29 + index * .16, 1);
        const x = p.x + (i / 6 - .5) * w * .85 + dx * q;
        const y = p.y + q * h;
        const fade = Math.sin(q * Math.PI);
        ctx.strokeStyle = `rgba(159,239,255,${.24 * fade})`; ctx.lineWidth = Math.max(.55, 1.25 * s);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * .12, y + h * .21); ctx.stroke();
      }
      ctx.restore();
      const ripple = mod(t * .6 + index * .29, 1);
      ctx.save(); ctx.strokeStyle = `rgba(129,218,250,${.22 * Math.sin(Math.PI * ripple)})`;
      ctx.lineWidth = Math.max(.5, s);
      ctx.beginPath(); ctx.ellipse(p.x + dx, p.y + h, w * (.3 + ripple * .44), h * (.045 + ripple * .08), 0, 0, TAU); ctx.stroke(); ctx.restore();
    });
    // Local lanterns and mushrooms breathe; only reached areas receive gold.
    FOREST_LIGHTS.forEach((a, i) => {
      const node = nodes.get(a.node);
      if (!reached(node)) return;
      const p = point([a.x, a.y], fit);
      const breathe = reducedMotion ? .83 : .76 + .24 * Math.sin(t * (1.15 + i % 3 * .13) + i * 1.4);
      glow(ctx, p.x, p.y, a.r * s, a.cool ? '119,235,215' : '255,197,90', .30 * breathe);
      if (!reducedMotion && i % 2 === 0) {
        const q = mod(t * .22 + i * .31, 1);
        const x = p.x + Math.sin(q * TAU + i) * 9 * s;
        const y = p.y - q * 23 * s;
        const fade = Math.sin(q * Math.PI);
        glow(ctx, x, y, 5 * s, '255,213,124', .28 * fade);
        spark(ctx, x, y, 1.4 * s, .68 * fade, '#ffeabc');
      }
    });
    // A few hand-drawn drifting leaf silhouettes, confined to canopy margins.
    // They're tiny foreground details, not a second layer of confetti.
    if (!reducedMotion) FOREST_LEAVES.forEach((a, i) => {
      const base = point(a, fit);
      const q = mod(t * (.088 + i % 2 * .013) + i * .193, 1);
      const x = base.x + (Math.sin(q * TAU + i) * 11 + q * 13) * s;
      const y = base.y + q * 29 * s;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(q * TAU * 1.5 + i) * 1.18 + i * .2);
      ctx.globalAlpha = .47 * Math.sin(q * Math.PI);
      ctx.fillStyle = i % 3 === 0 ? '#bcb6ed' : '#76bfae';
      ctx.beginPath(); ctx.moveTo(-3.2 * s,0);
      ctx.quadraticCurveTo(-.6 * s,-3.3 * s,4.7 * s,-.9 * s);
      ctx.quadraticCurveTo(2.5 * s,3.8 * s,-3.2 * s,0);ctx.fill();
      ctx.strokeStyle='#cbe9c8';ctx.lineWidth=.55*s;ctx.beginPath();ctx.moveTo(-3*s,0);ctx.lineTo(3*s,-.7*s);ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  drawNodeAura(ctx, node, pos, fit, clock, reducedMotion, visual = 58) {
    if (!reached(node)) return;
    const s = fit.width / 960;
    const t = reducedMotion ? 0 : clock;
    const r = visual * s * .62;
    const pulse = reducedMotion ? .8 : .76 + .24 * Math.sin(t * 1.7 + node.x * 17);
    const rgb = node.status === 'completed' ? '255,193,90' : '139,234,203';
    glow(ctx, pos.x, pos.y, r * 1.5, rgb, .29 * pulse);
    if (node.status !== 'completed' || reducedMotion) return;
    for (let i = 0; i < 2; i++) {
      const phase = mod(t * .17 + i * .5 + node.x, 1);
      const a = phase * TAU;
      spark(ctx, pos.x + Math.cos(a) * r * .96, pos.y + Math.sin(a) * r * .78, 1.9 * s, .65 * pulse, '#fff1be');
    }
  }

  drawSelection(ctx, node, pos, fit, clock, reducedMotion, visual = 58) {
    if (!node) return;
    const s = fit.width / 960;
    const t = reducedMotion ? 0 : clock;
    const active = reached(node);
    const rgb = active ? '255,218,131' : '177,185,222';
    const r = visual * s * .65;
    const pulse = reducedMotion ? 1 : .86 + .14 * Math.sin(t * 2.2);
    glow(ctx, pos.x, pos.y, r * 1.47, rgb, active ? .21 * pulse : .095);
    ctx.save(); ctx.translate(pos.x, pos.y); ctx.lineCap = 'round';
    // Four gently orbiting curved filigree segments. Keep the medal and label clear.
    ctx.strokeStyle = `rgba(${rgb},${active ? .92 * pulse : .74})`;
    ctx.lineWidth = Math.max(1.2, 1.9 * s);
    const angle = -Math.PI * .5 + (reducedMotion ? 0 : .13 * Math.sin(t * .8));
    for (let i = 0; i < 4; i++) {
      const a = angle + i * TAU / 4;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.01, r * .88, 0, a + .19, a + .95); ctx.stroke();
      const px = Math.cos(a + 1.04) * r, py = Math.sin(a + 1.04) * r * .88;
      ctx.save(); ctx.translate(px, py); ctx.rotate(a + .8);
      ctx.fillStyle = active ? '#b9dfb1' : '#9d9cbb'; ctx.globalAlpha = .82;
      ctx.beginPath(); ctx.moveTo(-3 * s, 0); ctx.quadraticCurveTo(0, -4 * s, 6 * s, 0); ctx.quadraticCurveTo(0, 4 * s, -3 * s, 0); ctx.fill(); ctx.restore();
    }
    if (active && !reducedMotion) for (let i = 0; i < 3; i++) {
      const a = t * .66 + i * TAU / 3;
      spark(ctx, Math.cos(a) * r * 1.17, Math.sin(a) * r, 2.3 * s, .64 + .24 * Math.sin(t * 2 + i), '#fff4cc');
    }
    // Static crown of light or muted diamond, never implies unlock on locked nodes.
    spark(ctx, 0, -r * 1.02, 3.5 * s, .98, active ? '#fff0bd' : '#c1c6df');
    ctx.restore();
  }
}
