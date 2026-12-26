import { lightLevelOf } from '../systems/LightEnergy.js';

const SPRITE_SCALE = 0.3;
const warpScratch = typeof document !== 'undefined' ? document.createElement('canvas') : null;
const warpScratchCtx = warpScratch ? warpScratch.getContext('2d') : null;
const warpOut = typeof document !== 'undefined' ? document.createElement('canvas') : null;
const warpOutCtx = warpOut ? warpOut.getContext('2d') : null;
const spriteScratch = typeof document !== 'undefined' ? document.createElement('canvas') : null;
const spriteScratchCtx = spriteScratch ? spriteScratch.getContext('2d') : null;

function glowColor(energy) {
  if (energy <= 0) return 'rgba(80,40,20,0.22)';
  const level = lightLevelOf(energy);
  if (level === 4) return 'rgba(117,223,255,0.42)';
  if (level === 3) return 'rgba(255,215,107,0.4)';
  if (level === 2) return 'rgba(255,149,73,0.38)';
  return 'rgba(255,120,70,0.34)';
}

export function drawEmber(ctx, ember, energy, camera, time, assets, entryPose = null) {
  if (!assets?.emberReady || !assets.manifest || !ember.animator) return;
  if (entryPose && entryPose.alpha <= 0) return;

  const animator = ember.animator;
  const sheetFile = animator.sheetFile(assets.manifest);
  const image = assets.emberSheet(sheetFile);
  const sheet = assets.manifest.sheets[sheetFile];
  const frame = sheet?.frames[animator.frameIndex];
  if (!image || !frame) return;

  const level = lightLevelOf(energy);
  const feetX = ember.x + ember.w / 2 - camera.x;
  const feetY = ember.y + ember.h - camera.y;
  const charging = ember.charging ? 1 + ember.chargeRatio() * 0.16 : 1;
  const hurt = ember.invuln > 0 && Math.floor(time * 18) % 2 === 0;
  const collectPulse = ember.collectPulse > 0 ? 1 + Math.sin((1 - ember.collectPulse / 0.28) * Math.PI) * 0.18 : 1;
  const scale = SPRITE_SCALE;
  const poseScale = entryPose && Number.isFinite(entryPose.scale) ? entryPose.scale : 1;
  const poseAlpha = entryPose && Number.isFinite(entryPose.alpha) ? entryPose.alpha : 1;

  ctx.save();
  ctx.translate(feetX, feetY);
  ctx.scale(ember.facing * poseScale, poseScale);
  if (hurt) ctx.globalAlpha = 0.55;
  if (ember.extinguishing) ctx.globalAlpha = animator.extinguishAlpha;
  else if (energy <= 0) ctx.globalAlpha = 0.78;
  ctx.globalAlpha *= poseAlpha;

  const glowR = (energy <= 0 ? 16 : 20 + level * 7) * charging * collectPulse;
  const glow = ctx.createRadialGradient(0, -28, 3, 0, -28, glowR);
  glow.addColorStop(0, glowColor(energy));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -28, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const bodyAlpha = ctx.globalAlpha;
  drawEmberSprite(ctx, image, frame, scale, bodyAlpha, time, ember, energy);
  ctx.globalAlpha = bodyAlpha;

  ctx.restore();
}

function drawEmberFrame(ctx, image, frame, scale, alpha) {
  if (!frame) return;
  ctx.globalAlpha = alpha;
  ctx.drawImage(
    image,
    frame.x,
    frame.y,
    frame.w,
    frame.h,
    -frame.pivot.x * scale,
    -frame.pivot.y * scale,
    frame.w * scale,
    frame.h * scale,
  );
}

function drawEmberSprite(ctx, image, frame, scale, alpha, time, ember, energy) {
  if (!frame) return;
  const destW = frame.w * scale;
  const destH = frame.h * scale;
  const pad = 12;
  const scratchW = destW + pad * 2;
  const scratchH = destH + pad * 2;
  const spriteCtx = prepareScratch(spriteScratch, spriteScratchCtx, scratchW, scratchH);

  if (!spriteCtx) {
    drawEmberFrameWithMovingCrest(ctx, image, frame, scale, alpha, time, ember, energy);
    return;
  }

  spriteCtx.translate(frame.pivot.x * scale + pad, frame.pivot.y * scale + pad);
  drawEmberFrameWithMovingCrest(spriteCtx, image, frame, scale, 1, time, ember, energy);
  ctx.globalAlpha = alpha;
  ctx.drawImage(
    spriteScratch,
    -frame.pivot.x * scale - pad,
    -frame.pivot.y * scale - pad,
  );
}

