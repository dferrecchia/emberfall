import { CONFIG, clamp, lerp } from '../config.js?v=bg1';

function hash(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

export function coverScale(viewW, viewH, imgW, imgH, mode = 'coverHeight') {
  if (!imgW || !imgH) return 1;
  if (mode === 'cover') return Math.max(viewW / imgW, viewH / imgH);
  return viewH / imgH;
}

export function tileWidth(imgW, scale) {
  return Math.max(1, imgW * scale);
}

export function visibleTileRange(offset, tileW, viewW) {
  const width = Math.max(1, tileW);
  const start = Math.floor(offset / width) - 1;
  const end = Math.ceil((offset + viewW) / width) + 1;
  return { start, end };
}

export function isMirroredTile(index) {
  return ((index % 2) + 2) % 2 === 1;
}

export function flameAmbientTarget(lit, total) {
  if (!total || total <= 0) return 0;
  return clamp(lit / total, 0, 1);
}

export function approach(current, target, dt, seconds) {
  const tau = Math.max(0.05, (seconds || 1.8) / 3);
  const k = 1 - Math.exp(-Math.max(0, dt) / tau);
  return lerp(current, target, k);
}

export function parseGlowColor(hex, alpha) {
  const raw = String(hex || '#91daca').replace('#', '');
  const n = raw.length === 3
    ? raw.split('').map((c) => c + c).join('')
    : raw.padEnd(6, '0').slice(0, 6);
  const r = parseInt(n.slice(0, 2), 16) || 145;
  const g = parseInt(n.slice(2, 4), 16) || 218;
  const b = parseInt(n.slice(4, 6), 16) || 202;
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Data-driven parallax backgrounds for the active world.
 * Layers scroll from camera position, repeat mirrored on X, and never collide.
 */
export class ParallaxSystem {
  constructor() {
    this.worldId = null;
    this.manifest = null;
    this.layers = [];
    this.ready = false;
    this.time = 0;
    this.ambient = 0;
    this.targetAmbient = 0;
    this.reducedFx = false;
    this.viewW = CONFIG.canvas.width;
    this.viewH = CONFIG.canvas.height;
    this.mask = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    this.maskCtx = this.mask ? this.mask.getContext('2d') : null;
    this._resizeMask();
    this._initAtmosphere();
  }

  setReducedFx(value) {
    this.reducedFx = Boolean(value);
  }

  resetAmbient() {
    this.ambient = 0;
    this.targetAmbient = 0;
  }

  setFlameProgress(lit, total) {
    this.targetAmbient = flameAmbientTarget(lit, total);
  }

  bind(worldDef, assets) {
    const worldId = worldDef?.id || null;
    const manifest = assets?.parallaxManifest;
    if (!worldId || !assets?.parallaxReady || !manifest?.layers?.length) {
      this.ready = false;
      this.layers = [];
      this.manifest = null;
      this.worldId = worldId;
      return false;
    }
    if (manifest.worldId && manifest.worldId !== worldId) {
      this.ready = false;
      return false;
    }
    if (this.ready && this.worldId === worldId && this.manifest === manifest) return true;

    const layers = [];
    for (const layer of manifest.layers) {
      const image = assets.backgroundImage(worldId, layer.id);
      if (!image?.naturalWidth) {
        this.ready = false;
        this.layers = [];
        return false;
      }
      layers.push({
        id: layer.id,
        file: layer.file,
        speed: Number(layer.speed) || 0,
        opacity: layer.opacity == null ? 1 : Number(layer.opacity),
        pass: layer.pass || 'background',
        image,
      });
    }
    this.worldId = worldId;
    this.manifest = manifest;
    this.layers = layers;
    this.ready = layers.length > 0;
    return this.ready;
  }

  update(dt) {
    const step = Math.min(0.05, Math.max(0, dt || 0));
    this.time += step;
    const seconds = this.manifest?.lighting?.transitionSeconds ?? 1.8;
    this.ambient = approach(this.ambient, this.targetAmbient, step, seconds);
  }

  drawBackground(ctx, camera) {
    if (!this.ready) return false;
    const viewW = this.viewW;
    const viewH = this.viewH;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, viewW, viewH);
    ctx.clip();
    ctx.fillStyle = '#10182c';
    ctx.fillRect(0, 0, viewW, viewH);

    for (const layer of this.layers) {
      if (layer.pass === 'foreground') continue;
      this._drawLayer(ctx, layer, camera, viewW, viewH);
    }

    this._drawFog(ctx, camera, viewW, viewH, 0.72);
    this._drawMotes(ctx, camera, viewW, viewH, 0.55);
    this._drawAmbientWash(ctx, viewW, viewH);
    ctx.restore();
    return true;
  }

  drawForeground(ctx, camera) {
    if (!this.ready) return;
    const layer = this.layers.find((item) => item.pass === 'foreground');
    if (!layer) return;
    const viewW = this.viewW;
    const viewH = this.viewH;
    const mask = this.mask;
    const mctx = this.maskCtx;
    if (!mask || !mctx) {
      this._drawLayer(ctx, layer, camera, viewW, viewH, 0.42);
      return;
    }

    this._resizeMask();
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, viewW, viewH);
    mctx.save();
    mctx.beginPath();
    mctx.rect(0, 0, viewW, viewH);
    mctx.clip();
    this._drawLayer(mctx, layer, camera, viewW, viewH, 0.78);
    this._fadePlayfield(mctx, viewW, viewH);
    mctx.restore();

    ctx.save();
    ctx.drawImage(mask, 0, 0);
    ctx.restore();
  }

  _drawLayer(ctx, layer, camera, viewW, viewH, opacityScale = 1) {
    const img = layer.image;
    const scale = coverScale(
      viewW,
      viewH,
      img.naturalWidth,
      img.naturalHeight,
      this.manifest?.scaleMode || 'coverHeight',
    );
    const dw = tileWidth(img.naturalWidth, scale);
    const dh = img.naturalHeight * scale;
    const dy = (viewH - dh) * 0.5;
    const offset = (camera?.x || 0) * layer.speed;
    const { start, end } = visibleTileRange(offset, dw, viewW);
    const vitality = 0.9 + this.ambient * 0.1;
    ctx.save();
    ctx.globalAlpha = clamp(layer.opacity * opacityScale * vitality, 0, 1);
    ctx.imageSmoothingEnabled = true;
    for (let i = start; i < end; i += 1) {
      const x = i * dw - offset;
      if (x + dw < -1 || x > viewW + 1) continue;
      if (isMirroredTile(i)) {
        ctx.save();
        ctx.translate(x + dw, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, dw + 1, dh);
        ctx.restore();
      } else {
        ctx.drawImage(img, x, dy, dw + 1, dh);
      }
    }
    ctx.restore();
  }

  _drawAmbientWash(ctx, viewW, viewH) {
    const lighting = this.manifest?.lighting || {};
    const darkStart = lighting.darkOverlayStart ?? 0.26;
    const darkEnd = lighting.darkOverlayEnd ?? 0.02;
    const darkness = lerp(darkStart, darkEnd, this.ambient);
    ctx.fillStyle = `rgba(9, 10, 28, ${darkness})`;
    ctx.fillRect(0, 0, viewW, viewH);

    const glowMax = lighting.glowOpacityMax ?? 0.13;
    if (this.ambient > 0.01) {
      const glow = ctx.createRadialGradient(viewW * 0.5, viewH * 0.72, 0, viewW * 0.5, viewH * 0.72, viewW * 0.72);
      glow.addColorStop(0, parseGlowColor(lighting.glowColor, glowMax * this.ambient));
      glow.addColorStop(1, parseGlowColor(lighting.glowColor, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.fillStyle = `rgba(255, 214, 140, ${0.035 * this.ambient})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  _drawFog(ctx, camera, viewW, viewH, strength) {
    const camX = camera?.x || 0;
    const mistBoost = 0.7 + this.ambient * 0.45;
    for (let i = 0; i < this.fogBands.length; i += 1) {
      const band = this.fogBands[i];
      const y = band.y * viewH + Math.sin(this.time * band.wobble + band.phase) * 8;
      const drift = camX * band.speed;
      ctx.save();
      ctx.globalAlpha = band.alpha * strength * mistBoost;
      const g = ctx.createLinearGradient(0, y - band.h * viewH * 0.5, 0, y + band.h * viewH * 0.5);
      g.addColorStop(0, 'rgba(92, 167, 172, 0)');
      g.addColorStop(0.5, 'rgba(126, 196, 198, 1)');
      g.addColorStop(1, 'rgba(92, 167, 172, 0)');
      ctx.fillStyle = g;
      for (let k = -1; k < 4; k += 1) {
        const x = ((k * 280 - drift) % (viewW + 280) + (viewW + 280)) % (viewW + 280) - 140;
        ctx.beginPath();
        ctx.ellipse(x + 140, y, 210 + band.spread, 28 + band.h * 40, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawMotes(ctx, camera, viewW, viewH, strength) {
    const camX = camera?.x || 0;
    const count = this.reducedFx ? Math.ceil(this.motes.length * 0.4) : this.motes.length;
    const warm = this.ambient > 0.55;
    ctx.save();
    for (let i = 0; i < count; i += 1) {
      const p = this.motes[i];
      const parallax = 0.08 + p.layer * 0.05;
      const drift = this.time * (5 + p.r * 3.2) * p.drift;
      const x = ((p.x * viewW - camX * parallax + drift) % viewW + viewW) % viewW;
      const y = (p.y * 0.78 + 0.1) * viewH
        + Math.sin(this.time * (0.55 + p.drift * 0.35) + p.phase) * (8 + p.layer * 3)
        + Math.sin(this.time * 0.23 + p.phase * 1.7) * 5;
      const pulse = 0.55 + 0.45 * Math.sin(this.time * (1.1 + p.drift * 0.4) + p.phase);
      const alpha = (0.12 + this.ambient * 0.32) * strength * pulse;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = warm ? '#ffe6a9' : '#9de9d9';
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.28;
      ctx.beginPath();
      ctx.arc(x, y, p.r * 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _fadePlayfield(ctx, viewW, viewH) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const center = ctx.createLinearGradient(0, 0, 0, viewH);
    center.addColorStop(0, 'rgba(0,0,0,0.18)');
    center.addColorStop(0.16, 'rgba(0,0,0,0)');
    center.addColorStop(0.62, 'rgba(0,0,0,0)');
    center.addColorStop(0.78, 'rgba(0,0,0,0.28)');
    center.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = center;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  _resizeMask() {
    if (!this.mask) return;
    if (this.mask.width !== this.viewW || this.mask.height !== this.viewH) {
      this.mask.width = this.viewW;
      this.mask.height = this.viewH;
    }
  }

  _initAtmosphere() {
    this.motes = Array.from({ length: 46 }, (_, i) => ({
      x: hash(i * 1.91 + 0.3),
      y: hash(i * 2.73 + 1.7),
      phase: i * 2.17 + hash(i * 0.61) * 4,
      r: 0.65 + (i % 5) * 0.22,
      drift: 0.45 + hash(i * 4.2) * 0.9,
      layer: i % 3,
    }));
    this.fogBands = [
      { y: 0.4, h: 0.16, speed: 0.07, alpha: 0.055, wobble: 0.31, phase: 0.4, spread: 20 },
      { y: 0.57, h: 0.2, speed: 0.13, alpha: 0.07, wobble: 0.22, phase: 1.8, spread: 48 },
      { y: 0.73, h: 0.18, speed: 0.2, alpha: 0.05, wobble: 0.17, phase: 3.1, spread: 12 },
    ];
  }
}
