import { CONFIG } from '../config.js';
import { sample } from '../interactives/InteractiveAnimator.js?v=cp1';

function drawCrop(ctx, img, frame, x, y, scale, alpha) {
  if (!img || !frame || alpha <= 0) return;
  const [sx, sy, sw, sh] = frame.rect;
  ctx.globalAlpha = alpha;
  ctx.drawImage(
    img,
    sx,
    sy,
    sw,
    sh,
    x - frame.pivot.x * scale,
    y - frame.pivot.y * scale,
    sw * scale,
    sh * scale,
  );
}

export function drawAuraClip(ctx, img, asset, state, elapsed, x, y, scale, alpha, reducedFx) {
  if (!img || !asset?.animations?.[state]) return;
  const sampled = sample(asset, state, elapsed);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalCompositeOperation = 'lighter';
  if (reducedFx || sampled.nextIndex === sampled.index) {
    drawCrop(ctx, img, sampled.frame, x, y, scale, alpha);
  } else {
    const t = Math.max(0, Math.min(1, sampled.local));
    drawCrop(ctx, img, sampled.frame, x, y, scale, alpha * (1 - t * 0.55));
    drawCrop(ctx, img, sampled.nextFrame, x, y, scale, alpha * (0.45 + t * 0.55));
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function flameById(flames, id) {
  return (flames || []).find((flame) => flame.id === id) || null;
}

function visible(x, y, camera, pad = 120) {
  return (
    x >= camera.x - pad
    && x <= camera.x + CONFIG.canvas.width + pad
    && y >= camera.y - pad
    && y <= camera.y + CONFIG.canvas.height + pad
  );
}

export function drawCheckpointAuras(ctx, aura, flames, camera, assets, reducedFx) {
  if (!aura || !assets?.checkpointReady) return;
  const asset = assets.checkpointManifest;
  const img = assets.get('checkpoint-aura');
  if (!asset || !img) return;
  const scale = asset.worldScale ?? CONFIG.checkpoint.auraScale;
  const baseAlpha = CONFIG.checkpoint.auraAlpha;

  const drawAtFlame = (flameId, mode, time, alpha) => {
    const flame = flameById(flames, flameId);
    if (!flame || alpha <= 0.02) return;
    if (!visible(flame.x, flame.y, camera)) return;
    drawAuraClip(
      ctx,
      img,
      asset,
      mode,
      time,
      flame.x - camera.x,
      flame.y - camera.y,
      scale,
      alpha,
      reducedFx,
    );
  };

  if (aura.previous) {
    drawAtFlame(aura.previous.flameId, 'active', aura.previous.time, baseAlpha * aura.previous.alpha);
  }
  if (aura.flameId && aura.mode) {
    drawAtFlame(aura.flameId, aura.mode, aura.time, baseAlpha * aura.alpha);
  }
  if (aura.respawn) {
    const { x, y, time } = aura.respawn;
    if (visible(x, y, camera)) {
      drawAuraClip(
        ctx,
        img,
        asset,
        'respawn',
        time,
        x - camera.x,
        y + CONFIG.ember.height - camera.y,
        scale * 1.08,
        Math.min(1, baseAlpha + 0.12),
        reducedFx,
      );
    }
  }
}
