import { CONFIG, aabbOverlap, clamp, lerp } from '../config.js?v=bounce2';
import { VegetationAnimator, clipDuration, easeInOut } from './VegetationAnimator.js?v=veg3';
import { frameOf, plantScale } from '../render/VegetationRenderer.js?v=veg5';

const IDLE_STATE = {
  bounce_mushroom: 'idle',
  bramble: 'idle',
};

export class VegetationSystem {
  constructor(manifest, worldId) {
    this.manifest = manifest;
    this.worldId = worldId;
    this.plants = [];
  }

  static fromScheme(scheme, world, manifest) {
    if (!scheme || !world || !manifest) return null;
    if (scheme.worldId !== world.id) return null;
    if (world.vegetation?.worldId && world.vegetation.worldId !== world.id) return null;
    const system = new VegetationSystem(manifest, world.id);
    system.load(scheme.plants || [], scheme);
    return system;
  }

  load(defs, scheme = null) {
    this.plants = defs
      .filter((def) => this.manifest.plants[def.type])
      .map((def, index) => createPlant(def, this.manifest, index));
    if (scheme) this.attachHanging(scheme);
  }

  attachHanging(scheme) {
    const supports = hangSupportsFromScheme(scheme);
    if (!supports.length) return;
    const groundY = groundYOf(scheme);
    for (const plant of this.plants) {
      const species = this.manifest.plants[plant.type];
      if (species?.anchorType !== 'top') continue;
      const support = pickHangSupport(plant, supports);
      if (!support) continue;
      plant.x = clamp(plant.x, support.x + 12, support.x + support.w - 12);
      plant.y = support.bottom - 2;
      plant.attach = { x: support.x, y: support.y, w: support.w, h: support.h, bottom: support.bottom };
      shortenHangingPlant(plant, species, this.manifest, groundY);
    }
  }

  resetTransient() {
    for (const plant of this.plants) {
      plant.bounceArmed = true;
      plant.bounceLock = 0;
      plant.standing = false;
      plant.frozen = false;
      plant.grace = 0;
      plant.warnClose = false;
      plant.reacting = false;
      if (plant.interaction === 'bounce') plant.animator.play('idle', { restart: true });
      if (plant.interaction === 'hazard' && plant.alive) plant.animator.play('idle', { restart: true });
      if (plant.interaction === 'hazard' && !plant.alive) {
        plant.hazardCollider = null;
        plant.dying = false;
        plant.dissolve = 0;
        plant.moving = false;
      }
    }
  }

  update(dt, ctx) {
    const ember = ctx.ember;
    const energy = ctx.energy ?? 50;
    for (const plant of this.plants) {
      if (!plant.alive) {
        updateDyingPlant(plant, dt, this.manifest);
        continue;
      }
      plant.nearEmber = isNearEmber(plant, ember);
      plant.moving = plant.nearEmber || isBusy(plant) || plant.standing;
      if (!plant.moving) {
        if (!plant.frozen) {
          freezePlant(plant, this.manifest);
          refreshColliders(plant, this.manifest);
          plant.frozen = true;
        }
        continue;
      }
      plant.frozen = false;
      plant.lightSample = samplePlantLight(plant, ctx);
      plant.awaken = approach(plant.awaken, awakenTarget(plant), dt, plant.awakenSpeed);
      updatePlantState(plant, dt, this.manifest);
      plant.animator.update(dt, this.manifest.plants[plant.type].animations);
      updateInteractive(plant, dt, ember, this.manifest);
      emitPlantParticles(plant, dt, ctx);
    }
    this._syncStanding(ember);
  }

  colliders() {
    const list = [];
    for (const plant of this.plants) {
      if (plant.walkCollider?.active) list.push(plant.walkCollider);
    }
    return list;
  }

  hazards() {
    return this.plants.filter((plant) => plant.alive && plant.hazardCollider).map((plant) => plant.hazardCollider);
  }

