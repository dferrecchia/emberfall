/**
 * Registers worlds and loads the active world's exclusive assets.
 * Shared packs stay in AssetManager and are not duplicated per world.
 */
export class WorldManager {
  constructor(assets) {
    this.assets = assets;
    this.worlds = new Map();
    this.current = null;
  }

  register(world) {
    if (!world?.id) throw new Error('World definition requires an id');
    this.worlds.set(world.id, world);
    return this;
  }

  get(id) {
    const world = this.worlds.get(id);
    if (!world) throw new Error(`Mondo sconosciuto: ${id}`);
    return world;
  }

  has(id) {
    return this.worlds.has(id);
  }

  list() {
    return [...this.worlds.values()];
  }

  async load(id) {
    const world = this.get(id);
    if (this.current?.id === world.id && this.assets.worldId === world.id) {
      this.current = world;
      return world;
    }
    await this.assets.loadWorld(world);
    this.current = world;
    return world;
  }
}
