/** Centralized balance, physics, palette and gameplay defaults. */

export const CONFIG = {
  canvas: {
    width: 960,
    height: 540,
  },

  physics: {
    gravity: 1150,
    moveSpeed: 230,
    jumpImpulse: -460,
    maxFall: 650,
    coyoteTime: 0.1,
    jumpBuffer: 0.12,
    dt: 1 / 60,
    maxFrame: 0.05,
  },

  ember: {
    width: 28,
    height: 36,
    knockbackX: 220,
    knockbackY: -180,
    invulnTime: 0.8,
  },

  energy: {
    max: 400,
    start: 50,
    perLevel: 100,
    pickupSmall: 10,
    pickupNormal: 25,
    pickupLarge: 50,
    magnetRadius: 52,
    magnetAccel: 420,
    magnetMaxSpeed: 160,
    downgradeWaveRadius: 110,
    minAttack: 10,
    names: ['', 'Scintilla', 'Brace', 'Fiamma', 'Nova'],
  },

  wave: {
    maxChargeTime: 2,
    cooldown: 0.25,
    keys: [
      { t: 0, cost: 10, radius: 75 },
      { t: 0.5, cost: 25, radius: 120 },
      { t: 1.0, cost: 45, radius: 185 },
      { t: 1.5, cost: 65, radius: 270 },
      { t: 2.0, cost: 80, radius: 270 },
    ],
  },

  beam: {
    cost: 40,
    length: 720,
    width: 28,
    duration: 0.18,
    cooldown: 0.6,
  },

  lighting: {
    min: 0.25,
    max: 0.85,
    transition: 1,
    emberGlow: [0, 150, 200, 260, 330],
  },

  sanctuary: {
    width: 74,
    worldHeight: 88,
    trailDuration: 0.55,
    waveDuration: 0.88,
    waveRadius: 236,
    dormantLightRadius: 34,
    activeLightRadius: 172,
    dormantLightStrength: 0.2,
    activeLightStrength: 0.9,
  },

  combat: {
    damage: {
      ombretto: 10,
      guscio: 20,
      pipistrello: 12,
      spettro: 15,
    },
    dropChance: 0.28,
    maxDrops: 6,
  },

  interact: {
    flameRadius: 68,
    exitRadius: 46,
  },

  checkpoint: {
    auraScale: 0.4,
    auraAlpha: 0.72,
  },

  portal: {
    fadeDuration: 0.92,
    nearRadius: 128,
  },

  interactives: {
    spikeDamage: 15,
    spikeCycle: {
      retracted: 1.2,
      warning: 0.72,
      emerge: 0.32,
      extended: 1.15,
      retract: 0.4,
    },
    bridgeWarning: 0.72,
    bridgeCollapse: 0.64,
    sigilScale: 0.55,
    gateScale: 0.68,
    spikeScale: 0.48,
    bridgeScale: 0.7,
    sigilDiscOffset: 148,
    gateOpeningLift: 75,
    spikeSocketOffset: 114,
    beamStandOffset: 21,
  },

  vegetation: {
    bounceImpulse: -920,
    brambleDamage: 10,
    leafGrace: 0.55,
    awakenThreshold: 0.34,
    awakenSpeed: 1.55,
    emberAwakenRadius: 176,
    sanctuaryAwakenRadius: 248,
    motionRadius: 168,
    brambleDissolve: 0.72,
  },

  particles: {
    max: 280,
  },

  vfx: {
    maxParticles: 220,
    maxEffects: 40,
  },

  colors: {
    gold: '#FFD76B',
    amber: '#FF9549',
    warmWhite: '#FFF4D2',
    nova: '#75DFFF',
    night: '#171A3D',
    deep: '#10182C',
    umbra: '#7548B6',
    lilac: '#C9A0FF',
    crystal: '#32BDC4',
  },

  audio: {
    master: 0.72,
    music: 0.62,
    sfx: 0.74,
  },
};

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}