  combatTargets() {
    const list = [];
    for (const plant of this.plants) {
      if (plant.interaction !== 'hazard' || !plant.alive) continue;
      const box = plantHitbox(plant);
      list.push({
        id: plant.id,
        alive: true,
        x: box.x,
        y: box.y,
        w: box.w,
        h: box.h,
        plant,
        hitbox() {
          return { x: this.x, y: this.y, w: this.w, h: this.h };
        },
      });
    }
    return list;
  }

  killPlant(plant) {
    if (!plant || plant.interaction !== 'hazard' || !plant.alive) return false;
    plant.alive = false;
    plant.dying = true;
    plant.dissolve = CONFIG.vegetation.brambleDissolve;
    plant.hazardCollider = null;
    plant.reacting = true;
    plant.nearEmber = true;
    plant.moving = true;
    plant.frozen = false;
    plant.animator.play('react', { restart: true });
    return true;
  }

  killPlants(targets) {
    const killed = [];
    for (const target of targets || []) {
      const plant = target.plant || target;
      if (this.killPlant(plant)) killed.push(plant);
    }
    return killed;
  }

  resolveHazards(ember, onHit) {
    if (!ember) return false;
    const box = ember.hitbox();
    for (const plant of this.plants) {
      if (!plant.alive || !plant.hazardCollider) continue;
      if (!aabbOverlap(box, plant.hazardCollider)) continue;
      plant.reacting = true;
      if (plant.animator.state !== 'react') plant.animator.play('react', { restart: true });
      if (onHit?.(plant)) return true;
    }
    return false;
  }

  lights() {
    const lights = [];
    for (const plant of this.plants) {
      if (plant.awaken < 0.2) continue;
      if (!['fungi', 'lightvine', 'flower', 'leaf_plant', 'bounce_mushroom'].includes(plant.type)) continue;
      const species = this.manifest.plants[plant.type];
      const height = (species.recommendedWorldHeight || 54) * (plant.scale / species.recommendedScale);
      lights.push({
        x: plant.x,
        y: species.anchorType === 'top' ? plant.y + height * 0.45 : plant.y - height * 0.45,
        radius: 36 + plant.awaken * 48,
        strength: 0.18 + plant.awaken * 0.28,
        glow: plant.type === 'fungi' || plant.type === 'lightvine'
          ? `rgba(110,220,200,${0.04 + plant.awaken * 0.08})`
          : `rgba(255,210,110,${0.04 + plant.awaken * 0.08})`,
        kind: 'ambient',
      });
    }
    return lights;
  }

  _syncStanding(ember) {
    if (!ember) return;
    const feet = ember.y + ember.h;
    for (const plant of this.plants) {
      const col = plant.walkCollider;
      if (!col?.active) {
        plant.standing = false;
        continue;
      }
      const onTop = Math.abs(feet - col.y) <= 6;
      const overlap = ember.x + ember.w > col.x + 1 && ember.x < col.x + col.w - 1;
      plant.standing = Boolean(ember.grounded && onTop && overlap);
    }
  }
}

export function hangSupportsFromScheme(scheme) {
  const pack = scheme?.tileset;
  if (!pack?.assets || !scheme?.tiles?.length) return [];
  const groundY = groundYOf(scheme);
  const supports = [];
  for (const tile of scheme.tiles) {
    if (tile.layer === 'ground' || tile.layer === 'cliff' || tile.layer === 'under') continue;
    if (typeof tile.asset === 'string' && (tile.asset.startsWith('ground_') || tile.asset === 'deep_block')) continue;
    const asset = pack.assets[tile.asset];
    if (!asset?.anchor || !asset?.source) continue;
    const scale = tile.scale ?? asset.worldScale ?? 0.45;
    const rect = {
      x: tile.x - asset.anchor.x * scale,
      y: tile.y - asset.anchor.y * scale,
      w: asset.source.w * scale,
      h: asset.source.h * scale,
    };
    const bottom = rect.y + rect.h;
    if (bottom > groundY - 48) continue;
    supports.push({ ...rect, bottom, asset: tile.asset });
  }
  return supports;
}

