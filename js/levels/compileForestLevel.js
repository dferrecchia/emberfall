/**
 * Compiles a forest layout JSON into the runtime scheme shape used by Game.
 * JSON coordinates: feet/base for ground entities, center for flyers and pickups.
 * Engine coordinates: top-left of the hitbox for Ember, enemies and pickups.
 * Sigil, gate and support coordinates come from the layout; no forest-01 overrides.
 */
import { CONFIG } from '../config.js?v=bounce2';
import {
  FOREST_SCALE,
  FOREST_TILESET,
  buildGroundRun,
  cliffTiles,
  instantiateTiles,
  fitGroundTilesToWalk,
} from '../world/ForestTileset.js';

const EMBER_W = CONFIG.ember.width;
const EMBER_H = CONFIG.ember.height;
const PICKUP_SIZE = { 10: 11, 25: 14, 50: 18 };
const ENEMY_SIZE = {
  ombretto: { w: 26, h: 24 },
  guscio: { w: 46, h: 28 },
  pipistrello: { w: 32, h: 22 },
  spettro: { w: 30, h: 26 },
};

export function feetToBody(x, y, w = EMBER_W, h = EMBER_H) {
  return { x: x - w / 2, y: y - h };
}

function pickupTopLeft(pickup) {
  const size = PICKUP_SIZE[pickup.value] ?? 11;
  return {
    id: pickup.id,
    x: pickup.x - size / 2,
    y: pickup.y - size / 2,
    value: pickup.value,
    type: pickup.type,
  };
}

function placeFloat(platform) {
  const assetId = platform.render?.assetId;
  const asset = FOREST_TILESET.assets[assetId];
  if (!asset) return null;
  const scale = platform.width / asset.collision.w;
  const tile = {
    asset: assetId,
    x: platform.x - asset.collision.x * scale,
    y: platform.y - asset.collision.y * scale,
    scale,
    layer: 'float',
    platformId: platform.id,
  };
  const collider = {
    id: platform.id,
    x: platform.x,
    y: platform.y,
    w: platform.width,
    h: Math.max(14, platform.height),
    type: 'float',
    oneWay: true,
    blocksBeam: false,
    asset: assetId,
  };
  return { tile, collider };
}

function hangTile(vine) {
  const asset = FOREST_TILESET.assets.root_thin;
  const scale = FOREST_SCALE;
  const width = asset.source.w * scale;
  return {
    asset: 'root_thin',
    x: vine.x - width / 2 + asset.anchor.x * scale,
    y: vine.y + 28,
    scale,
    decorative: true,
    layer: 'hang',
  };
}

function compileMover(platform) {
  const assetId = platform.render?.assetId;
  const moverAsset = FOREST_TILESET.assets[assetId];
  if (!moverAsset || !platform.motion) return null;
  const moverScale = platform.width / moverAsset.collision.w;
  const moverInstanceX = platform.x - moverAsset.collision.x * moverScale;
  const moverInstanceY = platform.y - moverAsset.collision.y * moverScale;
  const moverTravel = (platform.motion.endX ?? platform.x) - platform.x;
  return {
    id: platform.id,
    asset: assetId,
    x: moverInstanceX,
    y: moverInstanceY,
    toX: moverInstanceX + moverTravel,
    toY: moverInstanceY,
    period: platform.motion.periodSeconds,
    phase: 0,
    scale: moverScale,
  };
}

function lightvineLink(decoration, flames) {
  if (decoration.type !== 'lightvine') return {};
  const nearest = flames
    .map((flame) => ({ flame, dist: Math.abs(flame.x - decoration.x) }))
    .sort((a, b) => a.dist - b.dist)[0];
  if (!nearest || nearest.dist > 420) return {};
  return {
    light: {
      sanctuaries: [nearest.flame.id],
      sanctuaryOnly: true,
      sanctuaryRadius: Math.max(248, nearest.dist + 40),
    },
  };
}

