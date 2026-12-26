import { CONFIG } from '../config.js';
import { SHARED_ASSETS } from '../core/AssetPaths.js';
import { barProgress, interpolateWave, lightLevelOf, maxChargeTimeForEnergy } from '../systems/LightEnergy.js';
import '../../assets/shared/ui/hud.js';

const HUD_BASE = 'assets/shared/ui/';
const EMBER_BASE = `${SHARED_ASSETS.ember}/`;

function EmberHUD() {
  return globalThis.EmberHUD;
}

export function beamHudLabel(game) {
  if (!game?.ember || !game.energy) return 'Raggio non disponibile';
  if (game.state === 'paused') return 'In pausa';
  if (game.ember.charging) return 'Carica attiva';
  if (game.energy.energy < CONFIG.beam.cost) return 'Energia insufficiente';
  if (game.ember.beamCooldown > 0) return 'Raggio in ricarica';
  if (game.state !== 'playing') return 'Raggio non disponibile';
  return 'Raggio pronto (C)';
}

export function beamReadyOf(game) {
  return Boolean(
    game?.state === 'playing'
    && game.ember
    && game.energy
    && !game.ember.charging
    && game.ember.beamCooldown <= 0
    && game.energy.energy >= CONFIG.beam.cost,
  );
}

export function hudStateFromGame(game) {
  const energy = game?.energy?.energy ?? 0;
  const level = game?.energy?.lightLevel ?? lightLevelOf(energy);
  const capacity = CONFIG.energy.perLevel;
  const ember = game?.ember;
  const charging = Boolean(ember?.charging) && game?.state === 'playing';
  const stats = interpolateWave(ember?.chargeTime || 0);
  const capTime = maxChargeTimeForEnergy(energy);
  const chargeLimit = CONFIG.wave.maxChargeTime > 0 ? capTime / CONFIG.wave.maxChargeTime : 0;
  const chargeRatio = charging ? (stats.mega ? 1 : stats.charge) : 0;
  const cooldown = CONFIG.beam.cooldown || 1;
  const beamCooldownRatio = game?.ember
    ? Math.max(0, Math.min(1, 1 - (game.ember.beamCooldown || 0) / cooldown))
    : 0;
  const flames = game?.progress?.flames || game?.flames || [];
  const totalFlames = flames.length;
  const litFlames = game?.progress?.litCount ?? flames.filter((f) => f.lit).length;

  return {
    lightLevel: Math.max(1, Math.min(4, level || 1)),
    energyInLevel: barProgress(energy),
    levelCapacity: capacity,
    zeroEnergy: energy <= 0,
    litFlames,
    totalFlames,
    isCharging: charging,
    chargeRatio,
    chargeLimit,
    chargeCost: charging ? stats.cost : 0,
    megaReady: charging && Boolean(stats.mega),
    beamReady: beamReadyOf(game),
    beamCooldownRatio: game?.energy?.energy >= CONFIG.beam.cost ? beamCooldownRatio : 0,
    beamLabel: beamHudLabel(game),
    paused: game?.state === 'paused',
  };
}

export function emberIdleSprite(manifest, lightLevel = 1) {
  const level = Math.max(1, Math.min(4, lightLevel || 1));
  const file = manifest?.lightForms?.[String(level)];
  const sheet = file ? manifest.sheets?.[file] : null;
  const frame = sheet?.frames?.[0];
  if (!file || !sheet || !frame) return null;
  return {
    file,
    sheetW: sheet.width,
    sheetH: sheet.height,
    x: frame.x,
    y: frame.y,
    w: frame.w,
    h: frame.h,
  };
}

export function applyEmberLifeIcon(node, sprite) {
  if (!node || !sprite) return;
  const { file, sheetW, sheetH, x, y, w, h } = sprite;
  node.style.backgroundImage = `url("${EMBER_BASE}${file}")`;
  node.style.backgroundRepeat = 'no-repeat';
  node.style.backgroundSize = `${(sheetW / w) * 100}% ${(sheetH / h) * 100}%`;
  const px = sheetW === w ? 0 : (x / (sheetW - w)) * 100;
  const py = sheetH === h ? 0 : (y / (sheetH - h)) * 100;
  node.style.backgroundPosition = `${px}% ${py}%`;
}

export function emberHudAnchor(game, hudEl) {
  if (!game?.ember || !game.camera || !hudEl) return null;
  const canvas = game.canvas;
  const canvasRect = canvas.getBoundingClientRect();
  const hudRect = hudEl.getBoundingClientRect();
  if (!canvasRect.width || !canvasRect.height || !hudRect.width || !hudRect.height) return null;
  const scaleX = canvasRect.width / CONFIG.canvas.width;
  const scaleY = canvasRect.height / CONFIG.canvas.height;
  const worldX = game.ember.x + game.ember.w / 2;
  const worldY = game.ember.y - 36;
  const cssX = canvasRect.left - hudRect.left + (worldX - game.camera.x) * scaleX;
  const cssY = canvasRect.top - hudRect.top + (worldY - game.camera.y) * scaleY;
  return { x: cssX, y: cssY };
}

export class HudOverlay {
  constructor() {
    this.api = null;
    this.el = null;
    this.visible = false;
    this.reducedMotion = false;
    this.manifest = null;
  }

  async mount(el, { onPause, reducedMotion = false, manifest = null } = {}) {
    const skin = EmberHUD();
    if (!el || !skin?.mount) return false;
    this.el = el;
    this.manifest = manifest;
    this.reducedMotion = Boolean(reducedMotion);
    await skin.preload?.(HUD_BASE);
    this.api = skin.mount(el, {
      base: HUD_BASE,
      manifest,
      reducedMotion: this.reducedMotion,
      lifeIcons: 'ember',
      onPause,
    });
    this.setVisible(false);
    return true;
  }

  setVisible(value) {
    this.visible = Boolean(value);
    if (this.el) this.el.hidden = !this.visible;
  }

  setReducedMotion(value) {
    this.reducedMotion = Boolean(value);
    this.api?.setReducedMotion?.(this.reducedMotion);
  }

  notify(message, opts) {
    if (!this.visible || !message) return;
    this.api?.notify?.(message, opts);
  }

  sync(game) {
    if (!this.api || !game) return;
    const show = Boolean(
      game.ember
      && (game.state === 'playing' || game.state === 'paused' || game.state === 'dying'),
    );
    this.setVisible(show);
    if (!show) return;
    this.api.setState(hudStateFromGame(game));
    this.paintLives(game);
    if (game.ember?.charging && game.state === 'playing') {
      const anchor = emberHudAnchor(game, this.el);
      if (anchor) this.api.setAnchor(anchor.x, anchor.y);
    }
  }

  paintLives(game) {
    const sprite = emberIdleSprite(game?.assets?.manifest, game?.energy?.lightLevel || 1);
    if (!sprite || !this.el) return;
    const lit = game?.progress?.litCount ?? 0;
    const total = game?.progress?.flames?.length ?? 0;
    for (const [index, node] of [...this.el.querySelectorAll('.eh-flame')].entries()) {
      applyEmberLifeIcon(node, sprite);
      node.classList.toggle('eh-lit', index < lit);
      node.classList.toggle('eh-dim', index >= lit);
    }
    const example = this.el.querySelector('.eh-shrine-example');
    if (example && !example.hidden) {
      applyEmberLifeIcon(example, sprite);
      const complete = total > 0 && lit === total;
      example.classList.toggle('eh-lit', complete);
      example.classList.toggle('eh-dim', !complete);
    }
  }

  destroy() {
    this.api?.destroy?.();
    this.api = null;
  }
}
