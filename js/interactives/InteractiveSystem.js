import { CONFIG, aabbOverlap } from '../config.js?v=int1';
import { ellipseHitsRect } from '../systems/Combat.js?v=int1';
import { sample } from './InteractiveAnimator.js?v=int1';

const SPIKE_CYCLE = ['retracted', 'warning', 'emerge', 'extended', 'retract'];

export class InteractiveSystem {
  constructor(manifest, worldId) {
    this.manifest = manifest;
    this.worldId = worldId;
    this.items = [];
  }

  static fromScheme(scheme, world, manifest) {
    if (!scheme || !world || !manifest) return null;
    if (scheme.worldId !== world.id) return null;
    if (world.interactives?.worldId && world.interactives.worldId !== world.id) return null;
    if (manifest.worldId && manifest.worldId !== world.id) return null;
    const system = new InteractiveSystem(manifest, world.id);
    system.load(scheme.interactives || [], scheme);
    return system;
  }

  load(defs, scheme = null) {
    this.scheme = scheme;
    this.items = defs
      .filter((def) => this.manifest.assets[assetIdOf(def)])
      .map((def, index) => createItem(def, this.manifest, index, scheme));
    this.refreshColliders();
  }

  resetAll() {
    for (const item of this.items) resetItem(item, this.manifest, true);
    this.refreshColliders();
  }

  resetTransient() {
    for (const item of this.items) {
      if (item.kind === 'beam-switch' || item.kind === 'linked-gate') continue;
      resetItem(item, this.manifest, false);
    }
    this.refreshColliders();
  }

  update(dt, ctx) {
    const ember = ctx?.ember;
    for (const item of this.items) {
      if (item.kind === 'one-way-platform') updateBridge(item, dt, ember, this.manifest, ctx);
      else if (item.kind === 'periodic-hazard') updateSpikes(item, dt, this.manifest);
      else if (item.kind === 'beam-switch') updateSigil(item, dt, this.manifest, ctx);
      else if (item.kind === 'linked-gate') updateGate(item, dt, this.manifest, this.items, ctx);
    }
    this.refreshColliders();
  }

  refreshColliders() {
    for (const item of this.items) syncColliders(item, this.manifest);
  }

  colliders() {
    const list = [];
    for (const item of this.items) {
      if (item.support?.active) list.push(item.support);
      if (item.block?.active) list.push(item.block);
    }
    return list;
  }

  hazards() {
    const list = [];
    for (const item of this.items) {
      if (item.kind !== 'periodic-hazard') continue;
      for (const hazard of item.hazards || []) {
        if (hazard.active) list.push(hazard);
      }
    }
    return list;
  }

  resolveHazards(ember, onHit) {
    if (!ember) return false;
    const box = ember.hitbox();
    for (const hazard of this.hazards()) {
      if (!aabbOverlap(box, hazard)) continue;
      if (onHit?.(hazard)) return true;
    }
    return false;
  }

  beamTargets() {
    return this.items.filter((item) => item.kind === 'beam-switch' && !item.activated);
  }

  tryBeam(beam) {
    if (!beam || beam.w <= 0) return [];
    const activated = [];
    for (const item of this.beamTargets()) {
      if (!beamHitsSigil(beam, item)) continue;
      activateSigil(item, this.manifest);
      this.openLinkedGates(item);
      activated.push(item);
    }
    this.refreshColliders();
    return activated;
  }

  openLinkedGates(sigil) {
    const ids = new Set([...(sigil.gateIds || []), sigil.gateId].filter(Boolean));
    for (const item of this.items) {
      if (item.kind !== 'linked-gate') continue;
      if (!ids.has(item.id) && item.sigilId !== sigil.id) continue;
      beginGateOpen(item, this.manifest);
    }
  }

  lights() {
    const lights = [];
    for (const item of this.items) {
      if (item.kind === 'beam-switch' && item.activated) {
        lights.push({
          x: item.x + item.target.cx,
          y: item.y + item.target.cy,
          radius: 78,
          strength: 0.42,
          glow: 'rgba(255, 210, 110, 0.12)',
          kind: 'ambient',
        });
      }
      if (item.kind === 'periodic-hazard' && item.state === 'warning') {
        lights.push({
          x: item.x,
          y: item.y + item.socketY,
          radius: 54,
          strength: 0.28,
          glow: 'rgba(201, 160, 255, 0.16)',
          kind: 'ambient',
        });
      }
    }
    return lights;
  }
}

