import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { forest01 } from '../js/levels/forest01.js';
import { forestWorld } from '../js/worlds/forest/world.js';
import { CONFIG } from '../js/config.js';
import { VegetationAnimator, clipDuration } from '../js/vegetation/VegetationAnimator.js';
import { VegetationSystem, hangSupportsFromScheme } from '../js/vegetation/VegetationSystem.js';
import { enemiesInBeam, enemiesInRadius } from '../js/systems/Combat.js';
import { LevelManager } from '../js/worlds/LevelManager.js';
import { WorldManager } from '../js/worlds/WorldManager.js';
import { EnemyRegistry } from '../js/enemies/EnemyRegistry.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'assets/worlds/forest/vegetation/vegetazione.json'), 'utf8'));

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function fakeEmber(x, y) {
  return {
    x,
    y,
    w: 28,
    h: 36,
    vx: 0,
    vy: 0,
    grounded: true,
    jumpBuf: 0,
    hitbox() {
      return { x: this.x, y: this.y, w: this.w, h: this.h };
    },
    center() {
      return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
    },
    glowRadius() {
      return 150;
    },
  };
}

export function runVegetationTests() {
  const results = [];
  const check = (name, fn) => {
    fn();
    results.push(name);
  };

  check('manifest 126 frame, 8 specie e pivot', () => {
    const atlases = Object.values(manifest.atlases);
    const frames = atlases.reduce((sum, atlas) => sum + atlas.frames.length, 0);
    assert(frames === 126, `126 frame, trovati ${frames}`);
    assert(Object.keys(manifest.plants).length === 8, '8 specie');
    const used = new Set();
    for (const plant of Object.values(manifest.plants)) {
      for (const anim of Object.values(plant.animations)) {
        assert(anim.frames.length === 6, `${plant.id} 6 frame`);
        for (const index of anim.frames) used.add(`${plant.atlas}:${index}`);
      }
    }
    assert(used.size === 126, 'usa tutti i 126 fotogrammi');
    for (const atlas of atlases) {
      for (const frame of atlas.frames) {
        assert(frame.pivot && frame.w > 0 && frame.h > 0, `pivot ${frame.index}`);
      }
    }
  });

  check('asset vegetazione solo nel percorso forest', () => {
    const files = [
      forestWorld.vegetation.manifest,
      ...Object.values(forestWorld.vegetation.atlases),
    ];
    for (const rel of files) assert(existsSync(join(root, rel)), rel);
    assert(forestWorld.vegetation.worldId === 'forest', 'pack forest');
    assert(!existsSync(join(root, 'assets/sprites/vegetation/vegetazione.json')), 'niente copia shared');
  });

  check('animator loop, one-shot e reverse con delta time', () => {
    const anim = new VegetationAnimator(0);
    const clips = manifest.plants.flower.animations;
    anim.play('dormant', { restart: true });
    const seen = new Set();
    for (let i = 0; i < 90; i += 1) {
      anim.update(1 / 60, clips);
      seen.add(anim.frameIndex);
    }
    assert(anim.state === 'dormant', 'loop dormant');
    assert([...seen].every((frame) => frame >= 0 && frame <= 5), 'solo dormant');

    anim.play('awake', { restart: true });
    for (let i = 0; i < 80; i += 1) anim.update(1 / 60, clips);
    assert(anim.clipDone, 'awake one-shot');
    anim.play('awake', { reverse: true, restart: true });
    anim.update(clipDuration(clips.awake), clips);
    assert(anim.clipDone, 'reverse concluso');
  });

  check('schema forest-01 definisce piante senza dipendere dal motore', () => {
    assert(forest01.plants.length >= 26, 'istanze nello schema');
    const types = new Set(forest01.plants.map((plant) => plant.type));
    for (const type of Object.keys(manifest.plants)) {
      assert(types.has(type), `schema contiene ${type}`);
    }
    assert(forest01.plants.every((plant) => plant.x != null && plant.y != null && plant.type), 'posizioni dati');
    const vines = forest01.plants.filter((plant) => plant.type === 'lightvine' && plant.light?.sanctuaries?.length);
    assert(vines.length >= 1, 'almeno un viticcio collegato a un santuario');
    assert(vines.every((plant) => plant.light.sanctuaries.every((id) => forest01.flames.some((flame) => flame.id === id))), 'santuari validi');
  });

  check('rampicanti sospesi sempre attaccati a un supporto', () => {
    const system = VegetationSystem.fromScheme(forest01, forestWorld, manifest);
    const supports = hangSupportsFromScheme(forest01);
    const hanging = system.plants.filter((plant) => plant.type === 'hanging_vine');
    assert(hanging.length >= 6, 'rampicanti nello schema');
    assert(supports.length >= 6, 'supporti disponibili');
    for (const plant of hanging) {
      const support = supports.find((item) => (
        plant.x >= item.x + 8 &&
        plant.x <= item.x + item.w - 8 &&
        Math.abs(plant.y - (item.bottom - 2)) <= 1.5
      ));
      assert(support, `${plant.id} attaccato a un supporto`);
      assert(plant.y + 24 < 560, `${plant.id} non a terra`);
    }

    const floating = VegetationSystem.fromScheme(
      {
        ...forest01,
        plants: [{ id: 'hv-float', type: 'hanging_vine', x: 248, y: 468 }],
      },
      forestWorld,
      manifest,
    );
    const snapped = floating.plants[0];
    const attached = supports.some((item) => (
      snapped.x >= item.x + 8 &&
      snapped.x <= item.x + item.w - 8 &&
      Math.abs(snapped.y - (item.bottom - 2)) <= 1.5
    ));
    assert(attached, 'rampicante in aria riportato sul supporto');
    assert(snapped.y !== 468, 'non resta a mezz aria');
  });

  check('level manager carica solo la vegetazione del mondo e schema correnti', () => {
    const worlds = new WorldManager({ loadWorld: async () => {}, worldId: null });
    worlds.register(forestWorld);
    const levels = new LevelManager(worlds, new EnemyRegistry());
    levels.register(forest01);
    const plants = levels.createVegetation(forest01, forestWorld, {
      vegetationReady: true,
      vegetationManifest: manifest,
    });
    assert(plants.length === forest01.plants.length, 'piante dello schema');
    const otherWorld = { id: 'sunken-city', vegetation: { worldId: 'sunken-city', manifest: 'x' } };
    assert(levels.createVegetation(forest01, otherWorld, { vegetationReady: true, vegetationManifest: manifest }) === null, 'niente forest in altro mondo');
    const system = VegetationSystem.fromScheme(forest01, forestWorld, manifest);
    assert(system.plants.length === forest01.plants.length, 'sistema istanziato');
    assert(VegetationSystem.fromScheme({ ...forest01, worldId: 'other' }, forestWorld, manifest) === null, 'schema di altro mondo');
  });

  check('pianta fotosensibile: collider solo a foglia aperta e grazia in appoggio', () => {
    const system = VegetationSystem.fromScheme(
      { worldId: 'forest', plants: [{ id: 'leaf', type: 'leaf_plant', x: 400, y: 820, light: { alwaysAwake: true } }] },
      forestWorld,
      manifest,
    );
    const plant = system.plants[0];
    assert(!system.colliders().length, 'dormiente senza collider');
    const ember = fakeEmber(390, 700);
    for (let i = 0; i < 180; i += 1) {
      system.update(1 / 60, { ember, energy: 200, flames: [], globalLight: 0.8 });
    }
    assert(plant.animator.state === 'active', 'foglia attiva');
    assert(system.colliders().length === 1, 'collider one-way aperto');
    assert(system.colliders()[0].oneWay, 'one-way');

    plant.light.alwaysAwake = false;
    plant.reactToLight = true;
    plant.awaken = 0;
    plant.standing = true;
    plant.animator.play('active');
    system.update(1 / 60, { ember: fakeEmber(20, 20), energy: 0, flames: [], globalLight: 0.1 });
    assert(plant.platformOpen, 'resta calpestabile sotto Ember');
  });

  check('fungo elastico: un solo impulso dopo la compressione', () => {
    const system = VegetationSystem.fromScheme(
      { worldId: 'forest', plants: [{ id: 'bm', type: 'bounce_mushroom', x: 200, y: 820 }] },
      forestWorld,
      manifest,
    );
    const plant = system.plants[0];
    const col = plant.walkCollider;
    const ember = fakeEmber(col.x + 8, col.y - 36);
    ember.vy = 80;
    let launches = 0;
    for (let i = 0; i < 90; i += 1) {
      system.update(1 / 60, { ember, energy: 50, flames: [], globalLight: 0.3 });
      if (plant.justBounced) {
        launches += 1;
        plant.justBounced = false;
        ember.grounded = false;
        ember.vy = plant.bounce.impulse;
        ember.y -= 8;
      }
    }
    assert(launches === 1, `un solo impulso, visti ${launches}`);
    assert(ember.vy === CONFIG.vegetation.bounceImpulse || ember.vy === plant.bounce.impulse, 'impulso configurato');
  });

  check('fungo: rimbalzo molto piu alto del salto e arriva alle piattaforme alte', () => {
    const bounceH = (CONFIG.vegetation.bounceImpulse ** 2) / (2 * CONFIG.physics.gravity);
    const jumpH = (CONFIG.physics.jumpImpulse ** 2) / (2 * CONFIG.physics.gravity);
    assert(bounceH > jumpH * 2.5, `rimbalzo ${bounceH.toFixed(1)} vs salto ${jumpH.toFixed(1)}`);
    assert(bounceH > 560 - 292 + 36, 'supera la quota delle piattaforme alte');
    const high01 = forest01.platforms.find((platform) => platform.id === 'u03');
    assert(high01?.y === 292, 'piattaforma alta 01 sollevata');
    const riseFromBelow = 455 - 292;
    assert(riseFromBelow > jumpH, 'dal ramo sotto non si sale senza fungo');
  });

  check('vegetazione ferma lontano da Ember e animata solo vicino', () => {
    const system = VegetationSystem.fromScheme(
      {
        worldId: 'forest',
        plants: [
          { id: 'near', type: 'flower', x: 200, y: 820 },
          { id: 'far', type: 'flower', x: 900, y: 820 },
        ],
      },
      forestWorld,
      manifest,
    );
    const ember = fakeEmber(190, 784);
    const far = system.plants.find((plant) => plant.id === 'far');
    const near = system.plants.find((plant) => plant.id === 'near');
    const farFrame = far.animator.frameIndex;
    const nearStart = near.animator.frameIndex;
    for (let i = 0; i < 45; i += 1) {
      system.update(1 / 60, { ember, energy: 80, flames: [], globalLight: 0.3 });
    }
    assert(far.moving === false, 'lontana ferma');
    assert(far.animator.frameIndex === farFrame, 'fotogramma lontano invariato');
    assert(near.moving === true, 'vicina in movimento');
    assert(near.animator.frameIndex !== nearStart || near.animator.time > 0.2, 'vicina animata');

    ember.x = 860;
    for (let i = 0; i < 20; i += 1) {
      system.update(1 / 60, { ember, energy: 80, flames: [], globalLight: 0.3 });
    }
    assert(far.moving === true, 'si muove quando Ember arriva');
    const settled = far.animator.frameIndex;
    ember.x = 40;
    system.update(1 / 60, { ember, energy: 80, flames: [], globalLight: 0.3 });
    assert(far.moving === false, 'torna ferma quando Ember si allontana');
    const frozen = far.animator.frameIndex;
    system.update(1 / 60, { ember, energy: 80, flames: [], globalLight: 0.3 });
    assert(far.animator.frameIndex === frozen, 'resta ferma dopo');
    assert(settled != null, 'stato precedente');
  });

  check('rovo: hazard separato e danno configurabile', () => {
    const system = VegetationSystem.fromScheme(
      { worldId: 'forest', plants: [{ id: 'br', type: 'bramble', x: 300, y: 820, hazard: { damage: 10 } }] },
      forestWorld,
      manifest,
    );
    const hazard = system.hazards()[0];
    assert(hazard && hazard.type === 'hazard', 'collider hazard');
    assert(!system.colliders().length, 'nessun collider solido');
    const ember = fakeEmber(hazard.x + 4, hazard.y + 4);
    let hits = 0;
    system.resolveHazards(ember, () => {
      hits += 1;
      return true;
    });
    assert(hits === 1, 'contatto hazard');
    assert(system.plants[0].animator.state === 'react', 'reazione');
    assert(system.plants[0].hazard.damage === 10, 'danno configurabile');
  });

  check('rovo: muore se colpito da onda o raggio e perde l\'hazard', () => {
    const system = VegetationSystem.fromScheme(
      {
        worldId: 'forest',
        plants: [
          { id: 'br', type: 'bramble', x: 300, y: 820, hazard: { damage: 10 } },
          { id: 'fl', type: 'flower', x: 300, y: 820 },
        ],
      },
      forestWorld,
      manifest,
    );
    const bramble = system.plants.find((plant) => plant.id === 'br');
    const flower = system.plants.find((plant) => plant.id === 'fl');
    const box = system.combatTargets()[0].hitbox();
    const waveHits = enemiesInRadius(system.combatTargets(), box.x + box.w / 2, box.y + box.h / 2, 40, new Set());
    assert(waveHits.length === 1 && waveHits[0].id === 'br', 'onda colpisce solo il rovo');
    const killed = system.killPlants(waveHits);
    assert(killed.length === 1 && bramble.alive === false, 'rovo morto');
    assert(flower.alive !== false, 'fiore intatto');
    assert(!system.hazards().length, 'hazard rimosso');
    assert(!system.combatTargets().length, 'niente bersagli dopo la morte');

    const beamSystem = VegetationSystem.fromScheme(
      { worldId: 'forest', plants: [{ id: 'br2', type: 'bramble', x: 420, y: 820 }] },
      forestWorld,
      manifest,
    );
    const beamBox = beamSystem.combatTargets()[0].hitbox();
    const beam = { x: beamBox.x - 10, y: beamBox.y + 4, w: 80, h: 20 };
    const beamHits = enemiesInBeam(beamSystem.combatTargets(), beam, new Set());
    assert(beamHits.length === 1, 'raggio colpisce il rovo');
    beamSystem.killPlants(beamHits);
    assert(beamSystem.plants[0].alive === false, 'rovo ucciso dal raggio');
    const ember = fakeEmber(beamBox.x + 4, beamBox.y + 4);
    let hits = 0;
    beamSystem.resolveHazards(ember, () => {
      hits += 1;
      return true;
    });
    assert(hits === 0, 'rovo morto non ferisce');
  });

  return results;
}
