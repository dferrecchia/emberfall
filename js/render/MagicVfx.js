import { CONFIG } from '../config.js';
import { EmberVFX } from '../../assets/shared/vfx/ember-vfx.js';

/** Visual-only magic effects. Gameplay supplies positions, radii, charge and timing. */
export class MagicVfx {
  constructor() {
    this.engine = null;
    this.ready = false;
    this.reducedMotion = false;
  }

  async bind(assets) {
    const images = {
      magic: assets?.get?.('vfx-magic') || null,
      particles: assets?.get?.('vfx-particles') || null,
    };
    this.engine = new EmberVFX({
      base: 'assets/shared/vfx/',
      reducedMotion: this.reducedMotion,
      maxParticles: CONFIG.vfx?.maxParticles ?? 220,
      maxEffects: CONFIG.vfx?.maxEffects ?? 40,
      images: images.magic && images.particles ? images : null,
      manifest: assets?.vfxManifest || null,
    });
    const loaded = await this.engine.ready;
    this.ready = Boolean(loaded?.every?.(Boolean) || (images.magic && images.particles));
    return this.ready;
  }

  setReducedMotion(value) {
    this.reducedMotion = Boolean(value);
    this.engine?.setReducedMotion(this.reducedMotion);
  }

  reset() {
    this.engine?.reset();
  }

  setCharge(data) {
    this.engine?.setCharge(data);
  }

  emit(type, data) {
    return this.engine?.emit(type, data) || false;
  }

  update(dt) {
    this.engine?.update(dt);
  }

  drawWorld(ctx, camera) {
    if (!this.engine) return;
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    this.engine.drawWorld(ctx);
    ctx.restore();
  }

  drawScreen(ctx, width, height) {
    this.engine?.drawScreen(ctx, width, height);
  }
}

export function viewportMegaRadius(cx, cy, view) {
  const corners = [
    [view.x, view.y],
    [view.x + view.w, view.y],
    [view.x, view.y + view.h],
    [view.x + view.w, view.y + view.h],
  ];
  let radius = 0;
  for (const [x, y] of corners) {
    radius = Math.max(radius, Math.hypot(x - cx, y - cy));
  }
  return radius;
}

export function beamVisual(beam, facing) {
  if (!beam) return null;
  const originX = facing >= 0 ? beam.x : beam.x + beam.w;
  const xEnd = facing >= 0 ? beam.x + beam.w : beam.x;
  return {
    x: originX,
    y: beam.y + beam.h / 2,
    xEnd,
    height: beam.h,
  };
}
