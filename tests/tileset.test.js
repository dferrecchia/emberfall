import { forest01 } from '../js/levels/forest01.js';
import { CONFIG } from '../js/config.js';
import { isSafeStand, carryRider, snapRider, moveAndCollide, separateFromSolids } from '../js/core/Physics.js';
import {
  FOREST_TILESET,
  colliderFromInstance,
  createMover,
  groundTileCollisionSpan,
  spriteWorldRect,
  updateMover,
} from '../js/world/ForestTileset.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

export function runTilesetTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('manifest 24 asset e rettangoli sorgente', () => {
    const ids = Object.keys(FOREST_TILESET.assets);
    assert(ids.length === 24, '24 asset');
    for (const id of ids) {
      const asset = FOREST_TILESET.assets[id];
      assert(asset.source?.w > 0 && asset.source?.h > 0, `${id} source`);
      assert(asset.anchor && asset.collision, `${id} anchor/collision`);
      assert(asset.worldScale === 0.45, `${id} scale`);
    }
  });

  check('collider one-way allineati al piano calpestabile', () => {
    const floats = forest01.platforms.filter((p) => p.oneWay && p.asset);
    assert(floats.length >= 9, 'piattaforme sospese');
    for (const p of floats) {
      const tile = forest01.tiles.find((t) => t.platformId === p.id);
      assert(tile, `${p.id} tile`);
      const asset = FOREST_TILESET.assets[p.asset];
      const scale = tile.scale;
      assert(Math.abs((tile.x + asset.collision.x * scale) - p.x) < 0.05, `${p.id} collider x`);
      assert(Math.abs((tile.y + asset.collision.y * scale) - p.y) < 0.05, `${p.id} collider y`);
      assert(Math.abs(asset.collision.w * scale - p.w) < 0.05, `${p.id} larghezza`);
      assert(p.h >= 12, `${p.asset} spessore`);
    }
  });

  check('tratte di terreno continue e gap saltabili', () => {
    const grounds = forest01.platforms.filter((p) => p.type === 'ground');
    assert(grounds.length === 7, '7 tratte');
    const maxJump = 184;
    for (let i = 0; i < grounds.length; i += 1) {
      assert(grounds[i].y === 560, 'piano 560');
      assert(grounds[i].h >= 140, 'volume terreno');
      if (i === 0) continue;
      const gap = grounds[i].x - (grounds[i - 1].x + grounds[i - 1].w);
      if (grounds[i - 1].id === 'g04' && grounds[i].id === 'g05') {
        assert(gap > 140 && gap < 160, `varco ponte ${gap}`);
        continue;
      }
      assert(gap > 80 && gap < maxJump - 20, `gap ${gap}`);
    }
  });

  check('moduli di terreno allineati ai varchi di caduta', () => {
    const grounds = forest01.platforms.filter((p) => p.type === 'ground');
    const groundTiles = forest01.tiles.filter((tile) => tile.layer === 'ground');
    let cursor = 0;
    for (let i = 0; i < grounds.length; i += 1) {
      const ground = grounds[i];
      const runTiles = [];
      while (cursor < groundTiles.length) {
        runTiles.push(groundTiles[cursor]);
        const done = groundTiles[cursor].asset === 'ground_right_cap';
        cursor += 1;
        if (done) break;
      }
      const span = groundTileCollisionSpan(runTiles);
      assert(Math.abs(span.left - ground.x) < 1.2, `${ground.id} bordo sinistro ${span.left}`);
      assert(Math.abs(span.right - (ground.x + ground.w)) < 1.2, `${ground.id} bordo destro ${span.right}`);
      if (i === 0) continue;
      const prev = grounds[i - 1];
      const visualGap = span.left - (prev.x + prev.w);
      assert(visualGap > 70, `${prev.id}-${ground.id} varco visivo ${visualGap}`);
    }
  });

  check('checkpoint e santuari su superfici valide', () => {
    for (const flame of forest01.flames) {
      assert(
        isSafeStand(flame.checkpoint.x, flame.checkpoint.y, CONFIG.ember.width, CONFIG.ember.height, forest01.platforms, forest01.world),
        `${flame.id} checkpoint`,
      );
      const support = forest01.platforms.find((p) => flame.x >= p.x && flame.x <= p.x + p.w && Math.abs(p.y - flame.y) < 2);
      assert(support, `${flame.id} sotto il santuario`);
    }
  });

  check('sprite senza stretching e scala costante', () => {
    for (const tile of forest01.tiles) {
      const asset = FOREST_TILESET.assets[tile.asset];
      const rect = spriteWorldRect(tile, asset);
      const s = tile.scale ?? asset.worldScale;
      assert(Math.abs(rect.w / asset.source.w - s) < 0.0001, `${tile.asset} scala w`);
      assert(Math.abs(rect.h / asset.source.h - s) < 0.0001, `${tile.asset} scala h`);
    }
  });

  check('piattaforma mobile fluida e trasporto', () => {
    const mover = createMover(forest01.movers[0]);
    const samples = [];
    for (let i = 0; i <= 36; i += 1) {
      updateMover(mover, i / 10);
      samples.push({ x: mover.x, y: mover.y, dx: mover.dx, dy: mover.dy });
    }
    for (let i = 1; i < samples.length; i += 1) {
      const step = Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y);
      assert(step < 8, `passo fluido ${step}`);
    }
    updateMover(mover, 0.9);
    const body = {
      x: mover.collider.x + 20,
      y: mover.collider.y - CONFIG.ember.height,
      w: CONFIG.ember.width,
      h: CONFIG.ember.height,
      grounded: true,
      riding: null,
      vy: 0,
    };
    const beforeX = body.x;
    const beforeY = body.y;
    updateMover(mover, 0.95);
    carryRider(body, [mover]);
    snapRider(body, [mover]);
    assert(Math.abs(body.x - (beforeX + mover.dx)) < 0.001, 'carry x');
    assert(Math.abs(body.y - (beforeY + mover.dy)) < 0.001, 'carry y');
    assert(body.riding === mover.id, 'riding');
  });

  check('muri solidi non attraversabili', () => {
    const wall = forest01.platforms.find((p) => p.type === 'wall' && p.x > 4000);
    assert(wall && !wall.oneWay, 'muro destro');
    const walker = {
      x: wall.x - CONFIG.ember.width + 4,
      y: 560 - CONFIG.ember.height,
      w: CONFIG.ember.width,
      h: CONFIG.ember.height,
      vx: 230,
      vy: 0,
      grounded: true,
    };
    moveAndCollide(walker, forest01.platforms, 1 / 60);
    assert(walker.x + walker.w <= wall.x + 0.01, 'non attraversa il muro');
  });

  check('collider da anchor del manifest', () => {
    const asset = FOREST_TILESET.assets.bridge_long;
    const collider = colliderFromInstance({ x: 100, y: 200, scale: 0.45 }, asset);
    assert(Math.abs(collider.x - (100 + asset.collision.x * 0.45)) < 0.001, 'x');
    assert(Math.abs(collider.y - 200) < 0.001, 'y');
    assert(collider.oneWay, 'oneWay');
  });

  return results;
}
