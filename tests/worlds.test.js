import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { EnemyRegistry } from '../js/enemies/EnemyRegistry.js';
import { registerForestEnemies } from '../js/enemies/forestEnemies.js';
import { forestWorld } from '../js/worlds/forest/world.js';
import { LevelManager } from '../js/worlds/LevelManager.js';
import { WorldManager } from '../js/worlds/WorldManager.js';
import { SHARED_ASSETS } from '../js/core/AssetPaths.js';
import { CONFIG } from '../js/config.js';
import { LightPickup, clearPickupFromSolids, pickupSize } from '../js/entities/LightPickup.js';
import { aabbOverlap } from '../js/config.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

export function runWorldTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('schema forest-01 espone i campi modulari', () => {
    assert(forest01.worldId === 'forest', 'worldId');
    assert(forest01.schemeId === 'forest-01', 'schemeId');
    assert(forest01.size?.width === 4320 && forest01.size?.height === 720, 'dimensioni');
    assert(forest01.spawn?.x === 106 && forest01.spawn?.y === 524, 'spawn piedi 120,560');
    assert(forest01.platforms.length > 0, 'piattaforme');
    assert(forest01.vegetation?.type === 'forest-sprites', 'vegetazione');
    assert(forest01.plants.length > 0, 'istanze vegetali');
    assert(forest01.enemies.length === 9, 'nemici dello schema');
    assert(forest01.pickups.length === 37, 'frammenti');
    assert(forest01.sanctuaries.length === 3, 'santuari');
    assert(forest01.mechanisms.length === 1, 'meccanismi');
    assert(forest01.portal?.y === 560, 'portale a terra');
    assert(forest01.portal?.x === 4170, 'portale in fondo');
    assert(forest01.next?.schemeId === 'forest-02', 'schema successivo forest-02');
    assert(forest01.startingEnergy === CONFIG.energy.start, 'energia iniziale');
    assert(forest01.title === 'Il risveglio della foresta', 'titolo schema');
  });

  check('i globi di luce non restano dentro i blocchi solidi', () => {
    const solids = forest01.platforms.filter((p) => !p.oneWay);
    for (const data of forest01.pickups) {
      const pickup = clearPickupFromSolids(new LightPickup(data), forest01.platforms, forest01.world);
      const box = pickup.hitbox();
      const hit = solids.find((p) => aabbOverlap(box, p));
      assert(!hit, `${data.id} dentro ${hit?.asset || hit?.type}`);
      assert(pickup.y > 40 && pickup.y < forest01.world.height - 20, `${data.id} fuori mondo`);
    }

    const trapped = new LightPickup({ id: 'trap', x: 200, y: 548, value: 25 });
    const block = forest01.platforms.find((p) => p.id === 'g01');
    assert(aabbOverlap(trapped.hitbox(), block), 'caso di prova nel terreno');
    clearPickupFromSolids(trapped, forest01.platforms, forest01.world);
    assert(!aabbOverlap(trapped.hitbox(), block), 'estratto dal terreno');
    assert(trapped.y + trapped.h <= block.y, 'sopra il terreno');
    assert(pickupSize(25) === 14, 'dimensione nucleo');
  });

  check('registro nemici: gruppo forest, variante e spawn selettivo', () => {
    const registry = new EnemyRegistry();
    registerForestEnemies(registry);
    registry.register({
      id: 'ombra-condivisa',
      extends: 'ombretto',
      sprite: 'ombretto',
      worlds: '*',
      stats: { damage: 8 },
    });
    registry.registerGroup('shared-echoes', ['ombra-condivisa']);

    const forestTypes = registry.allowedTypes(forestWorld);
    assert(forestTypes.has('ombretto') && forestTypes.has('spettro'), 'roster forest');
    assert(!forestTypes.has('ombra-condivisa'), 'variante non abilitata in forest');

    const spawned = forest01.enemies.map((entry) => registry.create(entry, forestWorld));
    assert(spawned.length === forest01.enemies.length, 'solo i nemici dello schema');
    assert(spawned.every((enemy) => forestTypes.has(enemy.type)), 'tipi ammessi');
    assert(spawned[0].damage === 10, 'danno ombretto');
    assert(spawned.find((enemy) => enemy.type === 'guscio')?.w === 46, 'hitbox guscio');

    const variant = registry.resolve('ombra-condivisa');
    assert(variant.stats.damage === 8, 'override variante');
    assert(variant.stats.speed === 46, 'eredita velocita');
  });

  check('level manager collega mondo e schema e riparte da energia 50', () => {
    const worlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    worlds.register(forestWorld);
    const registry = new EnemyRegistry();
    registerForestEnemies(registry);
    const levels = new LevelManager(worlds, registry);
    levels.register(forest01);
    const first = levels.first('forest');
    assert(first.schemeId === 'forest-01', 'primo schema');
    assert(levels.next(first) === null, 'fixture senza forest-02: next assente');
    assert(levels.startingEnergy(first) === 50, 'livello luminoso 1');
  });

  check('asset condivisi e forest nei nuovi percorsi', () => {
    const files = [
      `${SHARED_ASSETS.ember}/sprites.json`,
      `${SHARED_ASSETS.ember}/ember-scintilla.png`,
      `${SHARED_ASSETS.ember}/ember-brace.png`,
      `${SHARED_ASSETS.ember}/ember-fiamma.png`,
      `${SHARED_ASSETS.ember}/ember-nova.png`,
      `${SHARED_ASSETS.pickups}/sprites.json`,
      `${SHARED_ASSETS.pickups}/scintilla.png`,
      `${SHARED_ASSETS.pickups}/nucleo.png`,
      `${SHARED_ASSETS.pickups}/cristallo.png`,
      `${SHARED_ASSETS.sanctuaries}/sprites.json`,
      `${SHARED_ASSETS.sanctuaries}/sanctuary.png`,
      `${SHARED_ASSETS.vfx}/vfx.json`,
      `${SHARED_ASSETS.vfx}/magic-atlas.png`,
      `${SHARED_ASSETS.vfx}/particle-atlas.png`,
      `${SHARED_ASSETS.vfx}/ember-vfx.js`,
      `${SHARED_ASSETS.checkpoint}/checkpoint.json`,
      `${SHARED_ASSETS.checkpoint}/checkpoint-aura.png`,
      `${SHARED_ASSETS.ui}/hud.json`,
      `${SHARED_ASSETS.ui}/hud-panels.png`,
      `${SHARED_ASSETS.ui}/hud-icons.png`,
      `${SHARED_ASSETS.ui}/hud.js`,
      `${SHARED_ASSETS.ui}/hud.css`,
      `${SHARED_ASSETS.menu}/menu.json`,
      `${SHARED_ASSETS.menu}/emberfall-logo.png`,
      `${SHARED_ASSETS.menu}/menu-forest.png`,
      `${SHARED_ASSETS.menu}/menu-panels.png`,
      `${SHARED_ASSETS.menu}/menu.js`,
      `${SHARED_ASSETS.menu}/menu.css`,
      forestWorld.tileset.manifest,
      forestWorld.tileset.terrain,
      forestWorld.tileset.platforms,
      forestWorld.enemyManifest,
      `${forestWorld.assets.enemies}/ombretto.png`,
      `${forestWorld.assets.enemies}/guscio.png`,
      `${forestWorld.assets.enemies}/pipistrello.png`,
      `${forestWorld.assets.enemies}/spettro.png`,
      forestWorld.vegetation.manifest,
      forestWorld.vegetation.atlases['flowers-fungi.png'],
      forestWorld.vegetation.atlases['ferns-vines.png'],
      forestWorld.vegetation.atlases['interactive-plants.png'],
      forestWorld.vegetation.atlases['thorns-lightvine.png'],
      forestWorld.interactives.manifest,
      forestWorld.interactives.atlases['fragile-bridge.png'],
      forestWorld.interactives.atlases['shadow-spikes.png'],
      forestWorld.interactives.atlases['light-sigil.png'],
      forestWorld.interactives.atlases['root-gate.png'],
      forestWorld.portals.manifest,
      forestWorld.portals.atlas,
      forestWorld.backgrounds.manifest,
      `${forestWorld.backgrounds.root}/sky.png`,
      `${forestWorld.backgrounds.root}/far-trees.png`,
      `${forestWorld.backgrounds.root}/mid-trees.png`,
      `${forestWorld.backgrounds.root}/foreground.png`,
    ];
    for (const rel of files) {
      assert(existsSync(join(root, rel)), rel);
    }
    const tileset = JSON.parse(readFileSync(join(root, forestWorld.tileset.manifest), 'utf8'));
    assert(Object.keys(tileset.assets).length === 24, 'tileset forest');
    assert(!existsSync(join(root, 'assets/sprites/ember/sprites.json')), 'vecchio percorso ember rimosso');
    assert(!existsSync(join(root, 'assets/tiles/forest/tileset.json')), 'vecchio percorso tiles rimosso');
    assert(!existsSync(join(root, 'assets/worlds/forest/vfx/vfx.json')), 'vfx non duplicati nella foresta');
    assert(!existsSync(join(root, 'assets/worlds/forest/ui/hud.json')), 'hud non duplicato nella foresta');
    assert(!existsSync(join(root, 'assets/shared/ui/preview-assets')), 'preview HUD non importata');
    assert(!existsSync(join(root, 'assets/shared/menu/preview-assets')), 'preview menu non importata');
    assert(!existsSync(join(root, 'assets/worlds/forest/backgrounds/menu-forest.png')), 'fondale menu non nel parallax');
    assert(!existsSync(join(root, 'assets/worlds/forest/portals/preview-assets')), 'preview portale non importata');
    assert(!existsSync(join(root, 'assets/worlds/forest/portals/checkpoint.json')), 'aura non nella cartella portali');
    const vfx = JSON.parse(readFileSync(join(root, `${SHARED_ASSETS.vfx}/vfx.json`), 'utf8'));
    assert(vfx.shared === true, 'vfx condivisi');
    assert(vfx.sprites.ring.rect[0] === 45 && vfx.sprites.beam.rect[2] === 394, 'rettangoli manifest');
  });

  return results;
}