function compileInteractive(item, layout) {
  if (item.type === 'fragile-bridge') {
    return {
      id: item.id,
      type: 'fragile-bridge',
      x: item.x,
      y: item.y,
      scale: item.scale ?? CONFIG.interactives.bridgeScale,
    };
  }
  if (item.type === 'shadow-spikes') {
    const scale = item.scale ?? CONFIG.interactives.spikeScale;
    return {
      id: item.id,
      type: 'shadow-spikes',
      x: item.x,
      y: item.y + Math.abs(-114) * scale,
      floorY: item.y,
      scale,
      phase: item.phaseOffsetSeconds ?? 0,
      damage: CONFIG.interactives.spikeDamage,
    };
  }
  if (item.type === 'light-sigil') {
    const scale = item.scale ?? CONFIG.interactives.sigilScale;
    const support = layout.platforms.find((platform) => platform.id === item.supportId);
    const floorY = support?.y ?? item.y;
    return {
      id: item.id,
      type: 'light-sigil',
      x: item.x,
      y: floorY,
      floorY,
      scale,
      gateIds: item.gateId ? [item.gateId] : [],
    };
  }
  const scale = item.scale ?? CONFIG.interactives.gateScale;
  const support = layout.platforms.find((platform) => platform.id === item.supportId);
  return {
    id: item.id,
    type: 'root-gate',
    x: item.x,
    y: item.y,
    floorY: support?.y ?? item.y,
    scale,
    sigilId: item.linkedSigilId,
  };
}

