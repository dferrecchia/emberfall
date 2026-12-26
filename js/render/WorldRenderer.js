import { CONFIG } from '../config.js?v=bg1';
import { drawEnemySprite } from './EnemyRenderer.js';
import { drawPickupSprite } from './PickupRenderer.js?v=globe2';
import { drawSanctuary } from './SanctuaryRenderer.js?v=glowfix4';
import { drawVegetation as drawVegetationSprites } from './VegetationRenderer.js?v=veg5';
import { drawInteractives as drawInteractiveSprites } from './InteractiveRenderer.js?v=int2';
import { drawCheckpointAuras as drawCheckpointAuraSprites } from './CheckpointRenderer.js?v=cp1';
import { drawPortalFallback, drawPortalSprite } from './PortalRenderer.js?v=f221b';
import { ParallaxSystem } from './ParallaxSystem.js?v=bg1';
import {
  FOREST_TILESET,
  drawForestTile,
  groundJoinCrop,
  tileVisible,
} from '../world/ForestTileset.js?v=f02';

function hash(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

export class WorldRenderer {
  constructor() {
    this.time = 0;
    this.worldDef = null;
    this.tileCache = null;
    this.parallax = new ParallaxSystem();
  }

  setWorld(worldDef) {
    this.worldDef = worldDef || null;
    this.parallax.ready = false;
  }

  setReducedFx(value) {
    this.parallax.setReducedFx(value);
  }

  updateAtmosphere(dt) {
    this.parallax.update(dt);
  }

  setFlameProgress(lit, total) {
    this.parallax.setFlameProgress(lit, total);
  }

  resetAtmosphere() {
    this.parallax.resetAmbient();
  }

  bakeStaticWorld(assets, tiles, groundFills, world, pitFills) {
    if (!assets?.tilesetReady || !tiles?.length || !world) {
      this.tileCache = null;
      return;
    }
    const canvas = this.tileCache || document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(world.width));
    canvas.height = Math.max(1, Math.ceil(world.height));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    const camera = { x: 0, y: 0 };
    this._drawPitFills(ctx, camera, pitFills || []);
    this._drawGroundFills(ctx, camera, groundFills || [], 1);
    this._drawForestTiles(ctx, camera, assets, tiles, [], 1, world.width, world.height);
    this.tileCache = canvas;
  }

  drawBackground(ctx, camera, world, globalLight, assets) {
    if (this.parallax.bind(this.worldDef, assets) && this.parallax.drawBackground(ctx, camera)) {
      return;
    }

    const palette = this.worldDef?.palette;
    const w = CONFIG.canvas.width;
    const h = CONFIG.canvas.height;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, palette?.skyTop || '#12142E');
    g.addColorStop(0.55, palette?.skyMid || '#171A3D');
    g.addColorStop(1, palette?.skyBottom || '#10182C');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (this.worldDef?.background !== 'forest-parallax' && this.worldDef) return;

    this._parallaxTrees(ctx, camera, 0.15, palette?.farTrees || '#1A1640', 180, 0.9);
    this._parallaxTrees(ctx, camera, 0.32, palette?.midTrees || '#22184A', 140, 1);
    this._crystals(ctx, camera, 0.4, globalLight);
    this._parallaxTrees(ctx, camera, 0.55, palette?.nearTrees || '#1C2048', 110, 1.05);
    this._mist(ctx, camera);
  }

  drawForeground(ctx, camera, assets) {
    if (!this.parallax.bind(this.worldDef, assets)) return;
    this.parallax.drawForeground(ctx, camera);
  }

  _parallaxTrees(ctx, camera, factor, color, baseH, scale) {
    const offset = camera.x * factor;
    ctx.fillStyle = color;
    for (let i = -1; i < 18; i += 1) {
      const x = i * 160 - (offset % 160);
      const h = baseH + hash(i + factor * 20) * 80;
      ctx.beginPath();
      ctx.moveTo(x, CONFIG.canvas.height);
      ctx.quadraticCurveTo(x + 30, CONFIG.canvas.height - h * scale, x + 70, CONFIG.canvas.height - h * 0.55);
      ctx.quadraticCurveTo(x + 90, CONFIG.canvas.height - h, x + 130, CONFIG.canvas.height);
      ctx.fill();
    }
  }

  _crystals(ctx, camera, factor, globalLight) {
    const offset = camera.x * factor;
    for (let i = 0; i < 10; i += 1) {
      const x = ((i * 280 - offset) % (CONFIG.canvas.width + 280)) - 40;
      const y = 80 + hash(i * 3.1) * 180;
      ctx.fillStyle = `rgba(50, 189, 196, ${0.12 + globalLight * 0.18})`;
      ctx.beginPath();
      ctx.moveTo(x, y + 70);
      ctx.lineTo(x + 16, y);
      ctx.lineTo(x + 32, y + 70);
      ctx.closePath();
      ctx.fill();
    }
  }

  _mist(ctx, camera) {
    ctx.fillStyle = this.worldDef?.palette?.mist || 'rgba(80, 70, 140, 0.08)';
    const y = 360 - camera.y * 0.1;
    ctx.beginPath();
    ctx.ellipse(200 - (camera.x * 0.2) % 400, y, 260, 40, 0, 0, Math.PI * 2);
    ctx.ellipse(620 - (camera.x * 0.2) % 400, y + 30, 300, 36, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlatforms(ctx, camera, platforms, globalLight, assets, tiles, movers, groundFills, pitFills) {
    const viewW = CONFIG.canvas.width;
    const viewH = CONFIG.canvas.height;

    if (this.tileCache) {
      ctx.drawImage(
        this.tileCache,
        camera.x,
        camera.y,
        viewW,
        viewH,
        0,
        0,
        viewW,
        viewH,
      );
    } else {
      this._drawPitFills(ctx, camera, pitFills || []);
      this._drawGroundFills(ctx, camera, groundFills || [], globalLight);
      if ((assets?.tilesetReady || assets?.forestReady) && tiles?.length) {
        this._drawForestTiles(ctx, camera, assets, tiles, movers || [], globalLight, viewW, viewH);
      } else {
        this._drawFallbackPlatforms(ctx, camera, platforms, globalLight);
      }
    }

    for (const p of platforms) {
      if (p.type !== 'wall' || p.asset) continue;
      if (p.x + p.w < camera.x - 40 || p.x > camera.x + viewW + 40) continue;
      const x = p.x - camera.x;
      const y = p.y - camera.y;
      ctx.fillStyle = this.worldDef?.palette?.wall || '#1A1638';
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = this.worldDef?.palette?.wallEdge || '#2A2458';
      ctx.fillRect(x, y, 4, p.h);
    }
  }

  _drawPitFills(ctx, camera, pits) {
    ctx.fillStyle = 'rgb(8, 10, 22)';
    for (const pit of pits) {
      if (camera.x !== 0 || camera.y !== 0) {
        if (pit.x + pit.w < camera.x - 20 || pit.x > camera.x + CONFIG.canvas.width + 20) continue;
      }
      ctx.fillRect(pit.x - camera.x, pit.y - camera.y, pit.w, pit.h);
    }
  }

  _drawGroundFills(ctx, camera, fills, globalLight) {
    const shade = 0.62 + globalLight * 0.38;
    const fill = this.worldDef?.palette?.groundFill || [58, 30, 52];
    ctx.fillStyle = `rgb(${Math.round(fill[0] * shade)}, ${Math.round(fill[1] * shade)}, ${Math.round(fill[2] * shade)})`;
    for (const fill of fills) {
      if (camera.x !== 0 || camera.y !== 0) {
        if (fill.x + fill.w < camera.x - 20 || fill.x > camera.x + CONFIG.canvas.width + 20) continue;
      }
      ctx.fillRect(fill.x - camera.x, fill.y - camera.y, fill.w, fill.h);
    }
  }

  _drawForestTiles(ctx, camera, assets, tiles, movers, globalLight, viewW, viewH) {
    const terrain = assets.get('tiles-terrain') || assets.get('forest-terrain');
    const platforms = assets.get('tiles-platforms') || assets.get('forest-platforms');
    const pack = assets.tilesetManifest || assets.forestManifest || FOREST_TILESET;
    const layers = ['cliff', 'under', 'ground', 'solid', 'float', 'hang'];
    const instances = tiles.map((tile) => ({
      ...tile,
      layer: tile.layer || (tile.decorative ? 'under' : tile.solid ? 'solid' : 'float'),
    }));

    ctx.save();
    for (const layer of layers) {
      for (const tile of instances) {
        if (tile.layer !== layer) continue;
        const asset = pack.assets[tile.asset];
        if (!asset) continue;
        if (!tileVisible(tile, asset, camera, viewW, viewH, 64)) continue;
        const image = asset.atlas === 'terrain.png' ? terrain : platforms;
        const crop = tile.layer === 'ground' ? groundJoinCrop(tile.asset) : null;
        drawForestTile(ctx, image, camera, tile, asset, crop);
      }
    }
    ctx.restore();
  }

  drawMovers(ctx, camera, assets, movers) {
    if (!(assets?.tilesetReady || assets?.forestReady) || !movers?.length) return;
    const terrain = assets.get('tiles-terrain') || assets.get('forest-terrain');
    const platforms = assets.get('tiles-platforms') || assets.get('forest-platforms');
    const pack = assets.tilesetManifest || assets.forestManifest || FOREST_TILESET;
    const viewW = CONFIG.canvas.width;
    const viewH = CONFIG.canvas.height;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.imageSmoothingEnabled = true;
    for (const mover of movers) {
      const asset = pack.assets[mover.asset];
      if (!asset) continue;
      const tile = { asset: mover.asset, x: mover.x, y: mover.y, scale: mover.scale };
      if (!tileVisible(tile, asset, camera, viewW, viewH, 64)) continue;
      const image = asset.atlas === 'terrain.png' ? terrain : platforms;
      drawForestTile(ctx, image, camera, tile, asset);
    }
    ctx.restore();
  }

  _drawFallbackPlatforms(ctx, camera, platforms, globalLight) {
    for (const p of platforms) {
      if (p.x + p.w < camera.x - 40 || p.x > camera.x + CONFIG.canvas.width + 40) continue;
      const x = p.x - camera.x;
      const y = p.y - camera.y;
      if (p.type === 'wall' || p.type === 'bossWard') continue;
      const moss = p.type === 'ground' ? '#3D8A78' : '#4EAA90';
      ctx.fillStyle = '#3A2460';
      roundRect(ctx, x, y, p.w, p.h, p.type === 'ground' ? 0 : 10);
      ctx.fill();
      ctx.fillStyle = moss;
      ctx.fillRect(x, y, p.w, p.type === 'ground' ? 16 : 12);
      ctx.fillStyle = `rgba(255, 230, 160, ${0.22 + globalLight * 0.2})`;
      ctx.fillRect(x, y, p.w, 3);
    }
  }

  drawDecor(ctx, camera, time, globalLight) {
    if (this.worldDef?.vegetation?.manifest) return;
    if (this.worldDef?.vegetation && this.worldDef.vegetation !== 'forest-procedural') return;
    for (let i = 0; i < 28; i += 1) {
      const wx = 80 + i * 150;
      const x = wx - camera.x;
      if (x < -40 || x > CONFIG.canvas.width + 40) continue;
      const groundY = 560 - camera.y;
      drawMushroom(ctx, x, groundY, 10 + hash(i) * 8, time, globalLight);
      if (i % 3 === 0) drawFlower(ctx, x + 24, groundY, globalLight);
    }
  }

  drawVegetation(ctx, camera, plants, assets, time, globalLight) {
    drawVegetationSprites(ctx, plants, camera, assets, time, globalLight);
  }

  drawInteractives(ctx, camera, items, assets) {
    drawInteractiveSprites(ctx, items, camera, assets);
  }

  drawPickup(ctx, pickup, camera, assets) {
    if (pickup.visualDone) return;
    if (drawPickupSprite(ctx, pickup, camera, assets)) return;
    if (!pickup.alive) return;
    const x = pickup.x + pickup.w / 2 - camera.x;
    const y = pickup.y + pickup.h / 2 - camera.y + Math.sin(pickup.anim * 3) * 3;
    const r = pickup.w * 0.55;
    ctx.save();
    ctx.shadowColor = '#FFD76B';
    ctx.shadowBlur = 12;
    ctx.fillStyle = pickup.value >= 50 ? '#FFF4D2' : '#FFD76B';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.7, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.7, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawFlame(ctx, flame, camera, near, assets) {
    drawSanctuary(ctx, flame, camera, assets, near);
  }

  drawCheckpointAuras(ctx, aura, flames, camera, assets, reducedFx) {
    drawCheckpointAuraSprites(ctx, aura, flames, camera, assets, reducedFx);
  }

  drawPortal(ctx, portal, camera, assets, reducedFx, entryPose) {
    if (drawPortalSprite(ctx, portal, camera, assets, reducedFx, entryPose)) return;
    if (!portal) return;
    drawPortalFallback(
      ctx,
      portal,
      camera,
      assets?.portalManifest,
      portal.state === 'open' || portal.state === 'entering',
      portal.time,
    );
  }

  drawExit(ctx, exit, camera, open, time) {
    const x = exit.x - camera.x;
    const y = exit.y - camera.y;
    ctx.save();
    ctx.strokeStyle = open ? '#75DFFF' : '#4A3A70';
    ctx.lineWidth = 4;
    ctx.shadowColor = open ? '#75DFFF' : 'transparent';
    ctx.shadowBlur = open ? 16 : 0;
    ctx.beginPath();
    ctx.ellipse(x + exit.w / 2, y + exit.h / 2, 22, 36, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (open) {
      ctx.fillStyle = `rgba(117, 223, 255, ${0.18 + Math.sin(time * 3) * 0.06})`;
      ctx.fill();
    }
    ctx.restore();
  }

  drawEnemy(ctx, enemy, camera, assets) {
    if (enemy.animator?.visualDone) return;
    if (!enemy.alive && !enemy.animator) return;
    if (drawEnemySprite(ctx, enemy, camera, assets)) return;
    if (!enemy.alive && enemy.dissolve <= 0) return;
    const x = enemy.x + enemy.w / 2 - camera.x;
    const y = enemy.y + enemy.h / 2 - camera.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(enemy.facing || 1, 1);
    ctx.globalAlpha = enemy.alive ? 1 : enemy.dissolve / 0.45;
    if (enemy.type === 'ombretto') drawOmbretto(ctx, enemy);
    else if (enemy.type === 'guscio') drawGuscio(ctx, enemy);
    else if (enemy.type === 'pipistrello') drawPipistrello(ctx, enemy);
    else drawSpettro(ctx, enemy);
    ctx.restore();
  }

  drawShockwave(ctx, wave, camera) {
    if (!wave) return;
    const x = wave.x - camera.x;
    const y = wave.y - camera.y;
    const t = 1 - wave.life / wave.maxLife;
    const fade = 1 - t;
    const r = wave.radius * (0.28 + t * 0.72);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fill = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    fill.addColorStop(0, wave.mega ? `rgba(255,244,210,${0.22 * fade})` : `rgba(255,215,107,${0.18 * fade})`);
    fill.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = wave.mega ? `rgba(255,244,210,${0.9 * fade})` : `rgba(255,215,107,${0.85 * fade})`;
    ctx.lineWidth = wave.mega ? 10 : 5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.45 * fade})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawBeam(ctx, beam, camera) {
    if (!beam) return;
    const x = beam.x - camera.x;
    const y = beam.y - camera.y;
    const fade = Math.max(0, beam.life / 0.18);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = '#FFF4D2';
    ctx.shadowBlur = 22;
    const outer = ctx.createLinearGradient(x, y, x, y + beam.h);
    outer.addColorStop(0, `rgba(255,180,80,${0.08 * fade})`);
    outer.addColorStop(0.5, `rgba(255,215,107,${0.55 * fade})`);
    outer.addColorStop(1, `rgba(255,180,80,${0.08 * fade})`);
    ctx.fillStyle = outer;
    ctx.fillRect(x, y - 6, beam.w, beam.h + 12);
    const core = ctx.createLinearGradient(x, y, x, y + beam.h);
    core.addColorStop(0, `rgba(255,215,107,${0.2 * fade})`);
    core.addColorStop(0.5, `rgba(255,252,235,${0.98 * fade})`);
    core.addColorStop(1, `rgba(255,215,107,${0.2 * fade})`);
    ctx.fillStyle = core;
    ctx.fillRect(x, y + beam.h * 0.28, beam.w, beam.h * 0.44);
    ctx.restore();
  }

  drawHints(ctx, camera, hints, emberX) {
    ctx.font = '13px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    let nearest = null;
    let nearestDist = 220;
    for (const hint of hints) {
      const dist = Math.abs(emberX - hint.x);
      if (dist <= nearestDist) {
        nearest = hint;
        nearestDist = dist;
      }
    }
    if (!nearest) return;
    const x = nearest.x - camera.x;
    const y = nearest.y - camera.y;
    ctx.fillStyle = 'rgba(10,12,28,0.45)';
    const w = ctx.measureText(nearest.text).width + 16;
    ctx.fillRect(x - w / 2, y - 16, w, 20);
    ctx.fillStyle = '#F4E8C8';
    ctx.fillText(nearest.text, x, y - 2);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMushroom(ctx, x, y, s, time, light) {
  ctx.fillStyle = '#D8C8B0';
  ctx.fillRect(x - 2, y - s, 4, s);
  ctx.fillStyle = `rgba(180, 120, 220, ${0.45 + light * 0.3})`;
  ctx.beginPath();
  ctx.ellipse(x, y - s, s * 0.9, s * 0.45, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 215, 107, ${0.2 + light * 0.3})`;
  ctx.beginPath();
  ctx.arc(x, y - s - 2, 2 + Math.sin(time * 3 + x) * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlower(ctx, x, y, light) {
  ctx.fillStyle = `rgba(255, 215, 107, ${0.25 + light * 0.5})`;
  ctx.beginPath();
  ctx.arc(x, y - 8, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawOmbretto(ctx, enemy) {
  const bob = Math.sin(enemy.anim * 6) * 1.5;
  ctx.fillStyle = '#2A1848';
  ctx.beginPath();
  ctx.ellipse(0, bob, 13, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7548B6';
  ctx.beginPath();
  ctx.moveTo(-10, 4);
  ctx.quadraticCurveTo(-18, 10 + bob, -8, 12);
  ctx.quadraticCurveTo(-16, 2, -10, 4);
  ctx.fill();
  ctx.fillStyle = '#C9A0FF';
  ctx.beginPath();
  ctx.ellipse(4, -2 + bob, 2.2, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(-3, -2 + bob, 2.2, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1A1028';
  ctx.fillRect(-8, 10, 5, 3);
  ctx.fillRect(3, 10, 5, 3);
}

function drawGuscio(ctx, enemy) {
  ctx.fillStyle = '#3A2460';
  ctx.beginPath();
  ctx.ellipse(0, 4, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7548B6';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 7, -2);
    ctx.lineTo(i * 7 + 4, -14);
    ctx.lineTo(i * 7 + 8, -2);
    ctx.fill();
  }
  ctx.fillStyle = '#C9A0FF';
  ctx.beginPath();
  ctx.ellipse(12, 2, 2.4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2A1848';
  ctx.fillRect(-14, 12, 8, 4);
  ctx.fillRect(6, 12, 8, 4);
}

function drawPipistrello(ctx, enemy) {
  const flap = Math.sin(enemy.anim * 12) * 8;
  ctx.fillStyle = '#2A1848';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4A2A78';
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.quadraticCurveTo(-22, -10 - flap, -26, 4);
  ctx.quadraticCurveTo(-16, 2, -6, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.quadraticCurveTo(22, -10 - flap, 26, 4);
  ctx.quadraticCurveTo(16, 2, 6, 4);
  ctx.fill();
  ctx.fillStyle = '#C9A0FF';
  ctx.beginPath();
  ctx.ellipse(3, -1, 1.8, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(-2, -1, 1.8, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpettro(ctx, enemy) {
  const wave = Math.sin(enemy.anim * 5) * 4;
  ctx.fillStyle = 'rgba(70, 40, 120, 0.9)';
  ctx.beginPath();
  ctx.ellipse(2, 0, 12, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.quadraticCurveTo(-22, 8 + wave, -28, 2);
  ctx.quadraticCurveTo(-16, 0, -8, 2);
  ctx.fill();
  ctx.fillStyle = '#C9A0FF';
  ctx.beginPath();
  ctx.ellipse(5, -2, 2, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(-1, -2, 2, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
}
