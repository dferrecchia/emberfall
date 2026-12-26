const bakedCache = new WeakMap();

export function drawPickupSprite(ctx, pickup, camera, assets) {
  if (pickup.visualDone) return false;
  const manifest = assets?.pickupManifest;
  const sheet = manifest?.pickups?.[pickup.type];
  const image = assets?.get(`pickup-${pickup.type}`);
  if (!assets?.pickupReady || !sheet || !image || !pickup.animator) return false;

  const baked = bakedFrames(image, sheet);
  const anim = sheet.animations[pickup.animator.state] || sheet.animations.idle;
  const bob = pickup.alive ? Math.sin(pickup.anim * 1.55) * 0.85 : 0;
  const pulse = pickup.alive ? 1 + Math.sin(pickup.anim * 2.2) * 0.012 : 1;
  const cx = pickup.x + pickup.w / 2 - camera.x;
  const cy = pickup.y + pickup.h / 2 - camera.y + bob;
  const blend = frameBlend(pickup.animator, anim);

  ctx.save();
  ctx.translate(cx, cy);
  if (pickup.animator.state === 'absorb') {
    const natural = sheet.travelFacing === 'left' ? Math.PI : 0;
    ctx.rotate(pickup.trailAngle - natural);
  }
  ctx.scale(pulse, pulse);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const glowScale = pickup.animator.state === 'collect' ? 0.92 : pickup.animator.state === 'absorb' ? 0.58 : 0.38;
  const glowR = (sheet.targetHeight || 28) * glowScale;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
  glow.addColorStop(0, pickup.value >= 50 ? 'rgba(255,244,210,0.24)' : 'rgba(255,215,107,0.18)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  const frameA = baked[blend.frameA];
  const frameB = baked[blend.frameB];
  if (!frameA) {
    ctx.restore();
    return false;
  }

  drawBaked(ctx, frameA, 1);
  if (frameB && blend.blend > 0.001 && blend.frameB !== blend.frameA) {
    drawBaked(ctx, frameB, blend.blend);
  }

  if (pickup.flash > 0) {
    const t = pickup.flash / 0.22;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(255,244,210,${0.72 * t})`;
    ctx.beginPath();
    ctx.arc(0, 0, 14 + (1 - t) * 28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return true;
}

function bakedFrames(image, sheet) {
  let pack = bakedCache.get(image);
  if (pack) return pack;
  const scale = sheet.recommendedScale;
  pack = sheet.frames.map((frame) => {
    const w = Math.max(1, Math.ceil(frame.w * scale * 2));
    const h = Math.max(1, Math.ceil(frame.h * scale * 2));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const bake = canvas.getContext('2d');
    bake.imageSmoothingEnabled = true;
    bake.imageSmoothingQuality = 'high';
    bake.drawImage(image, frame.x, frame.y, frame.w, frame.h, 0, 0, w, h);
    return {
      canvas,
      pivotX: frame.pivot.x * scale,
      pivotY: frame.pivot.y * scale,
      drawW: frame.w * scale,
      drawH: frame.h * scale,
    };
  });
  bakedCache.set(image, pack);
  return pack;
}

function drawBaked(ctx, frame, alpha) {
  ctx.globalAlpha = alpha;
  ctx.drawImage(frame.canvas, -frame.pivotX, -frame.pivotY, frame.drawW, frame.drawH);
}

function frameBlend(animator, anim) {
  const frames = anim.frames;
  const fps = anim.fps || 8;
  const t = animator.time * fps;
  if (anim.loop) {
    const i = Math.floor(t);
    const raw = t - i;
    return {
      frameA: frames[((i % frames.length) + frames.length) % frames.length],
      frameB: frames[(((i + 1) % frames.length) + frames.length) % frames.length],
      blend: raw * raw * (3 - 2 * raw),
    };
  }
  const i = Math.min(frames.length - 1, Math.max(0, Math.floor(t)));
  const next = Math.min(frames.length - 1, i + 1);
  const raw = next === i ? 0 : Math.min(1, t - i);
  return {
    frameA: frames[i],
    frameB: frames[next],
    blend: raw * raw * (3 - 2 * raw),
  };
}
