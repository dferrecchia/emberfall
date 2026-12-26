import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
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
import { createCatalog } from '../js/worlds/catalog.js';
import { withForestVerticality } from '../js/levels/ForestVerticality.js';
import { compileForestLevel } from '../js/levels/compileForestLevel.js';
import { createProgression, lightFlame } from '../js/systems/Progression.js';
import { snapPortalToSupport } from '../js/portals/PortalSystem.js';
import { portalEntryContact } from '../js/portals/PortalEntryMotion.js';
import { CONFIG } from '../js/config.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const originals = [forest01, forest02, forest03, forest04, forest05, forest06, forest07, forest08, forest09];
const raised = new Set(['forest-02', 'forest-04', 'forest-06', 'forest-08', 'forest-09']);

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function groundEmber(x, y) {
  return {
    grounded: true,
    x: x - CONFIG.ember.width / 2,
    y: y - CONFIG.ember.height,
    w: CONFIG.ember.width,
    h: CONFIG.ember.height,
    facing: 1,
    hitbox() {
      return { x: this.x, y: this.y, w: this.w, h: this.h };
    },
  };
}

export async function runForestVerticalityTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  const catalog = createCatalog({});
  const ids = catalog.levels.registeredIds('forest');
  const portalManifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/portals/portal.json'), 'utf8'));

  check('file fase 30 presenti e geometrie originali invariate', () => {
    for (const rel of [
      'js/levels/ForestVerticality.js',
      'assets/worlds/forest/levels/vertical-ascent.json',
      'tools/validate-forest-verticality.mjs',
      'assets/worlds/forest/story/forest-10-story.json',
    ]) {
      assert(existsSync(join(root, rel)), rel);
    }
    assert(forest01.portal.y === 560 && forest01.portal.supportId === 'g07', 'baseline 01 a terra');
    assert(forest09.portal.y === 680 && forest09.portal.supportId === 'g06', 'baseline 09 a terra');
    assert(!forest01.verticality && !forest09.verticality, 'moduli originali senza verticality');
    const story = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/story/forest-10-story.json'), 'utf8'));
    assert(story.levelId === 'forest-10' && story.events.length === 3, 'storia 10');
  });

  check('catalogo runtime: 01-09 verticali, 10 invariato, ID e ordine', () => {
    assert(ids.join(',') === 'forest-01,forest-02,forest-03,forest-04,forest-05,forest-06,forest-07,forest-08,forest-09,forest-10', 'ordine 01-10');
    assert(catalog.levels.list().length === 10, 'dieci schemi');
    for (let i = 0; i < 9; i += 1) {
      const runtime = catalog.levels.get('forest', originals[i].schemeId);
      assert(runtime.verticality, `${originals[i].schemeId} verticality`);
      assert(runtime.schemeId === originals[i].schemeId, 'id invariato');
      assert(runtime.id === originals[i].id, 'id runtime');
      assert(runtime !== originals[i], 'runtime decorato');
      assert(runtime.next?.schemeId === originals[i].next.schemeId, 'next invariato');
      assert(runtime.flames.map((f) => f.id).join(',') === originals[i].flames.map((f) => f.id).join(','), 'stesse fiammelle');
    }
    const boss = catalog.levels.get('forest', 'forest-10');
    assert(boss.schemeId === forest10.schemeId && boss.portal.x === forest10.portal.x && boss.portal.y === forest10.portal.y, 'forest-10 invariato');
    assert(!boss.verticality, 'boss senza verticality');
    assert(boss.boss?.required === true, 'boss required');
    assert(boss.next === null, 'nessun mondo 2');
    const catalogSrc = readFileSync(join(root, 'js/worlds/catalog.js'), 'utf8');
    const gameSrc = readFileSync(join(root, 'js/core/Game.js'), 'utf8');
    assert(catalogSrc.includes('withForestVerticality(forest01, compileForestLevel)'), 'catalogo 01');
    assert(catalogSrc.includes('withForestVerticality(forest09, compileForestLevel)'), 'catalogo 09');
    assert(catalogSrc.includes('levels.register(forest10)'), 'catalogo 10 identico');
    assert((catalogSrc.match(/levels\.register\(/g) || []).length === 10, 'nessuna doppia registrazione');
    assert(gameSrc.includes("from '../worlds/catalog.js?v=f30'"), 'Game usa catalogo f30');
    assert(gameSrc.includes('this.level = this.levels.first(DEFAULT_WORLD_ID)'), 'avvio da catalogo');
    assert(!gameSrc.includes("from '../levels/forest01.js"), 'Game non bypassa forest01');
    assert(gameSrc.includes('this.levels.findById(id)'), 'replay/avvio da catalogo');
    assert(gameSrc.includes('this.levels.next(this.level)'), 'avanzamento da catalogo');
  });

  check('prerequisiti mappa invariati sul catalogo runtime', () => {
    const none = new Set();
    assert(catalog.levels.canStart('forest', 'forest-01', { completed: none }), '01 sempre avviabile');
    assert(!catalog.levels.canStart('forest', 'forest-02', { completed: none }), '02 locked');
    assert(catalog.levels.canStart('forest', 'forest-02', { completed: new Set(['forest-01']) }), '02 dopo 01');
    assert(!catalog.levels.canStart('forest', 'forest-09', { completed: new Set(ids.slice(0, 7)) }), '09 locked senza 08');
    assert(catalog.levels.canStart('forest', 'forest-09', { completed: new Set(ids.slice(0, 8)) }), '09 dopo 01-08');
    assert(!catalog.levels.canStart('forest', 'forest-10', { completed: new Set(ids.slice(0, 8)) }), '10 locked senza 09');
    assert(catalog.levels.canStart('forest', 'forest-10', { completed: new Set(ids.slice(0, 9)) }), '10 dopo 01-09');
  });

  check('progressione di altezza e precisione, portale in quota, niente uscita a terra', () => {
    let lastRise = 0;
    let lastWidth = Infinity;
    let lastRank = 0;
    for (let i = 0; i < 9; i += 1) {
      const original = originals[i];
      const runtime = catalog.levels.get('forest', original.schemeId);
      const v = runtime.verticality;
      assert(v.rank > lastRank && v.rise > lastRise && v.minLedgeWidth < lastWidth, `progressione ${original.schemeId}`);
      lastRank = v.rank;
      lastRise = v.rise;
      lastWidth = v.minLedgeWidth;
      assert(runtime.world.width <= 8180, `${original.schemeId} larghezza`);
      assert(runtime.world.height === original.world.height, 'altezza mondo invariata');
      assert(runtime.portal.y === original.portal.y - v.rise, `${original.schemeId} portale alzato`);
      assert(runtime.portal.x > original.world.width, `${original.schemeId} portale oltre il vecchio bordo`);
      assert(runtime.portal.supportId === v.requiredSteps.at(-1), 'supporto cima');
      const support = snapPortalToSupport({ ...runtime.portal }, runtime.platforms);
      assert(support?.id === runtime.portal.supportId, 'snap sulla cima');
      assert(!portalEntryContact(groundEmber(original.portal.x, original.portal.y), runtime.portal, portalManifest), 'vecchio portale a terra inerte');
      assert(portalEntryContact(groundEmber(runtime.portal.x, runtime.portal.y), runtime.portal, portalManifest), 'contatto in quota');
      const oldGroundTrigger = runtime.platforms.some((p) => p.type === 'ground' && original.portal.x >= p.x && original.portal.x <= p.x + p.w && p.y === original.portal.y);
      assert(oldGroundTrigger, 'il vecchio suolo resta percorribile');
      const progress = createProgression(runtime);
      runtime.flames.forEach((flame, index) => {
        lightFlame(progress, flame.id, flame.checkpoint);
        assert(progress.portalOpen === (index === runtime.flames.length - 1), 'apertura solo a fiammelle complete');
      });
      if (raised.has(original.schemeId)) {
        const flame = runtime.flames.find((f) => f.id === 'flame02');
        const old = original.flames.find((f) => f.id === 'flame02');
        assert(flame.y < old.y, `${original.schemeId} flame02 rialzata`);
        assert(v.middle?.flame === 'flame02', 'middle flame02');
        const vines = runtime.plants.filter((p) => p.light?.sanctuaries?.includes('flame02'));
        assert(vines.length > 0 && vines.every((p) => Math.abs(p.y - flame.y) < 1), `${original.schemeId} lightvine in quota`);
      } else {
        assert(!v.middle, `${original.schemeId} senza middle extra`);
        assert(runtime.flames.every((flame, index) => flame.x === original.flames[index].x && flame.y === original.flames[index].y), 'santuari originali');
      }
      const again = withForestVerticality(runtime, compileForestLevel);
      assert(again === runtime, 'patch idempotente');
    }
    assert(forest09.difficulty === 4 && catalog.levels.get('forest', 'forest-09').difficulty === 4, 'metadata 09');
  });

  return results;
}
