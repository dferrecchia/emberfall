import { CONFIG, clamp } from '../config.js';

const WAVE_KEYS = CONFIG.wave.keys;

export function lightLevelOf(energy) {
  const e = clamp(energy, 0, CONFIG.energy.max);
  if (e >= CONFIG.energy.max) return 4;
  return Math.min(4, Math.floor(e / CONFIG.energy.perLevel) + 1);
}

export function barProgress(energy) {
  const e = clamp(energy, 0, CONFIG.energy.max);
  if (e >= CONFIG.energy.max) return 100;
  const level = lightLevelOf(e);
  return e - (level - 1) * CONFIG.energy.perLevel;
}

export function interpolateWave(chargeTime) {
  const t = clamp(chargeTime, 0, CONFIG.wave.maxChargeTime);
  let i = 0;
  while (i < WAVE_KEYS.length - 2 && t > WAVE_KEYS[i + 1].t) i += 1;
  const a = WAVE_KEYS[i];
  const b = WAVE_KEYS[i + 1];
  const span = b.t - a.t || 1;
  const u = clamp((t - a.t) / span, 0, 1);
  const cost = Math.round(a.cost + (b.cost - a.cost) * u);
  const radius = a.radius + (b.radius - a.radius) * u;
  const charge = t / CONFIG.wave.maxChargeTime;
  const mega = t >= CONFIG.wave.maxChargeTime - 1e-6;
  return { t, charge, cost, radius, mega };
}

export function maxChargeTimeForEnergy(energy) {
  if (energy < CONFIG.energy.minAttack) return 0;
  if (interpolateWave(CONFIG.wave.maxChargeTime).cost <= energy) {
    return CONFIG.wave.maxChargeTime;
  }
  let lo = 0;
  let hi = CONFIG.wave.maxChargeTime;
  for (let i = 0; i < 18; i += 1) {
    const mid = (lo + hi) / 2;
    if (interpolateWave(mid).cost <= energy) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function applyEnergyDelta(state, delta, cause) {
  const previousEnergy = state.energy;
  const previousLightLevel = lightLevelOf(previousEnergy);
  state.energy = clamp(previousEnergy + delta, 0, CONFIG.energy.max);
  const newLightLevel = lightLevelOf(state.energy);

  const result = {
    previousEnergy,
    energy: state.energy,
    previousLightLevel,
    lightLevel: newLightLevel,
    leveledUp: newLightLevel > previousLightLevel,
    downgraded: newLightLevel < previousLightLevel,
    emitDowngradeWave: false,
    cause,
  };

  if (result.downgraded && previousLightLevel > 1) {
    result.emitDowngradeWave = true;
  }

  state.lightLevel = newLightLevel;
  state.attacksEnabled = state.energy >= CONFIG.energy.minAttack;
  return result;
}

export function createEnergyState(start = CONFIG.energy.start) {
  const energy = clamp(start, 0, CONFIG.energy.max);
  return {
    energy,
    lightLevel: lightLevelOf(energy),
    attacksEnabled: energy >= CONFIG.energy.minAttack,
  };
}
