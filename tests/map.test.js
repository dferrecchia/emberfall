import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  worldAssetPaths,
  worldMapAssetPath,
  worldMapContract,
  worldMapManifestPath,
} from '../js/core/AssetPaths.js';
import { forest01 } from '../js/levels/forest01.js';
import { forest02 } from '../js/levels/forest02.js';
import { forest03 } from '../js/levels/forest03.js';
import { forest04 } from '../js/levels/forest04.js';
import { forest05 } from '../js/levels/forest05.js';
import { forest06 } from '../js/levels/forest06.js';
import { forest07 } from '../js/levels/forest07.js';
import { forest08 } from '../js/levels/forest08.js';
import { forest09 } from '../js/levels/forest09.js';
import { forest10 } from '../js/levels/forest10.js';
import { forestWorld } from '../js/worlds/forest/world.js';
import { LevelManager } from '../js/worlds/LevelManager.js';
import { WorldManager } from '../js/worlds/WorldManager.js';
import { EnemyRegistry } from '../js/enemies/EnemyRegistry.js';
import { registerForestEnemies } from '../js/enemies/forestEnemies.js';
import {
  CAMPAIGN_SCHEMA_VERSION,
  completeSchemeInCampaign,
  createDefaultCampaign,
  loadCampaign,
  markMemoryViewed,
  resetCampaignData,
  saveCampaign,
} from '../js/systems/Campaign.js';
import { loadSettings, saveSettings } from '../js/systems/Settings.js';
import { createInterludeRegistry } from '../js/systems/InterludeRegistry.js';
import {
  bestPlayableSchemeId,
  buildMapProgress,
  canLaunchScheme,
  containFit,
  imageToScreen,
  resolveNodeStatus,
  resolveRouteState,
  validateMapManifest,
} from '../js/worlds/WorldMapModel.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function pngSize(rel) {
  const buf = readFileSync(join(root, rel));
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), colorType: buf[25] };
}

function memoryStorage(initial = {}) {
  const memory = new Map(Object.entries(initial));
  return {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, String(value)),
    removeItem: (key) => memory.delete(key),
    memory,
  };
}

function createLevels() {
  const worlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
  worlds.register(forestWorld);
  const registry = new EnemyRegistry();
  registerForestEnemies(registry);
  const levels = new LevelManager(worlds, registry);
  levels.register(forest01);
  levels.register(forest02);
  levels.register(forest03);
  levels.register(forest04);
  levels.register(forest05);
  levels.register(forest06);
  levels.register(forest07);
  levels.register(forest08);
  levels.register(forest09);
  levels.register(forest10);
  return levels;
}

function fixtureScheme(id) {
  return {
    ...forest01,
    schemeId: id,
    id,
    title: id,
    next: null,
  };
}

function createFixtureLevels(registeredIds) {
  const worlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
  worlds.register({
    ...forestWorld,
    schemes: [
      'forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05',
      'forest-06', 'forest-07', 'forest-08', 'forest-09', 'forest-10',
    ],
  });
  const registry = new EnemyRegistry();
  registerForestEnemies(registry);
  const levels = new LevelManager(worlds, registry);
  for (const id of registeredIds) {
    levels.register(id === 'forest-01' ? forest01 : fixtureScheme(id));
  }
  return levels;
}

function fixtureManifest() {
  return JSON.parse(readFileSync(join(root, 'assets/worlds/forest/map/map-v2.json'), 'utf8'));
}

function archivedManifest() {
  return JSON.parse(readFileSync(join(root, 'assets/worlds/forest/map/map.json'), 'utf8'));
}

function idsThrough(n) {
  return Array.from({ length: n }, (_, i) => `forest-${String(i + 1).padStart(2, '0')}`);
}

