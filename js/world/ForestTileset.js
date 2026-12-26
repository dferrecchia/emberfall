import tileset from '../../assets/worlds/forest/tiles/tileset.json' with { type: 'json' };

export const FOREST_TILESET = tileset;
export const FOREST_SCALE = 0.45;
export const FOREST_WALK_Y = 560;
export const ONE_WAY_MIN_HEIGHT = 14;

export function forestAsset(id, pack = FOREST_TILESET) {
  return pack.assets[id] || null;
}

export function tileScale(instance, asset) {
  return instance.scale ?? asset.worldScale ?? FOREST_SCALE;
}

export function spriteWorldRect(instance, asset) {
  const s = tileScale(instance, asset);
  return {
    x: instance.x - asset.anchor.x * s,
    y: instance.y - asset.anchor.y * s,
    w: asset.source.w * s,
    h: asset.source.h * s,
  };
}

export function colliderFromInstance(instance, asset, extras = {}) {
  const s = tileScale(instance, asset);
  const local = asset.collision;
  const oneWay = extras.oneWay ?? local.type === 'oneWay';
  const height = oneWay ? Math.max(ONE_WAY_MIN_HEIGHT, local.h * s) : local.h * s;
  return {
    x: instance.x + local.x * s,
    y: instance.y + local.y * s,
    w: local.w * s,
    h: extras.h ?? height,
    type: extras.type || (oneWay ? 'float' : 'solid'),
    oneWay,
    blocksBeam: Boolean(extras.blocksBeam),
    asset: asset.id,
    moverId: extras.moverId || null,
  };
}

export function groundJoinCrop(assetId) {
  if (assetId === 'ground_left_cap') return { left: 0, right: 14 };
  if (assetId === 'ground_right_cap') return { left: 14, right: 0 };
  if (assetId === 'ground_middle_a' || assetId === 'ground_middle_b') return { left: 14, right: 14 };
  return { left: 0, right: 0 };
}

