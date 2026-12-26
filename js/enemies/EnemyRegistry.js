import { GroundEnemy } from '../entities/GroundEnemy.js';
import { FlyingEnemy } from '../entities/FlyingEnemy.js';

/**
 * Modular enemy catalog.
 * Worlds opt into groups, exclusive types, shared types or variants.
 * Levels still list the exact spawn instances.
 */
export class EnemyRegistry {
  constructor() {
    this.types = new Map();
    this.groups = new Map();
  }

  register(def) {
    if (!def?.id) throw new Error('Enemy definition requires an id');
    this.types.set(def.id, { ...def });
    return this;
  }

  registerGroup(id, typeIds) {
    this.groups.set(id, [...typeIds]);
    return this;
  }

  has(id) {
    return this.types.has(id);
  }

  get(id) {
    const def = this.types.get(id);
    if (!def) throw new Error(`Nemico non registrato: ${id}`);
    return def;
  }

  resolve(id) {
    const def = this.get(id);
    if (!def.extends) return { ...def, stats: { ...(def.stats || {}) } };
    const base = this.resolve(def.extends);
    return {
      ...base,
      ...def,
      id: def.id,
      sprite: def.sprite || base.sprite || def.id,
      stats: { ...base.stats, ...(def.stats || {}) },
      renderScale: def.renderScale ?? base.renderScale,
      refSpeed: def.refSpeed ?? base.refSpeed,
    };
  }

  groupTypes(groupId) {
    return [...(this.groups.get(groupId) || [])];
  }

  allowedTypes(world) {
    const ids = new Set();
    for (const groupId of world?.enemyGroups || []) {
      for (const typeId of this.groupTypes(groupId)) ids.add(typeId);
    }
    for (const typeId of world?.enemies || []) ids.add(typeId);
    for (const typeId of world?.sharedEnemies || []) ids.add(typeId);
    return ids;
  }

  spriteTypesForWorld(world) {
    const sprites = new Set();
    for (const typeId of this.allowedTypes(world)) {
      const def = this.resolve(typeId);
      sprites.add(def.sprite || def.id);
    }
    return [...sprites];
  }

  create(data, world) {
    const def = this.resolve(data.type);
    if (world) {
      const allowed = this.allowedTypes(world);
      if (allowed.size && !allowed.has(data.type) && !allowed.has(def.extends)) {
        throw new Error(`Il mondo ${world.id} non abilita il nemico ${data.type}`);
      }
    }
    const payload = {
      ...def.stats,
      ...data,
      type: data.type,
      sprite: data.sprite || def.sprite || data.type,
      locomotion: def.locomotion,
      renderScale: def.renderScale,
      refSpeed: def.refSpeed,
    };
    if (def.locomotion === 'fly') return new FlyingEnemy(payload);
    return new GroundEnemy(payload);
  }
}
