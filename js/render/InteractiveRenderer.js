import { CONFIG } from '../config.js?v=int1';
import { draw as drawInteractive } from '../interactives/InteractiveAnimator.js?v=int2';

export function interactiveVisible(item, camera, viewW, viewH, pad = 80) {
  const reach = 220 * (item.scale || 0.6);
  return (
    item.x + reach >= camera.x - pad &&
    item.x - reach <= camera.x + viewW + pad &&
    item.y + reach >= camera.y - pad &&
    item.y - reach <= camera.y + viewH + pad
  );
}

export function drawInteractives(ctx, items, camera, assets) {
  if (!items?.length || !assets?.interactivesReady) return;
  const manifest = assets.interactivesManifest;
  const viewW = CONFIG.canvas.width;
  const viewH = CONFIG.canvas.height;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (const item of items) {
    const asset = manifest.assets[item.assetId];
    if (!asset) continue;
    if (!interactiveVisible(item, camera, viewW, viewH)) continue;
    const image = assets.interactiveImage(asset.file);
    if (!image) continue;
    drawInteractive(
      ctx,
      image,
      asset,
      item.animState,
      item.animTime,
      item.x - camera.x,
      item.y - camera.y,
      item.scale,
    );
  }
  ctx.restore();
}
