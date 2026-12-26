/** Initial Umbrae roster of the Foresta dei Sussurri. */
export function registerForestEnemies(registry) {
  registry.register({
    id: 'ombretto',
    sprite: 'ombretto',
    locomotion: 'ground',
    worlds: ['forest'],
    renderScale: 0.27,
    refSpeed: 46,
    stats: { w: 26, h: 24, speed: 46, damage: 10 },
  });
  registry.register({
    id: 'guscio',
    sprite: 'guscio',
    locomotion: 'ground',
    worlds: ['forest'],
    renderScale: 0.25,
    refSpeed: 28,
    stats: { w: 46, h: 28, speed: 28, damage: 20 },
  });
  registry.register({
    id: 'pipistrello',
    sprite: 'pipistrello',
    locomotion: 'fly',
    worlds: ['forest'],
    renderScale: 0.23,
    refSpeed: 52,
    stats: { w: 32, h: 22, speed: 52, damage: 12, amp: 28, freq: 2.2, throughWalls: false },
  });
  registry.register({
    id: 'spettro',
    sprite: 'spettro',
    locomotion: 'fly',
    worlds: ['forest'],
    renderScale: 0.27,
    refSpeed: 36,
    stats: { w: 30, h: 26, speed: 36, damage: 15, amp: 18, freq: 1.3, throughWalls: true },
  });
  registry.registerGroup('forest-umbrae', ['ombretto', 'guscio', 'pipistrello', 'spettro']);
  return registry;
}
