const bakedCache = new WeakMap();
const STABLE_PIVOT_X = 89;

export function sanctuaryScale(manifest) {
  return manifest?.recommendedScale || 0.41509433962264153;
}

export function sanctuaryLightWorld(flame, manifest) {
  const scale = sanctuaryScale(manifest);
  const blend = flame.animator?.blend?.(manifest);
  const frameA = manifest?.frames?.[blend?.frameA ?? flame.animator?.frameIndex ?? 0] || manifest?.frames?.[0];
  const frameB = manifest?.frames?.[blend?.frameB ?? blend?.frameA ?? 0] || frameA;
  const t = blend?.blend ?? 0;
  const anchorA = localLight(frameA);
  const anchorB = localLight(frameB);
  return {
    x: flame.x + (anchorA.x + (anchorB.x - anchorA.x) * t) * scale,
    y: flame.y + (anchorA.y + (anchorB.y - anchorA.y) * t) * scale,
  };
}

function localLight(frame) {
  const pivotY = frame?.pivot?.y ?? 222;
  const anchor = frame?.lightAnchor || { x: 89, y: 144 };
  return {
    x: (anchor.x - STABLE_PIVOT_X),
    y: (anchor.y - pivotY),
  };
}

export function drawSanctuary(ctx, flame, camera, assets, near) {
  const manifest = assets?.sanctuaryManifest;
  const image = assets?.get('sanctuary');
  if (!assets?.sanctuaryReady || !manifest || !image || !flame.animator) {
    drawSanctuaryFallback(ctx, flame, camera, near);
    return false;
  }

  const baked = bakedFrames(image, manifest);
  const blend = flame.animator.blend(manifest);
  const frameA = baked[blend.frameA];
  const frameB = baked[blend.frameB];
  if (!frameA) {
    drawSanctuaryFallback(ctx, flame, camera, near);
    return false;
  }

  const baseX = flame.x - camera.x;
  const baseY = flame.y - camera.y;
  const light = sanctuaryLightWorld(flame, manifest);
  const lx = light.x - camera.x;
  const ly = light.y - camera.y;
  const glow = flame.glow;
  const pulse = 1 + Math.sin(flame.anim * 2.1) * 0.035 * glow;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (glow > 0.04) {
    const radius = (36 + glow * 72) * pulse;
    const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, radius);
    halo.addColorStop(0, `rgba(255, 236, 180, ${0.22 + glow * 0.32})`);
    halo.addColorStop(0.38, `rgba(255, 186, 80, ${0.12 + glow * 0.16})`);
    halo.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, ly, radius, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const radius = 16;
    const halo = ctx.createRadialGradient(lx, ly + 8, 2, lx, ly + 8, radius);
    halo.addColorStop(0, 'rgba(120, 90, 160, 0.12)');
    halo.addColorStop(1, 'rgba(80, 60, 120, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, ly + 8, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(baseX, baseY);
  drawBaked(ctx, frameA, 1);
  if (frameB && blend.blend > 0.001 && blend.frameB !== blend.frameA) {
    drawBaked(ctx, frameB, blend.blend);
  }

  if (flame.spark > 0) {
    const t = flame.spark;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = t;
    const sparkR = 4 + (1 - t) * 10;
    const spark = ctx.createRadialGradient(lx - baseX, ly - baseY, 0, lx - baseX, ly - baseY, sparkR);
    spark.addColorStop(0, 'rgba(255, 252, 235, 0.95)');
    spark.addColorStop(0.4, 'rgba(255, 215, 107, 0.7)');
    spark.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = spark;
    ctx.beginPath();
    ctx.arc(lx - baseX, ly - baseY, sparkR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return true;
}

export function drawSanctuaryRite(ctx, flame, camera, manifest) {
  const rite = flame.rite;
  if (!rite || rite.phase === 'done') return;
  if (rite.phase !== 'trail') return;

  const t = Math.max(0, Math.min(1, rite.time / rite.duration));
  const head = trailPoint(rite, t);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  const steps = 24;
  for (let i = 0; i <= steps; i += 1) {
    const u = (i / steps) * t;
    const p = trailPoint(rite, u);
    const x = p.x - camera.x;
    const y = p.y - camera.y;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = `rgba(255, 186, 70, ${0.28 + t * 0.22})`;
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = `rgba(255, 244, 210, ${0.7 + t * 0.25})`;
  ctx.lineWidth = 3.4;
  ctx.stroke();

  const beads = 7;
  for (let i = 0; i < beads; i += 1) {
    const u = Math.max(0, t - i * 0.07);
    const p = trailPoint(rite, u);
    const fade = 1 - i / beads;
    const r = 3.2 + fade * 4.4;
    ctx.fillStyle = `rgba(255, 230, 150, ${0.18 + fade * 0.55})`;
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const hx = head.x - camera.x;
  const hy = head.y - camera.y;
  const orb = ctx.createRadialGradient(hx, hy, 0, hx, hy, 16);
  orb.addColorStop(0, 'rgba(255, 252, 235, 0.98)');
  orb.addColorStop(0.4, 'rgba(255, 215, 107, 0.82)');
  orb.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(hx, hy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSanctuaryWave(ctx, wave, camera) {
  if (!wave) return;
  const x = wave.x - camera.x;
  const y = wave.y - camera.y;
  const t = 1 - wave.life / wave.maxLife;
  const fade = (1 - t) * (1 - t);
  const r = wave.radius * (0.12 + t * 0.88);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const fill = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
  fill.addColorStop(0, `rgba(255, 236, 180, ${0.1 * fade})`);
  fill.addColorStop(0.7, `rgba(255, 196, 90, ${0.08 * fade})`);
  fill.addColorStop(1, 'rgba(255, 170, 70, 0)');
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 230, 160, ${0.55 * fade})`;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(255, 252, 235, ${0.28 * fade})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function trailPoint(rite, t) {
  const u = Math.max(0, Math.min(1, t));
  const inv = 1 - u;
  return {
    x: inv * inv * rite.fromX + 2 * inv * u * rite.cx + u * u * rite.toX,
    y: inv * inv * rite.fromY + 2 * inv * u * rite.cy + u * u * rite.toY,
  };
}

function bakedFrames(image, manifest) {
  let pack = bakedCache.get(image);
  if (pack) return pack;
  const scale = sanctuaryScale(manifest);
  pack = manifest.frames.map((frame) => {
    const pads = haloPads(manifest, frame);
    const srcX = frame.x - pads.left;
    const srcW = frame.w + pads.left + pads.right;
    const w = Math.max(1, Math.ceil(srcW * scale * 2));
    const h = Math.max(1, Math.ceil(frame.h * scale * 2));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const bake = canvas.getContext('2d');
    bake.imageSmoothingEnabled = true;
    bake.imageSmoothingQuality = 'high';
    bake.drawImage(image, srcX, frame.y, srcW, frame.h, 0, 0, w, h);
    maskHaloRadially(bake, w, h, frame, pads, scale);
    return {
      canvas,
      pivotX: (STABLE_PIVOT_X + pads.left) * scale,
      pivotY: frame.pivot.y * scale,
      drawW: srcW * scale,
      drawH: frame.h * scale,
      lightAnchor: frame.lightAnchor,
      pivot: frame.pivot,
    };
  });
  bakedCache.set(image, pack);
  return pack;
}

function haloPads(manifest, frame) {
  const maxPad = 22;
  let left = Math.min(maxPad, frame.x);
  let right = Math.min(maxPad, Math.max(0, (manifest.width || 1374) - (frame.x + frame.w)));
  const prev = manifest.frames[frame.index - 1];
  const next = manifest.frames[frame.index + 1];
  if (prev && prev.row === frame.row) {
    left = Math.min(left, Math.max(0, Math.floor((frame.x - (prev.x + prev.w)) / 2) - 1));
  }
  if (next && next.row === frame.row) {
    right = Math.min(right, Math.max(0, Math.floor((next.x - (frame.x + frame.w)) / 2) - 1));
  }
  return { left, right };
}

function maskHaloRadially(ctx, w, h, frame, pads, scale) {
  const bakeScale = scale * 2;
  const cx = (pads.left + (frame.lightAnchor?.x ?? 89)) * bakeScale;
  const cy = (frame.lightAnchor?.y ?? 144) * bakeScale;
  const flameKeep = 20 * bakeScale;
  const inner = 28 * bakeScale;
  const outer = 58 * bakeScale;
  const edgeFade = Math.max(8, Math.round(12 * bakeScale));
  const image = ctx.getImageData(0, 0, w, h);
  const data = image.data;

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      const srcA = data[i + 3];
      if (srcA === 0) continue;

      const dist = Math.hypot(x - cx, y - cy);
      const solid = isLanternSolid(data[i], data[i + 1], data[i + 2], srcA, dist, flameKeep);
      let alpha = 1;
      if (!solid) {
        alpha *= 1 - smoothstep((dist - inner) / Math.max(1, outer - inner));
        const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
        alpha *= smoothstep(edge / edgeFade);
        alpha *= 0.18;
      } else {
        const edge = Math.min(x, w - 1 - x);
        if (edge < edgeFade) alpha *= smoothstep(edge / edgeFade);
      }

      if (alpha >= 0.999) continue;
      data[i + 3] = Math.round(srcA * Math.max(0, alpha));
    }
  }
  ctx.putImageData(image, 0, 0);
}

function isLanternSolid(r, g, b, a, dist, flameKeep) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  if (a >= 80 && sat >= 0.3) return true;
  if (a >= 200 && max < 150) return true;
  if (a >= 180 && dist <= flameKeep && max >= 170) return true;
  return false;
}

function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function drawBaked(ctx, frame, alpha) {
  ctx.globalAlpha = alpha;
  ctx.drawImage(frame.canvas, -frame.pivotX, -frame.pivotY, frame.drawW, frame.drawH);
  ctx.globalAlpha = 1;
}

function drawSanctuaryFallback(ctx, flame, camera, near) {
  const x = flame.x - camera.x;
  const y = flame.y - camera.y;
  ctx.fillStyle = '#5A4030';
  ctx.fillRect(x - 10, y - 28, 20, 28);
  ctx.fillStyle = '#C9A36A';
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 28);
  ctx.lineTo(x, y - 44);
  ctx.lineTo(x + 16, y - 28);
  ctx.fill();
  if (flame.lit && flame.glow > 0.2) {
    ctx.fillStyle = '#FFD76B';
    ctx.beginPath();
    ctx.ellipse(x, y - 48, 7, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
