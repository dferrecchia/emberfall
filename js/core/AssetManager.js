import { SHARED_ASSETS } from './AssetPaths.js?v=menu1';

const PICKUP_TYPES = ['scintilla', 'nucleo', 'cristallo'];
const LEVEL_SHEETS = [
  'ember-scintilla.png',
  'ember-brace.png',
  'ember-fiamma.png',
  'ember-nova.png',
];

/**
 * Loads shared Emberfall packs once, then the active world's exclusive assets.
 * World tilesets and enemies are swapped when the World Manager changes world.
 */
export class AssetManager {
  constructor() {
    this.images = new Map();
    this.manifest = null;
    this.emberReady = false;
    this.enemyManifest = null;
    this.enemyReady = false;
    this.pickupManifest = null;
    this.pickupReady = false;
    this.sanctuaryManifest = null;
    this.sanctuaryReady = false;
    this.tilesetManifest = null;
    this.tilesetReady = false;
    this.forestManifest = null;
    this.forestReady = false;
    this.vegetationManifest = null;
    this.vegetationReady = false;
    this.worldVegetationAtlases = [];
    this.interactivesManifest = null;
    this.interactivesReady = false;
    this.worldInteractiveAtlases = [];
    this.parallaxManifest = null;
    this.parallaxReady = false;
    this.worldBackgroundKeys = [];
    this.worldId = null;
    this.worldEnemyTypes = [];
    this.vfxManifest = null;
    this.vfxReady = false;
    this.checkpointManifest = null;
    this.checkpointReady = false;
    this.hudManifest = null;
    this.hudReady = false;
    this.menuManifest = null;
    this.menuReady = false;
    this.portalManifest = null;
    this.portalReady = false;
    this.sharedReady = false;
  }

  async loadAll(world) {
    await this.loadShared();
    if (world) await this.loadWorld(world);
  }

  async loadShared() {
    if (this.sharedReady) return;
    await Promise.all([
      this._loadEmber(),
      this._loadPickups(),
      this._loadSanctuaries(),
      this._loadVfx(),
      this._loadCheckpoint(),
      this._loadHud(),
      this._loadMenu(),
    ]);
    this.sharedReady = this.emberReady && this.pickupReady && this.sanctuaryReady;
  }

  async _loadHud() {
    const base = SHARED_ASSETS.ui;
    const manifest = await this._loadJson(`${base}/hud.json`);
    const panels = await this._loadImage('hud-panels', `${base}/hud-panels.png`);
    const icons = await this._loadImage('hud-icons', `${base}/hud-icons.png`);
    if (manifest?.frames && panels && icons) {
      this.hudManifest = manifest;
      this.hudReady = true;
      return;
    }
    this.hudManifest = manifest;
    this.hudReady = false;
  }

  async _loadMenu() {
    const base = SHARED_ASSETS.menu;
    const manifest = await this._loadJson(`${base}/menu.json`);
    const logo = await this._loadImage('menu-logo', `${base}/emberfall-logo.png`);
    const forest = await this._loadImage('menu-forest', `${base}/menu-forest.png`);
    const panels = await this._loadImage('menu-panels', `${base}/menu-panels.png`);
    this.menuManifest = manifest;
    this.menuReady = Boolean(manifest?.frames && logo && forest && panels);
  }

  async _loadVfx() {
    const base = SHARED_ASSETS.vfx;
    const manifest = await this._loadJson(`${base}/vfx.json`);
    const magic = await this._loadImage('vfx-magic', `${base}/magic-atlas.png`);
    const particles = await this._loadImage('vfx-particles', `${base}/particle-atlas.png`);
    if (manifest?.sprites && magic && particles) {
      this.vfxManifest = manifest;
      this.vfxReady = true;
      return;
    }
    this.vfxManifest = manifest;
    this.vfxReady = false;
  }

  async _loadCheckpoint() {
    const base = SHARED_ASSETS.checkpoint;
    const manifest = await this._loadJson(`${base}/checkpoint.json`);
    const image = await this._loadImage('checkpoint-aura', `${base}/${manifest?.file || 'checkpoint-aura.png'}`);
    if (manifest?.frames?.length === 16 && manifest.animations && image) {
      this.checkpointManifest = manifest;
      this.checkpointReady = true;
      return;
    }
    this.checkpointManifest = manifest;
    this.checkpointReady = false;
  }

  async loadWorld(world) {
    this._clearWorldAssets();
    this.worldId = world.id;
    await Promise.all([
      this._loadWorldTileset(world),
      this._loadWorldEnemies(world),
      this._loadWorldVegetation(world),
      this._loadWorldInteractives(world),
      this._loadWorldBackgrounds(world),
      this._loadWorldPortal(world),
      this._loadWorldTempleDecor(world),
      this._loadWorldCorruptionDecor(world),
      this._loadWorldGuardianPack(world),
    ]);
  }