function groundYOf(scheme) {
  const ground = (scheme?.platforms || []).find((platform) => platform.type === 'ground');
  return ground?.y ?? 560;
}

function pickHangSupport(plant, supports) {
  const overlapping = supports.filter((support) => plant.x >= support.x - 8 && plant.x <= support.x + support.w + 8);
  const pool = overlapping.length ? overlapping : supports;
  let best = null;
  let bestScore = Infinity;
  for (const support of pool) {
    const clampedX = clamp(plant.x, support.x + 12, support.x + support.w - 12);
    const dx = overlapping.length ? 0 : Math.abs(clampedX - plant.x);
    const dy = Math.abs(support.bottom - plant.y);
    const score = dx * 2.4 + dy;
    if (score < bestScore) {
      bestScore = score;
      best = support;
    }
  }
  return best;
}

function hangingLength(plant, species, manifest) {
  const frameIndex = species.animations.dormant?.frames?.[0]
    ?? species.animations.idle?.frames?.[0]
    ?? 0;
  const frame = frameOf(manifest, species, frameIndex);
  const scale = plantScale(plant, species);
  return Math.max(8, ((frame?.h || 32) - (frame?.pivot?.y || 0)) * scale);
}

function shortenHangingPlant(plant, species, manifest, groundY) {
  const length = hangingLength(plant, species, manifest);
  const maxLength = Math.max(28, groundY - plant.y - 6);
  if (length <= maxLength) return;
  plant.scale = plantScale(plant, species) * (maxLength / length);
}

function createPlant(def, manifest, index) {
  const species = manifest.plants[def.type];
  const scale = def.scale ?? species.recommendedScale;
  const phase = def.phase ?? (index * 0.73 + hash(def.x + def.y) * 4);
  const idle = IDLE_STATE[def.type] || (species.animations.dormant ? 'dormant' : Object.keys(species.animations)[0]);
  const plant = {
    id: def.id || `${def.type}-${index}`,
    type: def.type,
    x: def.x,
    y: def.y,
    scale,
    phase,
    sway: def.sway,
    swaySpeed: def.swaySpeed ?? (0.85 + hash(index * 3.1) * 0.7),
    pulseSpeed: def.pulseSpeed ?? (1.6 + hash(index * 5.7) * 1.1),
    reactToLight: def.reactToLight !== false,
    light: {
      ember: def.light?.ember !== false,
      emberRadius: def.light?.emberRadius ?? CONFIG.vegetation.emberAwakenRadius,
      sanctuaries: def.light?.sanctuaries || def.sanctuaries || [],
      sanctuaryRadius: def.light?.sanctuaryRadius ?? CONFIG.vegetation.sanctuaryAwakenRadius,
      threshold: def.light?.threshold ?? CONFIG.vegetation.awakenThreshold,
      alwaysAwake: Boolean(def.light?.alwaysAwake || def.alwaysAwake),
      sanctuaryOnly: Boolean(def.light?.sanctuaryOnly || def.type === 'lightvine'),
    },
    awakenSpeed: def.awakenSpeed ?? CONFIG.vegetation.awakenSpeed,
    interaction: species.interaction,
    bounce: {
      impulse: def.bounce?.impulse ?? CONFIG.vegetation.bounceImpulse,
    },
    hazard: {
      damage: def.hazard?.damage ?? CONFIG.vegetation.brambleDamage,
    },
    platform: {
      grace: def.platform?.grace ?? CONFIG.vegetation.leafGrace,
      openAt: def.platform?.openAt ?? 0.92,
    },
    animator: new VegetationAnimator(phase),
    awaken: def.light?.alwaysAwake ? 1 : 0.04,
    nearEmber: false,
    moving: false,
    frozen: false,
    lightSample: 0,
    bounceArmed: true,
    bounceLock: 0,
    bounced: false,
    standing: false,
    grace: 0,
    warnClose: false,
    reacting: false,
    alive: true,
    dying: false,
    dissolve: 0,
    walkCollider: null,
    hazardCollider: null,
    particleCool: hash(index * 9.2) * 1.4,
    prevBlend: null,
  };
  plant.animator.play(idle, { restart: true });
  plant.animator.time = 0;
  plant.animator.loopTime = 0;
  plant.animator.frameIndex = restFrame(plant, species);
  refreshColliders(plant, manifest);
  return plant;
}

