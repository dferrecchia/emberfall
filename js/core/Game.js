import { CONFIG, aabbOverlap } from '../config.js?v=bounce2';
import { Input } from './Input.js?v=input2';
import { Camera } from './Camera.js';
import { AssetManager } from './AssetManager.js?v=f291';
import { Ember } from '../entities/Ember.js?v=input2';
import { FlyingEnemy } from '../entities/FlyingEnemy.js';
import { LightPickup, clearPickupFromSolids } from '../entities/LightPickup.js?v=pickup4';
import { Flame } from '../entities/Flame.js?v=glowfix4';
import { VegetationSystem } from '../vegetation/VegetationSystem.js?v=bounce2';
import { InteractiveSystem } from '../interactives/InteractiveSystem.js?v=int1';
import {
  applyEnergyDelta,
  createEnergyState,
  interpolateWave,
  maxChargeTimeForEnergy,
} from '../systems/LightEnergy.js';
import {
  beamRect,
  clipBeamByWalls,
  emberTouchesEnemy,
  enemiesInBeam,
  enemiesInRadius,
  enemiesInViewport,
} from '../systems/Combat.js?v=int1';
import { Lighting } from '../systems/Lighting.js?v=bg1';
import { Particles } from '../systems/Particles.js';
import { createProgression, lightFlame, remainingFlames } from '../systems/Progression.js?v=cp1';
import {
  collectHazardBoxes,
  enemyBoxes,
  findSafeSpawn,
  resolveCheckpointSpawn,
} from '../systems/Checkpoint.js?v=cp1';
import { CheckpointAura } from '../systems/CheckpointAura.js?v=cp1';
import { emberOverlapsPortal, PortalSystem, portalEntryCompleted, snapPortalToSupport } from '../portals/PortalSystem.js?v=f221';
import {
  advancePortalEntryMotion,
  createPortalEntryMotion,
  samplePortalEntryMotion,
} from '../portals/PortalEntryMotion.js?v=f221';
import { drawPortalCoreResidue, drawPortalEntryVeil, portalLight } from '../render/PortalRenderer.js?v=f221b';
import { drawForestPools } from '../render/ForestPoolRenderer.js?v=f23';
import { TEMPLE_ARCH_KEY, drawForestTempleRuins, drawTempleAimMarks } from '../render/ForestTempleRenderer.js?v=f24';
import { CORRUPTION_KEY, drawForestCorruption } from '../render/ForestCorruptionRenderer.js?v=f28';
import {guardianForLevel, updateForestGuardian} from '../bosses/ForestGuardianAnimatedAdapter.js?v=f291';
import {animatedGuardianBoundary as guardianBoundary, GUARDIAN_RIG_BODY, GUARDIAN_RIG_LIMBS} from '../bosses/ForestGuardianMotion.js?v=f291';
import {
  drawAnimatedGuardianBody as drawForestGuardianBody,
  drawAnimatedGuardianHazards as drawForestGuardianHazards,
  drawAnimatedGuardianHud as drawForestGuardianHud,
} from '../render/ForestGuardianRigRenderer.js?v=f291';
import { AudioSystem } from '../systems/Audio.js?v=f22';
import { WorldRenderer } from '../render/WorldRenderer.js?v=f29';
import { MagicVfx, beamVisual, viewportMegaRadius } from '../render/MagicVfx.js?v=vfx1';
import { drawEmber } from '../render/CharacterRenderer.js?v=f221';
import { drawSanctuaryRite, drawSanctuaryWave } from '../render/SanctuaryRenderer.js?v=glowfix4';
import { HudOverlay } from '../render/HUD.js?v=hud4';
import { MenuOverlay } from '../render/Menu.js?v=map1';
import { IntroOverlay } from '../render/Intro.js?v=f22';
import { WorldMapOverlay } from '../render/WorldMap.js?v=maplife1';
import { StoryCaption } from '../render/StoryCaption.js?v=story1';
import { LevelStory } from '../systems/LevelStory.js?v=story1';
import { loadSettings, normalizeSettings, saveSettings } from '../systems/Settings.js?v=story1';
import {
  campaignHasViewedMemory,
  campaignKnowsMemory,
  completeSchemeInCampaign,
  loadCampaign,
  markMemoryViewed,
  resetCampaignData,
  saveCampaign,
  selectSchemeInCampaign,
} from '../systems/Campaign.js?v=map1';
import { buildMapProgress, canLaunchScheme } from '../worlds/WorldMapModel.js?v=map2';
import {
  canTriggerSchemeCompletion,
  createInterludeRegistry,
  shouldAutoplayMemory,
} from '../systems/InterludeRegistry.js?v=f29';
import { carryRider, snapRider } from './Physics.js?v=forest10';
import { createMover, updateMover } from '../world/ForestTileset.js?v=f02';
import { createCatalog, DEFAULT_WORLD_ID } from '../worlds/catalog.js?v=f30';