export function assetIdOf(def) {
  if (def.assetId) return def.assetId;
  if (def.type === 'fragile_bridge' || def.type === 'fragile-bridge') return 'fragile-bridge';
  if (def.type === 'shadow_spikes' || def.type === 'shadow-spikes') return 'shadow-spikes';
  if (def.type === 'light_sigil' || def.type === 'light-sigil') return 'light-sigil';
  if (def.type === 'root_gate' || def.type === 'root-gate') return 'root-gate';
  return def.type;
}

export function beamHitsSigil(beam, item) {
  const t = item.target;
  return ellipseHitsRect(item.x + t.cx, item.y + t.cy, t.rx, t.ry, beam);
}

function createItem(def, manifest, index, scheme) {
  const assetId = assetIdOf(def);
  const asset = manifest.assets[assetId];
  const scale = def.scale ?? asset.worldScale;
  const kind = asset.behavior.kind;
  const item = {
    id: def.id || `${assetId}-${index}`,
    type: def.type || assetId,
    assetId,
    kind,
    x: def.x,
    y: def.y,
    scale,
    floorY: def.floorY ?? def.y,
    phase: def.phase ?? 0,
    gateId: def.gateId || null,
    gateIds: def.gateIds || (def.gateId ? [def.gateId] : []),
    sigilId: def.sigilId || null,
    damage: def.damage ?? CONFIG.interactives.spikeDamage,
    cycle: {
      ...CONFIG.interactives.spikeCycle,
      ...(def.cycle || {}),
    },
    warningSeconds: def.warningSeconds ?? CONFIG.interactives.bridgeWarning,
    collapseSeconds: def.collapseSeconds ?? CONFIG.interactives.bridgeCollapse,
    state: 'idle',
    animState: 'idle',
    animTime: def.phase ?? 0,
    elapsed: 0,
    activated: false,
    opened: false,
    triggered: false,
    support: null,
    block: null,
    hazards: [],
    target: null,
    socketY: 0,
    justCollapsed: false,
    justActivated: false,
    justOpened: false,
    collapseBurst: false,
  };

  if (kind === 'one-way-platform') {
    item.state = 'intact';
    item.animState = 'intact';
    item.animTime = def.phase ?? 0;
  } else if (kind === 'periodic-hazard') {
    item.socketY = (asset.behavior.spikeSocketY || -114) * scale;
    applySpikePhase(item, item.phase);
  } else if (kind === 'beam-switch') {
    const src = asset.behavior.target;
    item.target = {
      cx: src.cx * scale,
      cy: src.cy * scale,
      rx: src.rx * scale,
      ry: src.ry * scale,
    };
    item.state = 'inactive';
    item.animState = 'inactive';
  } else if (kind === 'linked-gate') {
    item.state = 'closed';
    item.animState = 'closed';
    item.floorY = def.floorY ?? schemeFloorY(scheme, def.y);
  }

  syncColliders(item, manifest);
  return item;
}

function resetItem(item, manifest, full) {
  item.elapsed = 0;
  item.animTime = item.phase || 0;
  item.justCollapsed = false;
  item.justActivated = false;
  item.justOpened = false;
  item.collapseBurst = false;
  if (item.kind === 'one-way-platform') {
    item.triggered = false;
    item.state = 'intact';
    item.animState = 'intact';
  } else if (item.kind === 'periodic-hazard') {
    applySpikePhase(item, item.phase);
  } else if (full && item.kind === 'beam-switch') {
    item.activated = false;
    item.state = 'inactive';
    item.animState = 'inactive';
    item.animTime = 0;
  } else if (full && item.kind === 'linked-gate') {
    item.opened = false;
    item.state = 'closed';
    item.animState = 'closed';
    item.animTime = 0;
  }
  syncColliders(item, manifest);
}

