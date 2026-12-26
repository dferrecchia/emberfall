import { CONFIG } from '../config.js';
import { sample } from '../interactives/InteractiveAnimator.js?v=f02';
import { portalEntryGeometry } from '../portals/PortalEntryMotion.js?v=f221';
import { PORTAL_LOCKED, PORTAL_OPEN, PORTAL_UNLOCKING } from '../portals/PortalSystem.js?v=f221';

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

export function portalVisible(portal, camera, pad = 140) {
  if (!portal) return false;
  return (
    portal.x >= camera.x - pad
    && portal.x <= camera.x + CONFIG.canvas.width + pad
    && portal.y >= camera.y - pad
    && portal.y <= camera.y + CONFIG.canvas.height + pad
  );
}

function portalClipSample(portal, manifest, entryPose) {
  const pose = entryPose || portal.entryPose;
  if (pose) {
    if (pose.phase === 'approach') {
      return sample(manifest, PORTAL_OPEN, (portal.entryOpenTime || 0) + pose.elapsed);
    }
    const duration = manifest?.animations?.entering?.duration ?? 0.68;
    const clipTime = pose.arrived ? duration : pose.portalClipTime;
    return sample(manifest, 'entering', clipTime);
  }
  if (portal.state === 'entering') {
    const duration = manifest?.animations?.entering?.duration ?? 0.68;
    return sample(manifest, 'entering', duration);
  }
  return sample(manifest, portal.state, portal.time);
}

function drawPortalStepGlow(ctx, portal, camera, reducedFx) {
  const open = portal.state === PORTAL_OPEN || portal.state === 'entering';
  const unlocking = portal.state === PORTAL_UNLOCKING;
  if (!open && !unlocking && portal.state !== PORTAL_LOCKED) return;
  const x = portal.x - camera.x;
  const groundY = (portal.supportY ?? portal.y) - camera.y;
  const pulse = reducedFx ? 0 : Math.sin((portal.time || 0) * 2.4) * 0.03;
  ctx.save();
  const glow = ctx.createRadialGradient(x, groundY - 4, 2, x, groundY - 4, open ? 28 : 18);
  if (open) {
    glow.addColorStop(0, `rgba(117, 223, 255, ${0.16 + pulse})`);
    glow.addColorStop(1, 'rgba(117, 223, 255, 0)');
  } else if (unlocking) {
    glow.addColorStop(0, `rgba(255, 215, 107, ${0.14 + pulse})`);
    glow.addColorStop(1, 'rgba(255, 215, 107, 0)');
  } else {
    glow.addColorStop(0, 'rgba(154, 132, 196, 0.1)');
    glow.addColorStop(1, 'rgba(154, 132, 196, 0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(x, groundY - 2, open ? 22 : 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPortalSprite(ctx, portal, camera, assets, reducedFx, entryPose) {
  if (!portal) return false;
  const manifest = assets?.portalManifest;
  const img = assets?.get?.('forest-portal');
  if (!assets?.portalReady || !manifest || !img) return false;
  if (!portalVisible(portal, camera)) return true;

  const sampled = portalClipSample(portal, manifest, entryPose);
  const x = portal.x - camera.x;
  const y = portal.y - camera.y;
  const scale = portal.scale;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  drawPortalStepGlow(ctx, portal, camera, reducedFx);
  drawCrop(ctx, img, sampled.frame, x, y, scale, 1);
  ctx.restore();
  ctx.globalAlpha = 1;
  return sampled;
}

export function drawPortalFallback(ctx, portal, camera, manifest, open, time) {
  if (!portal) return;
  const geometry = portalEntryGeometry(portal, manifest);
  const x = (geometry?.x ?? portal.x) - camera.x;
  const groundY = (geometry?.groundY ?? portal.supportY ?? portal.y) - camera.y;
  const aperture = geometry?.aperture;
  const rx = aperture ? aperture.rx : 40;
  const ry = aperture ? aperture.ry : 54;
  const cy = aperture ? aperture.y - camera.y : groundY - 79;
  ctx.save();
  ctx.strokeStyle = open ? '#75DFFF' : '#4A3A70';
  ctx.lineWidth = 4;
  ctx.shadowColor = open ? '#75DFFF' : 'transparent';
  ctx.shadowBlur = open ? 16 : 0;
  ctx.beginPath();
  ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.72, groundY);
  ctx.lineTo(x - rx * 0.55, cy + ry * 0.35);
  ctx.moveTo(x + rx * 0.72, groundY);
  ctx.lineTo(x + rx * 0.55, cy + ry * 0.35);
  ctx.stroke();
  if (open) {
    ctx.fillStyle = `rgba(117, 223, 255, ${0.18 + Math.sin(time * 3) * 0.06})`;
    ctx.beginPath();
    ctx.ellipse(x, cy, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPortalEntryVeil(ctx, portal, camera, manifest, entryPose, reducedFx) {
  if (!portal || !entryPose || entryPose.veilAlpha <= 0) return;
  const geometry = portalEntryGeometry(portal, manifest);
  if (!geometry) return;
  const alpha = reducedFx ? entryPose.veilAlpha * 0.45 : entryPose.veilAlpha;
  if (alpha <= 0) return;
  const x = geometry.aperture.x - camera.x;
  const y = geometry.aperture.y - camera.y;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, geometry.aperture.rx, geometry.aperture.ry, 0, 0, Math.PI * 2);
  ctx.clip();
  const glow = ctx.createRadialGradient(x, y, 4, x, y, geometry.aperture.ry);
  glow.addColorStop(0, `rgba(255, 231, 160, ${alpha * 0.55})`);
  glow.addColorStop(0.45, `rgba(117, 223, 255, ${alpha * 0.42})`);
  glow.addColorStop(1, 'rgba(117, 223, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - geometry.aperture.rx, y - geometry.aperture.ry, geometry.aperture.rx * 2, geometry.aperture.ry * 2);
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawPortalCoreResidue(ctx, portal, camera, manifest, life) {
  if (!portal || !(life > 0)) return;
  const geometry = portalEntryGeometry(portal, manifest);
  if (!geometry) return;
  const t = Math.max(0, Math.min(1, life / 0.15));
  const x = geometry.aperture.x - camera.x;
  const y = geometry.aperture.y - camera.y;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, geometry.aperture.rx * 0.55, geometry.aperture.ry * 0.55, 0, 0, Math.PI * 2);
  ctx.clip();
  const glow = ctx.createRadialGradient(x, y, 2, x, y, geometry.aperture.rx * 0.7);
  glow.addColorStop(0, `rgba(255, 244, 210, ${0.28 * t})`);
  glow.addColorStop(1, 'rgba(117, 223, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, geometry.aperture.rx * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function portalLight(portal) {
  if (!portal || portal.state === PORTAL_LOCKED) {
    if (!portal) return null;
    return {
      x: portal.x,
      y: portal.y - 78,
      radius: 54,
      strength: 0.22,
      glow: 'rgba(90, 80, 140, 0.08)',
      kind: 'ambient',
    };
  }
  const open = portal.state === PORTAL_OPEN || portal.state === 'entering';
  const unlocking = portal.state === PORTAL_UNLOCKING;
  return {
    x: portal.x,
    y: portal.y - 86,
    radius: open ? 168 : unlocking ? 132 : 70,
    strength: open ? 0.78 : 0.52,
    glow: open ? 'rgba(117, 223, 255, 0.14)' : 'rgba(255, 215, 107, 0.12)',
    kind: 'ambient',
  };
}