function isNearEmber(plant, ember) {
  if (!ember) return false;
  const c = ember.center();
  const radius = plant.light?.emberRadius ?? CONFIG.vegetation.motionRadius;
  return Math.hypot(c.x - plant.x, c.y - plant.y) <= Math.max(radius, CONFIG.vegetation.motionRadius);
}

function isBusy(plant) {
  const state = plant.animator.state;
  return state === 'compress' || state === 'release' || state === 'react'
    || plant.dying
    || (state === 'awake' && !plant.animator.clipDone);
}

function restFrame(plant, species) {
  const anims = species.animations;
  const clip = anims[plant.animator.state] || anims.dormant || anims.idle || Object.values(anims)[0];
  return clip?.frames?.[0] ?? 0;
}

function freezePlant(plant, manifest) {
  const species = manifest.plants[plant.type];
  if (plant.interaction === 'lightPlatform' && !plant.standing) {
    plant.animator.play('dormant');
    plant.platformOpen = false;
    plant.warnClose = false;
    plant.awaken = Math.min(plant.awaken, 0.12);
  }
  plant.animator.frameIndex = restFrame(plant, species);
  plant.animator.clipDone = false;
  plant.moving = false;
}

function updatePlantState(plant, dt, manifest) {
  const species = manifest.plants[plant.type];
  const anims = species.animations;
  const anim = plant.animator;

  if (plant.interaction === 'bounce' || plant.interaction === 'hazard') return;

  if (species.id === 'fern' || species.id === 'hanging_vine') {
    if (anim.state !== 'dormant') anim.play('dormant');
    return;
  }

  const wantsAwake = plant.awaken >= plant.light.threshold;
  if (species.animations.awake) {
    if (wantsAwake) {
      if (anim.state === 'dormant') anim.play('awake', { restart: true });
      else if (anim.state === 'awake' && anim.reverse) anim.play('awake', { restart: true });
      else if (anim.state === 'awake' && anim.clipDone && !anim.reverse) anim.play('active');
    } else if (anim.state === 'active') {
      if (plant.standing || plant.grace > 0) return;
      anim.play('awake', { reverse: true, restart: true });
    } else if (anim.state === 'awake' && anim.reverse && anim.clipDone) {
      anim.play('dormant');
    } else if (anim.state === 'awake' && !anim.reverse && plant.awaken < plant.light.threshold * 0.72) {
      anim.play('awake', { reverse: true });
    }
  } else if (anims.active && wantsAwake && anim.state !== 'active') {
    anim.play('active');
  }
}

function updateInteractive(plant, dt, ember, manifest) {
  plant.bounceLock = Math.max(0, plant.bounceLock - dt);
  plant.grace = Math.max(0, plant.grace - dt);

  if (plant.interaction === 'bounce') updateBounce(plant, ember, manifest);
  if (plant.interaction === 'lightPlatform') updateLeaf(plant, dt, ember, manifest);
  if (plant.interaction === 'hazard' && plant.animator.state === 'react' && plant.animator.clipDone) {
    plant.animator.play('idle');
    plant.reacting = false;
  }
  refreshColliders(plant, manifest);
}