export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ui = ui;
    this.input = new Input();
    this.camera = new Camera();
    this.assets = new AssetManager();
    this.lighting = new Lighting();
    this.particles = new Particles();
    this.audio = new AudioSystem();
    this.world = new WorldRenderer();
    this.magicVfx = new MagicVfx();
    this.hud = new HudOverlay();
    this.menu = new MenuOverlay();
    this.intro = new IntroOverlay();
    this.worldMap = new WorldMapOverlay();
    this._mapManifest = null;
    this._interludeReturn = 'complete';
    this.storyCaption = new StoryCaption();
    this.levelStory = new LevelStory();
    this.settings = loadSettings();
    this.introMode = null;
    this._introCompleting = false;
    this.interludeMode = null;
    this.interludeId = null;
    this._interludeFinishing = false;
    this._completePayload = null;
    this._memoryFailed = false;
    this._interludeImageFailed = false;
    this._freshLevelEntry = false;
    this.busy = false;
    this.catalog = createCatalog(this.assets);
    this.worlds = this.catalog.worlds;
    this.levels = this.catalog.levels;
    this.interludes = createInterludeRegistry();
    this._campaignKnown = {
      schemeIds: this.levels.list().map((scheme) => scheme.schemeId),
      memoryIds: this.interludes.ids(),
    };
    const loadedCampaign = loadCampaign(this._campaignKnown);
    this.campaign = loadedCampaign.campaign;
    this._campaignWritable = loadedCampaign.writable;
    this.completedSchemes = new Set(this.campaign.completedSchemeIds);
    this.worldDef = this.worlds.get(DEFAULT_WORLD_ID);
    this.level = this.levels.first(DEFAULT_WORLD_ID);
    this.guardian = null;
    this.state = 'menu';
    this.acc = 0;
    this.last = 0;
    this.time = 0;
    this._chargeHoldArmed = true;
    this.reducedFx = this.settings.reducedMotion;
    this.toast = null;
    this.shockwave = null;
    this.lightWaves = [];
    this.activeBeam = null;
    this.pendingBeam = null;
    this.dyingTimer = 0;
    this.dropsSpawned = 0;
    this.fade = 0;
    this.completeOnce = false;
    this.portalHinted = false;
    this._portalOpenDelay = 0;
    this._portalOpenHeard = false;
    this.entryMotion = null;
    this.entryPose = null;
    this._entryCoreLife = 0;
    this._entrySparkAcc = 0;
    this._portalEnterHeard = false;
    this.checkpointAura = new CheckpointAura();
    this._applySettings(this.settings);
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  async init() {
    await this.assets.loadShared();
    await this.audio.loadManifest();
    this.audio.bindUnlock();
    this._onVisibility = () => this.audio.setHidden(document.hidden);
    document.addEventListener('visibilitychange', this._onVisibility);
    await this.magicVfx.bind(this.assets);
    this.intro.mount(this.ui.intro);
    this.worldMap.mount(this.ui.worldMap, this);
    this.storyCaption.mount(this.ui.storyCaption);
    await this.intro.loadStories(this.levels.list().map((scheme) => ({
      worldId: scheme.worldId,
      schemeId: scheme.schemeId,
    })));
    await this.hud.mount(this.ui.hud, {
      onPause: () => this.togglePause(),
      reducedMotion: this.reducedFx,
      manifest: this.assets.hudManifest,
    });
    await this.menu.mount(this.ui.menu, this, {
      levels: this._menuLevels(),
      settings: this.settings,
      onPlay: (id) => this.startScheme(id),
      onResume: () => this.resume(),
      onRestart: (id) => this.startScheme(id || this.level?.schemeId, { skipIntro: true }),
      onCheckpoint: () => this.respawn(false),
      onMain: () => this.showMenu(),
      onSettingsChange: (settings) => this._applySettings(settings),
      onReplayIntro: () => this.replayIntro(),
      onReplayMemory: (memoryId) => this.replayMemory(memoryId),
      onOpenMap: (from) => this.openWorldMap({ from: from || 'menu' }),
      onResetCampaign: () => this.resetCampaignProgress(),
    });
    await this.worlds.load(DEFAULT_WORLD_ID);
    this.worldDef = this.worlds.current;
    this.level = this.levels.first(DEFAULT_WORLD_ID);
    this.world.setWorld(this.worldDef);
    this.lighting.setRules(this.worldDef.lighting);
    this.showMenu();
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  _menuLevels() {
    return this.levels.menuEntries({ completed: this.completedSchemes });
  }

  _applySettings(next, { syncMenu = false } = {}) {
    this.settings = normalizeSettings(next, this.settings);
    this.audio.setMusicVolume(this.settings.music);
    this.audio.setSfxVolume(this.settings.effects);
    saveSettings(this.settings);
    this.reducedFx = this.settings.reducedMotion;
    this.particles.reduced = this.reducedFx;
    this.world.setReducedFx(this.reducedFx);
    this.magicVfx.setReducedMotion(this.reducedFx);
    this.hud.setReducedMotion(this.reducedFx);
    this.intro.setReducedMotion(this.reducedFx);
    this.worldMap.setReducedMotion(this.reducedFx);
    if (syncMenu) this.menu.setSettings(this.settings);
  }

  _syncMenuLevels() {
    this.menu.setLevels(this._menuLevels());
  }

  _checkpointAvailable() {
    return Boolean(this.progress?.checkpointFlameId);
  }

  _nextPlayableScheme() {
    const next = this.levels.next(this.level);
    if (!next) return null;
    if (!this._canLaunchScheme(next)) return null;
    return next;
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const maxW = window.innerWidth;
    const maxH = window.innerHeight;
    const scale = Math.min(maxW / CONFIG.canvas.width, maxH / CONFIG.canvas.height);
    const cssW = Math.floor(CONFIG.canvas.width * scale);
    const cssH = Math.floor(CONFIG.canvas.height * scale);
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    if (this.ui.viewport) {
      this.ui.viewport.style.width = `${cssW}px`;
      this.ui.viewport.style.height = `${cssH}px`;
    }
    this.canvas.width = Math.max(1, Math.floor(cssW * dpr));
    this.canvas.height = Math.max(1, Math.floor(cssH * dpr));
    this.ctx.setTransform(this.canvas.width / CONFIG.canvas.width, 0, 0, this.canvas.height / CONFIG.canvas.height, 0, 0);
    this.lighting.resize(CONFIG.canvas.width, CONFIG.canvas.height);
  }

  _syncFade() {
    if (!this.ui.fade) return;
    this.ui.fade.hidden = this.fade <= 0;
    this.ui.fade.style.opacity = String(this.fade);
  }

  showMenu() {
    this._teardownIntro();
    this._teardownInterlude({ restoreAudio: false });
    this._teardownMap();
    this.levelStory.cancel();
    this.storyCaption.clear();
    this.state = 'menu';
    this.input.enabled = false;
    this.input.clearAll();
    this._clearPortalEntry();
    this.audio.stopCharge();
    this.audio.stopBeam();
    this.audio.enterMenu();
    this.hud.setVisible(false);
    this.fade = 0;
    this._syncFade();
    this._syncMenuLevels();
    this._applySettings(this.settings, { syncMenu: true });
    this.menu.show('main');
  }

  _teardownIntro() {
    this.intro.hide();
    this.introMode = null;
    this._introCompleting = false;
    this.audio.leaveIntro();
  }

  _persistCampaign() {
    saveCampaign(this.campaign, { writable: this._campaignWritable, known: this._campaignKnown });
  }

  _teardownMap() {
    this.worldMap.hide();
  }

  _registeredSchemes() {
    return this.levels.list();
  }

  _mapProgress() {
    if (!this._mapManifest) return null;
    return buildMapProgress(this._mapManifest, {
      registeredSchemes: this._registeredSchemes(),
      completedSchemeIds: this.campaign.completedSchemeIds,
      unlockedMemoryIds: this.campaign.unlockedMemoryIds,
      viewedMemoryIds: this.campaign.viewedMemoryIds,
      registeredMemoryIds: this.interludes.ids(),
      selectedSchemeId: this.campaign.selectedSchemeId,
    });
  }

  _canLaunchScheme(scheme) {
    if (!scheme?.schemeId || !scheme.worldId) return false;
    if (!this.worlds.has(scheme.worldId)) return false;
    if (!this.levels.canStart(scheme.worldId, scheme.schemeId, { completed: this.completedSchemes })) {
      return false;
    }
    if (this._mapManifest?.nodes) {
      return canLaunchScheme(scheme.schemeId, {
        plannedNodes: this._mapManifest.nodes,
        registeredSchemes: this._registeredSchemes(),
        completedSchemeIds: this.campaign.completedSchemeIds,
      });
    }
    return true;
  }

  async openWorldMap({ from = 'menu' } = {}) {
    if (this.busy || this.state === 'intro') return false;
    if (this.state === 'interlude' && from !== 'map') return false;
    this.busy = true;
    try {
      const worldId = this.worldDef?.id || DEFAULT_WORLD_ID;
      const world = this.worlds.has(worldId) ? this.worlds.get(worldId) : this.worldDef;
      const loaded = await this.worldMap.prepare(worldId, world);
      if (!loaded?.ok) {
        this._mapManifest = null;
        if (from === 'complete' || from === 'map') return false;
        if (from === 'select') {
          this.menu.show('levels');
          return false;
        }
        const fallback = this.levels.menuEntries({ completed: this.completedSchemes }).find((entry) => entry.available && entry.unlocked);
        if (fallback) {
          this.busy = false;
          await this.startScheme(fallback.id);
          return false;
        }
        this.showMenu();
        return false;
      }
      this._mapManifest = loaded.manifest;
      this._teardownIntro();
      this._teardownInterlude({ restoreAudio: false });
      this.levelStory.cancel();
      this.storyCaption.clear();
      this.state = 'map';
      this.input.enabled = false;
      this.input.clearAll();
      this.audio.stopCharge();
      this.audio.stopBeam();
      this.audio.enterMenu();
      this.hud.setVisible(false);
      this.fade = 0;
      this._syncFade();
      this.menu.hide();
      const progress = this._mapProgress();
      this.worldMap.show({
        progress,
        selectedId: progress?.playableId || progress?.reachableId,
        reducedMotion: this.reducedFx,
        handlers: {
          onBack: () => this.showMenu(),
          onPlay: (id) => this.startScheme(id),
          onReplayMemory: (memoryId) => this.replayMemory(memoryId, { from: 'map' }),
        },
      });
      return true;
    } finally {
      this.busy = false;
    }
  }

  resetCampaignProgress() {
    this.campaign = resetCampaignData({ selectedSchemeId: this.levels.first(DEFAULT_WORLD_ID)?.schemeId || 'forest-01' });
    this.completedSchemes = new Set();
    this._persistCampaign();
    this._syncMenuLevels();
    if (this.state === 'map') this.openWorldMap({ from: 'menu' });
  }

  _teardownInterlude({ restoreAudio = true } = {}) {
    if (this.state === 'interlude' || this.intro.isActive() && this.interludeMode) {
      this.intro.hide();
    } else if (this.interludeMode) {
      this.intro.hide();
    }
    const wasInterlude = Boolean(this.interludeMode) || this.state === 'interlude';
    this.interludeMode = null;
    this._interludeFinishing = false;
    if (wasInterlude && restoreAudio) this.audio.leaveInterlude(this.progress?.litCount || 0);
  }

  _markIntroSeen() {
    if (this.settings.introSeen) return;
    this.settings = normalizeSettings({ ...this.settings, introSeen: true }, this.settings);
    saveSettings(this.settings);
  }

  _shouldPlayIntro(scheme, { skipIntro = false } = {}) {
    if (skipIntro || this.settings.introSeen) return false;
    const target = this.intro.story?.targetLevel || 'forest-01';
    return Boolean(scheme && (scheme.schemeId === target || scheme.id === target));
  }

  async replayIntro() {
    if (this.busy || this.state === 'intro' || this.state === 'interlude') return;
    if (!this.intro.story?.scenes?.length) return;
    this.busy = true;
    try {
      this.menu.hide();
      await this._playIntro('replay');
    } finally {
      this.busy = false;
    }
  }

  async _playIntro(mode) {
    this.introMode = mode;
    this._introCompleting = false;
    this.state = 'intro';
    this.input.enabled = false;
    this.input.clearAll();
    this.hud.setVisible(false);
    this.storyCaption.clear();
    this.menu.hide();
    this.audio.enterIntro();
    const started = await this.intro.play({
      heroManifest: this.assets.manifest,
      reducedMotion: this.reducedFx,
      onAssetError: (src) => console.warn(`Prologo: asset non disponibile (${src})`),
      onComplete: (result) => {
        this._finishIntro(result);
      },
    });
    if (!started) {
      await this._finishIntro({
        reason: 'error',
        introId: this.intro.story?.id || null,
        targetLevel: this.intro.story?.targetLevel || 'forest-01',
      });
    }
  }

  async _finishIntro(result = {}) {
    if (this._introCompleting) return;
    this._introCompleting = true;
    const mode = this.introMode;
    const failed = result.reason === 'error';
    this.intro.hide();
    this.introMode = null;
    this.audio.leaveIntro();
    if (mode === 'replay') {
      this.showMenu();
      this._introCompleting = false;
      return;
    }
    if (!failed) this._markIntroSeen();
    const targetId = result.targetLevel || this.intro.story?.targetLevel || 'forest-01';
    const scheme = this.levels.findById(targetId);
    if (!scheme || !this.worlds.has(scheme.worldId)) {
      this.showMenu();
      this._introCompleting = false;
      return;
    }
    this._introCompleting = false;
    await this.startScheme(scheme.schemeId, { skipIntro: true });
  }

  async startGame() {
    await this.startScheme(this.level?.schemeId);
  }

  async startScheme(id, options = {}) {
    if (this.busy || this.state === 'interlude') return;
    const scheme = id ? this.levels.findById(id) : this.level;
    if (!scheme || !this._canLaunchScheme(scheme)) return;
    this.busy = true;
    try {
      this._teardownMap();
      this._teardownInterlude({ restoreAudio: false });
      if (scheme.worldId !== this.worldDef?.id) {
        await this.worlds.load(scheme.worldId);
        this.worldDef = this.worlds.current;
      }
      this.level = scheme;
      this.campaign = selectSchemeInCampaign(this.campaign, scheme.schemeId, this._campaignKnown);
      this._persistCampaign();
      if (this._shouldPlayIntro(scheme, options)) {
        try {
          await this.audio.unlock();
        } catch {
          /* audio resta opzionale se il browser blocca il contesto */
        }
        await this._playIntro('play');
        return;
      }
      this.state = 'playing';
      this.hud.setVisible(true);
      this.loadLevel();
      this.input.enabled = true;
      this.input.clearAll();
      this.menu.hide();
      this._syncFade();
      try {
        await this.audio.unlock();
      } catch {
        /* audio resta opzionale se il browser blocca il contesto */
      }
      this.audio.setLitTotal(this.flames?.length || 0);
      this.audio.enterForest(this.progress?.litCount || 0);
      this.canvas?.focus?.();
    } finally {
      this.busy = false;
    }
  }

  loadLevel() {
    const level = this.level;
    this.tiles = level.tiles || [];
    this.groundFills = level.groundFills || [];
    this.pitFills = level.pitFills || [];
    this.movers = (level.movers || []).map((mover) => createMover(mover));
    this.basePlatforms = level.platforms.map((p) => ({
      ...p,
      w: p.w,
      h: p.h,
      oneWay: Boolean(p.oneWay),
      blocksBeam: Boolean(p.blocksBeam),
    }));
    this.vegetation = VegetationSystem.fromScheme(level, this.worldDef, this.assets.vegetationManifest);
    this.interactives = InteractiveSystem.fromScheme(level, this.worldDef, this.assets.interactivesManifest);
    this.portal = PortalSystem.fromScheme(level, this.worldDef, this.assets.portalManifest);
    snapPortalToSupport(this.portal, this.basePlatforms);
    this.guardian = guardianForLevel(level);
    this._syncPlatforms();
    this.ember = new Ember(level.spawn.x, level.spawn.y);
    this.energy = createEnergyState(this.levels.startingEnergy(level));
    this.progress = createProgression(level);
    this.flames = level.flames.map((f) => new Flame(f));
    this.audio.setLitTotal(this.flames.length);
    this.pickups = level.pickups.map((p) => clearPickupFromSolids(new LightPickup(p), this.platforms, level.world));
    this.enemies = this.levels.createEnemies(level, this.worldDef);
    this.exit = this.portal ? this.portal.trigger() : { ...level.exit };
    this.checkpointAura.reset();
    this.fade = 0;
    this.completeOnce = false;
    this.portalHinted = false;
    this._portalOpenDelay = 0;
    this._portalOpenHeard = false;
    this._clearPortalEntry();
    this.world.setWorld(this.worldDef);
    this.world.bakeStaticWorld(this.assets, this.tiles, this.groundFills, level.world, this.pitFills);
    this.lighting.setRules(this.worldDef.lighting);
    this.lighting.setFlameProgress(0, this.flames.length);
    this.world.resetAtmosphere();
    this.world.setFlameProgress(0, this.flames.length);
    this.particles.clear();
    this.magicVfx.reset();
    this.dropsSpawned = 0;
    this.shockwave = null;
    this.lightWaves = [];
    this.activeBeam = null;
    this.pendingBeam = null;
    this.dyingTimer = 0;
    this.toast = null;
    this.camera.reset(this.ember.x, this.ember.y, level.world);
    this._resetInteractiveAudio();
    this._freshLevelEntry = true;
    this._bindLevelStory();
    this.showToast(this.worldDef?.name || level.name);
  }

  _bindLevelStory() {
    this.levelStory.cancel();
    this.storyCaption.clear();
    const schemeId = this.level?.schemeId || this.level?.id;
    const data = this.intro.levelStoryFor(schemeId);
    if (data?.levelId === schemeId) {
      this.levelStory.load(data);
      this.levelStory.emit('levelEnter', { freshEntry: true, litCount: 0 });
    } else {
      this.levelStory.load(null);
    }
    this._freshLevelEntry = false;
  }

  togglePause() {
    if (this.state === 'playing') this.pause();
    else if (this.state === 'paused') this.resume();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.enabled = false;
    this.ember.charging = false;
    this.ember.chargeTime = 0;
    this.ember.beamTimer = 0;
    this.pendingBeam = null;
    this.magicVfx.setCharge(null);
    this.audio.stopCharge();
    this.audio.stopBeam();
    this.audio.setPaused(true);
    this.input.clearAll();
    this.acc = 0;
    this.menu.show('pause', { levelId: this.level?.schemeId });
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.input.enabled = true;
    this.input.clearAll();
    this.acc = 0;
    this.audio.setPaused(false);
    this.menu.hide();
  }

  respawn(fullReset) {
    if (fullReset) {
      this.startScheme(this.level?.schemeId, { skipIntro: true });
      return;
    }
    if (this.guardian && !this.guardian.freed) {
      this.startScheme(this.level?.schemeId, { skipIntro: true });
      return;
    }
    this.vegetation?.resetTransient();
    this.interactives?.resetTransient();
    this._syncPlatforms();
    const spawn = resolveCheckpointSpawn(
      this.progress.checkpoint,
      this.progress.checkpoint,
      this.level.spawn,
      this._spawnContext(),
    ) || this.level.spawn;
    this.progress.checkpoint = { x: spawn.x, y: spawn.y };
    this.ember.reset(spawn.x, spawn.y);
    this._clearPortalEntry();
    this.energy = createEnergyState(this.levels.startingEnergy(this.level));
    for (const flame of this.flames) flame.settleIfLit();
    this.lightWaves = [];
    this.shockwave = null;
    this.activeBeam = null;
    this.pendingBeam = null;
    this.ember.charging = false;
    this.magicVfx.reset();
    this.particles.clear();
    if (this.progress.portalOpen) this.portal?.restoreUnlocked();
    this.checkpointAura.playRespawn(spawn.x + this.ember.w / 2, spawn.y);
    this._emitRespawnFx(spawn.x + this.ember.w / 2, spawn.y + this.ember.h);
    this._resetInteractiveAudio();
    this.audio.setLitTotal(this.flames?.length || 0);
    this.audio.restoreForest(this.progress?.litCount || 0);
    this.state = 'playing';
    this.hud.setVisible(true);
    this.input.enabled = true;
    this.input.clearAll();
    this.fade = 0;
    this.menu.hide();
    this._syncFade();
    this.levelStory.cancel();
    this.storyCaption.clear();
    this.showToast('La scintilla si riaccende');
  }

  showToast(text) {
    this.toast = { text, life: 2.2 };
    this.hud.notify(text);
  }

  _handleMenuKeys() {
    if (this.state === 'intro' || this.state === 'interlude') return;
    if (!this.input.pausePressed()) return;
    const screen = this.menu.getScreen();
    if (this.state === 'paused') {
      if (screen === 'pause') this.resume();
      else if (screen === 'controls' || screen === 'options') {
        this.menu.show('pause', { levelId: this.level?.schemeId });
      }
      return;
    }
    if (this.state === 'menu' && this.menu.isVisible()) {
      if (screen === 'levels') this.menu.show('main');
      else if (screen === 'controls' || screen === 'options') this.menu.show('main');
    }
    if (this.state === 'map' && this.worldMap.isVisible()) this.showMenu();
  }

  frame(now) {
    const raw = Math.min(CONFIG.physics.maxFrame, (now - this.last) / 1000);
    this.last = now;
    this.acc += raw;

    if (this.input.consumeBlur() && this.state === 'playing') this.pause();
    this._handleMenuKeys();

    if (this.state === 'intro' || this.state === 'interlude' || this.state === 'map') {
      this.acc = 0;
      this.input.endFrame();
      requestAnimationFrame((t) => this.frame(t));
      return;
    }

    if (this.state === 'paused') {
      this.acc = 0;
      this.render();
      this.input.endFrame();
      requestAnimationFrame((t) => this.frame(t));
      return;
    }

    let stepped = false;
    while (this.acc >= CONFIG.physics.dt) {
      this.update(CONFIG.physics.dt);
      this.acc -= CONFIG.physics.dt;
      this.input.endFrame();
      stepped = true;
    }
    if (this.state === 'playing' || this.state === 'dying' || this.state === 'entering' || this.state === 'fading') {
      this.world.updateAtmosphere(raw);
    }
    this.render();
    if (!stepped && this.state !== 'playing') this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  update(dt) {
    this.time += dt;
    if (this.toast) {
      this.toast.life -= dt;
      if (this.toast.life <= 0) this.toast = null;
    }

    if (this.state === 'dying') {
      this.dyingTimer -= dt;
      this.particles.update(dt);
      this.magicVfx.update(dt);
      this._updateVegetation(dt);
      this._updateInteractives(dt);
      this.ember.updateAnimation(dt, this.energy.energy, this.assets.manifest);
      if (this.dyingTimer <= 0) {
        this.state = 'dead';
        this.audio.defeat();
        this.menu.show('defeat', {
          levelId: this.level?.schemeId,
          checkpointAvailable: this._checkpointAvailable(),
        });
      }
      return;
    }

    if (this.state === 'entering' || this.state === 'fading') {
      this._updateCinematic(dt);
      return;
    }

    if (this.state === 'intro' || this.state === 'interlude') return;

    if (this.state === 'menu' || this.state === 'map' || this.state === 'paused' || this.state === 'dead' || this.state === 'levelComplete') {
      this.particles.update(dt);
      if (this.state !== 'paused') this.magicVfx.update(dt);
      if (this.ember) this.ember.updateAnimation(dt, this.energy?.energy ?? 50, this.assets.manifest);
      if (this.flames && (this.state === 'dead' || this.state === 'levelComplete')) {
        for (const flame of this.flames) flame.update(dt, this.assets.sanctuaryManifest);
      }
      this.checkpointAura?.update(dt, this.assets.checkpointManifest);
      this.portal?.update(dt, { allLit: false, overlap: false });
      if (this.vegetation && (this.state === 'dead' || this.state === 'levelComplete')) {
        this._updateVegetation(dt);
      }
      if (this.interactives && (this.state === 'dead' || this.state === 'levelComplete')) {
        this._updateInteractives(dt);
      }
      return;
    }

    if (this.input.pausePressed()) {
      this.pause();
      return;
    }

    this.world.time += dt;
    this.lighting.update(dt);
    this.particles.update(dt);
    this.magicVfx.update(dt);

    for (const mover of this.movers || []) updateMover(mover, this.time);
    this._syncPlatforms();

    const ember = this.ember;
    carryRider(ember, this.movers, this.platforms);
    const motion = ember.update(dt, this.input, this.platforms, this.level.world);
    if (ember.jumped) this.audio.jump();
    if (motion?.landed) {
      this.audio.land();
      this.magicVfx.emit('land', {
        x: ember.x + ember.w / 2,
        y: ember.y + ember.h,
        level: this.energy.lightLevel,
      });
    }
    this.audio.step(ember.grounded && ember.state === 'run' && Math.abs(ember.vx) > 8, dt);
    snapRider(ember, this.movers, this.platforms);
    this._updateVegetation(dt);
    this._updateInteractives(dt);
    this._syncPlatforms();

    if (ember.y > this.level.world.height + 40) {
      this._extinguish();
      return;
    }

    this._updateCharge(dt);
    this._tryBeam();
    this.ember.updateAnimation(dt, this.energy.energy, this.assets.manifest);
    this._resolvePendingBeam();
    this._updatePickups(dt);
    this._updateEnemies(dt);
    this._updateVegetationHazards();
    this._updateInteractiveHazards();
    if (this.guardian) {
      const wasFreed = this.guardian.freed;
      updateForestGuardian(this, dt);
      if (this.state !== 'playing') return;
      if (!wasFreed && this.guardian.freed) this._syncPlatforms();
    }
    this._updateFlames(dt);
    this._updateCombatTimers(dt);
    this._updatePortal(dt);
    this.checkpointAura.update(dt, this.assets.checkpointManifest);
    this._updateLevelStory(dt);

    const c = ember.center();
    this.camera.follow(c.x, c.y, ember.facing, this.level.world, dt);

    const spark = this.energy.lightLevel === 4 ? '#75DFFF' : this.energy.lightLevel >= 3 ? '#FFF4D2' : '#FFD76B';
    if (ember.state === 'run' && ember.grounded && Math.random() < 0.45) {
      this.particles.spawn({
        x: c.x - ember.facing * 10,
        y: ember.y + ember.h - 4,
        vx: -ember.facing * 30,
        vy: -20,
        life: 0.28,
        size: 2,
        color: spark,
      });
    }
  }

  _updateCharge(dt) {
    const ember = this.ember;
    const energy = this.energy.energy;

    const chargeDown = this.input.isDown('KeyX');
    if (!chargeDown) this._chargeHoldArmed = true;
    const chargePressed = this.input.wasPressed('KeyX')
      || (this._chargeHoldArmed && chargeDown && !ember.charging);
    if (chargePressed) {
      this._chargeHoldArmed = false;
      if (energy < CONFIG.energy.minAttack || ember.waveCooldown > 0) {
        this.audio.insufficient();
        this.showToast('Luce insufficiente');
        const c = ember.center();
        this.magicVfx.emit('denied', { x: c.x, y: c.y, level: Math.max(1, this.energy.lightLevel) });
      } else {
        ember.charging = true;
        ember.chargeTime = 0;
        ember.chargeCap = maxChargeTimeForEnergy(energy);
        this.audio.startCharge();
      }
    }

    if (ember.charging) {
      ember.chargeCap = maxChargeTimeForEnergy(this.energy.energy);
      if (ember.chargeCap <= 0) {
        ember.charging = false;
        ember.chargeTime = 0;
        this.magicVfx.setCharge(null);
        this.audio.stopCharge();
        const c = ember.center();
        this.magicVfx.emit('denied', { x: c.x, y: c.y, level: Math.max(1, this.energy.lightLevel) });
      } else {
        ember.chargeTime = Math.min(ember.chargeTime + dt, ember.chargeCap);
        this.audio.updateCharge(ember.chargeTime / CONFIG.wave.maxChargeTime);
        const c = ember.center();
        const stats = interpolateWave(ember.chargeTime);
        this.magicVfx.setCharge({
          x: c.x,
          y: c.y,
          ratio: stats.charge,
          level: this.energy.lightLevel,
        });
      }
    } else {
      this.magicVfx.setCharge(null);
    }

    if (ember.charging && (this.input.wasReleased('KeyX') || !chargeDown)) {
      this._releaseWave();
    }
  }

  _releaseWave() {
    const ember = this.ember;
    const stats = interpolateWave(ember.chargeTime);
    ember.charging = false;
    this.audio.stopCharge();
    this.magicVfx.setCharge(null);
    if (stats.cost > this.energy.energy || this.energy.energy < CONFIG.energy.minAttack) {
      ember.chargeTime = 0;
      this.audio.insufficient();
      const denied = ember.center();
      this.magicVfx.emit('denied', { x: denied.x, y: denied.y, level: Math.max(1, this.energy.lightLevel) });
      return;
    }

    const hit = new Set();
    const c = ember.center();
    const waveLevel = this.energy.lightLevel;
    const view = this.camera.worldRect();
    const targets = stats.mega
      ? enemiesInViewport(this.enemies, view, hit)
      : enemiesInRadius(this.enemies, c.x, c.y, stats.radius, hit);
    const plantTargets = stats.mega
      ? enemiesInViewport(this.vegetation?.combatTargets() || [], view, hit)
      : enemiesInRadius(this.vegetation?.combatTargets() || [], c.x, c.y, stats.radius, hit);

    this._applyEnergy(-stats.cost, 'wave', hit);
    this.guardian?.hitWave({
      x: c.x,
      y: c.y,
      radius: stats.radius,
      mega: stats.mega,
      view,
      cost: stats.cost,
    });
    this._killEnemies(targets, hit);
    this._killBadPlants(plantTargets, hit);
    ember.waveFlash = 0.2;
    ember.waveCooldown = CONFIG.wave.cooldown;
    ember.chargeTime = 0;
    const visualRadius = stats.mega ? viewportMegaRadius(c.x, c.y, view) : stats.radius;
    this.shockwave = {
      x: c.x,
      y: c.y,
      radius: visualRadius,
      life: stats.mega ? 0.4 : 0.32,
      maxLife: stats.mega ? 0.4 : 0.32,
      mega: stats.mega,
    };
    this.magicVfx.emit(stats.mega ? 'mega' : 'pulse', {
      x: c.x,
      y: c.y,
      radius: visualRadius,
      level: waveLevel,
      duration: stats.mega ? 0.72 : 0.52,
    });
    if (!this.magicVfx.ready) {
      this.particles.burst(c.x, c.y, stats.mega ? 28 : 16, {
        color: stats.mega ? '#FFF4D2' : '#FFD76B',
        speed: stats.mega ? 180 : 120,
      });
    }
    this.audio.playWave(stats);
  }

  _tryBeam() {
    if (!this.input.wasPressed('KeyC')) return;
    const ember = this.ember;
    if (ember.charging) return;
    if (ember.beamCooldown > 0) return;
    if (this.energy.energy < CONFIG.beam.cost) {
      this.audio.insufficient();
      this.showToast('Luce insufficiente');
      const c = ember.center();
      this.magicVfx.emit('denied', { x: c.x, y: c.y, level: Math.max(1, this.energy.lightLevel) });
      return;
    }
    this._applyEnergy(-CONFIG.beam.cost, 'beam', new Set());
    ember.beamTimer = 0.32;
    ember.beamCooldown = CONFIG.beam.cooldown;
    ember.beamFired = false;
    this.pendingBeam = { facing: ember.facing };
    this.audio.beam();
  }

  _resolvePendingBeam() {
    if (!this.pendingBeam || this.ember.beamFired) return;
    if (!this.ember.animator.isBeamEmitting() && this.ember.beamTimer > 0.08) return;
    const ember = this.ember;
    const raw = beamRect(ember, this.pendingBeam.facing);
    const walls = this.platforms.filter((p) => p.blocksBeam);
    const beam = clipBeamByWalls(raw, walls, this.pendingBeam.facing);
    this.guardian?.hitBeam(beam);
    const hit = new Set();
    const targets = enemiesInBeam(this.enemies, beam, hit);
    const plantTargets = enemiesInBeam(this.vegetation?.combatTargets() || [], beam, hit);
    this._killEnemies(targets, hit);
    this._killBadPlants(plantTargets, hit);
    this._activateSigils(beam);
    this.activeBeam = { ...beam, life: CONFIG.beam.duration, facing: this.pendingBeam.facing };
    const visual = beamVisual(beam, this.pendingBeam.facing);
    if (visual) {
      this.magicVfx.emit('beam', {
        ...visual,
        level: this.energy.lightLevel,
        duration: 0.32,
      });
    }
    if (!this.magicVfx.ready) {
      this.particles.burst(ember.x + (ember.facing > 0 ? ember.w : 0), ember.y + ember.h * 0.42, 8, {
        color: '#FFF4D2',
        speed: 60,
        vx: ember.facing * 80,
      });
    }
    ember.beamFired = true;
    this.pendingBeam = null;
  }

  _applyEnergy(delta, cause, alreadyHit) {
    const result = applyEnergyDelta(this.energy, delta, cause);
    if (result.leveledUp) {
      this.ember.evolveTimer = 0.45;
      this.audio.levelUp();
      this.showToast(`Evoluzione: ${CONFIG.energy.names[result.lightLevel]}`);
      const c = this.ember.center();
      this.magicVfx.emit('levelUp', { x: c.x, y: c.y, level: result.lightLevel });
      if (!this.magicVfx.ready) {
        this.particles.burst(c.x, c.y, 22, { color: '#FFF4D2', speed: 140 });
      }
    }
    if (result.downgraded) {
      const c = this.ember.center();
      this.magicVfx.emit('levelDown', {
        x: c.x,
        y: c.y,
        level: Math.max(1, result.lightLevel),
      });
    }
    if (result.emitDowngradeWave) {
      this.ember.downgradeTimer = 0.35;
      this.audio.downgrade();
      this.showToast('Retrocessione');
      const c = this.ember.center();
      const extra = enemiesInRadius(this.enemies, c.x, c.y, CONFIG.energy.downgradeWaveRadius, alreadyHit);
      const extraPlants = enemiesInRadius(
        this.vegetation?.combatTargets() || [],
        c.x,
        c.y,
        CONFIG.energy.downgradeWaveRadius,
        alreadyHit,
      );
      this._killEnemies(extra, alreadyHit);
      this._killBadPlants(extraPlants, alreadyHit);
      this.shockwave = {
        x: c.x,
        y: c.y,
        radius: CONFIG.energy.downgradeWaveRadius,
        life: 0.24,
        maxLife: 0.24,
        mega: false,
      };
      this.magicVfx.emit('pulse', {
        x: c.x,
        y: c.y,
        radius: CONFIG.energy.downgradeWaveRadius,
        level: Math.max(1, result.lightLevel),
        duration: 0.4,
      });
    }
    return result;
  }

  _killBadPlants(list, alreadyHit) {
    if (!this.vegetation || !list?.length) return;
    const killed = this.vegetation.killPlants(list);
    for (const plant of killed) {
      alreadyHit.add(plant.id);
      this.particles.burst(plant.x, plant.y - 24, 14, { color: '#C9A0FF', speed: 86, gravity: -12 });
      this.particles.burst(plant.x, plant.y - 24, 8, { color: '#FFD76B', speed: 70, gravity: -8 });
    }
  }

  _killEnemies(list, alreadyHit) {
    for (const enemy of list) {
      if (!enemy.kill()) continue;
      alreadyHit.add(enemy.id);
      const c = enemy.center();
      if (this.camera.containsPoint(c.x, c.y, 24)) this.audio.enemyDissolve();
      this.magicVfx.emit('enemyDissolve', {
        x: c.x,
        y: c.y,
        level: this.energy.lightLevel,
        duration: 0.78,
      });
      if (!this.magicVfx.ready) {
        this.particles.burst(c.x, c.y, 12, { color: '#C9A0FF', speed: 90, gravity: -10 });
      }
      if (!enemy.dropped && this.dropsSpawned < CONFIG.combat.maxDrops && Math.random() < CONFIG.combat.dropChance) {
        enemy.dropped = true;
        this.dropsSpawned += 1;
        this.pickups.push(
          clearPickupFromSolids(
            new LightPickup({
              id: `drop-${enemy.id}`,
              x: c.x - 5,
              y: c.y - 5,
              value: CONFIG.energy.pickupSmall,
            }),
            this.platforms,
            this.level.world,
          ),
        );
      }
    }
  }

  _drawCollectingPickups(ctx, camera) {
    if (!this.pickups) return;
    for (const p of this.pickups) {
      if (!p.alive) this.world.drawPickup(ctx, p, camera, this.assets);
    }
  }

  _updatePickups(dt) {
    const sheetOf = (pickup) => this.assets.pickupManifest?.pickups?.[pickup.type];
    for (const p of this.pickups) {
      p.update(dt, this.ember, this.platforms, sheetOf(p));
      if (p.alive && p.consumeSparkle?.()) {
        const c = p.center();
        this.particles.spawn({
          x: c.x + (Math.random() - 0.5) * 10,
          y: c.y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 12,
          vy: -10 - Math.random() * 16,
          life: 0.35,
          size: 1.6,
          color: p.value >= 50 ? '#FFF4D2' : '#FFD76B',
          gravity: -8,
        });
      }
      if (p.alive && aabbOverlap(this.ember.hitbox(), p.hitbox()) && p.beginCollect(sheetOf(p))) {
        this._applyEnergy(p.value, 'pickup', new Set());
        this.audio.pickup();
        this.ember.collectPulse = 0.28;
        const c = p.center();
        this.magicVfx.emit('pickup', { x: c.x, y: c.y, level: this.energy.lightLevel });
        if (!this.magicVfx.ready) {
          this.particles.burst(c.x, c.y, 12, { color: '#FFF4D2', speed: 90, gravity: -20 });
        }
      }
      if (!p.alive && p.animator.state === 'absorb' && Math.random() < 0.45) {
        const c = p.center();
        const e = this.ember.center();
        this.particles.attract(c.x, c.y, e.x, e.y);
      }
    }
    this.pickups = this.pickups.filter((p) => !p.visualDone);
  }

  _updateEnemies(dt) {
    for (const enemy of this.enemies) {
      if (enemy instanceof FlyingEnemy) enemy.update(dt);
      else enemy.update(dt, this.platforms);
      enemy.updateAnimation(dt, this.assets.enemyManifest, this.ember);
      if (!enemy.alive) continue;
      if (emberTouchesEnemy(this.ember, enemy)) {
        if (this.ember.applyHurt(enemy.center().x)) {
          this.audio.hurt();
          const result = this._applyEnergy(-enemy.damage, 'hurt', new Set());
          const hurtAt = this.ember.center();
          this.magicVfx.emit('hurt', { x: hurtAt.x, y: hurtAt.y, level: Math.max(1, this.energy.lightLevel) });
          if (!this.magicVfx.ready) {
            this.particles.burst(hurtAt.x, hurtAt.y, 10, {
              color: '#FF9549',
              speed: 80,
            });
          }
          if (result.previousEnergy <= 0 || (result.energy <= 0 && result.previousEnergy > 0 && enemy.damage > 0 && result.previousEnergy - enemy.damage < 0)) {
            /* energy already clamped */
          }
          if (result.previousEnergy <= 0) {
            this._extinguish();
            return;
          }
        }
      }
    }
  }

  _updateFlames(dt) {
    const c = this.ember.center();
    const manifest = this.assets.sanctuaryManifest;
    const emberBox = this.ember.hitbox();
    for (const flame of this.flames) {
      flame.update(dt, manifest);
      flame.near = false;
      this._emitSanctuaryFx(flame);
      if (flame.canActivate() && aabbOverlap(emberBox, flame.hitbox())
        && (!this.level?.boss?.required || this.guardian?.freed)) {
        const safe = this._safeCheckpoint(flame);
        const portalWasOpen = this.progress.portalOpen;
        if (lightFlame(this.progress, flame.id, safe) && flame.beginIgnition(c.x, c.y, manifest)) {
          this.lighting.setFlameProgress(this.progress.litCount, this.flames.length);
          this.world.setFlameProgress(this.progress.litCount, this.flames.length);
          if (safe) {
            this.checkpointAura.register(flame.id, this.assets.checkpointManifest);
            this._emitCheckpointFx(flame);
          }
          this.audio.sanctuaryIgnite();
          this.audio.setWorldLit(this.progress.litCount, { total: this.flames.length });
          this._portalOpenDelay = this.progress.portalOpen && !portalWasOpen ? 0.38 : 0;
          if (this.progress.portalOpen && !portalWasOpen) this.showToast('Portale in risveglio');
          else if (safe) this.showToast('Santuario risvegliato · Checkpoint');
          else this.showToast('Santuario risvegliato');
          this.levelStory.emit('sanctuaryLit', {
            newlyLit: true,
            litCount: this.progress.litCount,
          });
          const light = flame.lightPoint(this.assets.sanctuaryManifest);
          this.magicVfx.emit('sanctuary', {
            x: light.x,
            y: light.y,
            level: this.energy.lightLevel,
          });
        }
      }
    }
  }

  _emitSanctuaryFx(flame) {
    const manifest = this.assets.sanctuaryManifest;
    const light = flame.lightPoint(manifest);
    if (flame.rite?.phase === 'trail') {
      const head = flame.trailHead();
      if (head && Math.random() < 0.85) {
        this.particles.spawn({
          x: head.x + (Math.random() - 0.5) * 6,
          y: head.y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 18,
          vy: -12 - Math.random() * 18,
          life: 0.32,
          size: 2.1,
          color: '#FFE7A0',
          gravity: -6,
        });
      }
    }
    if (flame.consumeEvent('spark')) {
      this.particles.burst(light.x, light.y, 10, { color: '#FFF4D2', speed: 46, gravity: -18, life: 0.4 });
    }
    if (flame.consumeEvent('wave')) {
      this.lightWaves.push({
        x: light.x,
        y: light.y,
        radius: CONFIG.sanctuary.waveRadius,
        life: CONFIG.sanctuary.waveDuration,
        maxLife: CONFIG.sanctuary.waveDuration,
      });
      this.particles.burst(light.x, light.y, 18, { color: '#FFD76B', speed: 78, gravity: -12, life: 0.55 });
    }
    if (flame.animator.state === 'active' && Math.random() < 0.18) {
      this.particles.spawn({
        x: light.x + (Math.random() - 0.5) * 10,
        y: light.y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 10,
        vy: -16 - Math.random() * 14,
        life: 0.5,
        size: 1.7,
        color: '#FFD76B',
        gravity: -10,
      });
    }
  }

  _spawnContext() {
    return {
      w: this.ember?.w ?? CONFIG.ember.width,
      h: this.ember?.h ?? CONFIG.ember.height,
      platforms: this.platforms,
      world: this.level.world,
      hazards: collectHazardBoxes(this.vegetation, this.interactives),
      enemies: enemyBoxes(this.enemies),
    };
  }

  _safeCheckpoint(flame) {
    return findSafeSpawn(flame.checkpoint, this._spawnContext());
  }

  _emitCheckpointFx(flame) {
    if (this.reducedFx) return;
    this.particles.burst(flame.x, flame.y - 8, 12, {
      color: '#FFE7A0',
      speed: 42,
      gravity: -14,
      life: 0.5,
    });
  }

  _emitRespawnFx(x, y) {
    this.magicVfx.emit('sanctuary', {
      x,
      y: y - 18,
      level: 1,
    });
    if (this.reducedFx) return;
    this.particles.burst(x, y - 10, 16, {
      color: '#FFF4D2',
      speed: 70,
      gravity: -16,
      life: 0.48,
    });
  }

  _emitPortalFx(kind) {
    if (!this.portal) return;
    const x = this.portal.x;
    const y = this.portal.y - 72;
    this.magicVfx.emit('sanctuary', {
      x,
      y,
      level: this.energy?.lightLevel || 1,
    });
    if (this.reducedFx) return;
    this.particles.burst(x, y, kind === 'unlock' ? 18 : 12, {
      color: kind === 'enter' ? '#75DFFF' : '#FFE7A0',
      speed: 64,
      gravity: -12,
      life: 0.55,
    });
  }

  _clearPortalEntry() {
    this.entryMotion = null;
    this.entryPose = null;
    this._entryCoreLife = 0;
    this._entrySparkAcc = 0;
    this._portalEnterHeard = false;
    if (this.portal) {
      this.portal.entryPose = null;
      this.portal.entryOpenTime = 0;
    }
  }

  _abortPortalEnter() {
    this.portal?.abortEnter?.();
    this._clearPortalEntry();
    if (this.state === 'entering' || this.state === 'fading') this.state = 'playing';
    this.input.enabled = this.state === 'playing';
    this.fade = 0;
    this._syncFade();
  }

  _applyEntryPose(pose, dt) {
    if (!pose || !this.ember) return;
    const ember = this.ember;
    const prevX = ember.x;
    ember.x = pose.feetX - ember.w / 2;
    ember.y = pose.feetY - ember.h;
    ember.facing = pose.facing;
    ember.grounded = true;
    ember.vy = 0;
    if (pose.phase === 'approach') {
      ember.vx = dt > 0 ? (ember.x - prevX) / dt : 0;
      ember.state = Math.abs(ember.vx) > 8 ? 'run' : 'idle';
      this.audio.step(ember.state === 'run', dt);
    } else {
      ember.vx = 0;
      ember.state = 'idle';
    }
    if (this.portal) {
      this.portal.entryPose = pose;
      this.portal.time = pose.elapsed;
    }
    this.entryPose = pose;
  }

  _emitEntrySparks(pose, dt) {
    if (this.reducedFx || !pose || !this.entryMotion) return;
    if (pose.phase !== 'absorb' && !(this._entryCoreLife > 0)) return;
    this._entrySparkAcc += dt;
    if (this._entrySparkAcc < 0.07) return;
    this._entrySparkAcc = 0;
    const geometry = this.entryMotion.geometry;
    const ember = this.ember;
    const sx = ember.x + ember.w / 2 + (pose.facing || 1) * -6;
    const sy = ember.y + ember.h * 0.42;
    const tx = geometry.aperture.x;
    const ty = geometry.aperture.y;
    this.particles.spawn({
      x: sx,
      y: sy,
      vx: (tx - sx) * 3.4,
      vy: (ty - sy) * 3.4,
      life: 0.26,
      size: 1.5,
      color: pose.absorbProgress > 0.5 ? '#75DFFF' : '#FFE7A0',
      gravity: 0,
      drag: 0.9,
    });
  }

  _updateCombatTimers(dt) {
    if (this.shockwave) {
      this.shockwave.life -= dt;
      if (this.shockwave.life <= 0) this.shockwave = null;
    }
    for (let i = this.lightWaves.length - 1; i >= 0; i -= 1) {
      this.lightWaves[i].life -= dt;
      if (this.lightWaves[i].life <= 0) this.lightWaves.splice(i, 1);
    }
    if (this.activeBeam) {
      this.activeBeam.life -= dt;
      if (this.activeBeam.life <= 0) this.activeBeam = null;
    }
  }

  _updatePortal(dt) {
    if (!this.portal) return;
    const overlap = emberOverlapsPortal(this.ember, this.portal, this.assets.portalManifest);
    const near = Math.abs(this.ember.center().x - this.portal.x) <= CONFIG.portal.nearRadius
      && Math.abs((this.ember.y + this.ember.h) - this.portal.y) <= 80;
    this.portal.near = near;
    this.exit = this.portal.trigger();

    const portalWasLocked = this.portal.state === 'locked';
    const openClipTime = this.portal.state === 'open' ? this.portal.time : this.portal.entryOpenTime;
    const portalAllowed = this.progress.portalOpen && (!this.level?.boss?.required || this.guardian?.freed);
    if (portalAllowed) this.portal.requestUnlock();

    this.portal.update(dt, {
      allLit: portalAllowed,
      overlap: overlap && portalAllowed,
      near,
    });

    const unlockedNow = this.portal.consume('justUnlocked')
      || (portalWasLocked && this.portal.state !== 'locked');
    if (unlockedNow && !this._portalOpenHeard) {
      this._portalOpenHeard = true;
      const delay = this._portalOpenDelay || 0;
      this._portalOpenDelay = 0;
      this.audio.playDelayed('portal_open', delay, { sameLimit: 1 });
      this.showToast('Il portale si sta aprendo');
      this._emitPortalFx('unlock');
    }
    if (this.portal.consume('justOpened')) {
      this.showToast('Portale aperto');
      this._emitPortalFx('open');
    }
    if (this.portal.state === 'unlocking' || this.portal.state === 'open') {
      this._emitPortalAmbient();
    }

    if (near && this.portal.state === 'locked') {
      if (!this.portalHinted) {
        if (this.level?.boss?.required && !this.guardian?.freed) {
          this.showToast('Libera il Guardiano');
        } else {
          const missing = remainingFlames(this.progress);
          this.showToast(missing === 1 ? 'Manca 1 fiammella' : `Mancano ${missing} fiammelle`);
        }
        this.portalHinted = true;
      }
    } else if (!near) {
      this.portalHinted = false;
    }

    if (this.portal.consume('justEntered') || (this.portal.state === 'entering' && this.state === 'playing')) {
      this._beginEntering(openClipTime);
    }
  }

  _emitPortalAmbient() {
    if (this.reducedFx || !this.portal) return;
    if (Math.random() > 0.35) return;
    this.particles.spawn({
      x: this.portal.x + (Math.random() - 0.5) * 36,
      y: this.portal.y - 40 - Math.random() * 70,
      vx: (Math.random() - 0.5) * 12,
      vy: -18 - Math.random() * 16,
      life: 0.55,
      size: 1.8,
      color: this.portal.state === 'open' ? '#9BE7FF' : '#FFE7A0',
      gravity: -8,
    });
  }

  _beginEntering(openClipTime = 0) {
    if (this.state !== 'playing' || this.completeOnce) {
      if (this.portal?.entered && this.state === 'playing') this._abortPortalEnter();
      return;
    }
    if (!this.progress?.portalOpen) {
      this._abortPortalEnter();
      return;
    }
    if (this.level?.boss?.required && !this.guardian?.freed) {
      this._abortPortalEnter();
      return;
    }
    const motion = createPortalEntryMotion(this.ember, this.portal, this.assets.portalManifest);
    if (!motion) {
      this._abortPortalEnter();
      return;
    }
    this.entryMotion = motion;
    this.entryPose = samplePortalEntryMotion(motion);
    this._entryCoreLife = 0;
    this._entrySparkAcc = 0;
    this._portalEnterHeard = false;
    this.portal.entryOpenTime = openClipTime || 0;
    this.portal.entryPose = this.entryPose;
    this.portal.time = 0;
    this.state = 'entering';
    this.input.enabled = false;
    this.input.clearAll();
    this.ember.charging = false;
    this.ember.chargeTime = 0;
    this.ember.hurtTimer = 0;
    this.ember.invuln = 0;
    this.ember.beamTimer = 0;
    this.ember.waveFlash = 0;
    this.ember.downgradeTimer = 0;
    this.ember.collectPulse = 0;
    this.ember.coyote = 0;
    this.ember.jumpBuf = 0;
    this.ember.evolveTimer = 0;
    this.pendingBeam = null;
    this.activeBeam = null;
    this.lightWaves = [];
    this.shockwave = null;
    this.magicVfx.setCharge(null);
    this.audio.stopCharge();
    this.audio.stopBeam();
    this._applyEntryPose(this.entryPose, 0);
    this.camera.follow(this.ember.center().x, this.ember.center().y, this.ember.facing, this.level.world, 1);
  }

  _updateCinematic(dt) {
    this.particles.update(dt);
    this.magicVfx.update(dt);
    this.checkpointAura?.update(dt, this.assets.checkpointManifest);
    this._updateVegetation(dt);
    this._updateInteractives(dt);
    if (this.flames) {
      for (const flame of this.flames) flame.update(dt, this.assets.sanctuaryManifest);
    }
    if (this._entryCoreLife > 0) this._entryCoreLife = Math.max(0, this._entryCoreLife - dt);

    if (this.state === 'entering' && this.entryMotion) {
      const pose = advancePortalEntryMotion(this.entryMotion, dt);
      this._applyEntryPose(pose, dt);
      this.ember?.updateAnimation(dt, this.energy?.energy ?? 50, this.assets.manifest);
      if (pose.justAbsorbed && !this._portalEnterHeard) {
        this._portalEnterHeard = true;
        this.audio.play('portal_enter', { sameLimit: 1 });
        this._emitPortalFx('enter');
      }
      this._emitEntrySparks(pose, dt);
      if (pose.justArrived) this._entryCoreLife = 0.15;
      if (this.portal) this._emitPortalAmbient();
      const c = this.ember.center();
      this.camera.follow(c.x, c.y, this.ember.facing, this.level.world, dt);
      if (pose.justArrived && pose.arrived && pose.alpha === 0) this.state = 'fading';
    } else if (this.state === 'entering') {
      this._abortPortalEnter();
      return;
    } else if (this.entryPose) {
      this._applyEntryPose(this.entryPose, dt);
      this.ember?.updateAnimation(dt, this.energy?.energy ?? 50, this.assets.manifest);
    }

    if (this.state === 'fading') {
      this.fade = Math.min(1, this.fade + dt / CONFIG.portal.fadeDuration);
      if (this.ui.fade) {
        this.ui.fade.hidden = true;
        this.ui.fade.style.opacity = '0';
      }
      if (this.fade >= 1) this._completeScheme();
    }
  }

  _completeScheme() {
    if (this.completeOnce) return;
    const total = this.progress?.requiredCount || this.flames?.length || 0;
    const crossed = portalEntryCompleted({
      portal: this.portal,
      motion: this.entryMotion,
      pose: this.entryPose,
      ember: this.ember,
      progress: this.progress,
    });
    if (!canTriggerSchemeCompletion({
      portalCrossed: crossed,
      litCount: this.progress?.litCount,
      requiredCount: total,
    })) return;
    if (this.level?.boss?.required && !this.guardian?.freed) return;
    this.completeOnce = true;
    this.portal?.markCompleted();
    this.state = 'levelComplete';
    this.input.enabled = false;
    this.input.clearAll();
    this.audio.complete();
    this.audio.gameplayEnabled = false;
    const schemeId = this.level.schemeId;
    const memory = this.interludes.afterScheme(schemeId);
    this.campaign = completeSchemeInCampaign(this.campaign, schemeId, memory?.id || null, this._campaignKnown);
    this._persistCampaign();
    this.completedSchemes = new Set(this.campaign.completedSchemeIds);
    this._syncMenuLevels();
    const next = this._nextPlayableScheme();
    const storyText = this.levelStory.emit('levelComplete', {
      portalCrossed: true,
      litCount: this.progress.litCount,
    });
    this.levelStory.cancel();
    this.storyCaption.clear();
    this._completePayload = {
      levelId: this.level?.schemeId,
      worldName: this.worldDef?.name || this.level?.name,
      litFlames: this.progress.litCount,
      totalFlames: total,
      nextLevelId: next?.schemeId || null,
      storyText: storyText || this.levelStory.completeText || null,
    };
    this._memoryFailed = false;
    this._interludeReturn = 'complete';
    const unlocked = campaignKnowsMemory(this.campaign, memory?.id);
    const viewed = campaignHasViewedMemory(this.campaign, memory?.id);
    if (shouldAutoplayMemory({
      memory,
      unlocked,
      viewed,
      available: Boolean(memory),
    })) {
      this._playInterlude(memory.id, 'auto');
      return;
    }
    this._showCompleteScreen();
  }

  _showCompleteScreen() {
    const memory = this.interludes.afterScheme(this.level?.schemeId);
    const unlocked = campaignKnowsMemory(this.campaign, memory?.id);
    this.state = 'levelComplete';
    this.input.enabled = false;
    this.input.clearAll();
    this.hud.setVisible(false);
    this.menu.show('complete', {
      ...(this._completePayload || {}),
      memoryAvailable: Boolean(unlocked),
      memoryRetry: Boolean(this._memoryFailed),
      memoryId: memory?.id || null,
    });
  }

  async replayMemory(memoryId, { from = null } = {}) {
    if (this.busy || this.state === 'intro' || this.state === 'interlude') return;
    const id = memoryId || this.interludes.afterScheme(this.level?.schemeId)?.id;
    if (!id || !campaignKnowsMemory(this.campaign, id)) return;
    if (!this.interludes.get(id)) return;
    this._interludeReturn = from === 'map' || this.state === 'map' ? 'map' : 'complete';
    await this._playInterlude(id, 'replay');
  }

  async _playInterlude(memoryId, mode) {
    if (this._interludeFinishing) return;
    const entry = this.interludes.get(memoryId);
    if (!entry) {
      this._memoryFailed = true;
      if (this._interludeReturn === 'map') {
        this.state = 'menu';
        await this.openWorldMap({ from: 'map' });
      }
      else this._showCompleteScreen();
      return;
    }
    this.interludeMode = mode;
    this.interludeId = memoryId;
    this._interludeFinishing = false;
    this._interludeImageFailed = false;
    this.state = 'interlude';
    this.input.enabled = false;
    this.input.clearAll();
    this.hud.setVisible(false);
    this.storyCaption.clear();
    this.menu.hide();
    this._teardownMap();
    this.fade = 0;
    this._syncFade();
    this.audio.enterInterlude();
    const manifest = await this.interludes.load(memoryId);
    if (this.state !== 'interlude' || this.interludeId !== memoryId) return;
    if (!manifest?.scenes?.length) {
      await this._finishInterlude({
        reason: 'error',
        storyId: memoryId,
        kind: 'interlude',
        afterScheme: entry.afterScheme,
        plannedNextScheme: entry.plannedNextScheme,
      });
      return;
    }
    let completed = false;
    const started = await this.intro.play({
      story: manifest,
      heroManifest: this.assets.manifest,
      reducedMotion: this.reducedFx,
      onAssetError: (src) => {
        console.warn(`Ricordo: asset non disponibile (${src})`);
        if (src && !String(src).includes('/sprites/ember/') && !String(src).includes('ember-scintilla')) {
          this._interludeImageFailed = true;
        }
        if (!this.assets.manifest) this._interludeImageFailed = true;
      },
      onComplete: (result) => {
        completed = true;
        this._finishInterlude(result);
      },
    });
    if (!started && !completed) {
      await this._finishInterlude({
        reason: 'error',
        storyId: memoryId,
        kind: 'interlude',
        afterScheme: entry.afterScheme,
        plannedNextScheme: entry.plannedNextScheme,
      });
    }
  }

  async _finishInterlude(result = {}) {
    if (this._interludeFinishing) return;
    this._interludeFinishing = true;
    const memoryId = this.interludeId;
    const failed = result.reason === 'error'
      || (this._interludeImageFailed && result.reason !== 'skip');
    this.intro.hide();
    this.interludeMode = null;
    this.audio.leaveInterlude(this.progress?.litCount || 0);
    this.input.enabled = false;
    this.input.clearAll();
    if (!failed && memoryId) {
      this.campaign = markMemoryViewed(this.campaign, memoryId, this._campaignKnown);
      this._persistCampaign();
      this._memoryFailed = false;
    } else {
      this._memoryFailed = true;
    }
    this.interludeId = failed ? memoryId : null;
    const backToMap = this._interludeReturn === 'map';
    this._interludeReturn = 'complete';
    if (backToMap) {
      this.state = 'menu';
      this._interludeFinishing = false;
      await this.openWorldMap({ from: 'map' });
      return;
    }
    this._showCompleteScreen();
    this._interludeFinishing = false;
  }

  _updateLevelStory(dt) {
    if (this.state !== 'playing') return;
    this.storyCaption.sync(this.levelStory.update(dt));
  }

  async advanceToNextScheme() {
    const next = this.levels.next(this.level);
    if (!next || !this._canLaunchScheme(next)) return;
    await this._advanceScheme(next);
  }

  async _advanceScheme(next) {
    if (next.worldId !== this.worldDef.id) {
      await this.worlds.load(next.worldId);
      this.worldDef = this.worlds.current;
    }
    this.level = next;
    this.state = 'playing';
    this.hud.setVisible(true);
    this.loadLevel();
    this.energy = createEnergyState(this.levels.startingEnergy(next));
    this.input.enabled = true;
    this.input.clearAll();
    this.fade = 0;
    this.menu.hide();
    this._syncFade();
    this.audio.setLitTotal(this.flames?.length || 0);
    this.audio.enterForest(this.progress?.litCount || 0);
  }

  _resetInteractiveAudio() {
    for (const item of this.interactives?.items || []) {
      item._audioState = item.state;
      item._audioCrack = false;
      item._audioCollapse = false;
    }
  }

  _syncInteractiveAudio() {
    if (!this.interactives || this.state !== 'playing') return;
    for (const item of this.interactives.items) {
      if (item.kind === 'one-way-platform') {
        if (item.state === 'warning' && !item._audioCrack) {
          item._audioCrack = true;
          this.audio.play('bridge_crack', { sameLimit: 1 });
        }
        if (item.justCollapsed && !item._audioCollapse) {
          item._audioCollapse = true;
          this.audio.play('bridge_collapse', { sameLimit: 1 });
        }
      } else if (item.kind === 'periodic-hazard') {
        if (item._audioState == null) item._audioState = item.state;
        else if (item.state !== item._audioState) {
          if (item.state === 'warning') this.audio.play('trap_warning', { debounceMs: 120, sameLimit: 2 });
          if (item.state === 'emerge') this.audio.play('spikes_emerge', { debounceMs: 120, sameLimit: 2 });
          item._audioState = item.state;
        }
      }
    }
  }

  _syncPlatforms() {
    this.platforms = [
      ...(this.basePlatforms || []),
      ...(this.movers || []).map((mover) => mover.collider),
      ...(this.vegetation?.colliders() || []),
      ...(this.interactives?.colliders() || []),
      ...guardianBoundary(this.guardian),
    ];
  }

  _updateInteractives(dt) {
    if (!this.interactives) return;
    this.interactives.update(dt, {
      ember: this.ember,
      particles: this.particles,
      reducedFx: this.reducedFx,
    });
    this._syncInteractiveAudio();
    for (const item of this.interactives.items) {
      if (item.justActivated) {
        item.justActivated = false;
        this.audio.play('sigil_activate', { sameLimit: 1 });
        this.particles.burst(item.x + item.target.cx, item.y + item.target.cy, 16, {
          color: '#FFF4D2',
          speed: 78,
          gravity: -16,
        });
        this.showToast('Sigillo risvegliato');
      }
      if (item.justOpened) {
        item.justOpened = false;
        this.showToast('Il varco di radici si apre');
      }
    }
  }

  _activateSigils(beam) {
    if (!this.interactives) return;
    const activated = this.interactives.tryBeam(beam);
    for (const sigil of activated) {
      this.particles.burst(sigil.x + sigil.target.cx, sigil.y + sigil.target.cy, 18, {
        color: '#FFD76B',
        speed: 84,
        gravity: -14,
      });
    }
  }

  _updateVegetation(dt) {
    if (!this.vegetation) return;
    this.vegetation.update(dt, {
      ember: this.ember,
      energy: this.energy?.energy ?? 50,
      flames: this.flames || [],
      globalLight: this.lighting.globalLight,
      particles: this.particles,
      reducedFx: this.reducedFx,
      sanctuaryManifest: this.assets.sanctuaryManifest,
    });
    for (const plant of this.vegetation.plants) {
      if (!plant.justBounced) continue;
      plant.justBounced = false;
      this.particles.burst(plant.x, plant.y - 28, 10, {
        color: '#FFD76B',
        speed: 70,
        gravity: -20,
      });
    }
  }

  _updateVegetationHazards() {
    if (this.state !== 'playing' || !this.vegetation || !this.ember) return;
    this.vegetation.resolveHazards(this.ember, (plant) => {
      if (!this.ember.applyHurt(plant.x)) return false;
      this.audio.hurt();
      const damage = plant.hazard?.damage ?? CONFIG.vegetation.brambleDamage;
      const result = this._applyEnergy(-damage, 'hurt', new Set());
      const hurtAt = this.ember.center();
      this.magicVfx.emit('hurt', { x: hurtAt.x, y: hurtAt.y, level: Math.max(1, this.energy.lightLevel) });
      if (!this.magicVfx.ready) {
        this.particles.burst(hurtAt.x, hurtAt.y, 10, {
          color: '#C9A0FF',
          speed: 80,
        });
      }
      if (result.previousEnergy <= 0) {
        this._extinguish();
      }
      return true;
    });
  }

  _updateInteractiveHazards() {
    if (this.state !== 'playing' || !this.interactives || !this.ember) return;
    this.interactives.resolveHazards(this.ember, (hazard) => {
      if (!this.ember.applyHurt(hazard.x + hazard.w / 2)) return false;
      this.audio.hurt();
      const damage = hazard.damage ?? CONFIG.interactives.spikeDamage;
      const result = this._applyEnergy(-damage, 'hurt', new Set());
      const hurtAt = this.ember.center();
      this.magicVfx.emit('hurt', { x: hurtAt.x, y: hurtAt.y, level: Math.max(1, this.energy.lightLevel) });
      if (!this.magicVfx.ready) {
        this.particles.burst(hurtAt.x, hurtAt.y, 10, {
          color: '#C9A0FF',
          speed: 80,
        });
      }
      if (result.previousEnergy <= 0) {
        this._extinguish();
      }
      return true;
    });
  }

  _extinguish() {
    this.state = 'dying';
    this.dyingTimer = 0.45;
    this.input.enabled = false;
    this.ember.charging = false;
    this.ember.extinguishing = true;
    this.ember.hurtTimer = 0;
    this.pendingBeam = null;
    this.magicVfx.setCharge(null);
    const c = this.ember.center();
    this.magicVfx.emit('extinguish', { x: c.x, y: c.y, level: 1 });
    this.audio.stopCharge();
    this.audio.stopBeam();
    this.audio.die();
    this.audio.gameplayEnabled = false;
  }

  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.canvas.width / CONFIG.canvas.width, 0, 0, this.canvas.height / CONFIG.canvas.height, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.clearRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);

    if (this.state === 'intro' || this.state === 'interlude' || this.state === 'map') {
      ctx.fillStyle = '#070914';
      ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
      return;
    }

    if (this.state === 'menu' && !this.ember) {
      this.world.drawBackground(ctx, this.camera, this.level.world, 0.4, this.assets);
      this.world.drawForeground(ctx, this.camera, this.assets);
      return;
    }

    const camera = this.camera;
    const light = this.lighting.globalLight;
    this.world.drawBackground(ctx, camera, this.level.world, light, this.assets);
    if (this.level?.schemeId === 'forest-05') {
      drawForestTempleRuins(ctx, camera, this.level.templeRuins,
        this.assets.get(TEMPLE_ARCH_KEY), {
          globalLight: light, viewW: CONFIG.canvas.width, viewH: CONFIG.canvas.height,
        });
    }
    if (this.level?.schemeId === 'forest-09') {
      drawForestCorruption(ctx, camera, this.level.corruptionRoots,
        this.assets.get(CORRUPTION_KEY), {
          time: this.time, globalLight: light, reducedMotion: this.reducedFx,
          viewW: CONFIG.canvas.width, viewH: CONFIG.canvas.height,
        });
    }
    if (this.guardian) {
      drawForestGuardianBody(ctx, camera, this.guardian, [
        this.assets.get(GUARDIAN_RIG_BODY),
        this.assets.get(GUARDIAN_RIG_LIMBS),
      ], { reducedMotion: this.reducedFx });
    }
    this.world.drawPlatforms(
      ctx,
      camera,
      this.platforms || [],
      light,
      this.assets,
      this.tiles || this.level.tiles,
      this.movers || [],
      this.groundFills || this.level.groundFills,
      this.pitFills || this.level.pitFills,
    );
    if (this.level?.schemeId === 'forest-04') {
      drawForestPools(ctx, camera, this.level.visualPools, {
        time: this.time,
        globalLight: light,
        reducedMotion: this.reducedFx,
        viewW: CONFIG.canvas.width,
        viewH: CONFIG.canvas.height,
      });
    }
    if (this.level?.schemeId === 'forest-05' || this.level?.schemeId === 'forest-09') {
      drawTempleAimMarks(ctx, camera, this.level.lightPuzzles, this.interactives?.items, {
        time: this.time, reducedMotion: this.reducedFx,
        viewW: CONFIG.canvas.width, viewH: CONFIG.canvas.height,
      });
    }
    this.world.drawForeground(ctx, camera, this.assets);
    this.world.drawDecor(ctx, camera, this.time, light);
    this.world.drawVegetation(ctx, camera, this.vegetation?.plants, this.assets, this.time, light);

    if (this.flames) {
      for (const flame of this.flames) this.world.drawFlame(ctx, flame, camera, flame.near, this.assets);
    }
    if (this.pickups) {
      for (const p of this.pickups) {
        if (p.alive) this.world.drawPickup(ctx, p, camera, this.assets);
      }
    }
    if (this.enemies) {
      for (const e of this.enemies) this.world.drawEnemy(ctx, e, camera, this.assets);
    }

    if (this.ember && (this.state === 'playing' || this.state === 'dying' || this.state === 'entering' || this.state === 'fading')) {
      const ambient = [];
      const dynamic = [];
      const c = this.ember.center();
      const entryAlpha = this.entryPose && Number.isFinite(this.entryPose.alpha) ? this.entryPose.alpha : 1;
      if (entryAlpha > 0) {
        dynamic.push({
          x: c.x,
          y: c.y,
          radius: this.ember.glowRadius(this.energy.energy) * (0.4 + 0.6 * entryAlpha),
          strength: 0.92 * entryAlpha,
          glow: this.energy.lightLevel === 4 ? 'rgba(117,223,255,0.12)' : 'rgba(255,180,80,0.12)',
          kind: 'dynamic',
        });
      }
      for (const flame of this.flames) {
        const light = flame.lightPoint(this.assets.sanctuaryManifest);
        const glow = flame.glow;
        const radius = CONFIG.sanctuary.dormantLightRadius
          + (CONFIG.sanctuary.activeLightRadius - CONFIG.sanctuary.dormantLightRadius) * glow;
        const strength = CONFIG.sanctuary.dormantLightStrength
          + (CONFIG.sanctuary.activeLightStrength - CONFIG.sanctuary.dormantLightStrength) * glow;
        ambient.push({
          x: light.x,
          y: light.y,
          radius,
          strength,
          glow: glow > 0.12 ? `rgba(255,180,80,${0.06 + glow * 0.12})` : null,
          kind: 'ambient',
        });
      }
      for (const light of this.interactives?.lights() || []) ambient.push(light);
      const exitLight = portalLight(this.portal);
      if (exitLight) ambient.push(exitLight);
      for (const p of this.pickups) {
        if (p.visualDone) continue;
        if (!camera.containsPoint(p.x + p.w / 2, p.y + p.h / 2, 80)) continue;
        const radius = p.alive ? 52 : 70;
        ambient.push({
          x: p.x + p.w / 2,
          y: p.y + p.h / 2,
          radius,
          strength: p.alive ? 0.58 : 0.8,
          glow: 'rgba(255,215,107,0.12)',
          kind: 'ambient',
        });
      }
      if (this.shockwave) {
        dynamic.push({
          x: this.shockwave.x,
          y: this.shockwave.y,
          radius: this.shockwave.radius,
          strength: 0.7,
          glow: 'rgba(255,230,160,0.1)',
          kind: 'dynamic',
        });
      }
      for (const wave of this.lightWaves) {
        const t = 1 - wave.life / wave.maxLife;
        ambient.push({
          x: wave.x,
          y: wave.y,
          radius: wave.radius * (0.18 + t * 0.82),
          strength: 0.42 * (1 - t),
          glow: `rgba(255,220,140,${0.08 * (1 - t)})`,
          kind: 'ambient',
        });
      }
      if (this.guardian) {
        const exposed = this.guardian.vulnerable || this.guardian.freed;
        ambient.push({
          x: this.guardian.core.x,
          y: this.guardian.core.y,
          radius: 100,
          strength: exposed ? 0.65 : 0.38,
          glow: exposed ? 'rgba(255,214,110,0.16)' : 'rgba(168,110,255,0.10)',
          kind: 'ambient',
        });
        ambient.push({
          x: this.guardian.mouth.x,
          y: this.guardian.mouth.y,
          radius: 155,
          strength: 0.32,
          glow: 'rgba(186,140,255,0.10)',
          kind: 'ambient',
        });
      }
      this.lighting.apply(ctx, camera, { ambient, dynamic });
      this.world.drawMovers(ctx, camera, this.assets, this.movers || []);
      this.world.drawInteractives(ctx, camera, this.interactives?.items, this.assets);
      if (this.checkpointAura) {
        this.world.drawCheckpointAuras(ctx, this.checkpointAura, this.flames, camera, this.assets, this.reducedFx);
      }
      if (this.portal) this.world.drawPortal(ctx, this.portal, camera, this.assets, this.reducedFx, this.entryPose);
      else if (this.exit) this.world.drawExit(ctx, this.exit, camera, this.progress?.portalOpen, this.time);
      if (this.guardian) {
        drawForestGuardianHazards(ctx, camera, this.guardian, { reducedMotion: this.reducedFx });
      }
      if (this.ember) drawEmber(ctx, this.ember, this.energy.energy, camera, this.time, this.assets, this.entryPose);
      if (this.portal && this.entryPose) {
        drawPortalEntryVeil(ctx, this.portal, camera, this.assets.portalManifest, this.entryPose, this.reducedFx);
        drawPortalCoreResidue(ctx, this.portal, camera, this.assets.portalManifest, this._entryCoreLife);
      }
      if (!this.magicVfx.ready) this.world.drawShockwave(ctx, this.shockwave, camera);
      for (const wave of this.lightWaves) drawSanctuaryWave(ctx, wave, camera);
      if (this.flames) {
        for (const flame of this.flames) drawSanctuaryRite(ctx, flame, camera, this.assets.sanctuaryManifest);
      }
      if (!this.magicVfx.ready) this.world.drawBeam(ctx, this.activeBeam, camera);
      this._drawCollectingPickups(ctx, camera);
      this.magicVfx.drawWorld(ctx, camera);
      this.particles.draw(ctx, camera);
      this.world.drawHints(ctx, camera, this.level.hints, this.ember.x);
      this.magicVfx.drawScreen(ctx, CONFIG.canvas.width, CONFIG.canvas.height);
      if (this.guardian) drawForestGuardianHud(ctx, this.guardian);
      if (this.fade > 0) {
        ctx.fillStyle = `rgba(7, 9, 20, ${this.fade})`;
        ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
      }
    } else if (this.ember) {
      this.world.drawMovers(ctx, camera, this.assets, this.movers || []);
      this.world.drawInteractives(ctx, camera, this.interactives?.items, this.assets);
      if (this.checkpointAura) {
        this.world.drawCheckpointAuras(ctx, this.checkpointAura, this.flames, camera, this.assets, this.reducedFx);
      }
      if (this.portal) this.world.drawPortal(ctx, this.portal, camera, this.assets, this.reducedFx, this.entryPose);
      if (this.guardian) {
        drawForestGuardianHazards(ctx, camera, this.guardian, { reducedMotion: this.reducedFx });
      }
      drawEmber(ctx, this.ember, this.energy.energy, camera, this.time, this.assets, this.entryPose);
      if (this.portal && this.entryPose) {
        drawPortalEntryVeil(ctx, this.portal, camera, this.assets.portalManifest, this.entryPose, this.reducedFx);
        drawPortalCoreResidue(ctx, this.portal, camera, this.assets.portalManifest, this._entryCoreLife);
      }
      this._drawCollectingPickups(ctx, camera);
      this.magicVfx.drawWorld(ctx, camera);
      this.particles.draw(ctx, camera);
      this.magicVfx.drawScreen(ctx, CONFIG.canvas.width, CONFIG.canvas.height);
      if (this.guardian) drawForestGuardianHud(ctx, this.guardian);
    }
    this.hud.sync(this);
  }
}