export async function runMapTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  const manifest = fixtureManifest();
  const levels = createLevels();
  const contract = worldMapContract('forest', forestWorld);

  check('asset mappa V2 presenti, V1 archiviata, catalogo invariato', () => {
    const files = [
      'base/EMBERFALL_FASE_20_V2_4_MONDI_MAPPA_E_PROMPT.md',
      'base/EMBERFALL_FASE_20_MAPPA_E_PROMPT.md',
      'base/forest-storyboard-06-08.png',
      'assets/worlds/forest/map/forest-map-v2.png',
      'assets/worlds/forest/map/map-v2.json',
      'assets/worlds/forest/map/forest-map.png',
      'assets/worlds/forest/map/forest-map-nodes.png',
      'assets/worlds/forest/map/map.json',
      'js/worlds/WorldMapModel.js',
      'js/render/WorldMap.js',
      'css/world-map.css',
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    const bg = pngSize('assets/worlds/forest/map/forest-map-v2.png');
    const atlas = pngSize('assets/worlds/forest/map/forest-map-nodes.png');
    const board = pngSize('base/forest-storyboard-06-08.png');
    const v1 = pngSize('assets/worlds/forest/map/forest-map.png');
    assert(bg.width === 1672 && bg.height === 941, 'fondale V2 1672x941');
    assert(atlas.width === 1536 && atlas.height === 1024 && atlas.colorType === 6, 'atlas RGBA 1536x1024');
    assert(board.width === 1086 && board.height === 1448, 'storyboard supplemento');
    assert(v1.width === 1672 && v1.height === 941, 'fondale V1 conservato');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-02.json')), 'layout forest-02 presente');
    assert(existsSync(join(root, 'js/levels/forest02.js')), 'modulo forest-02 presente');
    assert(existsSync(join(root, 'js/levels/forest03.js')), 'modulo forest-03 presente');
    assert(existsSync(join(root, 'js/levels/forest04.js')), 'modulo forest-04 presente');
    assert(existsSync(join(root, 'js/levels/forest05.js')), 'modulo forest-05 presente');
    assert(existsSync(join(root, 'js/levels/forest06.js')), 'modulo forest-06 presente');
    assert(existsSync(join(root, 'js/levels/forest07.js')), 'modulo forest-07 presente');
    assert(existsSync(join(root, 'js/levels/forest08.js')), 'modulo forest-08 presente');
    assert(existsSync(join(root, 'js/levels/forest09.js')), 'modulo forest-09 presente');
    assert(existsSync(join(root, 'js/levels/forest10.js')), 'modulo forest-10 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-03.json')), 'layout forest-03 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-04.json')), 'layout forest-04 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-05.json')), 'layout forest-05 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-06.json')), 'layout forest-06 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-07.json')), 'layout forest-07 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-08.json')), 'layout forest-08 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-09.json')), 'layout forest-09 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/levels/forest-10.json')), 'layout 10 presente');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-epilogue/manifest.json')), 'epilogo runtime');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-02/manifest.json')), 'ricordo 02 runtime');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-03/manifest.json')), 'ricordo 03 runtime');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-04/manifest.json')), 'ricordo 04 runtime');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-05/manifest.json')), 'ricordo 05 runtime');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-06/manifest.json')), 'ricordo 06 runtime');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-07/manifest.json')), 'ricordo 07 runtime');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-08/manifest.json')), 'ricordo 08 runtime');
    assert(existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-09/manifest.json')), 'ricordo 09 runtime');
    assert(!existsSync(join(root, 'assets/worlds/forest/story/interludes/forest-memory-10')), 'nessun ricordo 10 runtime');
    assert(!existsSync(join(root, 'assets/worlds/crystal')), 'nessun pack mondo 2');
    assert(forestWorld.schemes.join(',') === 'forest-01,forest-02,forest-03,forest-04,forest-05,forest-06,forest-07,forest-08,forest-09,forest-10', 'mondo registra 01..10');
    assert(forestWorld.map.manifest === 'map-v2.json', 'pack punta a map-v2');
    assert(forestWorld.map.expectedNodeCount === 10, 'contratto 10 nodi');
    assert(forest01.next?.schemeId === 'forest-02', 'forest-01 punta a forest-02');
    assert(forest02.next?.schemeId === 'forest-03', 'forest-02 punta a forest-03');
    assert(forest03.next?.schemeId === 'forest-04', 'forest-03 punta a forest-04');
    assert(forest04.next?.schemeId === 'forest-05', 'forest-04 punta a forest-05');
    assert(forest05.next?.schemeId === 'forest-06', 'forest-05 punta a forest-06');
    assert(forest06.next?.schemeId === 'forest-07', 'forest-06 punta a forest-07');
    assert(forest07.next?.schemeId === 'forest-08', 'forest-07 punta a forest-08');
    assert(forest08.next?.schemeId === 'forest-09', 'forest-08 punta a forest-09');
    assert(forest09.next?.schemeId === 'forest-10', 'forest-09 punta a forest-10');
    assert(levels.list().length === 10 && levels.findById('forest-10') === forest10, 'catalogo reale 01..10');
    assert(levels.findById('forest-10') === forest10, 'forest-10 registrato');
    const paths = worldAssetPaths('forest');
    assert(paths.map === 'assets/worlds/forest/map', 'path map');
    assert(worldMapManifestPath('forest') === 'assets/worlds/forest/map/map-v2.json', 'manifest attivo V2');
    assert(worldMapManifestPath('forest', 'map-v2.json') === 'assets/worlds/forest/map/map-v2.json', 'manifest esplicito');
    assert(worldMapManifestPath('forest', '../map.json') === 'assets/worlds/forest/map/map-v2.json', 'niente traversal sul manifesto');
    assert(worldMapAssetPath('forest', 'forest-map-v2.png').endsWith('forest-map-v2.png'), 'asset relativo');
    assert(worldMapAssetPath('forest', '../menu-forest.png') == null, 'niente path traversal');
    assert(contract.manifestFile === 'map-v2.json' && contract.expectedNodeCount === 10, 'contratto forest');
    const mapSrc = readFileSync(join(root, 'js/render/WorldMap.js'), 'utf8');
    const pathsSrc = readFileSync(join(root, 'js/core/AssetPaths.js'), 'utf8');
    assert(!mapSrc.includes("map.json"), 'renderer non carica map.json');
    assert(!pathsSrc.includes('/map.json'), 'path attivo non è map.json');
  });

  check('manifesto V2: 10 ID, 9 route, numeri 1-1..1-10, boss solo in 10', () => {
    const checked = validateMapManifest(manifest, {
      expectedNodeCount: 10,
      worldId: 'forest',
      worldNumber: 1,
    });
    assert(checked.ok, checked.errors.join('; ') || 'manifest valido');
    assert(manifest.schemaVersion === 1 && manifest.contentVersion === 2, 'schema 1 content 2');
    assert(manifest.plannedSchemeCount === 10 && manifest.worldNumber === 1 && manifest.campaignWorldCount === 4, 'metadati V2');
    assert(manifest.background.file === 'forest-map-v2.png', 'fondale V2');
    assert(manifest.nodeAtlas.file === 'forest-map-nodes.png', 'atlas V1 riusato');
    assert(manifest.presentation.nodeVisualSize === 58, 'medaglia 58');
    assert(manifest.nodes.map((node) => node.id).join(',') === idsThrough(10).join(','), 'ordine');
    assert(manifest.nodes.map((node) => node.number).join(',') === '1-1,1-2,1-3,1-4,1-5,1-6,1-7,1-8,1-9,1-10', 'numeri');
    assert(new Set(manifest.nodes.map((node) => node.id)).size === 10, 'id unici');
    assert(manifest.routes.length === 9, 'nove route');
    assert(manifest.nodes[0].x === 0.129 && manifest.nodes[0].y === 0.744, 'piazzola 1-1');
    assert(manifest.nodes[4].x === 0.44 && manifest.nodes[4].y === 0.708, 'piazzola 1-5');
    assert(manifest.nodes[8].x === 0.779 && manifest.nodes[8].y === 0.691, 'piazzola 1-9');
    assert(manifest.nodes[9].x === 0.874 && manifest.nodes[9].y === 0.292, 'piazzola 1-10');
    assert(manifest.nodes[6].boss === false && manifest.nodes[6].title === 'La Radura Perduta', '1-7 radura normale');
    assert(manifest.nodes[9].boss === true, 'boss solo 1-10');
    assert(manifest.nodes.filter((node) => node.boss).length === 1, 'un solo boss');
    assert(manifest.nodeAtlas.frames.locked.rect[0] === 224, 'rect locked');
    assert(manifest.nodeAtlas.frames.available.pivot[1] === 258, 'pivot available');
    assert(manifest.nodeAtlas.frames.boss.pivot[0] === 256, 'pivot boss');
    const broken = validateMapManifest({ ...manifest, nodes: manifest.nodes.slice(0, 9) }, { expectedNodeCount: 10 });
    assert(!broken.ok, 'manifest incompleto rifiutato');
    const seven = validateMapManifest(archivedManifest(), { expectedNodeCount: 10, worldId: 'forest' });
    assert(!seven.ok, 'manifest V1 non è la mappa attiva');
    const badCoord = validateMapManifest({
      ...manifest,
      nodes: manifest.nodes.map((node, index) => (index === 0 ? { ...node, x: 1.4 } : node)),
    }, { expectedNodeCount: 10 });
    assert(!badCoord.ok, 'coordinate fuori range');
    const bossEarly = validateMapManifest({
      ...manifest,
      nodes: manifest.nodes.map((node, index) => ({ ...node, boss: index === 6 })),
    }, { expectedNodeCount: 10, worldNumber: 1 });
    assert(!bossEarly.ok, 'boss non ammesso su 1-7');
    const cycle = validateMapManifest({
      ...manifest,
      nodes: manifest.nodes.map((node, index) => (
        index === 0 ? { ...node, prerequisites: ['forest-10'] } : node
      )),
    }, { expectedNodeCount: 10, worldNumber: 1 });
    assert(!cycle.ok, 'ciclo rifiutato');
  });

  check('contain-fit conserva aspect ratio e allinea nodi al rettangolo immagine', () => {
    const fit = containFit(960, 540, 1672, 941);
    assert(Math.abs(fit.width / fit.height - 1672 / 941) < 1e-9, 'aspect ratio');
    assert(fit.width <= 960 && fit.height <= 540, 'dentro viewport');
    const p = imageToScreen(0.129, 0.744, fit);
    assert(p.x > fit.left && p.x < fit.left + fit.width, 'x sul fondale');
    assert(p.y > fit.top && p.y < fit.top + fit.height, 'y sul fondale');
    const boss = imageToScreen(0.874, 0.292, fit);
    assert(boss.x > fit.left && boss.x < fit.left + fit.width, '1-10 sul fondale');
    const letterboxed = containFit(800, 540, 1672, 941);
    assert(letterboxed.left > 0 || letterboxed.top > 0, 'letterbox fuori dal rettangolo utile');
    const q = imageToScreen(0, 0, letterboxed);
    assert(q.x === letterboxed.left && q.y === letterboxed.top, 'origine sul rettangolo contain');
  });

  check('progressione fixture: nuovo viaggio, 01 completo, catena fino a 09, boss 10, niente salti', () => {
    const planned = manifest.nodes;
    const fresh = {
      plannedNodes: planned,
      registeredSchemes: [{ schemeId: 'forest-01', title: 'Il risveglio della foresta', flames: [{}, {}, {}] }],
      completedSchemeIds: [],
    };
    assert(resolveNodeStatus(planned[0], fresh) === 'available', '01 disponibile');
    assert(resolveNodeStatus(planned[1], fresh) === 'planned', '02 pianificato');
    assert(resolveNodeStatus(planned[9], fresh) === 'planned', '10 pianificato');
    assert(!canLaunchScheme('forest-02', fresh), '02 non avviabile');
    assert(!canLaunchScheme('forest-10', fresh), '10 non avviabile');
    assert(bestPlayableSchemeId(fresh) === 'forest-01', 'best 01');

    const afterWin = { ...fresh, completedSchemeIds: ['forest-01'] };
    assert(resolveNodeStatus(planned[0], afterWin) === 'completed', '01 completato');
    assert(resolveNodeStatus(planned[1], afterWin) === 'planned', '02 resta non disponibile senza registrazione');
    assert(resolveNodeStatus(planned[9], afterWin) === 'planned', 'vittoria 01 non sblocca 1-10');
    assert(!canLaunchScheme('forest-02', afterWin), 'vittoria 01 non registra 02');
    const routeAfterWin = resolveRouteState(manifest.routes[0], afterWin);
    assert(routeAfterWin.lit === false, 'tratta 01-02 spenta se 02 non registrato');

    const registeredBoth = {
      plannedNodes: planned,
      registeredSchemes: [{ schemeId: 'forest-01' }, { schemeId: 'forest-02' }],
      completedSchemeIds: [],
    };
    assert(resolveNodeStatus(planned[1], registeredBoth) === 'locked', '02 bloccato senza 01');
    const unlocked = { ...registeredBoth, completedSchemeIds: ['forest-01'] };
    assert(resolveNodeStatus(planned[1], unlocked) === 'available', '02 disponibile dopo 01');
    assert(resolveRouteState(manifest.routes[0], unlocked).lit === true, 'tratta accesa solo se destinazione accessibile');

    const afterTwo = {
      plannedNodes: planned,
      registeredSchemes: [{ schemeId: 'forest-01' }, { schemeId: 'forest-02' }, { schemeId: 'forest-03' }],
      completedSchemeIds: ['forest-01', 'forest-02'],
    };
    assert(resolveNodeStatus(planned[2], afterTwo) === 'available', '03 solo se registrato');
    const twoDoneNoThree = {
      plannedNodes: planned,
      registeredSchemes: [{ schemeId: 'forest-01' }, { schemeId: 'forest-02' }],
      completedSchemeIds: ['forest-01', 'forest-02'],
    };
    assert(resolveNodeStatus(planned[2], twoDoneNoThree) === 'planned', '03 non registrato');

    const chainNine = {
      plannedNodes: planned,
      registeredSchemes: idsThrough(9).map((schemeId) => ({ schemeId })),
      completedSchemeIds: idsThrough(8),
    };
    assert(resolveNodeStatus(planned[8], chainNine) === 'available', '09 disponibile in catena');
    assert(resolveNodeStatus(planned[6], chainNine) === 'completed', '07 completato come schema normale');
    assert(planned[6].boss === false, '07 non è boss');
    assert(resolveNodeStatus(planned[9], chainNine) === 'planned', 'boss non registrato');

    const beforeBoss = {
      plannedNodes: planned,
      registeredSchemes: idsThrough(9).map((schemeId) => ({ schemeId })),
      completedSchemeIds: idsThrough(8),
    };
    assert(resolveNodeStatus(planned[9], beforeBoss) === 'planned', '10 non registrato');
    const bossReady = {
      plannedNodes: planned,
      registeredSchemes: idsThrough(10).map((schemeId) => ({ schemeId })),
      completedSchemeIds: idsThrough(9),
    };
    assert(resolveNodeStatus(planned[9], bossReady) === 'available', 'boss dopo 09');
    const bossWithoutNine = {
      plannedNodes: planned,
      registeredSchemes: idsThrough(10).map((schemeId) => ({ schemeId })),
      completedSchemeIds: idsThrough(8),
    };
    assert(resolveNodeStatus(planned[9], bossWithoutNine) === 'locked', 'boss bloccato senza 09');

    const isolatedTen = {
      plannedNodes: planned,
      registeredSchemes: [{ schemeId: 'forest-01' }, { schemeId: 'forest-10' }],
      completedSchemeIds: ['forest-01'],
    };
    assert(resolveNodeStatus(planned[9], isolatedTen) === 'locked', '10 isolato resta locked');
    assert(!canLaunchScheme('forest-10', isolatedTen), '10 isolato non avviabile');

    const skipGap = {
      plannedNodes: planned,
      registeredSchemes: [{ schemeId: 'forest-01' }, { schemeId: 'forest-03' }],
      completedSchemeIds: ['forest-01'],
    };
    assert(resolveNodeStatus(planned[2], skipGap) === 'locked', '03 senza 02 registrato resta locked');
    assert(!canLaunchScheme('forest-03', skipGap), 'salto 01→03 rifiutato');

    const campaignLie = {
      plannedNodes: planned,
      registeredSchemes: [{ schemeId: 'forest-01' }],
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-10'],
    };
    assert(resolveNodeStatus(planned[1], campaignLie) === 'planned', 'flag campagna non sblocca ID non registrato');
    assert(resolveNodeStatus(planned[9], campaignLie) === 'planned', 'flag campagna non sblocca 1-10');
    assert(!canLaunchScheme('forest-02', campaignLie), 'lancio rifiutato');
    assert(!canLaunchScheme('forest-10', campaignLie), 'lancio boss rifiutato');
  });

  check('progresso runtime usa catalogo reale: 01+02+03, santuari dal livello, ricordi solo se registrati', () => {
    const progress = buildMapProgress(manifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: [],
      unlockedMemoryIds: [],
      viewedMemoryIds: [],
      registeredMemoryIds: createInterludeRegistry().ids(),
      selectedSchemeId: 'forest-01',
    });
    assert(progress.nodes.length === 10, 'dieci nodi visibili');
    assert(progress.nodes[0].status === 'available', '01 disponibile');
    assert(progress.nodes[0].title === 'Il risveglio della foresta', 'titolo runtime');
    assert(progress.nodes[0].flames === 3, 'santuari dal livello');
    assert(progress.nodes[1].status === 'locked', '02 registrato ma bloccato');
    assert(progress.nodes[1].title === 'Il labirinto delle radici', 'titolo 1-2 dal runtime');
    assert(progress.nodes[1].flames === 3, 'santuari 1-2 dal livello');
    assert(progress.nodes[1].launchable === false, '02 non giocabile senza 01');
    assert(progress.nodes[2].status === 'locked', '03 registrato ma bloccato');
    assert(progress.nodes[2].title === 'Le chiome danzanti', 'titolo 1-3 dal runtime');
    assert(progress.nodes[2].flames === 4, 'santuari 1-3 dal livello');
    assert(progress.nodes[2].launchable === false, '03 non giocabile senza 01+02');
    assert(progress.nodes[3].status === 'locked', '04 registrato ma bloccato');
    assert(progress.nodes[3].title === 'La palude delle ombre', 'titolo 1-4 dal runtime');
    assert(progress.nodes[3].flames === 4, 'santuari 1-4 dal livello');
    assert(progress.nodes[3].launchable === false, '04 non giocabile senza 01+02+03');
    assert(progress.nodes[4].status === 'locked', '05 registrato ma bloccato');
    assert(progress.nodes[4].title === 'Il tempio dimenticato', 'titolo 1-5 dal runtime');
    assert(progress.nodes[4].flames === 4, 'santuari 1-5 dal livello');
    assert(progress.nodes[4].launchable === false, '05 non giocabile senza 01..04');
    assert(progress.nodes[6].boss === false, '07 non boss in UI');
    assert(progress.nodes[9].boss === true && progress.nodes[9].status === 'locked', '1-10 boss locked');
    assert(progress.nodes[9].launchable === false, '1-10 non giocabile');
    assert(progress.completedCount === 0 && progress.totalCount === 10, 'conteggio 0/10');
    assert(progress.reachableId === 'forest-01', 'Ember su 01');
    const won = buildMapProgress(manifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01'],
      unlockedMemoryIds: ['forest-memory-01'],
      viewedMemoryIds: ['forest-memory-01'],
      registeredMemoryIds: createInterludeRegistry().ids(),
      selectedSchemeId: 'forest-01',
    });
    assert(won.nodes[0].status === 'completed', '01 completato da campagna');
    assert(won.nodes[0].memoryId === 'forest-memory-01', 'ricordo rivedibile');
    assert(won.completedCount === 1 && won.totalCount === 10, 'conteggio 1/10');
    assert(won.nodes[1].status === 'available', '02 disponibile dopo 01');
    assert(won.nodes[1].launchable === true, '02 avviabile dopo 01');
    assert(won.nodes[2].status === 'locked', '03 resta bloccato senza vittoria 02');
    assert(won.nodes[9].status === 'locked', '1-10 resta locked dopo sola vittoria 01');
    assert(won.nodes[8].memoryId == null, 'ricordo 09 non runtime');
    assert(won.routes[0].lit === true, 'sentiero 01-02 acceso dopo vittoria 01');
    const wonTwo = buildMapProgress(manifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02'],
      viewedMemoryIds: ['forest-memory-01', 'forest-memory-02'],
      registeredMemoryIds: createInterludeRegistry().ids(),
      selectedSchemeId: 'forest-02',
    });
    assert(wonTwo.completedCount === 2 && wonTwo.totalCount === 10, 'conteggio 2/10');
    assert(wonTwo.nodes[1].status === 'completed', '02 completato');
    assert(wonTwo.nodes[1].memoryId === 'forest-memory-02', 'ricordo 02 rivedibile');
    assert(wonTwo.nodes[2].status === 'available', '03 disponibile dopo 01+02');
    assert(wonTwo.nodes[2].launchable === true, '1-3 avviabile dopo 01+02');
    assert(wonTwo.nodes[3].status === 'locked', '04 resta bloccato senza vittoria 03');
    const wonThree = buildMapProgress(manifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03'],
      viewedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03'],
      registeredMemoryIds: createInterludeRegistry().ids(),
      selectedSchemeId: 'forest-03',
    });
    assert(wonThree.completedCount === 3 && wonThree.totalCount === 10, 'conteggio 3/10');
    assert(wonThree.nodes[2].status === 'completed', '03 completato');
    assert(wonThree.nodes[2].memoryId === 'forest-memory-03', 'ricordo 03 rivedibile');
    assert(wonThree.nodes[3].status === 'available', '04 disponibile dopo 01+02+03');
    assert(wonThree.nodes[3].launchable === true, '1-4 avviabile dopo 01+02+03');
    assert(wonThree.nodes[4].status === 'locked', '05 resta bloccato senza vittoria 04');
    assert(wonThree.routes[2].lit === true, 'sentiero 03-04 acceso dopo vittoria 03');
    assert(wonThree.routes[3].lit === false, 'sentiero 04-05 spento finché 04 non è completo');
    const wonFour = buildMapProgress(manifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04'],
      viewedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04'],
      registeredMemoryIds: createInterludeRegistry().ids(),
      selectedSchemeId: 'forest-04',
    });
    assert(wonFour.completedCount === 4 && wonFour.totalCount === 10, 'conteggio 4/10');
    assert(wonFour.nodes[3].status === 'completed', '04 completato');
    assert(wonFour.nodes[3].memoryId === 'forest-memory-04', 'ricordo 04 rivedibile');
    assert(wonFour.nodes[4].status === 'available', '05 disponibile dopo 01..04');
    assert(wonFour.nodes[4].launchable === true, '1-5 avviabile dopo 01..04');
    assert(wonFour.nodes[5].status === 'locked', '06 resta bloccato senza vittoria 05');
    assert(wonFour.routes[3].lit === true, 'sentiero 04-05 acceso dopo vittoria 04');
    assert(wonFour.routes[4].lit === false, 'sentiero 05-06 spento finché 05 non è completo');
    const wonFive = buildMapProgress(manifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05'],
      viewedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05'],
      registeredMemoryIds: createInterludeRegistry().ids(),
      selectedSchemeId: 'forest-05',
    });
    assert(wonFive.completedCount === 5 && wonFive.totalCount === 10, 'conteggio 5/10');
    assert(wonFive.nodes[4].status === 'completed', '05 completato');
    assert(wonFive.nodes[4].memoryId === 'forest-memory-05', 'ricordo 05 rivedibile');
    assert(wonFive.nodes[5].status === 'available', '06 disponibile dopo 01..05');
    assert(wonFive.nodes[5].launchable === true, '1-6 avviabile dopo 01..05');
    assert(wonFive.nodes[6].status === 'locked', '07 registrato ma bloccato senza 06');
    assert(wonFive.routes[4].lit === true, 'sentiero 05-06 acceso dopo vittoria 05');
    assert(wonFive.routes[5].lit === false, 'sentiero 06-07 spento finché 06 non è completo');
    const wonSix = buildMapProgress(manifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06'],
      viewedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06'],
      registeredMemoryIds: createInterludeRegistry().ids(),
      selectedSchemeId: 'forest-06',
    });
    assert(wonSix.completedCount === 6 && wonSix.totalCount === 10, 'conteggio 6/10');
    assert(wonSix.nodes[5].status === 'completed', '06 completato');
    assert(wonSix.nodes[5].memoryId === 'forest-memory-06', 'ricordo 06 rivedibile');
    assert(wonSix.nodes[6].status === 'available', '07 disponibile dopo 01..06');
    assert(wonSix.nodes[6].launchable === true, '1-7 avviabile dopo 01..06');
    assert(wonSix.nodes[7].status === 'locked', '08 registrato ma bloccato senza 07');
    assert(wonSix.routes[5].lit === true, 'sentiero 06-07 acceso dopo vittoria 06');
    assert(wonSix.routes[6].lit === false, 'sentiero 07-08 spento finché 07 non è completo');
    const wonSeven = buildMapProgress(manifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07'],
      unlockedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07'],
      viewedMemoryIds: ['forest-memory-01', 'forest-memory-02', 'forest-memory-03', 'forest-memory-04', 'forest-memory-05', 'forest-memory-06', 'forest-memory-07'],
      registeredMemoryIds: createInterludeRegistry().ids(),
      selectedSchemeId: 'forest-07',
    });
    assert(wonSeven.completedCount === 7 && wonSeven.totalCount === 10, 'conteggio 7/10');
    assert(wonSeven.nodes[6].status === 'completed', '07 completato');
    assert(wonSeven.nodes[6].memoryId === 'forest-memory-07', 'ricordo 07 rivedibile');
    assert(wonSeven.nodes[7].status === 'available', '08 disponibile dopo 01..07');
    assert(wonSeven.nodes[7].launchable === true, '1-8 avviabile dopo 01..07');
    assert(wonSeven.nodes[8].status === 'locked', '09 registrato ma bloccato senza 08');
    assert(wonSeven.routes[6].lit === true, 'sentiero 07-08 acceso dopo vittoria 07');
    assert(wonSeven.routes[7].lit === false, 'sentiero 08-09 spento finché 08 non è completo');
    const ghostMemory = buildMapProgress(manifest, {
      registeredSchemes: levels.list(),
      completedSchemeIds: ['forest-01', 'forest-02'],
      unlockedMemoryIds: ['forest-memory-02', 'forest-memory-09'],
      registeredMemoryIds: ['forest-memory-01'],
    });
    assert(ghostMemory.nodes[1].memoryId == null, 'memoryAfter non abilita ricordi non registrati');
    assert(ghostMemory.nodes[8].memoryId == null, 'memoryAfter 09 non abilita ricordo futuro');
  });

  check('LevelManager rifiuta schemi pianificati, isolati o con catena incompleta; next non lancia', () => {
    assert(levels.canStart('forest', 'forest-01', { completed: new Set() }), '01 avviabile');
    assert(!levels.canStart('forest', 'forest-02', { completed: new Set() }), '02 bloccato senza 01');
    assert(levels.canStart('forest', 'forest-02', { completed: new Set(['forest-01']) }), '02 dopo 01');
    assert(!levels.canStart('forest', 'forest-03', { completed: new Set(['forest-01']) }), '03 bloccato senza 02');
    assert(levels.canStart('forest', 'forest-03', { completed: new Set(['forest-01', 'forest-02']) }), '03 dopo 01+02');
    assert(!levels.canStart('forest', 'forest-04', { completed: new Set(['forest-01', 'forest-02']) }), '04 bloccato senza 03');
    assert(levels.canStart('forest', 'forest-04', { completed: new Set(['forest-01', 'forest-02', 'forest-03']) }), '04 dopo 01+02+03');
    assert(!levels.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03']) }), '05 bloccato senza 04');
    assert(levels.canStart('forest', 'forest-05', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04']) }), '05 dopo 01..04');
    assert(!levels.canStart('forest', 'forest-06', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04']) }), '06 bloccato senza 05');
    assert(levels.canStart('forest', 'forest-06', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05']) }), '06 dopo 01..05');
    assert(!levels.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05']) }), '07 bloccato senza 06');
    assert(levels.canStart('forest', 'forest-07', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06']) }), '07 dopo 01..06');
    assert(!levels.canStart('forest', 'forest-08', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06']) }), '08 bloccato senza 07');
    assert(levels.canStart('forest', 'forest-08', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07']) }), '08 dopo 01..07');
    assert(!levels.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07']) }), '09 bloccato senza 08');
    assert(levels.canStart('forest', 'forest-09', { completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06', 'forest-07', 'forest-08']) }), '09 dopo 01..08');
    assert(!levels.canStart('forest', 'forest-10', { completed: new Set(['forest-01']) }), '10 locked senza catena');
    assert(!levels.canStart('forest', 'missing', { completed: new Set() }), 'id sconosciuto');
    assert(levels.next(forest01)?.schemeId === 'forest-02', 'next reale verso 02');
    assert(levels.next(forest02)?.schemeId === 'forest-03', 'next reale verso 03');
    assert(levels.next(forest03)?.schemeId === 'forest-04', 'next reale verso 04');
    assert(levels.next(forest04)?.schemeId === 'forest-05', 'next reale verso 05');
    assert(levels.next(forest05)?.schemeId === 'forest-06', 'next reale verso 06');
    assert(levels.next(forest06)?.schemeId === 'forest-07', 'next reale verso 07');
    assert(levels.next(forest07)?.schemeId === 'forest-08', 'next reale verso 08');
    assert(levels.next(forest08)?.schemeId === 'forest-09', 'next reale verso 09');
    assert(levels.next(forest09)?.schemeId === 'forest-10', 'next reale verso 10');
    assert(levels.next(forest10) === null, 'nessun next dopo 10');
    const dangling = { ...forest01, next: { worldId: 'forest', schemeId: 'forest-11' } };
    assert(levels.next(dangling) === null, 'next verso schema assente senza throw');
    const entries = levels.menuEntries({ completed: new Set(['forest-01', 'forest-02', 'forest-03', 'forest-04', 'forest-05', 'forest-06']) });
    assert(entries.length === 10 && entries[0].completed === true && entries[6].unlocked === true, 'fallback menu dieci schemi reali');
    assert(entries[7].unlocked === false, '08 bloccato senza 07 nel fallback');
    assert(entries[8].unlocked === false, '09 bloccato senza 08 nel fallback');

    const onlyOne = createFixtureLevels(['forest-01']);
    assert(onlyOne.canStart('forest', 'forest-01', { completed: new Set() }), 'fixture solo 01');
    assert(!onlyOne.canStart('forest', 'forest-02', { completed: new Set(['forest-01']) }), 'fixture 02 assente');

    const withTwo = createFixtureLevels(['forest-01', 'forest-02']);
    assert(!withTwo.canStart('forest', 'forest-02', { completed: new Set() }), '02 registrato senza 01 completo');
    assert(withTwo.canStart('forest', 'forest-02', { completed: new Set(['forest-01']) }), '02 dopo 01');

    const chainNine = createFixtureLevels(idsThrough(9));
    assert(chainNine.canStart('forest', 'forest-09', { completed: new Set(idsThrough(8)) }), 'catena fino a 09');
    assert(!chainNine.canStart('forest', 'forest-10', { completed: new Set(idsThrough(9)) }), '10 non registrato in fixture 09');

    const withBoss = createFixtureLevels(idsThrough(10));
    assert(!withBoss.canStart('forest', 'forest-10', { completed: new Set(idsThrough(8)) }), 'boss senza 09 completo');
    assert(withBoss.canStart('forest', 'forest-10', { completed: new Set(idsThrough(9)) }), 'boss solo a catena completa');

    const isolated = createFixtureLevels(['forest-01', 'forest-10']);
    assert(!isolated.canStart('forest', 'forest-10', { completed: new Set(['forest-01']) }), '10 isolato rifiutato anche in fallback');
    const gap = createFixtureLevels(['forest-01', 'forest-03']);
    assert(!gap.canStart('forest', 'forest-03', { completed: new Set(['forest-01']) }), 'salto senza 02 rifiutato');

    const src = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(src.includes('_canLaunchScheme'), 'avvio protetto');
    assert(src.includes("this.state = 'map'"), 'stato mappa');
    assert(src.includes("from: 'map'"), 'replay ricordo dalla mappa');
    assert(src.includes('openWorldMap'), 'apertura mappa');
    assert(src.includes('this.levels.canStart'), 'prerequisiti indipendenti dal renderer');
    const menuSrc = readFileSync(join(root, 'assets/shared/menu/menu.js'), 'utf8');
    assert(menuSrc.includes('Mappa foresta'), 'pulsante mappa in completamento');
    assert(menuSrc.includes('onOpenMap'), 'Gioca può aprire la mappa');
    const catalog = readFileSync(join(root, 'js/worlds/catalog.js'), 'utf8');
    assert(catalog.includes('forest02'), 'catalogo registra forest-02');
    assert(catalog.includes('forest03'), 'catalogo registra forest-03');
    assert(catalog.includes('forest04'), 'catalogo registra forest-04');
    assert(catalog.includes('forest05'), 'catalogo registra forest-05');
    assert(catalog.includes('forest06'), 'catalogo registra forest-06');
    assert(catalog.includes('forest07'), 'catalogo registra forest-07');
    assert(catalog.includes('forest08'), 'catalogo registra forest-08');
    assert(catalog.includes('forest09'), 'catalogo registra forest-09');
    assert(catalog.includes('forest10'), 'catalogo registra forest-10');
  });

  check('campagna v1 resta compatibile, reset esplicito non tocca settings, storage gestito', () => {
    const known = { schemeIds: ['forest-01'], memoryIds: ['forest-memory-01'] };
    const store = memoryStorage({
      'emberfall.settings': JSON.stringify({ music: 0.3, effects: 0.6, reducedMotion: true, introSeen: true }),
    });
    globalThis.localStorage = store;
    saveSettings({ music: 0.3, effects: 0.6, reducedMotion: true, introSeen: true });
    let campaign = completeSchemeInCampaign(createDefaultCampaign(), 'forest-01', 'forest-memory-01', known);
    campaign = markMemoryViewed(campaign, 'forest-memory-01', known);
    saveCampaign(campaign, { known });
    const loaded = loadCampaign(known);
    assert(loaded.campaign.completedSchemeIds[0] === 'forest-01', 'completamento persistito');
    assert(loaded.campaign.viewedMemoryIds[0] === 'forest-memory-01', 'ricordo conservato');
    assert(loaded.campaign.selectedSchemeId === 'forest-01', 'selectedSchemeId conservato');
    const reset = resetCampaignData();
    saveCampaign(reset, { known });
    assert(loadCampaign(known).campaign.completedSchemeIds.length === 0, 'reset campagna');
    assert(loadSettings().introSeen === true && loadSettings().reducedMotion === true, 'settings intatti');
    store.setItem('emberfall.campaign', '{bad');
    assert(loadCampaign(known).campaign.completedSchemeIds.length === 0, 'corrotto');
    store.setItem('emberfall.campaign', JSON.stringify({ schemaVersion: 4, completedSchemeIds: ['forest-01'] }));
    const future = loadCampaign(known);
    assert(future.future && future.writable === false, 'versione futura');
    delete globalThis.localStorage;
    assert(loadCampaign(known).writable === false, 'storage assente');
    assert(CAMPAIGN_SCHEMA_VERSION === 1, 'schema 1');
    const inspectSrc = readFileSync(join(root, 'js/render/WorldMap.js'), 'utf8');
    assert(inspectSrc.includes('onInspect') || inspectSrc.includes('_select'), 'ispezione UI');
    assert(!inspectSrc.includes('selectSchemeInCampaign'), 'ispezione non persiste selectedSchemeId');
  });

  check('renderer mappa: overlay, conteggio dinamico, Ember originale, reduced motion, niente anteprima HTML', () => {
    const mapSrc = readFileSync(join(root, 'js/render/WorldMap.js'), 'utf8');
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    assert(html.includes('id="world-map"'), 'host mappa');
    assert(html.includes('world-map.css'), 'css mappa');
    assert(html.includes('world-map-life.css'), 'css mappa viva');
    assert(!html.includes('ANTEPRIMA_MAPPA'), 'anteprima non importata');
    assert(mapSrc.includes("from './WorldMapLife.js"), 'modulo vita mappa');
    assert(mapSrc.includes("from './WorldMapSkin.js"), 'skin pannello mappa');
    assert(mapSrc.includes('this.life.drawRoutes'), 'percorsi dal modulo vita');
    assert(mapSrc.includes('drawEnvironment'), 'ambiente animato');
    assert(mapSrc.includes('drawNodeAura'), 'aura medaglioni');
    assert(mapSrc.includes('mountMapSkin'), 'skin montata');
    assert(mapSrc.includes('syncMapSkin'), 'skin sincronizzata');
    assert(!mapSrc.includes('if (!this.reducedMotion && (node.status === \'available\' || node.id === this.selectedId))'), 'alone precedente rimosso');
    assert(existsSync(join(root, 'js/render/WorldMapLife.js')), 'WorldMapLife presente');
    assert(existsSync(join(root, 'js/render/WorldMapSkin.js')), 'WorldMapSkin presente');
    assert(existsSync(join(root, 'css/world-map-life.css')), 'css vita presente');
    assert(mapSrc.includes('ember-scintilla.png'), 'sprite Ember shared');
    assert(mapSrc.includes('idle'), 'idle originale');
    assert(mapSrc.includes('prefers-reduced-motion'), 'reduced motion browser');
    assert(mapSrc.includes('PARTICLE_CAP'), 'tetto particelle');
    assert(mapSrc.includes('containFit'), 'coordinate contain');
    assert(mapSrc.includes('_drawSelection'), 'marcatore selezione disegnato');
    const mapCss = readFileSync(join(root, 'css/world-map.css'), 'utf8');
    assert(!mapCss.includes('.wm-node.wm-selected {\n  border-color: #ffe7a0;'), 'selezione non e piu un cerchio');
    assert(mapSrc.includes('worldMapContract'), 'probe usa contratto mondo');
    assert(mapSrc.includes('progress.totalCount'), 'conteggio dal model');
    assert(!mapSrc.includes('0 / 7'), 'niente totale hardcoded 7');
    assert(!mapSrc.includes('ANTEPRIMA_MAPPA'), 'niente prototipo HTML');
    assert(!existsSync(join(root, 'assets/worlds/forest/map/ember-scintilla.png')), 'Ember non duplicato');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(gameSrc.includes("this.state === 'map'"), 'mappa fuori dal gameplay');
    assert(gameSrc.includes('input.clearAll'), 'input pulito');
    const registry = createInterludeRegistry();
    assert(registry.ids().join(',') === 'forest-memory-01,forest-memory-02,forest-memory-03,forest-memory-04,forest-memory-05,forest-memory-06,forest-memory-07,forest-memory-08,forest-memory-09,forest-epilogue', 'registro nove ricordi e epilogo');
    assert(registry.afterScheme('forest-03')?.id === 'forest-memory-03', 'ricordo 03 dopo 1-3');
    assert(registry.afterScheme('forest-04')?.id === 'forest-memory-04', 'ricordo 04 dopo 1-4');
    assert(registry.afterScheme('forest-05')?.id === 'forest-memory-05', 'ricordo 05 dopo 1-5');
    assert(registry.afterScheme('forest-06')?.id === 'forest-memory-06', 'ricordo 06 dopo 1-6');
    assert(registry.afterScheme('forest-07')?.id === 'forest-memory-07', 'ricordo 07 dopo 1-7');
    assert(registry.afterScheme('forest-08')?.id === 'forest-memory-08', 'ricordo 08 dopo 1-8');
    assert(registry.afterScheme('forest-09')?.id === 'forest-memory-09', 'ricordo 09 dopo 1-9');
    assert(registry.afterScheme('forest-10')?.id === 'forest-epilogue', 'epilogo dopo 1-10');
  });

  return results;
}