function updateBounce(plant, ember, manifest) {
  const col = plant.walkCollider;
  if (!ember || !col) return;

  const overlapping = ember.x + ember.w > col.x && ember.x < col.x + col.w;
  const nearCap = Math.abs(ember.y + ember.h - col.y) <= 10;
  if (!overlapping || ember.y + ember.h < col.y - 18) plant.bounceArmed = true;

  if (plant.animator.state === 'compress') {
    snapToSurface(ember, col);
    if (plant.animator.clipDone && !plant.bounced) {
      ember.vy = plant.bounce.impulse;
      ember.grounded = false;
      ember.jumpBuf = 0;
      plant.bounced = true;
      plant.justBounced = true;
      plant.bounceLock = 0.28;
      plant.bounceArmed = false;
      plant.animator.play('release', { restart: true });
    }
    return;
  }

  if (plant.animator.state === 'release') {
    if (plant.animator.clipDone) {
      plant.animator.play('idle');
      plant.bounced = false;
    }
    return;
  }

  const landing = ember.grounded && overlapping && nearCap && ember.vy >= -20;
  if (landing && plant.bounceArmed && plant.bounceLock <= 0) {
    plant.animator.play('compress', { restart: true });
    plant.bounced = false;
    snapToSurface(ember, col);
  }
}

function updateLeaf(plant, dt, ember, manifest) {
  const open = plant.animator.state === 'active'
    || (plant.animator.state === 'awake' && !plant.animator.reverse && plant.animator.progress(manifest.plants.leaf_plant.animations) >= plant.platform.openAt);
  const closing = plant.animator.state === 'awake' && plant.animator.reverse;
  plant.warnClose = Boolean(closing && (plant.standing || plant.grace > 0));

  if (closing && plant.standing && plant.grace <= 0) {
    plant.grace = plant.platform.grace;
  }

  plant.platformOpen = open || ((closing || plant.animator.state === 'active') && (plant.standing || plant.grace > 0));
  if (plant.platformOpen && plant.standing) plant.grace = Math.max(plant.grace, 0.08);
}

function refreshColliders(plant, manifest) {
  const species = manifest.plants[plant.type];
  const frameIndex = plant.animator.frameIndex;
  const frame = frameOf(manifest, species, frameIndex);
  const surface = surfaceOf(manifest, species, frameIndex, frame);
  const s = plantScale(plant, species);

  if (plant.interaction === 'bounce' && surface) {
    plant.walkCollider = {
      x: plant.x + surface.x * s,
      y: plant.y + surface.y * s,
      w: surface.w * s,
      h: Math.max(14, surface.h * s),
      type: 'float',
      oneWay: true,
      blocksBeam: false,
      vegetationId: plant.id,
      bounce: true,
      active: true,
    };
  } else if (plant.interaction === 'lightPlatform') {
    const openSurface = surfaceOf(manifest, species, 30, frameOf(manifest, species, 30));
    plant.walkCollider = openSurface
      ? {
        x: plant.x + openSurface.x * s,
        y: plant.y + openSurface.y * s,
        w: openSurface.w * s,
        h: Math.max(14, openSurface.h * s),
        type: 'float',
        oneWay: true,
        blocksBeam: false,
        vegetationId: plant.id,
        leaf: true,
        active: Boolean(plant.platformOpen),
      }
      : null;
  } else {
    plant.walkCollider = null;
  }

  if (plant.interaction === 'hazard' && surface && plant.alive) {
    plant.hazardCollider = {
      x: plant.x + surface.x * s,
      y: plant.y + surface.y * s,
      w: surface.w * s,
      h: surface.h * s,
      type: 'hazard',
      damage: plant.hazard.damage,
      vegetationId: plant.id,
    };
  } else {
    plant.hazardCollider = null;
  }
}

function plantHitbox(plant) {
  if (plant.hazardCollider) {
    return {
      x: plant.hazardCollider.x,
      y: plant.hazardCollider.y,
      w: plant.hazardCollider.w,
      h: plant.hazardCollider.h,
    };
  }
  return { x: plant.x - 22, y: plant.y - 52, w: 44, h: 52 };
}

function updateDyingPlant(plant, dt, manifest) {
  plant.hazardCollider = null;
  plant.frozen = false;
  if (plant.dissolve <= 0) {
    plant.dying = false;
    plant.moving = false;
    return;
  }
  plant.moving = true;
  plant.dissolve = Math.max(0, plant.dissolve - dt);
  plant.animator.update(dt, manifest.plants[plant.type].animations);
  if (plant.dissolve <= 0) {
    plant.dying = false;
    plant.moving = false;
  }
}