function drawEmberFrameWithMovingCrest(ctx, image, frame, scale, alpha, time, ember, energy) {
  if (!frame) return;
  ctx.globalAlpha = alpha;

  const destX = -frame.pivot.x * scale;
  const destY = -frame.pivot.y * scale;
  const destW = frame.w * scale;
  const destH = frame.h * scale;
  const running = ember.state === 'run' || Math.abs(ember.vx) > 8;
  const flameLife = energy <= 0 || ember.extinguishing ? 0.28 : 1;
  const crestRatio = 0.54;
  const tailRatio = 0.8;
  const amp = (running ? 5.4 : 4.2) * flameLife;
  const crestSrcH = frame.h * crestRatio;
  const crestDstH = destH * crestRatio;
  const joinOverlap = 1.6;

  ctx.drawImage(
    image,
    frame.x,
    frame.y + crestSrcH - joinOverlap / scale,
    frame.w,
    frame.h - crestSrcH + joinOverlap / scale,
    destX,
    destY + crestDstH - joinOverlap,
    destW,
    destH - crestDstH + joinOverlap,
  );

  drawWarpedBand(ctx, image, frame, {
    destX,
    destY,
    destW,
    scale,
    srcY0: 0,
    srcH: crestSrcH,
    time,
    amp,
    running,
  });

  const tailSrcY = crestSrcH;
  const tailSrcH = frame.h * tailRatio - crestSrcH;
  if (tailSrcH > 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(destX - 8, destY + crestDstH - 1, destW * 0.46, destH * (tailRatio - crestRatio) + 4);
    ctx.clip();
    drawWarpedBand(ctx, image, frame, {
      destX,
      destY: destY + crestDstH,
      destW,
      scale,
      srcY0: tailSrcY,
      srcH: tailSrcH,
      time: time + 0.35,
      amp: amp * 0.55,
      running,
    });
    ctx.restore();
  }
}

function prepareScratch(canvas, context, width, height) {
  if (!canvas || !context) return null;
  const w = Math.max(1, Math.ceil(width));
  const h = Math.max(1, Math.ceil(height));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  } else {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, w, h);
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.globalAlpha = 1;
  return context;
}

function drawWarpedBand(ctx, image, frame, opts) {
  const {
    destX,
    destY,
    destW,
    scale,
    srcY0,
    srcH,
    time,
    amp,
    running,
  } = opts;
  const destH = srcH * scale;
  const pad = Math.ceil(amp + 3);
  const scratchW = destW + pad * 2;
  const scratchH = destH + 2;
  const scratchCtx = prepareScratch(warpScratch, warpScratchCtx, scratchW, scratchH);
  const outCtx = prepareScratch(warpOut, warpOutCtx, scratchW, scratchH);

  if (!scratchCtx || !outCtx) {
    ctx.drawImage(
      image,
      frame.x,
      frame.y + srcY0,
      frame.w,
      srcH,
      destX,
      destY,
      destW,
      destH,
    );
    return;
  }

  scratchCtx.drawImage(
    image,
    frame.x,
    frame.y + srcY0,
    frame.w,
    srcH,
    pad,
    0,
    destW,
    destH,
  );

  const rows = Math.max(6, Math.ceil(destH));
  const rowH = destH / rows;
  const overlap = Math.max(0.55, rowH * 0.65);

  for (let i = 0; i < rows; i += 1) {
    const t = rows === 1 ? 0 : i / (rows - 1);
    const fromTip = 1 - t;
    const weight = fromTip * fromTip;
    const phase = time * (running ? 8.4 : 6.1) + t * 8.2;
    const dx = Math.sin(phase) * amp * weight - (running ? 1.6 * weight : 0);
    const y = i * rowH;
    const h = Math.min(scratchH - y, rowH + overlap);
    outCtx.drawImage(
      warpScratch,
      0,
      y,
      scratchW,
      h,
      dx,
      y,
      scratchW,
      h,
    );
  }

  ctx.drawImage(warpOut, destX - pad, destY);
}

export function drawChargeMeter(ctx, ember, camera, charge) {
  if (!ember.charging) return;
  const x = ember.x + ember.w / 2 - camera.x;
  const y = ember.y - camera.y - 28;
  ctx.fillStyle = 'rgba(10,12,28,0.65)';
  ctx.fillRect(x - 18, y, 36, 6);
  ctx.fillStyle = charge >= 0.999 ? '#FFF4D2' : '#FFD76B';
  ctx.fillRect(x - 18, y, 36 * charge, 6);
}

export function drawHudEmber(ctx, x, y, energy, assets) {
  if (assets?.emberReady && assets.manifest) {
    const level = Math.max(1, lightLevelOf(energy));
    const sheetFile = assets.manifest.lightForms[String(level)];
    const frame = assets.manifest.sheets[sheetFile]?.frames[0];
    const image = assets.emberSheet(sheetFile);
    if (image && frame) {
      const scale = 22 / Math.max(1, frame.bodyBounds.h);
      ctx.save();
      ctx.translate(x, y + 10);
      if (energy <= 0) ctx.filter = 'brightness(0.45) saturate(0.4)';
      ctx.drawImage(
        image,
        frame.x,
        frame.y,
        frame.w,
        frame.h,
        -frame.pivot.x * scale,
        -frame.pivot.y * scale,
        frame.w * scale,
        frame.h * scale,
      );
      ctx.restore();
      return;
    }
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = energy <= 0 ? '#6A3A22' : lightLevelOf(energy) === 4 ? '#75DFFF' : '#FF9549';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 12, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
