import { CONFIG, aabbOverlap } from '../config.js';
import { findGroundBelow, isSafeStand } from '../core/Physics.js';

const SEARCH_OFFSETS = [0, -18, 18, -34, 34, -52, 52, -74, 74, -98, 98];

export function emberSize(ctx = {}) {
  return {
    w: ctx.w ?? CONFIG.ember.width,
    h: ctx.h ?? CONFIG.ember.height,
  };
}

export function overlapsAny(box, rects) {
  if (!box || !rects?.length) return false;
  return rects.some((rect) => rect && aabbOverlap(box, rect));
}

export function enemyBoxes(enemies) {
  return (enemies || [])
    .filter((enemy) => enemy?.alive)
    .map((enemy) => (enemy.hitbox ? enemy.hitbox() : enemy));
}

export function isSafeRespawn(x, y, ctx) {
  const { w, h } = emberSize(ctx);
  if (!ctx?.world || !ctx?.platforms) return false;
  if (!isSafeStand(x, y, w, h, ctx.platforms, ctx.world)) return false;
  const box = { x, y, w, h };
  if (overlapsAny(box, ctx.hazards)) return false;
  if (overlapsAny(box, ctx.enemies)) return false;
  return true;
}

export function snapStand(x, ctx) {
  const { w, h } = emberSize(ctx);
  if (!ctx?.platforms || !ctx?.world) return null;
  const ground = findGroundBelow(x + w / 2, 0, ctx.platforms, ctx.world.height);
  if (!ground) return null;
  return { x, y: ground.y - h };
}

export function findSafeSpawn(preferred, ctx) {
  if (!preferred || !Number.isFinite(preferred.x) || !Number.isFinite(preferred.y)) return null;
  const { w, h } = emberSize(ctx);
  if (ctx?.world) {
    if (preferred.x + w < 0 || preferred.x > ctx.world.width) return null;
    if (preferred.y + h < 0 || preferred.y > ctx.world.height) return null;
  }
  const seen = new Set();
  const candidates = [];
  const push = (pos) => {
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return;
    const key = `${pos.x.toFixed(2)}:${pos.y.toFixed(2)}`;
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push(pos);
  };

  push({ x: preferred.x, y: preferred.y });
  push(snapStand(preferred.x, ctx));
  for (const dx of SEARCH_OFFSETS) {
    if (dx === 0) continue;
    const x = preferred.x + dx;
    push({ x, y: preferred.y });
    push(snapStand(x, ctx));
  }

  for (const pos of candidates) {
    if (isSafeRespawn(pos.x, pos.y, ctx)) return { x: pos.x, y: pos.y };
  }
  return null;
}

/**
 * Resolve a respawn point: preferred, then last valid checkpoint, then level start.
 * Graphic pivots are never used as spawn coordinates.
 */
export function resolveCheckpointSpawn(preferred, previous, start, ctx) {
  return findSafeSpawn(preferred, ctx)
    || findSafeSpawn(previous, ctx)
    || findSafeSpawn(start, ctx)
    || (start && Number.isFinite(start.x) ? { x: start.x, y: start.y } : null);
}

export function collectHazardBoxes(vegetation, interactives) {
  return [
    ...(vegetation?.hazards?.() || []),
    ...(interactives?.hazards?.() || []),
  ];
}
