import { CONFIG } from '../config.js';

/**
 * Loads scheme data for the active world without cloning the game engine.
 * Advancing to the next scheme always restores Ember to light level 1.
 */
export class LevelManager {
  constructor(worldManager, enemyRegistry) {
    this.worlds = worldManager;
    this.enemies = enemyRegistry;
    this.schemes = new Map();
  }

  key(worldId, schemeId) {
    return `${worldId}:${schemeId}`;
  }

  register(scheme) {
    if (!scheme?.worldId || !scheme?.schemeId) {
      throw new Error('Scheme definition requires worldId and schemeId');
    }
    this.schemes.set(this.key(scheme.worldId, scheme.schemeId), scheme);
    return this;
  }

  get(worldId, schemeId) {
    const scheme = this.schemes.get(this.key(worldId, schemeId));
    if (!scheme) throw new Error(`Schema sconosciuto: ${worldId}/${schemeId}`);
    return scheme;
  }

  first(worldId) {
    const world = this.worlds.get(worldId);
    return this.get(worldId, world.firstScheme);
  }

  list() {
    return [...this.schemes.values()];
  }

  findById(id) {
    if (!id) return null;
    for (const scheme of this.schemes.values()) {
      if (scheme.schemeId === id || scheme.id === id) return scheme;
    }
    return null;
  }

  has(worldId, schemeId) {
    return this.schemes.has(this.key(worldId, schemeId));
  }

  registeredIds(worldId = null) {
    return this.list()
      .filter((scheme) => !worldId || scheme.worldId === worldId)
      .map((scheme) => scheme.schemeId);
  }

  _completedSet(completed) {
    if (completed instanceof Set) return completed;
    return new Set(Array.isArray(completed) ? completed : []);
  }

  schemeOrdinal(schemeId) {
    const match = String(schemeId || '').match(/-(\d{2,})$/);
    return match ? Number(match[1]) : NaN;
  }

  canonicalSchemeId(worldId, ordinal) {
    return `${worldId}-${String(ordinal).padStart(2, '0')}`;
  }

  /**
   * A registered scheme is startable only when it exists in catalog/world
   * and every previous canonical scheme (01..N-1) is registered and completed.
   * Planned map IDs are not runtime levels. Isolated later schemes never start,
   * including from the menu fallback. Missing prerequisites never unlock implicitly.
   */
  canStart(worldId, schemeId, { completed = new Set() } = {}) {
    if (!worldId || !schemeId) return false;
    if (!this.worlds.has(worldId)) return false;
    const scheme = this.schemes.get(this.key(worldId, schemeId));
    if (!scheme) return false;
    let world;
    try {
      world = this.worlds.get(worldId);
    } catch {
      return false;
    }
    const schemeIds = world.schemes || [];
    if (schemeIds.length && !schemeIds.includes(schemeId)) return false;
    const ordinal = this.schemeOrdinal(schemeId);
    if (!Number.isFinite(ordinal) || ordinal < 1) return false;
    const done = this._completedSet(completed);
    for (let i = 1; i < ordinal; i += 1) {
      const previousId = this.canonicalSchemeId(worldId, i);
      if (!this.schemes.has(this.key(worldId, previousId))) return false;
      if (!done.has(previousId)) return false;
    }
    return true;
  }

  /**
   * Real schemes only, as registered by worlds. The UI never invents levels.
   * Unregistered planned IDs stay out of this list.
   */
  menuEntries({ completed = new Set() } = {}) {
    const done = this._completedSet(completed);
    const entries = [];
    for (const world of this.worlds.list()) {
      const schemeIds = world.schemes || [];
      schemeIds.forEach((schemeId, index) => {
        const scheme = this.schemes.get(this.key(world.id, schemeId));
        if (!scheme) return;
        const title = scheme.title
          || (scheme.name && scheme.name !== world.name ? scheme.name : `Schema ${index + 1}`);
        const unlocked = this.canStart(world.id, schemeId, { completed: done });
        entries.push({
          id: scheme.schemeId,
          title,
          worldId: world.id,
          worldName: world.name,
          available: true,
          unlocked,
          completed: done.has(scheme.schemeId),
        });
      });
    }
    return entries;
  }

  next(scheme) {
    if (!scheme?.next?.schemeId) return null;
    const worldId = scheme.next.worldId || scheme.worldId;
    if (!this.worlds.has(worldId)) return null;
    return this.schemes.get(this.key(worldId, scheme.next.schemeId)) || null;
  }

  startingEnergy(scheme) {
    return scheme.startingEnergy ?? CONFIG.energy.start;
  }

  createEnemies(scheme, world) {
    return (scheme.enemies || []).map((entry) => this.enemies.create(entry, world));
  }

  createVegetation(scheme, world, assets) {
    if (!scheme || !world || scheme.worldId !== world.id) return null;
    if (!world.vegetation?.manifest || world.vegetation.worldId && world.vegetation.worldId !== world.id) {
      return null;
    }
    if (!assets?.vegetationReady || !assets.vegetationManifest) return null;
    return (scheme.plants || []).filter((plant) => plant.worldId == null || plant.worldId === world.id);
  }
}