function updateBridge(item, dt, ember, manifest, ctx) {
  const asset = manifest.assets[item.assetId];
  item.justCollapsed = false;
  if (item.state === 'intact') {
    item.animTime += dt;
    if (emberStandingOn(ember, item.support)) {
      item.triggered = true;
      item.state = 'warning';
      item.animState = 'warning';
      item.animTime = 0;
      item.elapsed = 0;
    }
    return;
  }

  item.elapsed += dt;
  item.animTime += dt;

  if (item.state === 'warning') {
    if (item.elapsed >= item.warningSeconds) {
      item.state = 'collapse';
      item.animState = 'collapse';
      item.animTime = 0;
      item.elapsed = 0;
      item.collapseBurst = true;
      emitCollapseParticles(item, ctx);
    }
    return;
  }

    if (item.state === 'collapse') {
    emitCollapseParticles(item, ctx);
    const sampled = sample(asset, 'collapse', item.animTime);
    if (sampled.index >= asset.behavior.disableCenterOnFrame && item.support?.active) {
      item.support.active = false;
      item.justCollapsed = true;
    }
    if (sampled.done) {
      item.state = 'broken';
      item.animState = 'broken';
      item.animTime = 0;
      if (item.support) item.support.active = false;
    }
  }
}

function updateSpikes(item, dt, manifest) {
  const asset = manifest.assets[item.assetId];
  item.elapsed += dt;
  item.animTime += dt;
  const duration = spikeStateDuration(item, asset);
  if (item.elapsed >= duration) {
    item.elapsed -= duration;
    item.state = nextSpikeState(item.state);
    item.animState = item.state;
    item.animTime = item.elapsed;
  }
}

function updateSigil(item, dt, manifest, ctx) {
  item.animTime += dt;
  if (item.state === 'activate') {
    const sampled = sample(manifest.assets[item.assetId], 'activate', item.animTime);
    if (sampled.done) {
      item.state = 'active';
      item.animState = 'active';
      item.animTime = 0;
    }
  }
  if (item.state === 'active' && ctx?.particles && Math.random() < 0.12) {
    ctx.particles.spawn({
      x: item.x + item.target.cx + (Math.random() - 0.5) * 10,
      y: item.y + item.target.cy + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 10,
      vy: -12 - Math.random() * 12,
      life: 0.4,
      size: 1.6,
      color: '#FFD76B',
      gravity: -8,
    });
  }
}

function updateGate(item, dt, manifest, items, ctx) {
  if (item.state === 'closed') {
    const linked = items.find((other) => other.kind === 'beam-switch' && (other.gateIds.includes(item.id) || other.gateId === item.id || item.sigilId === other.id));
    if (linked?.activated) beginGateOpen(item, manifest);
    item.animTime += dt;
    return;
  }
  item.animTime += dt;
  if (item.state === 'opening') {
    const asset = manifest.assets[item.assetId];
    const sampled = sample(asset, 'opening', item.animTime);
    if (sampled.index >= asset.behavior.unlockOnFrame && item.block?.active) {
      item.block.active = false;
      item.opened = true;
      item.justOpened = true;
      emitGateParticles(item, ctx);
    }
    if (sampled.done) {
      item.state = 'open';
      item.animState = 'open';
      item.animTime = 0;
      item.opened = true;
      if (item.block) item.block.active = false;
    }
  }
}

function activateSigil(item, manifest) {
  if (item.activated) return;
  item.activated = true;
  item.state = 'activate';
  item.animState = 'activate';
  item.animTime = 0;
  item.justActivated = true;
}

function beginGateOpen(item, manifest) {
  if (item.state !== 'closed') return;
  item.state = 'opening';
  item.animState = 'opening';
  item.animTime = 0;
}

