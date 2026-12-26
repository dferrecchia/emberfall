const RENDER_SCALE = {
  ombretto: 0.27,
  guscio: 0.25,
  pipistrello: 0.23,
  spettro: 0.27,
};

const stablePivotCache = new WeakMap();

export function drawEnemySprite(ctx, enemy, camera, assets) {
  if (enemy.animator?.visualDone) return false;
  if (!enemy.alive && !enemy.animator) return false;

  const manifest = assets?.enemyManifest;
  const sprite = enemy.sprite || enemy.type;
  const sheet = manifest?.enemies?.[sprite];
  const image = assets?.get(sprite);
  const animator = enemy.animator;
  if (!assets?.enemyReady || !sheet || !image || !animator) return false;

  const frame = sheet.frames[animator.frameIndex];
  if (!frame) return false;

  const scale = enemy.renderScale || RENDER_SCALE[sprite] || RENDER_SCALE[enemy.type] || 0.25;
  const feetAnchor = sheet.anchorType === 'feet';
  const pivot = feetAnchor && animator.state !== 'defeat'
    ? stableGroundPivot(sheet, frame)
    : frame.pivot;
  const worldX = enemy.x + enemy.w / 2;
  const worldY = feetAnchor ? enemy.y + enemy.h : enemy.y + enemy.h / 2;
  const recoil = animator.state === 'hurt' ? Math.sin(Math.min(1, animator.time / 0.18) * Math.PI) * 3 : 0;

  ctx.save();
  ctx.translate(worldX - camera.x - enemy.facing * recoil, worldY - camera.y);
  ctx.scale(enemy.facing < 0 ? 1 : -1, 1);
  ctx.globalAlpha = enemy.alive ? 1 : animator.fade;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(
    image,
    frame.x,
    frame.y,
    frame.w,
    frame.h,
    -pivot.x * scale,
    -pivot.y * scale,
    frame.w * scale,
    frame.h * scale,
  );
  ctx.restore();
  return true;
}

function stableGroundPivot(sheet, frame) {
  let pivots = stablePivotCache.get(sheet);
  if (!pivots) {
    pivots = buildGroundPivots(sheet);
    stablePivotCache.set(sheet, pivots);
  }
  return pivots[frame.index] || frame.pivot;
}

function buildGroundPivots(sheet) {
  const frames = sheet.frames || [];
  const bodyCenters = frames.map((frame) => bodyCenterX(frame));
  const idleXs = bodyCenters.slice(0, 6).filter((value) => Number.isFinite(value));
  const anchorX = median(idleXs.length ? idleXs : bodyCenters);
  return frames.map((frame, index) => ({
    x: Number.isFinite(anchorX) ? anchorX : frame.pivot.x,
    y: frame.pivot.y,
  }));
}

function bodyCenterX(frame) {
  const bounds = frame.bodyBounds;
  if (bounds && Number.isFinite(bounds.x) && Number.isFinite(bounds.w)) {
    return bounds.x + bounds.w / 2;
  }
  return frame.pivot?.x;
}

function median(values) {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (!sorted.length) return NaN;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
