import { CONFIG } from '../../config.js';
import { MAP_SCHEMES_PER_WORLD, worldAssetPaths } from '../../core/AssetPaths.js?v=map2';

const assets = worldAssetPaths('forest');

/** Foresta dei Sussurri — first world. Other worlds register their own pack. */
export const forestWorld = {
  id: 'forest',
  name: 'Foresta dei Sussurri',
  firstScheme: 'forest-01',
  schemes: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08', 'forest-09', 'forest-10'],
  map: {
    manifest: 'map-v2.json',
    expectedNodeCount: MAP_SCHEMES_PER_WORLD,
    worldNumber: 1,
  },
  assets,
  tileset: {
    manifest: `${assets.tiles}/tileset.json`,
    terrain: `${assets.tiles}/terrain.png`,
    platforms: `${assets.tiles}/platforms.png`,
    terrainAtlas: 'terrain.png',
    platformsAtlas: 'platforms.png',
  },
  enemyManifest: `${assets.enemies}/sprites.json`,
  enemyGroups: ['forest-umbrae'],
  enemies: ['ombretto', 'guscio', 'pipistrello', 'spettro'],
  sharedEnemies: [],
  bosses: ['forest-guardian'],
  background: 'forest-parallax',
  backgrounds: {
    worldId: 'forest',
    manifest: `${assets.backgrounds}/parallax.json`,
    root: assets.backgrounds,
  },
  portals: {
    worldId: 'forest',
    manifest: `${assets.portals}/portal.json`,
    atlas: `${assets.portals}/forest-portal.png`,
    root: assets.portals,
  },
  interactives: {
    worldId: 'forest',
    manifest: `${assets.interactives}/interactives.json`,
    root: assets.interactives,
    atlases: {
      'fragile-bridge.png': `${assets.interactives}/fragile-bridge.png`,
      'shadow-spikes.png': `${assets.interactives}/shadow-spikes.png`,
      'light-sigil.png': `${assets.interactives}/light-sigil.png`,
      'root-gate.png': `${assets.interactives}/root-gate.png`,
    },
  },
  templeDecor: {
    worldId: 'forest',
    arch: { key: 'forest-temple-ancient-arch', file: 'assets/worlds/forest/decorations/temple/ancient-arch.png' },
  },
  corruptionDecor: {
    worldId: 'forest',
    roots: {
      key: 'forest-corruption-roots-09',
      file: 'assets/worlds/forest/decorations/corruption/corrupted-roots.png',
    },
  },
  guardianPack: {
    worldId: 'forest',
    poses: { key: 'forest-guardian-poses', file: 'assets/worlds/forest/bosses/guardian/guardian-poses.png' },
    extra: { key: 'forest-guardian-extra', file: 'assets/worlds/forest/bosses/guardian/guardian-extra.png' },
    rigBody: { key:'forest-guardian-rig-body',file:'assets/worlds/forest/bosses/guardian/rig/body-atlas.png' },
    rigLimbs: { key:'forest-guardian-rig-limbs',file:'assets/worlds/forest/bosses/guardian/rig/limbs-atlas.png' },
  },
  vegetation: {
    worldId: 'forest',
    manifest: `${assets.vegetation}/vegetazione.json`,
    root: assets.vegetation,
    atlases: {
      'flowers-fungi.png': `${assets.vegetation}/flowers-fungi.png`,
      'ferns-vines.png': `${assets.vegetation}/ferns-vines.png`,
      'interactive-plants.png': `${assets.vegetation}/interactive-plants.png`,
      'thorns-lightvine.png': `${assets.vegetation}/thorns-lightvine.png`,
    },
  },
  palette: {
    skyTop: '#12142E',
    skyMid: '#171A3D',
    skyBottom: '#10182C',
    farTrees: '#1A1640',
    midTrees: '#22184A',
    nearTrees: '#1C2048',
    crystal: '#32BDC4',
    mist: 'rgba(80, 70, 140, 0.08)',
    groundFill: [58, 30, 52],
    wall: '#1A1638',
    wallEdge: '#2A2458',
  },
  lighting: {
    min: CONFIG.lighting.min,
    max: CONFIG.lighting.max,
    transition: 1.8,
  },
  audio: {
    music: null,
    ambient: null,
  },
};