function syncColliders(item, manifest) {
  const asset = manifest.assets[item.assetId];
  const behavior = asset.behavior;
  const s = item.scale;

  if (item.kind === 'one-way-platform') {
    const src = behavior.centralSupport;
    const sampled = sample(asset, item.animState, item.animTime);
    const solid = item.state === 'intact' || item.state === 'warning'
      || (item.state === 'collapse' && sampled.index < behavior.disableCenterOnFrame);
    item.support = {
      id: `${item.id}-support`,
      x: item.x + src.x * s,
      y: item.y + src.y * s,
      w: src.w * s,
      h: Math.max(14, src.h * s),
      type: 'float',
      oneWay: true,
      blocksBeam: false,
      interactiveId: item.id,
      active: solid,
    };
    return;
  }

  if (item.kind === 'periodic-hazard') {
    const sampled = sample(asset, item.animState, item.animTime);
    const damaging = item.state === 'emerge' || item.state === 'extended' || item.state === 'retract';
    const heightSrc = behavior.visibleHeightByFrame[sampled.index] || 0;
    const height = Math.max(0, heightSrc - (behavior.tipInset || 0)) * s;
    item.hazards = (behavior.spikeCentersX || []).map((cx, index) => ({
      id: `${item.id}-spike-${index}`,
      x: item.x + (cx - behavior.spikeWidth / 2) * s,
      y: item.y + behavior.spikeSocketY * s - heightSrc * s + (behavior.tipInset || 0) * s,
      w: behavior.spikeWidth * s,
      h: height,
      damage: item.damage,
      interactiveId: item.id,
      active: damaging && height > 2,
    }));
    return;
  }

  if (item.kind === 'linked-gate') {
    const src = behavior.closedBlock;
    const sampled = sample(asset, item.animState, item.animTime);
    const blocked = item.state === 'closed' || (item.state === 'opening' && sampled.index < behavior.unlockOnFrame);
    const top = item.y + src.y * s;
    const floor = item.floorY;
    item.block = {
      id: `${item.id}-block`,
      x: item.x + src.x * s,
      y: top,
      w: src.w * s,
      h: Math.max(src.h * s, floor - top),
      type: 'solid',
      oneWay: false,
      blocksBeam: true,
      interactiveId: item.id,
      active: blocked,
    };
  }
}

function emberStandingOn(ember, support) {
  if (!ember?.grounded || !support?.active) return false;
  const feet = ember.y + ember.h;
  const onTop = Math.abs(feet - support.y) <= 6;
  const overlap = ember.x + ember.w > support.x + 2 && ember.x < support.x + support.w - 2;
  return onTop && overlap;
}

function applySpikePhase(item, phase) {
  const cycle = item.cycle;
  const total = SPIKE_CYCLE.reduce((sum, state) => sum + cycle[state], 0);
  let t = ((phase % total) + total) % total;
  for (const state of SPIKE_CYCLE) {
    if (t < cycle[state]) {
      item.state = state;
      item.animState = state;
      item.elapsed = t;
      item.animTime = t;
      return;
    }
    t -= cycle[state];
  }
  item.state = 'retracted';
  item.animState = 'retracted';
  item.elapsed = 0;
  item.animTime = 0;
}

function spikeStateDuration(item, asset) {
  if (item.cycle?.[item.state] != null) return item.cycle[item.state];
  return asset.animations[item.state]?.duration || 0.4;
}

function nextSpikeState(state) {
  const index = SPIKE_CYCLE.indexOf(state);
  return SPIKE_CYCLE[(index + 1) % SPIKE_CYCLE.length];
}

function emitCollapseParticles(item, ctx) {
  if (!ctx?.particles) return;
  const n = item.collapseBurst ? 16 : 3;
  item.collapseBurst = false;
  ctx.particles.burst(item.x, item.y + 6, n, {
    color: '#C9A0FF',
    speed: 70,
    gravity: 80,
    life: 0.5,
  });
  ctx.particles.burst(item.x, item.y + 4, Math.ceil(n * 0.6), {
    color: '#8A6A4A',
    speed: 54,
    gravity: 120,
    life: 0.55,
  });
}

function emitGateParticles(item, ctx) {
  if (!ctx?.particles) return;
  ctx.particles.burst(item.x, item.floorY - 36, 14, {
    color: '#FFD76B',
    speed: 62,
    gravity: -10,
    life: 0.48,
  });
}

function schemeFloorY(scheme, fallback) {
  const ground = (scheme?.platforms || []).find((platform) => platform.type === 'ground');
  return ground?.y ?? fallback;
}

export function sinkToFloor(floorY, sourceOffset, scale) {
  return floorY + sourceOffset * scale;
}
