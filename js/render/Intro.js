import { SHARED_ASSETS, worldLevelStoryPath } from '../core/AssetPaths.js?v=memory1';
import '../../assets/shared/story/intro-player.js?v=memory1';

const STORY_BASE = `${SHARED_ASSETS.story}/`;
const EMBER_BASE = `${SHARED_ASSETS.ember}/`;

function EmberIntro() {
  return globalThis.EmberIntro;
}

export class IntroOverlay {
  constructor() {
    this.el = null;
    this.player = null;
    this.story = null;
    this.levelStory = null;
    this.levelStories = {};
    this.assetErrors = new Set();
    this._playToken = 0;
  }

  mount(el) {
    this.el = el || null;
    if (this.el) this.el.hidden = true;
    return Boolean(this.el);
  }

  async loadStories(schemeBindings = [{ worldId: 'forest', schemeId: 'forest-01' }]) {
    this.story = await this._loadJson(`${STORY_BASE}intro.json`);
    this.levelStories = {};
    for (const binding of schemeBindings) {
      if (!binding?.worldId || !binding?.schemeId) continue;
      const data = await this.loadLevelStory(binding.worldId, binding.schemeId);
      if (data) this.levelStories[binding.schemeId] = data;
    }
    this.levelStory = this.levelStories['forest-01'] || null;
    return { intro: this.story, forest01: this.levelStory, levelStories: this.levelStories };
  }

  async loadLevelStory(worldId, schemeId) {
    if (!worldId || !schemeId) return null;
    return this._loadJson(worldLevelStoryPath(worldId, schemeId));
  }

  levelStoryFor(schemeId) {
    return this.levelStories?.[schemeId] || null;
  }

  isActive() {
    return Boolean(this.player && !this.player.getState?.().disposed);
  }

  async play({
    story,
    heroManifest,
    reducedMotion = false,
    onComplete,
    onAssetError,
  } = {}) {
    const activeStory = story || this.story;
    const api = EmberIntro();
    const fallback = {
      reason: 'error',
      introId: activeStory?.id || null,
      storyId: activeStory?.id || null,
      kind: activeStory?.kind || 'intro',
      targetLevel: activeStory?.targetLevel || (activeStory?.kind === 'interlude' ? null : 'forest-01'),
      afterScheme: activeStory?.afterScheme || null,
      plannedNextScheme: activeStory?.plannedNextScheme || null,
    };
    if (!this.el || !api?.create || !activeStory?.scenes?.length) {
      onComplete?.(fallback);
      return false;
    }
    this.hide();
    const token = ++this._playToken;
    this.el.hidden = false;
    this.assetErrors.clear();
    const heroFile = heroManifest?.lightForms?.[String(activeStory.hero?.lightLevel || 1)] || 'ember-scintilla.png';
    try {
      this.player = api.create(this.el, {
        story: activeStory,
        heroManifest,
        heroSrc: `${EMBER_BASE}${heroFile}`,
        reducedMotion: Boolean(reducedMotion),
        resolveAsset: (src) => src,
        onAssetError: (src) => {
          if (this.assetErrors.has(src)) return;
          this.assetErrors.add(src);
          onAssetError?.(src);
        },
        onComplete: (result) => {
          if (token !== this._playToken) return;
          this.player = null;
          if (this.el) {
            this.el.hidden = true;
            this.el.replaceChildren();
          }
          onComplete?.(result);
        },
      });
    } catch {
      this.hide();
      onComplete?.(fallback);
      return false;
    }
    try {
      await this.player.ready;
    } catch {
      /* captions and skip remain available */
    }
    if (token !== this._playToken) return false;
    if (this.player && !this.player.getState().finished) this.player.start();
    return true;
  }

  setReducedMotion(value) {
    this.player?.setReducedMotion?.(Boolean(value));
  }

  hide() {
    this._playToken += 1;
    this.player?.destroy?.();
    this.player = null;
    if (this.el) {
      this.el.hidden = true;
      this.el.replaceChildren();
    }
  }

  async _loadJson(src) {
    try {
      const res = await fetch(src);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }
}
