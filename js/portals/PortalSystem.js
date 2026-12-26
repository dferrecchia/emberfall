import { CONFIG } from '../config.js';
import {
  PORTAL_ENTRY_DEFAULTS,
  portalEntryContact,
  portalEntryGeometry,
} from './PortalEntryMotion.js';

export const PORTAL_LOCKED = 'locked';
export const PORTAL_UNLOCKING = 'unlocking';
export const PORTAL_OPEN = 'open';
export const PORTAL_ENTERING = 'entering';

const FALLBACK_DURATIONS = {
  unlocking: 0.88,
  entering: 0.68,
};

export function portalScale(def, manifest) {
  return def?.scale ?? manifest?.worldScale ?? 0.74;
}

export function portalSpriteRect(portal, manifest) {
  const frame = manifest?.frames?.[0];
  const scale = portal.scale ?? portalScale(portal, manifest);
  if (!frame) {
    return {
      x: portal.x - 86,
      y: portal.y - 176,
      w: 173,
      h: 183,
    };
  }
  return {
    x: portal.x - frame.pivot.x * scale,
    y: portal.y - frame.pivot.y * scale,
    w: frame.rect[2] * scale,
    h: frame.rect[3] * scale,
  };
}

export function portalSupportAt(x, y, platforms) {
  const hits = (platforms || []).filter((platform) => {
    if (!platform || platform.type === 'wall') return false;
    const w = platform.w ?? platform.width ?? 0;
    return x >= platform.x && x <= platform.x + w;
  });
  if (!hits.length) return null;
  hits.sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y));
  return hits[0];
}

export function snapPortalToSupport(portal, platforms) {
  if (!portal) return null;
  const support = portalSupportAt(portal.x, portal.y, platforms);
  if (support) {
    portal.y = support.y;
    portal.supportY = support.y;
  }
  return support;
}

export function portalTriggerRect(portal, manifest) {
  const geometry = portalEntryGeometry(portal, manifest, CONFIG.ember.height);
  if (geometry) return geometry.trigger;
  const groundY = portal?.supportY ?? portal?.y ?? 0;
  const h = Math.max(44, CONFIG.ember.height + 8);
  return { x: (portal?.x ?? 0) - 34, y: groundY - h, w: 68, h };
}

export function emberOverlapsPortal(ember, portal, manifest) {
  return portalEntryContact(ember, portal, manifest);
}

export function portalLogicalEnteringDuration(manifest) {
  const absorb = manifest?.animations?.entering?.duration ?? FALLBACK_DURATIONS.entering;
  return PORTAL_ENTRY_DEFAULTS.approachSeconds + absorb;
}

export function portalEntryCompleted({ portal, motion, pose, ember, progress } = {}) {
  if (!portal?.entered) return false;
  if (!motion || !pose?.arrived || pose.alpha > 0) return false;
  const geometry = motion.geometry;
  if (!geometry || !Number.isFinite(pose.feetX) || !Number.isFinite(pose.feetY)) return false;
  if (Math.abs(pose.feetX - geometry.x) > 1) return false;
  if (ember) {
    const feet = ember.y + ember.h;
    if (Math.abs(ember.x + ember.w / 2 - pose.feetX) > 1) return false;
    if (Math.abs(feet - pose.feetY) > 1) return false;
    if (ember.w !== CONFIG.ember.width || ember.h !== CONFIG.ember.height) return false;
  }
  const lit = progress?.litCount;
  const required = progress?.requiredCount;
  if (Number.isFinite(required) && required > 0 && !(Number(lit) >= required)) return false;
  if (progress && progress.portalOpen === false) return false;
  return true;
}

export class PortalSystem {
  constructor(def, manifest) {
    this.def = def;
    this.manifest = manifest;
    this.x = def.x;
    this.y = def.y;
    this.supportY = def.supportY ?? def.y;
    this.scale = portalScale(def, manifest);
    this.state = PORTAL_LOCKED;
    this.time = 0;
    this.entered = false;
    this.completed = false;
    this.near = false;
    this.justUnlocked = false;
    this.justOpened = false;
    this.justEntered = false;
    this.entryPose = null;
    this.entryOpenTime = 0;
  }

  static fromScheme(scheme, world, manifest) {
    if (!scheme || !world || scheme.worldId !== world.id) return null;
    if (world.portals?.worldId && world.portals.worldId !== world.id) return null;
    const def = scheme.portal || scheme.exit;
    if (!def || !Number.isFinite(def.x) || !Number.isFinite(def.y)) return null;
    return new PortalSystem(
      {
        x: def.x,
        y: def.groundY ?? def.y,
        supportY: def.supportY ?? def.groundY ?? def.y,
        scale: def.scale,
      },
      manifest,
    );
  }

  duration(name) {
    return this.manifest?.animations?.[name]?.duration ?? FALLBACK_DURATIONS[name] ?? 0.6;
  }

  trigger() {
    return portalTriggerRect(this, this.manifest);
  }

  requestUnlock() {
    if (this.state !== PORTAL_LOCKED || this.completed) return false;
    this.state = PORTAL_UNLOCKING;
    this.time = 0;
    this.justUnlocked = true;
    return true;
  }

  restoreUnlocked() {
    if (this.completed || this.entered) return;
    if (this.state === PORTAL_LOCKED || this.state === PORTAL_UNLOCKING) {
      this.state = PORTAL_OPEN;
      this.time = 0;
    }
  }

  tryEnter(overlap) {
    if (!overlap || this.state !== PORTAL_OPEN || this.entered || this.completed) return false;
    this.entered = true;
    this.state = PORTAL_ENTERING;
    this.time = 0;
    this.justEntered = true;
    return true;
  }

  abortEnter() {
    if (this.completed) return false;
    this.entered = false;
    this.justEntered = false;
    this.entryPose = null;
    if (this.state === PORTAL_ENTERING) {
      this.state = PORTAL_OPEN;
      this.time = 0;
    }
    return true;
  }

  update(dt, ctx = {}) {
    this.justUnlocked = false;
    this.justOpened = false;
    this.justEntered = false;
    if (ctx.allLit) this.requestUnlock();

    const overlap = Boolean(ctx.overlap);
    this.near = Boolean(ctx.near);

    if (this.state === PORTAL_UNLOCKING) {
      this.time += dt;
      if (this.time >= this.duration('unlocking')) {
        this.state = PORTAL_OPEN;
        this.time = 0;
        this.justOpened = true;
      }
    } else if (this.state === PORTAL_OPEN || this.state === PORTAL_LOCKED) {
      this.time += dt;
    }

    if (ctx.allLit && this.state === PORTAL_OPEN) this.tryEnter(overlap);

    let finishedEntering = false;
    if (this.state === PORTAL_ENTERING && !ctx.cinematic) {
      this.time += dt;
      if (this.time >= portalLogicalEnteringDuration(this.manifest)) finishedEntering = true;
    }

    return { finishedEntering };
  }

  markCompleted() {
    this.completed = true;
  }

  consume(flag) {
    if (!this[flag]) return false;
    this[flag] = false;
    return true;
  }
}
