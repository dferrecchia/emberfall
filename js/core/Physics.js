import { CONFIG, aabbOverlap } from '../config.js';

export function moveAndCollide(body, platforms, dt) {
  const result = {
    grounded: false,
    hitCeiling: false,
    hitWall: false,
    landed: false,
  };

  body.vy = Math.min(body.vy + CONFIG.physics.gravity * dt, CONFIG.physics.maxFall);

  body.x += body.vx * dt;
  for (const p of platforms) {
    if (p.oneWay) continue;
    if (!aabbOverlap(body, p)) continue;
    if (body.vx > 0) body.x = p.x - body.w;
    else if (body.vx < 0) body.x = p.x + p.w;
    else {
      const left = body.x + body.w - p.x;
      const right = p.x + p.w - body.x;
      body.x += left < right ? -left : right;
    }
    body.vx = 0;
    result.hitWall = true;
  }

  const prevBottom = body.y + body.h;
  body.y += body.vy * dt;
  const wasGrounded = body.grounded;

  for (const p of platforms) {
    if (!aabbOverlap(body, p)) continue;

    if (p.oneWay) {
      const comingFromAbove = prevBottom <= p.y + 8 && body.vy >= 0;
      if (!comingFromAbove) continue;
      body.y = p.y - body.h;
      body.vy = 0;
      result.grounded = true;
      continue;
    }

    if (body.vy > 0) {
      body.y = p.y - body.h;
      body.vy = 0;
      result.grounded = true;
    } else if (body.vy < 0) {
      body.y = p.y + p.h;
      body.vy = 0;
      result.hitCeiling = true;
    } else {
      separateFromSolid(body, p, 'y');
      if (body.y + body.h <= p.y + 0.01) result.grounded = true;
    }
  }

  separateFromSolids(body, platforms);
  if (result.grounded && !wasGrounded) result.landed = true;
  body.grounded = result.grounded;
  return result;
}

function separateFromSolid(body, solid, axis) {
  if (axis === 'x') {
    if (body.x + body.w / 2 < solid.x + solid.w / 2) body.x = solid.x - body.w;
    else body.x = solid.x + solid.w;
    body.vx = 0;
    return;
  }
  if (body.y + body.h / 2 < solid.y + solid.h / 2) {
    body.y = solid.y - body.h;
    if (body.vy > 0) body.vy = 0;
    body.grounded = true;
  } else {
    body.y = solid.y + solid.h;
    if (body.vy < 0) body.vy = 0;
  }
}

export function separateFromSolids(body, platforms) {
  if (!body || !platforms?.length) return false;
  let blocked = false;
  for (const p of platforms) {
    if (p.oneWay || p.moverId) continue;
    if (!aabbOverlap(body, p)) continue;
    blocked = true;
    const overlapX = Math.min(body.x + body.w - p.x, p.x + p.w - body.x);
    const overlapY = Math.min(body.y + body.h - p.y, p.y + p.h - body.y);
    separateFromSolid(body, p, overlapY <= overlapX ? 'y' : 'x');
  }
  return blocked;
}

export function findGroundBelow(x, y, platforms, maxDist = 80) {
  let best = null;
  for (const p of platforms) {
    if (x < p.x || x > p.x + p.w) continue;
    if (p.y < y) continue;
    const dist = p.y - y;
    if (dist <= maxDist && (!best || p.y < best.y)) best = p;
  }
  return best;
}

export function carryRider(body, movers, platforms = []) {
  if (!body?.grounded || !movers?.length) {
    if (body) body.riding = null;
    return null;
  }
  const feet = body.y + body.h;
  for (const mover of movers) {
    const p = mover.collider;
    const onTop = Math.abs(feet - p.y) <= 5;
    const overlap = body.x + body.w > p.x + 1 && body.x < p.x + p.w - 1;
    if (onTop && overlap) {
      body.x += mover.dx;
      separateFromSolids(body, platforms);
      body.y += mover.dy;
      const blocked = separateFromSolids(body, platforms);
      if (blocked) {
        body.riding = null;
        body.grounded = true;
        return null;
      }
      body.riding = mover.id;
      return mover;
    }
  }
  body.riding = null;
  return null;
}

export function snapRider(body, movers, platforms = []) {
  if (!body?.riding || !movers?.length) return;
  const mover = movers.find((item) => item.id === body.riding);
  if (!mover) return;
  const p = mover.collider;
  const feet = body.y + body.h;
  const overlap = body.x + body.w > p.x && body.x < p.x + p.w;
  if (overlap && Math.abs(feet - p.y) <= 10 && body.vy >= -20) {
    const nextY = p.y - body.h;
    const probe = { x: body.x, y: nextY, w: body.w, h: body.h };
    const hitsSolid = platforms.some((solid) => !solid.oneWay && !solid.moverId && aabbOverlap(probe, solid));
    if (hitsSolid) {
      body.riding = null;
      separateFromSolids(body, platforms);
      return;
    }
    body.y = nextY;
    if (body.vy > 0) body.vy = 0;
    body.grounded = true;
  }
  separateFromSolids(body, platforms);
}

export function isSafeStand(x, y, w, h, platforms, world) {
  const feet = { x, y, w, h };
  if (x < 0 || x + w > world.width || y < 0 || y + h > world.height) return false;
  for (const p of platforms) {
    if (p.oneWay) continue;
    if (aabbOverlap(feet, p)) return false;
  }
  const ground = findGroundBelow(x + w / 2, y + h - 2, platforms, 8);
  return Boolean(ground);
}
