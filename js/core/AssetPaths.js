/** Canonical asset roots. Shared packs are reused by every world. */
export const SHARED_ASSETS = {
  ember: 'assets/shared/sprites/ember',
  pickups: 'assets/shared/sprites/pickups',
  sanctuaries: 'assets/shared/sprites/sanctuaries',
  effects: 'assets/shared/effects',
  vfx: 'assets/shared/vfx',
  checkpoint: 'assets/shared/vfx/checkpoint',
  ui: 'assets/shared/ui',
  menu: 'assets/shared/menu',
  audio: 'assets/shared/audio',
  story: 'assets/shared/story',
};

export function worldAssetRoot(worldId) {
  return `assets/worlds/${worldId}`;
}

export function worldAssetPaths(worldId) {
  const root = worldAssetRoot(worldId);
  return {
    root,
    tiles: `${root}/tiles`,
    vegetation: `${root}/vegetation`,
    backgrounds: `${root}/backgrounds`,
    enemies: `${root}/enemies`,
    interactives: `${root}/interactives`,
    portals: `${root}/portals`,
    audio: `${root}/audio`,
    story: `${root}/story`,
    levels: `${root}/levels`,
    map: `${root}/map`,
  };
}

/** Campaign policy: 4 worlds × 10 schemes. Future worlds reuse this contract. */
export const MAP_SCHEMES_PER_WORLD = 10;
export const MAP_CAMPAIGN_WORLD_COUNT = 4;
export const DEFAULT_MAP_MANIFEST_FILE = 'map-v2.json';

export function worldMapRoot(worldId) {
  return `${worldAssetRoot(worldId)}/map`;
}

function safeMapFileName(file) {
  if (!file || typeof file !== 'string') return null;
  const name = file.trim();
  if (!name || name.includes('..') || name.includes('/') || name.includes('\\')) return null;
  if (!/^[A-Za-z0-9._-]+$/.test(name)) return null;
  return name;
}

/**
 * Active map contract for a world pack.
 * Missing V2 assets must not fall back to the archived seven-node map.
 */
export function worldMapContract(worldId, world = null) {
  const map = world?.map && typeof world.map === 'object' ? world.map : {};
  const expected = Number(map.expectedNodeCount);
  const worldNumber = Number(map.worldNumber);
  return {
    worldId,
    manifestFile: safeMapFileName(map.manifest) || DEFAULT_MAP_MANIFEST_FILE,
    expectedNodeCount: Number.isFinite(expected) && expected > 0 ? expected : MAP_SCHEMES_PER_WORLD,
    worldNumber: Number.isFinite(worldNumber) && worldNumber > 0 ? worldNumber : null,
    campaignWorldCount: MAP_CAMPAIGN_WORLD_COUNT,
  };
}

export function worldMapManifestPath(worldId, file) {
  const safe = safeMapFileName(file) || DEFAULT_MAP_MANIFEST_FILE;
  return `${worldMapRoot(worldId)}/${safe}`;
}

export function worldMapAssetPath(worldId, file) {
  if (!file || String(file).includes('..') || String(file).includes('/') || String(file).includes('\\')) {
    return null;
  }
  return `${worldMapRoot(worldId)}/${file}`;
}

export function worldStoryRoot(worldId) {
  return `${worldAssetRoot(worldId)}/story`;
}

export function worldLevelStoryPath(worldId, schemeId) {
  return `${worldStoryRoot(worldId)}/${schemeId}-story.json`;
}

export function worldInterludeManifestPath(worldId, memoryId) {
  return `${worldStoryRoot(worldId)}/interludes/${memoryId}/manifest.json`;
}