  _clearWorldAssets() {
    for (const key of ['tiles-terrain', 'tiles-platforms', 'forest-terrain', 'forest-platforms']) {
      this.images.delete(key);
    }
    for (const type of this.worldEnemyTypes) this.images.delete(type);
    this.worldEnemyTypes = [];
    this.enemyManifest = null;
    this.enemyReady = false;
    this.tilesetManifest = null;
    this.tilesetReady = false;
    this.forestManifest = null;
    this.forestReady = false;
    for (const atlas of this.worldVegetationAtlases) this.images.delete(`veg-${atlas}`);
    this.worldVegetationAtlases = [];
    this.vegetationManifest = null;
    this.vegetationReady = false;
    for (const atlas of this.worldInteractiveAtlases) this.images.delete(`int-${atlas}`);
    this.worldInteractiveAtlases = [];
    this.interactivesManifest = null;
    this.interactivesReady = false;
    for (const key of this.worldBackgroundKeys) this.images.delete(key);
    this.worldBackgroundKeys = [];
    this.parallaxManifest = null;
    this.parallaxReady = false;
    this.images.delete('forest-portal');
    this.portalManifest = null;
    this.portalReady = false;
    this.images.delete('forest-temple-ancient-arch');
    this.images.delete('forest-corruption-roots-09');
    this.images.delete('forest-guardian-poses');
    this.images.delete('forest-guardian-extra');
    this.images.delete('forest-guardian-rig-body');
    this.images.delete('forest-guardian-rig-limbs');
  }

  async _loadWorldTempleDecor(world) {
    const pack = world?.templeDecor;
    if (!pack?.arch?.file || world.id !== pack.worldId) return;
    await this._loadImage(pack.arch.key || 'forest-temple-ancient-arch', pack.arch.file);
  }

  async _loadWorldCorruptionDecor(world) {
    const pack = world?.corruptionDecor;
    if (!pack?.roots?.file || world.id !== pack.worldId) return;
    await this._loadImage(pack.roots.key || 'forest-corruption-roots-09', pack.roots.file);
  }

  async _loadWorldGuardianPack(world) {
    const pack = world?.guardianPack;
    if (!pack || world.id !== pack.worldId) return;
    const loads = [];
    if (pack.rigBody?.file) {
      loads.push(this._loadImage(pack.rigBody.key || 'forest-guardian-rig-body', pack.rigBody.file));
    }
    if (pack.rigLimbs?.file) {
      loads.push(this._loadImage(pack.rigLimbs.key || 'forest-guardian-rig-limbs', pack.rigLimbs.file));
    }
    if (loads.length) await Promise.all(loads);
  }

  async _loadWorldBackgrounds(world) {
    const pack = world?.backgrounds;
    if (!pack?.manifest || (pack.worldId && pack.worldId !== world.id)) {
      this.parallaxReady = false;
      return;
    }
    const manifest = await this._loadJson(pack.manifest);
    if (!manifest?.layers?.length) {
      this.parallaxReady = false;
      return;
    }
    if (manifest.worldId && manifest.worldId !== world.id) {
      this.parallaxReady = false;
      return;
    }
    const root = pack.root || '';
    const keys = [];
    const loaded = await Promise.all(
      manifest.layers.map((layer) => {
        const key = `bg-${world.id}-${layer.id}`;
        keys.push(key);
        const src = `${root}/${layer.file}`.replace(/\/+/g, '/');
        return this._loadImage(key, src);
      }),
    );
    this.worldBackgroundKeys = keys;
    if (loaded.every(Boolean)) {
      this.parallaxManifest = manifest;
      this.parallaxReady = true;
      return;
    }
    this.parallaxReady = false;
  }

  backgroundImage(worldId, layerId) {
    return this.get(`bg-${worldId}-${layerId}`);
  }

  async _loadWorldVegetation(world) {
    const pack = world?.vegetation;
    if (!pack?.manifest || pack.worldId && pack.worldId !== world.id) {
      this.vegetationReady = false;
      return;
    }
    const manifest = await this._loadJson(pack.manifest);
    const atlases = Object.keys(manifest?.atlases || {});
    if (!manifest?.plants || !atlases.length) {
      this.vegetationReady = false;
      return;
    }
    const loaded = await Promise.all(
      atlases.map((atlas) => {
        const src = pack.atlases?.[atlas] || `${pack.root || ''}/${atlas}`.replace(/\/+/g, '/');
        return this._loadImage(`veg-${atlas}`, src);
      }),
    );
    this.worldVegetationAtlases = atlases;
    if (loaded.every(Boolean)) {
      this.vegetationManifest = manifest;
      this.vegetationReady = true;
      return;
    }
    this.vegetationReady = false;
  }

  vegetationImage(atlas) {
    return this.get(`veg-${atlas}`);
  }

  async _loadWorldInteractives(world) {
    const pack = world?.interactives;
    if (!pack?.manifest || (pack.worldId && pack.worldId !== world.id)) {
      this.interactivesReady = false;
      return;
    }
    const manifest = await this._loadJson(pack.manifest);
    const files = Object.keys(manifest?.assets || {}).map((id) => manifest.assets[id].file).filter(Boolean);
    if (!manifest?.assets || !files.length) {
      this.interactivesReady = false;
      return;
    }
    if (manifest.worldId && manifest.worldId !== world.id) {
      this.interactivesReady = false;
      return;
    }
    const loaded = await Promise.all(
      files.map((file) => {
        const src = pack.atlases?.[file] || `${pack.root || ''}/${file}`.replace(/\/+/g, '/');
        return this._loadImage(`int-${file}`, src);
      }),
    );
    this.worldInteractiveAtlases = files;
    if (loaded.every(Boolean)) {
      this.interactivesManifest = manifest;
      this.interactivesReady = true;
      return;
    }
    this.interactivesReady = false;
  }