export function compileForestLevel(layout, extras = {}) {
  const WORLD = {
    width: layout.world.width,
    height: layout.world.height,
  };
  const WALK_Y = layout.platforms.find((platform) => platform.id === 'g01')?.y ?? 560;
  const groundPlatforms = layout.platforms.filter((platform) => platform.type === 'solid');
  const floatPlatforms = layout.platforms.filter((platform) => platform.type === 'oneWay');
  const movingPlatforms = layout.platforms.filter((platform) => platform.type === 'movingOneWay');

  const groundRuns = groundPlatforms.map((platform, index) => {
    const run = buildGroundRun(platform.x, platform.x + platform.width, platform.y, {
      worldBottom: WORLD.height,
      midStart: index % 2,
    });
    fitGroundTilesToWalk(run.tiles, platform.x, platform.x + platform.width);
    run.collider = {
      id: platform.id,
      x: platform.x,
      y: platform.y,
      w: platform.width,
      h: platform.height,
      type: 'ground',
      oneWay: false,
      blocksBeam: false,
    };
    run.walkStart = platform.x;
    run.walkableEnd = platform.x + platform.width;
    run.fill = {
      x: platform.x - 8,
      y: platform.y + 10,
      w: platform.width + 16,
      h: WORLD.height - platform.y,
    };
    return run;
  });

  const placedFloats = floatPlatforms.map(placeFloat).filter(Boolean);
  const moverDefs = movingPlatforms.map(compileMover).filter(Boolean);
  const hanging = (layout.decorations || []).filter((item) => item.type === 'hanging_vine');
  const hangSupports = hanging.map(hangTile);

  const tiles = instantiateTiles([
    ...groundRuns.flatMap((run) => run.tiles),
    ...groundRuns.flatMap((run) => cliffTiles(run, WALK_Y, FOREST_SCALE)),
    ...hangSupports,
    ...placedFloats.map((item) => item.tile),
  ]);

  const vegetationInteractives = (layout.interactives || []).filter((item) => (
    item.scope === 'forestVegetation' || ['bounce_mushroom', 'leaf_plant', 'bramble'].includes(item.type)
  ));
  const forestInteractives = (layout.interactives || []).filter((item) => (
    ['fragile-bridge', 'shadow-spikes', 'light-sigil', 'root-gate'].includes(item.type)
  ));

  const plants = [
    ...(layout.decorations || []).map((decoration) => ({
      id: decoration.id,
      type: decoration.type,
      x: decoration.x,
      y: decoration.y,
      phase: decoration.phaseOffset,
      decorative: true,
      ...lightvineLink(decoration, layout.flames || []),
    })),
    ...vegetationInteractives.map((item) => {
      const plant = {
        id: item.id,
        type: item.type,
        x: item.x,
        y: item.y,
      };
      if (item.type === 'bounce_mushroom') plant.bounce = { impulse: CONFIG.vegetation.bounceImpulse };
      if (item.type === 'bramble') plant.hazard = { damage: CONFIG.vegetation.brambleDamage };
      if (item.type === 'leaf_plant') {
        plant.light = { emberRadius: 176, threshold: CONFIG.vegetation.awakenThreshold };
      }
      return plant;
    }),
  ];

  const interactives = forestInteractives.map((item) => compileInteractive(item, layout));

  const platforms = [
    { x: -40, y: 0, w: 40, h: WORLD.height, type: 'wall', blocksBeam: true },
    { x: WORLD.width, y: 0, w: 40, h: WORLD.height, type: 'wall', blocksBeam: true },
    ...groundRuns.map((run) => run.collider),
    ...placedFloats.map((item) => item.collider),
  ];

  const flames = (layout.flames || []).map((flame) => ({
    id: flame.id,
    x: flame.x,
    y: flame.y,
    checkpoint: feetToBody(flame.checkpoint.x, flame.checkpoint.y),
  }));

  const enemies = (layout.enemies || []).map((enemy) => {
    const size = ENEMY_SIZE[enemy.type] || { w: 28, h: 24 };
    if (enemy.anchor === 'center') {
      return {
        id: enemy.id,
        type: enemy.type,
        x: enemy.x - size.w / 2,
        y: enemy.y - size.h / 2,
        patrolMin: enemy.patrolMin,
        patrolMax: enemy.patrolMax,
        amp: enemy.verticalAmplitude,
      };
    }
    return {
      id: enemy.id,
      type: enemy.type,
      x: enemy.x - size.w / 2,
      y: enemy.y - size.h,
      patrolMin: enemy.patrolMin,
      patrolMax: enemy.patrolMax,
    };
  });

  const exitSupportY = layout.platforms.find((platform) => platform.id === layout.exit?.supportId)?.y
    ?? layout.exit?.y;

  return {
    id: layout.id,
    worldId: layout.worldId,
    schemeId: layout.id,
    name: layout.name,
    title: layout.name,
    worldName: layout.worldName,
    world: WORLD,
    size: WORLD,
    spawn: feetToBody(layout.spawn.x, layout.spawn.y),
    startingEnergy: layout.startingEnergy,
    tileset: FOREST_TILESET,
    tiles,
    movers: moverDefs,
    interactives,
    groundFills: groundRuns.map((run) => run.fill),
    pitFills: groundPlatforms.slice(0, -1).map((platform, index) => {
      const next = groundPlatforms[index + 1];
      return {
        x: platform.x + platform.width,
        y: platform.y,
        w: next.x - (platform.x + platform.width),
        h: WORLD.height - platform.y,
      };
    }),
    groundRuns: groundRuns.map((run) => ({
      id: run.collider.id,
      walkStart: run.walkStart,
      walkableEnd: run.walkableEnd,
    })),
    platforms,
    vegetation: { type: 'forest-sprites', worldId: 'forest' },
    plants,
    decorations: hangSupports,
    obstacles: [],
    mechanisms: moverDefs,
    pickups: (layout.pickups || []).map(pickupTopLeft),
    flames,
    sanctuaries: flames,
    enemies,
    portal: {
      x: layout.exit.x,
      y: exitSupportY,
      scale: layout.exit.scale,
      supportId: layout.exit.supportId,
    },
    exit: {
      x: layout.exit.x,
      y: exitSupportY,
      scale: layout.exit.scale,
      supportId: layout.exit.supportId,
    },
    sections: layout.sections,
    next: extras.next ?? null,
    hints: extras.hints || [],
  };
}
