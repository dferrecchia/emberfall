/**
 * Timing and drawing helper for world interactive sprite sheets.
 * Gameplay state machines stay in InteractiveSystem; this module is visual.
 */

export function sample(asset, state, elapsed) {
  const anim = asset?.animations?.[state];
  if (!anim?.frames?.length) {
    throw new Error(`Unknown animation: ${state}`);
  }
  const n = anim.frames.length;
  const duration = Math.max(0.001, anim.duration);
  const t = Math.max(0, Number(elapsed) || 0);
  const done = !anim.loop && t >= duration;
  const progress = anim.loop ? (t % duration) / duration : Math.min(1, t / duration);
  const idx = Math.min(n - 1, Math.floor(progress * n));
  const index = anim.frames[idx];
  const nextIdx = anim.loop ? (idx + 1) % n : Math.min(n - 1, idx + 1);
  const nextIndex = anim.frames[nextIdx];
  const local = progress * n - idx;
  return {
    index,
    nextIndex,
    frame: asset.frames[index],
    nextFrame: asset.frames[nextIndex],
    progress,
    local,
    done,
    state,
    duration,
  };
}

export function drawFrame(ctx, img, frame, x, y, scale, alpha = 1) {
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

export function draw(ctx, img, asset, state, elapsed, x, y, scale = asset.worldScale) {
  const sampled = sample(asset, state, elapsed);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 1;
  drawFrame(ctx, img, sampled.frame, x, y, scale, 1);
  ctx.restore();
  ctx.globalAlpha = 1;
  return sampled;
}

export function debugShapes(asset, state, frameIndex) {
  const b = asset.behavior;
  const out = [];
  if (b.kind === 'one-way-platform' && state !== 'broken' && (state !== 'collapse' || frameIndex < b.disableCenterOnFrame)) {
    out.push({ ...b.centralSupport, kind: 'surface' });
  }
  if (b.kind === 'periodic-hazard') {
    out.push({ ...b.base, kind: 'base' });
    const height = b.visibleHeightByFrame[frameIndex] || 0;
    if (['emerge', 'extended', 'retract'].includes(state) && height > b.tipInset) {
      for (const cx of b.spikeCentersX) {
        out.push({
          kind: 'hazard',
          x: cx - b.spikeWidth / 2,
          y: b.spikeSocketY - height + b.tipInset,
          w: b.spikeWidth,
          h: height - b.tipInset,
        });
      }
    }
  }
  if (b.kind === 'beam-switch') {
    const t = b.target;
    out.push({ kind: 'target', x: t.cx - t.rx, y: t.cy - t.ry, w: t.rx * 2, h: t.ry * 2, ellipse: true });
  }
  if (b.kind === 'linked-gate' && state !== 'open' && (state !== 'opening' || frameIndex < b.unlockOnFrame)) {
    out.push({ ...b.closedBlock, kind: 'block' });
  }
  return out;
}