export function drawForestTile(ctx, image, camera, instance, asset, crop = null) {
  if (!image || !asset) return false;
  const s = tileScale(instance, asset);
  const src = asset.source;
  const cropL = crop?.left || 0;
  const cropR = crop?.right || 0;
  const sw = Math.max(1, src.w - cropL - cropR);
  const dx = instance.x - camera.x - asset.anchor.x * s + cropL * s;
  const dy = instance.y - camera.y - asset.anchor.y * s;
  const dw = sw * s;
  const dh = src.h * s;
  const x0 = Math.floor(dx);
  const y0 = Math.floor(dy);
  const x1 = Math.ceil(dx + dw) + (crop ? 1 : 0);
  const y1 = Math.ceil(dy + dh);
  ctx.drawImage(image, src.x + cropL, src.y, sw, src.h, x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
  return true;
}

export function tileVisible(instance, asset, camera, viewW, viewH, pad = 48) {
  const rect = spriteWorldRect(instance, asset);
  return (
    rect.x + rect.w >= camera.x - pad &&
    rect.x <= camera.x + viewW + pad &&
    rect.y + rect.h >= camera.y - pad &&
    rect.y <= camera.y + viewH + pad
  );
}

/**
 * Builds a modular ground stretch: left cap, alternating middles, right cap.
 * All anchors share the same walkable Y. Collision is one continuous slab.
 */
export function buildGroundRun(walkStart, walkEnd, walkY, options = {}) {
  const pack = options.tileset || FOREST_TILESET;
  const scale = options.scale ?? FOREST_SCALE;
  const worldBottom = options.worldBottom ?? 960;
  const left = pack.assets.ground_left_cap;
  const middles = [pack.assets.ground_middle_a, pack.assets.ground_middle_b];
  const right = pack.assets.ground_right_cap;
  const tiles = [];

  const overlapWorld = 3;
  let instanceX = walkStart - left.collision.x * scale;
  tiles.push({ asset: left.id, x: instanceX, y: walkY, scale, layer: 'ground' });
  let prev = { asset: left, x: instanceX };

  let midIndex = options.midStart ?? 0;
  while (midIndex < 48) {
    const endIfStop = walkableEndAfterRight(prev, right, scale, overlapWorld);
    if (endIfStop >= walkEnd - 4) break;
    const mid = middles[midIndex % 2];
    const nextX = nextGroundInstanceX(prev, mid, scale, overlapWorld);
    const endIfMore = walkableEndAfterRight({ asset: mid, x: nextX }, right, scale, overlapWorld);
    if (endIfMore > walkEnd + 28 && endIfStop >= walkEnd - 36) break;
    tiles.push({ asset: mid.id, x: nextX, y: walkY, scale, layer: 'ground' });
    prev = { asset: mid, x: nextX };
    midIndex += 1;
  }

  const rightX = nextGroundInstanceX(prev, right, scale, overlapWorld);
  tiles.push({ asset: right.id, x: rightX, y: walkY, scale, layer: 'ground' });
  const walkableEnd = rightX + right.collision.w * scale;
  const collider = {
    x: walkStart,
    y: walkY,
    w: Math.max(8, walkableEnd - walkStart),
    h: Math.max(24, worldBottom - walkY + 8),
    type: 'ground',
    oneWay: false,
    blocksBeam: false,
  };

  return {
    tiles,
    collider,
    walkStart,
    walkableEnd,
    fill: {
      x: walkStart - 8,
      y: walkY + 10,
      w: walkableEnd - walkStart + 16,
      h: worldBottom - walkY,
    },
  };
}

export function groundTileCollisionSpan(tiles, pack = FOREST_TILESET) {
  let left = Infinity;
  let right = -Infinity;
  for (const tile of tiles || []) {
    const asset = pack.assets[tile.asset];
    if (!asset?.collision) continue;
    const s = tile.scale ?? asset.worldScale ?? FOREST_SCALE;
    left = Math.min(left, tile.x + asset.collision.x * s);
    right = Math.max(right, tile.x + (asset.collision.x + asset.collision.w) * s);
  }
  return { left, right, length: right - left };
}

/** Allinea i moduli visivi al tratto calpestabile, così i varchi restano leggibili. */
export function fitGroundTilesToWalk(tiles, walkStart, walkEnd, pack = FOREST_TILESET) {
  if (!tiles?.length) return tiles;
  const span = groundTileCollisionSpan(tiles, pack);
  if (!Number.isFinite(span.left) || !Number.isFinite(span.right)) return tiles;
  const shift = walkStart - span.left;
  for (const tile of tiles) tile.x += shift;
  const target = walkEnd - walkStart;
  const delta = span.length - target;
  if (Math.abs(delta) < 0.05 || tiles.length < 2) return tiles;
  const step = delta / (tiles.length - 1);
  for (let i = 1; i < tiles.length; i += 1) {
    tiles[i].x -= step * i;
  }
  return tiles;
}

function croppedRight(instanceX, asset, scale) {
  const crop = groundJoinCrop(asset.id);
  return instanceX - asset.anchor.x * scale + (asset.source.w - crop.right) * scale;
}

function nextGroundInstanceX(prev, nextAsset, scale, overlapWorld) {
  const prevRight = croppedRight(prev.x, prev.asset, scale);
  const crop = groundJoinCrop(nextAsset.id);
  return prevRight - overlapWorld + nextAsset.anchor.x * scale - crop.left * scale;
}

function walkableEndAfterRight(prev, right, scale, overlapWorld) {
  const rightX = nextGroundInstanceX(prev, right, scale, overlapWorld);
  return rightX + right.collision.w * scale;
}

export function cliffTiles(run, walkY, scale = FOREST_SCALE) {
  const pack = FOREST_TILESET;
  const deep = pack.assets.deep_block;
  const leftX = run.walkStart - 8;
  const rightX = run.walkableEnd - deep.collision.w * scale + 8;
  return [
    { asset: 'deep_block', x: leftX, y: walkY + 52, scale, layer: 'cliff' },
    { asset: 'deep_block', x: rightX, y: walkY + 52, scale, layer: 'cliff' },
  ];
}

export function instantiateTiles(defs, pack = FOREST_TILESET) {
  return defs.map((def) => {
    const asset = pack.assets[def.asset];
    return {
      ...def,
      scale: def.scale ?? asset?.worldScale ?? FOREST_SCALE,
    };
  });
}

export function collidersFromTiles(tiles, pack = FOREST_TILESET, extrasByAsset = {}) {
  const colliders = [];
  for (const tile of tiles) {
    if (tile.decorative) continue;
    const asset = pack.assets[tile.asset];
    if (!asset) continue;
    colliders.push(colliderFromInstance(tile, asset, extrasByAsset[tile.asset] || tile.collider || {}));
  }
  return colliders;
}

export function createMover(def, pack = FOREST_TILESET) {
  const asset = pack.assets[def.asset];
  const scale = def.scale ?? asset.worldScale ?? FOREST_SCALE;
  const mover = {
    id: def.id,
    asset: def.asset,
    x: def.x,
    y: def.y,
    originX: def.x,
    originY: def.y,
    toX: def.toX ?? def.x,
    toY: def.toY ?? def.y,
    period: def.period ?? 3.8,
    phase: def.phase ?? 0,
    scale,
    dx: 0,
    dy: 0,
    collider: null,
  };
  mover.collider = colliderFromInstance(mover, asset, {
    type: 'float',
    oneWay: true,
    moverId: def.id,
  });
  mover.pack = pack;
  return mover;
}

export function updateMover(mover, time) {
  const prevX = mover.x;
  const prevY = mover.y;
  const wave = 0.5 - 0.5 * Math.cos((time / mover.period) * Math.PI * 2 + mover.phase);
  mover.x = mover.originX + (mover.toX - mover.originX) * wave;
  mover.y = mover.originY + (mover.toY - mover.originY) * wave;
  mover.dx = mover.x - prevX;
  mover.dy = mover.y - prevY;
  const pack = mover.pack || FOREST_TILESET;
  const asset = pack.assets[mover.asset];
  const next = colliderFromInstance(mover, asset, {
    type: 'float',
    oneWay: true,
    moverId: mover.id,
  });
  mover.collider.x = next.x;
  mover.collider.y = next.y;
  mover.collider.w = next.w;
  mover.collider.h = next.h;
}