  interactiveImage(file) {
    return this.get(`int-${file}`);
  }

  async _loadWorldPortal(world) {
    const pack = world?.portals;
    if (!pack?.manifest || (pack.worldId && pack.worldId !== world.id)) {
      this.portalReady = false;
      return;
    }
    const manifest = await this._loadJson(pack.manifest);
    if (!manifest?.frames?.length || !manifest.animations) {
      this.portalReady = false;
      return;
    }
    if (manifest.worldId && manifest.worldId !== world.id) {
      this.portalReady = false;
      return;
    }
    const src = pack.atlas || `${pack.root || ''}/${manifest.file || 'forest-portal.png'}`.replace(/\/+/g, '/');
    const image = await this._loadImage('forest-portal', src);
    if (image && manifest.frames.length === 24) {
      this.portalManifest = manifest;
      this.portalReady = true;
      return;
    }
    this.portalManifest = manifest;
    this.portalReady = false;
  }

  async _loadWorldTileset(world) {
    const pack = world.tileset;
    if (!pack?.manifest) {
      this.tilesetReady = false;
      return;
    }
    const manifest = await this._loadJson(pack.manifest);
    const terrain = await this._loadImage('tiles-terrain', pack.terrain);
    const platforms = await this._loadImage('tiles-platforms', pack.platforms);
    if (manifest?.assets && terrain && platforms) {
      this.tilesetManifest = manifest;
      this.tilesetReady = true;
      this.images.set('forest-terrain', terrain);
      this.images.set('forest-platforms', platforms);
      this.forestManifest = manifest;
      this.forestReady = world.id === 'forest';
      return;
    }
    this.tilesetReady = false;
    this.forestReady = false;
  }

  async _loadSanctuaries() {
    const base = SHARED_ASSETS.sanctuaries;
    const manifest = await this._loadJson(`${base}/sprites.json`);
    if (!manifest?.frames?.length || !manifest.animations) {
      this.sanctuaryReady = false;
      return;
    }
    const image = await this._loadImage('sanctuary', `${base}/${manifest.file || 'sanctuary.png'}`);
    if (image) {
      this.sanctuaryManifest = manifest;
      this.sanctuaryReady = true;
      return;
    }
    this.sanctuaryReady = false;
  }

  async _loadPickups() {
    const base = SHARED_ASSETS.pickups;
    const manifest = await this._loadJson(`${base}/sprites.json`);
    if (!manifest?.pickups) {
      this.pickupReady = false;
      return;
    }
    const loaded = await Promise.all(
      PICKUP_TYPES.map((type) => {
        const file = manifest.pickups[type]?.file;
        return file ? this._loadImage(`pickup-${type}`, `${base}/${file}`) : Promise.resolve(null);
      }),
    );
    if (loaded.every(Boolean)) {
      this.pickupManifest = manifest;
      this.pickupReady = true;
      return;
    }
    this.pickupReady = false;
  }

  async _loadWorldEnemies(world) {
    const base = world.assets?.enemies;
    const types = world.enemies || [];
    if (!base || !types.length) {
      this.enemyReady = false;
      return;
    }
    const manifest = await this._loadJson(world.enemyManifest || `${base}/sprites.json`);
    if (!manifest?.enemies) {
      this.enemyReady = false;
      return;
    }
    const loaded = await Promise.all(
      types.map((type) => {
        const file = manifest.enemies[type]?.file;
        return file ? this._loadImage(type, `${base}/${file}`) : Promise.resolve(null);
      }),
    );
    this.worldEnemyTypes = types;
    if (loaded.every(Boolean)) {
      this.enemyManifest = manifest;
      this.enemyReady = true;
      return;
    }
    this.enemyReady = false;
  }

  async _loadEmber() {
    const base = SHARED_ASSETS.ember;
    const manifest = await this._loadJson(`${base}/sprites.json`);
    if (!manifest || manifest.schemaVersion !== 2) {
      this.emberReady = false;
      return;
    }
    const loaded = await Promise.all(
      LEVEL_SHEETS.map((file) => this._loadImage(file, `${base}/${file}`)),
    );
    if (loaded.every(Boolean)) {
      this.manifest = manifest;
      this.emberReady = true;
      return;
    }
    this.emberReady = false;
  }

  async _loadJson(src) {
    try {
      const res = await fetch(src);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  _loadImage(key, src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  get(key) {
    return this.images.get(key) || null;
  }

  emberSheet(file) {
    return this.get(file);
  }

  tilesetImage(atlas, world) {
    if (atlas === (world?.tileset?.terrainAtlas || 'terrain.png')) return this.get('tiles-terrain');
    return this.get('tiles-platforms');
  }
}