function surfaceOf(manifest, species, frameIndex, frame) {
  if (frame?.surface) return frame.surface;
  const atlas = manifest.atlases[species.atlas];
  const idle = species.animations.idle?.frames?.[0]
    ?? species.animations.active?.frames?.[0]
    ?? species.animations.dormant?.frames?.[0];
  return atlas?.frames?.[idle]?.surface || atlas?.frames?.[frameIndex]?.surface || null;
}

function snapToSurface(ember, col) {
  if (!ember || !col) return;
  ember.y = col.y - ember.h;
  if (ember.vy > 0) ember.vy = 0;
  ember.grounded = true;
}

function samplePlantLight(plant, ctx) {
  if (!plant.reactToLight) return plant.light.alwaysAwake ? 1 : 0;
  if (plant.light.alwaysAwake) return 1;

  let light = 0;
  const ember = ctx.ember;
  if (!plant.light.sanctuaryOnly && plant.light.ember && ember) {
    const c = ember.center();
    const dist = Math.hypot(c.x - plant.x, c.y - plant.y);
    const radius = Math.max(plant.light.emberRadius, ember.glowRadius?.(ctx.energy ?? 50) || 120);
    if (dist < radius) light += (1 - dist / radius) * 0.92;
  }

  for (const flame of ctx.flames || []) {
    if (plant.light.sanctuaries.length && !plant.light.sanctuaries.includes(flame.id)) continue;
    if (!flame.lit && flame.glow < 0.2) continue;
    const origin = flame.lightPoint?.(ctx.sanctuaryManifest) || { x: flame.x, y: flame.y - 40 };
    const dist = Math.hypot(origin.x - plant.x, origin.y - plant.y);
    const radius = plant.light.sanctuaryRadius;
    if (dist < radius) light += flame.glow * (1 - dist / radius);
  }

  light += (ctx.globalLight ?? 0.25) * 0.12;
  return clamp(light, 0, 1);
}

function awakenTarget(plant) {
  if (!plant.reactToLight) return plant.light.alwaysAwake ? 1 : 0.08;
  if (plant.light.alwaysAwake) return 1;
  const t = plant.lightSample;
  const threshold = plant.light.threshold;
  if (t <= threshold * 0.45) return 0.06 + t * 0.2;
  return clamp((t - threshold * 0.35) / Math.max(0.001, 1 - threshold * 0.35), 0.08, 1);
}

function emitPlantParticles(plant, dt, ctx) {
  const particles = ctx.particles;
  if (!particles || ctx.reducedFx) return;
  plant.particleCool -= dt;
  if (plant.particleCool > 0) return;
  if (plant.awaken < 0.28 && plant.interaction !== 'bounce') {
    plant.particleCool = 0.8;
    return;
  }

  const speciesGlow = plant.type === 'fungi' || plant.type === 'lightvine' ? '#7EE0D0' : '#FFD76B';
  if (['flower', 'fungi', 'lightvine', 'leaf_plant'].includes(plant.type) && Math.random() < 0.7) {
    particles.spawn({
      x: plant.x + (Math.random() - 0.5) * 16,
      y: plant.y - 18 - Math.random() * 22,
      vx: (Math.random() - 0.5) * 10,
      vy: -8 - Math.random() * 14,
      life: 0.55 + Math.random() * 0.35,
      size: 1.4 + Math.random(),
      color: speciesGlow,
      gravity: -6,
    });
  }
  plant.particleCool = 0.35 + Math.random() * 0.7;
}

function approach(current, target, dt, speed) {
  const k = 1 - Math.exp(-dt * Math.max(0.2, speed));
  return lerp(current, target, k);
}

function hash(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

export function vegetationSurfaceWorld(plant, manifest) {
  const species = manifest.plants[plant.type];
  refreshColliders(plant, manifest);
  return {
    walk: plant.walkCollider,
    hazard: plant.hazardCollider,
    scale: plantScale(plant, species),
  };
}

export { clipDuration, easeInOut };
