import { SHARED_ASSETS } from '../core/AssetPaths.js?v=map2';
import '../../assets/shared/menu/menu.js?v=map1';
import '../../assets/shared/menu/menu-scene.js?v=menu1';

const MENU_BASE = `${SHARED_ASSETS.menu}/`;
const EMBER_BASE = `${SHARED_ASSETS.ember}/`;

function EmberMenu() {
  return globalThis.EmberMenu;
}

function EmberMenuScene() {
  return globalThis.EmberMenuScene;
}

export class MenuOverlay {
  constructor() {
    this.api = null;
    this.el = null;
    this.game = null;
    this._onKey = (event) => this._handleKey(event);
    this._onFocusIn = (event) => this._onUiFocus(event);
    this._onPointerOver = (event) => this._onUiHover(event);
    this._onClick = (event) => this._onUiClick(event);
    this._lastUiTarget = null;
  }

  async mount(el, game, options = {}) {
    const skin = EmberMenu();
    const sceneApi = EmberMenuScene();
    if (!el || !skin?.mount) return false;
    this.el = el;
    this.game = game;
    this.api = skin.mount(el, {
      base: MENU_BASE,
      levels: options.levels || [],
      settings: options.settings,
      autoFocus: true,
      onPlay: options.onPlay,
      onResume: options.onResume,
      onRestart: options.onRestart,
      onCheckpoint: options.onCheckpoint,
      onMain: options.onMain,
      onSettingsChange: options.onSettingsChange,
      onReplayIntro: options.onReplayIntro,
      onReplayMemory: options.onReplayMemory,
      onOpenMap: options.onOpenMap,
      onResetCampaign: options.onResetCampaign,
      onScreenChange: () => this._markSelected(),
    });
    if (sceneApi?.create && this.api.sceneHost) {
      const scene = sceneApi.create(this.api.sceneHost, {
        backgroundSrc: `${MENU_BASE}menu-forest.png`,
        heroSrc: `${EMBER_BASE}ember-scintilla.png`,
        heroManifest: game?.assets?.manifest || null,
        heroForm: 1,
        reducedMotion: Boolean(options.settings?.reducedMotion),
        anchor: skin.manifest?.backdrop?.heroAnchor,
      });
      this.api.attachScene(scene);
    }
    this.setReducedMotion(Boolean(options.settings?.reducedMotion));
    this.el.addEventListener('focusin', this._onFocusIn);
    this.el.addEventListener('pointerover', this._onPointerOver);
    this.el.addEventListener('click', this._onClick);
    this._markSelected();
    window.addEventListener('keydown', this._onKey);
    return true;
  }

  getScreen() {
    return this.api?.getScreen?.() || null;
  }

  isVisible() {
    return Boolean(this.el && !this.el.hidden);
  }

  show(screen, data) {
    this.api?.show?.(screen, data);
    this._markSelected();
  }

  hide() {
    this.api?.hide?.();
  }

  setLevels(levels) {
    this.api?.setLevels?.(levels);
  }

  setSettings(settings) {
    this.api?.setSettings?.(settings);
    this._syncReducedClass(Boolean(settings?.reducedMotion ?? this.api?.getSettings?.()?.reducedMotion));
  }

  setReducedMotion(value) {
    const current = this.api?.getSettings?.() || {};
    this.api?.setSettings?.({ ...current, reducedMotion: Boolean(value) });
    this._syncReducedClass(Boolean(value));
  }

  _syncReducedClass(value) {
    this.el?.classList.toggle('em-reduced-motion', Boolean(value));
  }

  _focusables() {
    if (!this.el) return [];
    return [...this.el.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
  }

  _handleKey(event) {
    if (!this.isVisible() || !this.api) return;
    if (event.code !== 'ArrowDown' && event.code !== 'ArrowUp') return;
    const active = document.activeElement;
    if (active && (active.tagName === 'INPUT')) return;
    const items = this._focusables().filter((node) => node.tagName === 'BUTTON');
    if (!items.length) return;
    event.preventDefault();
    const index = Math.max(0, items.indexOf(active));
    const next = event.code === 'ArrowDown'
      ? items[(index + 1) % items.length]
      : items[(index - 1 + items.length) % items.length];
    next.focus({ preventScroll: true });
    this._markSelected();
  }

  _markSelected() {
    if (!this.el) return;
    for (const node of this.el.querySelectorAll('.em-selected')) node.classList.remove('em-selected');
    const active = this.el.contains(document.activeElement)
      ? document.activeElement
      : this.el.querySelector('button:not(:disabled)');
    if (active?.matches?.('button:not(:disabled)')) active.classList.add('em-selected');
  }

  _uiButton(node) {
    return node?.closest?.('button:not(:disabled)') || null;
  }

  _unlockAudio() {
    this.game?.audio?.unlock?.().catch(() => {});
  }

  _playHover(button) {
    if (!button || button === this._lastUiTarget) return;
    this._lastUiTarget = button;
    this.game?.audio?.uiHover?.();
  }

  _onUiFocus(event) {
    this._markSelected();
    this._playHover(this._uiButton(event.target));
  }

  _onUiHover(event) {
    this._playHover(this._uiButton(event.target));
  }

  _onUiClick(event) {
    const button = this._uiButton(event.target);
    if (!button) return;
    this._unlockAudio();
    const label = (button.textContent || '').trim();
    if (label === 'Indietro' || label === 'Menu principale') this.game?.audio?.uiCancel?.();
    else this.game?.audio?.uiConfirm?.();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKey);
    this.el?.removeEventListener('focusin', this._onFocusIn);
    this.el?.removeEventListener('pointerover', this._onPointerOver);
    this.el?.removeEventListener('click', this._onClick);
    this.api?.destroy?.();
    this.api = null;
  }
}
