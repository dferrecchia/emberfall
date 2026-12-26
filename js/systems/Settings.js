import { CONFIG, clamp } from '../config.js';

const STORAGE_KEY = 'emberfall.settings';

function canUseStorage() {
  try {
    return typeof localStorage !== 'undefined' && localStorage != null;
  } catch {
    return false;
  }
}

/** Preferenze di sessione, persistite se lo storage del browser è disponibile. */
export function createDefaultSettings() {
  const reduced = typeof matchMedia === 'function'
    && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    music: CONFIG.audio.music,
    effects: CONFIG.audio.sfx,
    reducedMotion: Boolean(reduced),
    introSeen: false,
  };
}

export function normalizeSettings(input = {}, fallback = createDefaultSettings()) {
  return {
    music: clamp(input.music ?? fallback.music, 0, 1),
    effects: clamp(input.effects ?? fallback.effects, 0, 1),
    reducedMotion: Boolean(input.reducedMotion ?? fallback.reducedMotion),
    introSeen: Boolean(input.introSeen ?? fallback.introSeen),
  };
}

export function loadSettings() {
  const defaults = createDefaultSettings();
  if (!canUseStorage()) return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    return normalizeSettings(JSON.parse(raw), defaults);
  } catch {
    return defaults;
  }
}

export function saveSettings(settings) {
  if (!canUseStorage()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeSettings(settings)));
  } catch {
    /* storage pieno o bloccato: il gioco resta usabile */
  }
}
