import { EnemyRegistry } from '../enemies/EnemyRegistry.js';
import { registerForestEnemies } from '../enemies/forestEnemies.js';
import { forest01 } from '../levels/forest01.js?v=bounce2';
import { forest02 } from '../levels/forest02.js?v=f22';
import { forest03 } from '../levels/forest03.js?v=f23';
import { forest04 } from '../levels/forest04.js?v=f24';
import { forest05 } from '../levels/forest05.js?v=f25';
import { forest06 } from '../levels/forest06.js?v=f26';
import { forest07 } from '../levels/forest07.js?v=f27';
import { forest08 } from '../levels/forest08.js?v=f28';
import { forest09 } from '../levels/forest09.js?v=f29';
import { forest10 } from '../levels/forest10.js?v=f29';
import { withForestVerticality } from '../levels/ForestVerticality.js?v=f30';
import { compileForestLevel } from '../levels/compileForestLevel.js?v=f23';
import { forestWorld } from './forest/world.js?v=f291';
import { LevelManager } from './LevelManager.js?v=map2';
import { WorldManager } from './WorldManager.js';


export const DEFAULT_WORLD_ID = 'forest';

export function createCatalog(assets) {
  const enemies = new EnemyRegistry();
  registerForestEnemies(enemies);

  const worlds = new WorldManager(assets);
  worlds.register(forestWorld);

  const levels = new LevelManager(worlds, enemies);
  levels.register(withForestVerticality(forest01, compileForestLevel));
  levels.register(withForestVerticality(forest02, compileForestLevel));
  levels.register(withForestVerticality(forest03, compileForestLevel));
  levels.register(withForestVerticality(forest04, compileForestLevel));
  levels.register(withForestVerticality(forest05, compileForestLevel));
  levels.register(withForestVerticality(forest06, compileForestLevel));
  levels.register(withForestVerticality(forest07, compileForestLevel));
  levels.register(withForestVerticality(forest08, compileForestLevel));
  levels.register(withForestVerticality(forest09, compileForestLevel));
  levels.register(forest10);

  return { enemies, worlds, levels, defaultWorldId: DEFAULT_WORLD_ID };
}
