import { CONFIG } from '../config.js?v=veg5';

export function plantScale(plant, species) {
  return plant.scale ?? species?.recommendedScale ?? 0.3;
}

export function frameOf(manifest, species, frameIndex) {
  const atlas = manifest?.atlases?.[species.atlas];
  return atlas?.frames?.[frameIndex] || atlas?.frames?.[0] || null;
}

export function plantDrawRect(plant, species, frame, camera) {
  const s = plantScale(plant, species);
  const pivot = frame?.pivot || { x: 0, y: 0 };
  return {
    x: plant.x - (camera?.x || 0) - pivot.x * s,
    y: plant.y - (camera?.y || 0) - pivot.y * s,
    w: (frame?.w || 32) * s,
    h: (frame?.h || 32) * s,
  };
}

export function plantVisible(plant, species, frame, camera, viewW, viewH, pad = 72) {
  const rect = plantDrawRect(plant, species, frame, camera);
  return (
    rect.x + rect.w >= -pad &&
    rect.x <= viewW + pad &&
    rect.y + rect.h >= -pad &&
    rect.y <= viewH + pad
  );
}

export function drawVegetation(ctx, plants, camera, assets, time, globalLight) {
  if (!plants?.length || !assets?.vegetationReady) return;
  const manifest = assets.vegetationManifest;
  const viewW = CONFIG.canvas.width;
  const viewH = CONFIG.canvas.height;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (const plant of plants) {
    if (plant.alive === false && !(plant.dissolve > 0)) continue;
    const species = manifest.plants[plant.type];
    if (!species) continue;
    const image = assets.vegetationImage(species.atlas);
    if (!image) continue;
    const frameIndex = plant.moving
      ? plant.animator.blend(species.animations).frameA
      : plant.animator.frameIndex;
    const frame = frameOf(manifest, species, frameIndex);
    if (!frame) continue;
    if (!plantVisible(plant, species, frame, camera, viewW, viewH)) continue;
    drawPlant(ctx, plant, species, manifest, image, camera, time, frameIndex);
  }
  ctx.restore();
}

function drawPlant(ctx, plant, species, manifest, image, camera, time, frameIndex) {
  ctx.save();
  ctx.translate(plant.x - camera.x, plant.y - camera.y);
  if (plant.moving) {
    const swayAmp = plant.sway ?? defaultSway(species);
    ctx.rotate(Math.sin(time * (plant.swaySpeed ?? 1.15) + plant.phase) * swayAmp);
  }
  if (plant.warnClose) {
    ctx.globalAlpha = 0.72 + Math.sin(time * 14) * 0.22;
  }
  if (plant.alive === false && plant.dissolve > 0) {
    const fade = plant.dissolve / Math.max(0.001, CONFIG.vegetation.brambleDissolve);
    ctx.globalAlpha = Math.max(0, Math.min(1, fade));
  }
  drawFrame(ctx, plant, species, manifest, image, frameIndex);
  ctx.restore();
}

function drawFrame(ctx, plant, species, manifest, image, frameIndex) {
  const frame = frameOf(manifest, species, frameIndex);
  if (!frame) return;
  const s = plantScale(plant, species);
  ctx.drawImage(
    image,
    frame.x,
    frame.y,
    frame.w,
    frame.h,
    -frame.pivot.x * s,
    -frame.pivot.y * s,
    frame.w * s,
    frame.h * s,
  );
}

function defaultSway(species) {
  if (species.id === 'hanging_vine') return 0.07;
  if (species.id === 'fern') return 0.045;
  if (species.id === 'lightvine') return 0.035;
  if (species.id === 'flower') return 0.03;
  return 0.018;
}

export function vegetationAtlasKey(atlas) {
  return `veg-${atlas}`;
}
