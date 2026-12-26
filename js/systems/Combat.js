import { CONFIG, aabbOverlap, rectsOverlap } from '../config.js';

export function ellipseHitsRect(cx, cy, rx, ry, rect) {
  const safeRx = Math.max(0.001, rx);
  const safeRy = Math.max(0.001, ry);
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = (nx - cx) / safeRx;
  const dy = (ny - cy) / safeRy;
  return dx * dx + dy * dy <= 1;
}

export function circleHitsRect(cx, cy, radius, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy <= radius * radius;
}

export function beamRect(ember, facing) {
  const cy = ember.y + ember.h * 0.42;
  const half = CONFIG.beam.width / 2;
  if (facing >= 0) {
    return {
      x: ember.x + ember.w,
      y: cy - half,
      w: CONFIG.beam.length,
      h: CONFIG.beam.width,
    };
  }
  return {
    x: ember.x - CONFIG.beam.length,
    y: cy - half,
    w: CONFIG.beam.length,
    h: CONFIG.beam.width,
  };
}

export function clipBeamByWalls(beam, walls, facing) {
  let clipped = { ...beam };
  for (const wall of walls) {
    if (!wall.blocksBeam) continue;
    if (!aabbOverlap(clipped, wall)) continue;
    if (facing >= 0) {
      const newW = wall.x - clipped.x;
      if (newW < clipped.w) clipped.w = Math.max(0, newW);
    } else {
      const right = clipped.x + clipped.w;
      const newX = wall.x + wall.w;
      if (newX > clipped.x) {
        clipped.x = newX;
        clipped.w = Math.max(0, right - newX);
      }
    }
  }
  return clipped;
}

export function enemiesInRadius(enemies, cx, cy, radius, alreadyHit) {
  const hits = [];
  for (const enemy of enemies) {
    if (!enemy.alive || alreadyHit.has(enemy.id)) continue;
    if (circleHitsRect(cx, cy, radius, enemy.hitbox())) hits.push(enemy);
  }
  return hits;
}

export function enemiesInBeam(enemies, beam, alreadyHit) {
  const hits = [];
  if (beam.w <= 0) return hits;
  for (const enemy of enemies) {
    if (!enemy.alive || alreadyHit.has(enemy.id)) continue;
    const box = enemy.hitbox();
    if (rectsOverlap(beam.x, beam.y, beam.w, beam.h, box.x, box.y, box.w, box.h)) {
      hits.push(enemy);
    }
  }
  return hits;
}

export function enemiesInViewport(enemies, view, alreadyHit) {
  const hits = [];
  for (const enemy of enemies) {
    if (!enemy.alive || alreadyHit.has(enemy.id)) continue;
    if (
      enemy.x + enemy.w >= view.x &&
      enemy.x <= view.x + view.w &&
      enemy.y + enemy.h >= view.y &&
      enemy.y <= view.y + view.h
    ) {
      hits.push(enemy);
    }
  }
  return hits;
}

export function emberTouchesEnemy(ember, enemy) {
  return aabbOverlap(
    { x: ember.x, y: ember.y, w: ember.w, h: ember.h },
    enemy.hitbox(),
  );
}
