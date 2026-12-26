import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forestWorld } from '../js/worlds/forest/world.js';
import {
  approach,
  coverScale,
  flameAmbientTarget,
  isMirroredTile,
  tileWidth,
  visibleTileRange,
} from '../js/render/ParallaxSystem.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/backgrounds/parallax.json'), 'utf8'));

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

export function runParallaxTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('fondali forest solo in assets/worlds/forest/backgrounds', () => {
    const files = [
      forestWorld.backgrounds.manifest,
      `${forestWorld.backgrounds.root}/sky.png`,
      `${forestWorld.backgrounds.root}/far-trees.png`,
      `${forestWorld.backgrounds.root}/mid-trees.png`,
      `${forestWorld.backgrounds.root}/foreground.png`,
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    assert(forestWorld.backgrounds.worldId === 'forest', 'pack forest');
    assert(forestWorld.backgrounds.root === 'assets/worlds/forest/backgrounds', 'root forest');
    assert(!existsSync(join(root, 'assets/shared/backgrounds/sky.png')), 'niente copia shared');
    assert(!existsSync(join(root, 'assets/backgrounds/sky.png')), 'niente percorso legacy');
  });

  check('manifest parallax: velocita, pass e lighting da fiammelle', () => {
    assert(manifest.worldId === 'forest', 'worldId');
    assert(manifest.scaleMode === 'coverHeight', 'coverHeight');
    assert(manifest.repeat === 'mirror-x', 'mirror-x');
    assert(manifest.sourceSize.width === 1774 && manifest.sourceSize.height === 887, '2:1');
    const byId = Object.fromEntries(manifest.layers.map((layer) => [layer.id, layer]));
    assert(byId.sky.speed === 0.1 && byId.sky.pass === 'background', 'sky');
    assert(byId['far-trees'].speed === 0.25, 'far-trees');
    assert(byId['mid-trees'].speed === 0.5, 'mid-trees');
    assert(byId.foreground.speed === 1.2 && byId.foreground.pass === 'foreground', 'foreground');
    assert(manifest.lighting.source.includes('litSanctuaries'), 'sorgente fiammelle');
    assert(manifest.lighting.transitionSeconds === 1.8, 'transizione 1.8s');
    assert(forestWorld.lighting.transition === 1.8, 'world lighting');
  });

  check('scala coverHeight, tile visibili e specchio anche negativo', () => {
    const scale = coverScale(960, 540, 1774, 887, 'coverHeight');
    assert(Math.abs(scale - 540 / 887) < 1e-9, 'scala uniforme altezza');
    const tw = tileWidth(1774, scale);
    assert(tw > 960, 'tile piu larga del viewport');
    const mid = visibleTileRange(0, tw, 960);
    assert(mid.start <= 0 && mid.end >= 1, 'copre origine');
    const scrolled = visibleTileRange(tw * 2.4, tw, 960);
    assert(scrolled.start >= 1, 'salta tile fuori vista');
    assert(scrolled.end - scrolled.start <= 4, 'solo ripetizioni necessarie');
    const negative = visibleTileRange(-tw * 1.2, tw, 960);
    assert(negative.start < 0, 'coordinate negative');
    assert(!isMirroredTile(0) && isMirroredTile(1) && !isMirroredTile(2), 'specchio pari/dispari');
    assert(isMirroredTile(-1) && !isMirroredTile(-2), 'specchio negativo');
  });

  check('ambiente da frazione fiammelle, indipendente e progressivo', () => {
    assert(flameAmbientTarget(0, 3) === 0, 'penombra iniziale');
    assert(Math.abs(flameAmbientTarget(1, 3) - 1 / 3) < 1e-9, 'una fiammella');
    assert(flameAmbientTarget(3, 3) === 1, 'schema completo');
    assert(flameAmbientTarget(2, 0) === 0, 'totale nullo');
    assert(flameAmbientTarget(0, 4) === 0, '0/4');
    assert(Math.abs(flameAmbientTarget(1, 4) - 0.25) < 1e-9, '1/4');
    assert(Math.abs(flameAmbientTarget(2, 4) - 0.5) < 1e-9, '2/4');
    assert(Math.abs(flameAmbientTarget(3, 4) - 0.75) < 1e-9, '3/4');
    assert(flameAmbientTarget(4, 4) === 1, '4/4');
    let ambient = 0;
    for (let i = 0; i < 108; i += 1) ambient = approach(ambient, 1, 1 / 60, 1.8);
    assert(ambient > 0.9, `dopo ~1.8s ambient=${ambient}`);
    const halfway = approach(0, 1, 0.3, 1.8);
    assert(halfway > 0.2 && halfway < 0.7, 'transizione morbida');
  });

  return results;
}
