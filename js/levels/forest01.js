/**
 * Foresta dei Sussurri — schema 1, Il risveglio della foresta.
 * Layout di progetto: assets/worlds/forest/levels/forest-01.json
 * Coordinate JSON: piedi/base per entità a terra, centro per volanti e pickup.
 * Coordinate motore: Ember/nemici/pickup in alto-sinistra della hitbox.
 */
import layout from '../../assets/worlds/forest/levels/forest-01.json?v=bounce2' with { type: 'json' };
import { CONFIG } from '../config.js?v=bounce2';
import {
  FOREST_SCALE,
  FOREST_TILESET,
  buildGroundRun,
  cliffTiles,
  instantiateTiles,
  fitGroundTilesToWalk,
} from '../world/ForestTileset.js?v=f02';

const WORLD = {
  width: layout.world.width,
  height: layout.world.height,
};
const WALK_Y = layout.platforms.find((platform) => platform.id === 'g01')?.y ?? 560;
const EMBER_W = CONFIG.ember.width;
const EMBER_H = CONFIG.ember.height;
const PICKUP_SIZE = { 10: 11, 25: 14, 50: 18 };
const ENEMY_SIZE = {
  ombretto: { w: 26, h: 24 },
  guscio: { w: 46, h: 28 },
  pipistrello: { w: 32, h: 22 },
  spettro: { w: 30, h: 26 },
};

function feetToBody(x, y, w = EMBER_W, h = EMBER_H) {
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
  const assetId = platform.render.assetId;
  const asset = FOREST_TILESET.assets[assetId];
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

const groundPlatforms = layout.platforms.filter((platform) => platform.type === 'solid');
const SIGIL_X = 1036;
const SIGIL_SHELF_X = 1016;
const floatPlatforms = layout.platforms
  .filter((platform) => platform.type === 'oneWay')
  .map((platform) => (platform.id === 'sigilShelf' ? { ...platform, x: SIGIL_SHELF_X } : platform));
const movingPlatform = layout.platforms.find((platform) => platform.type === 'movingOneWay');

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

const placedFloats = floatPlatforms.map(placeFloat);

const moverAsset = FOREST_TILESET.assets[movingPlatform.render.assetId];
const moverScale = movingPlatform.width / moverAsset.collision.w;
const moverInstanceX = movingPlatform.x - moverAsset.collision.x * moverScale;
const moverInstanceY = movingPlatform.y - moverAsset.collision.y * moverScale;
const moverTravel = (movingPlatform.motion.endX ?? movingPlatform.x) - movingPlatform.x;
const moverDefs = [
  {
    id: movingPlatform.id,
    asset: movingPlatform.render.assetId,
    x: moverInstanceX,
    y: moverInstanceY,
    toX: moverInstanceX + moverTravel,
    toY: moverInstanceY,
    period: movingPlatform.motion.periodSeconds,
    phase: 0,
    scale: moverScale,
  },
];

const hanging = layout.decorations.filter((item) => item.type === 'hanging_vine');
const hangSupports = hanging.map(hangTile);

const tiles = instantiateTiles([
  ...groundRuns.flatMap((run) => run.tiles),
  ...groundRuns.flatMap((run) => cliffTiles(run, WALK_Y, FOREST_SCALE)),
  ...hangSupports,
  ...placedFloats.map((item) => item.tile),
]);

const vegetationInteractives = layout.interactives.filter((item) => (
  item.scope === 'forestVegetation' || ['bounce_mushroom', 'leaf_plant', 'bramble'].includes(item.type)
));
const forestInteractives = layout.interactives.filter((item) => (
  ['fragile-bridge', 'shadow-spikes', 'light-sigil', 'root-gate'].includes(item.type)
));

const flameById = Object.fromEntries(layout.flames.map((flame) => [flame.id, flame]));

function lightvineLink(decoration) {
  if (decoration.type !== 'lightvine') return {};
  const nearest = layout.flames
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

const plants = [
  ...layout.decorations.map((decoration) => ({
    id: decoration.id,
    type: decoration.type,
    x: decoration.x,
    y: decoration.y,
    phase: decoration.phaseOffset,
    decorative: true,
    ...lightvineLink(decoration),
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

const interactives = forestInteractives.map((item) => {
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
    const scale = CONFIG.interactives.sigilScale;
    const support = layout.platforms.find((platform) => platform.id === item.supportId);
    const floorY = support?.y ?? item.y;
    return {
      id: item.id,
      type: 'light-sigil',
      x: SIGIL_X,
      y: floorY,
      floorY,
      scale,
      gateIds: [item.gateId],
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
});

const platforms = [
  { x: -40, y: 0, w: 40, h: WORLD.height, type: 'wall', blocksBeam: true },
  { x: WORLD.width, y: 0, w: 40, h: WORLD.height, type: 'wall', blocksBeam: true },
  ...groundRuns.map((run) => run.collider),
  ...placedFloats.map((item) => item.collider),
];

const flames = layout.flames.map((flame) => ({
  id: flame.id,
  x: flame.x,
  y: flame.y,
  checkpoint: feetToBody(flame.checkpoint.x, flame.checkpoint.y),
}));

const enemies = layout.enemies.map((enemy) => {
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

export const forest01 = {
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
  pickups: layout.pickups.map(pickupTopLeft),
  flames,
  sanctuaries: flames,
  enemies,
  portal: {
    x: layout.exit.x,
    y: layout.platforms.find((platform) => platform.id === layout.exit.supportId)?.y ?? layout.exit.y,
    scale: layout.exit.scale,
    supportId: layout.exit.supportId,
  },
  exit: {
    x: layout.exit.x,
    y: layout.platforms.find((platform) => platform.id === layout.exit.supportId)?.y ?? layout.exit.y,
    scale: layout.exit.scale,
    supportId: layout.exit.supportId,
  },
  sections: layout.sections,
  next: { worldId: 'forest', schemeId: 'forest-02' },
  hints: [
    { x: 80, y: 500, text: 'A/D muovi  ·  Spazio salta' },
    { x: 160, y: 500, text: 'Raccogli i frammenti di luce' },
    { x: 430, y: 500, text: 'Salta il varco e atterra in sicurezza' },
    { x: 700, y: 500, text: 'Passa sul santuario per accenderlo' },
    { x: 1180, y: 500, text: 'Il fungo elastico lancia verso la piattaforma alta' },
    { x: 1090, y: 430, text: 'Colpisci il sigillo con C per aprire il varco' },
    { x: 1460, y: 500, text: 'I nemici allineati temono il raggio' },
    { x: 1768, y: 500, text: 'I rovi si saltano o cadono con la luce' },
    { x: 2110, y: 500, text: 'Seconda fiammella · checkpoint' },
    { x: 2280, y: 500, text: 'Il ponte di corteccia cede dopo l\'atterraggio' },
    { x: 2365, y: 600, text: 'Sotto il ponte c\'è un recupero' },
    { x: 2580, y: 500, text: 'Il cristallo viola anticipa le spine' },
    { x: 2935, y: 500, text: 'Ricaricati prima del coro delle ombre' },
    { x: 3180, y: 500, text: 'Una mega onda pulisce l\'inquadratura' },
    { x: 3450, y: 480, text: 'La piattaforma mobile è facoltativa' },
    { x: 3730, y: 500, text: 'Terza fiammella · checkpoint' },
    { x: 3910, y: 448, text: 'Il portale si apre quando tutte le fiammelle sono accese' },
  ],
};

export { layout as forest01Layout, flameById };
