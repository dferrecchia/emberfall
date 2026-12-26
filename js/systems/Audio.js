import { CONFIG, clamp, lerp } from '../config.js';
import { SHARED_ASSETS } from '../core/AssetPaths.js';

const MANIFEST_URL = `${SHARED_ASSETS.audio}/audio-manifest.json`;
const SCENE_FADE = 0.7;
const CHARGE_FADE = 0.08;
const PAUSE_MUSIC = 0.38;
const DUCK_MUSIC = 0.32;
const FOREST_IDS = new Set(['forest_music', 'forest_ambience']);
const FOREST_SFX = new Set([
  'sanctuary_ignite',
  'checkpoint',
  'bridge_crack',
  'bridge_collapse',
  'trap_warning',
  'spikes_emerge',
  'sigil_activate',
  'portal_open',
  'portal_enter',
]);

function nowMs() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function safeStop(node) {
  if (!node) return;
  try {
    node.stop();
  } catch {
    /* already stopped */
  }
}

function disconnectAll(nodes) {
  for (const node of nodes) {
    try {
      node?.disconnect?.();
    } catch {
      /* already disconnected */
    }
  }
}

/**
 * Single Web Audio manager for EMBERFALL.
 * Loads the canonical manifest once, then plays decoded buffers through music / ambience / sfx buses.
 */
export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.ambienceGain = null;
    this.sfxGain = null;
    this.uiGain = null;
    this.compressor = null;
    this.musicFilter = null;
    this.ambienceFilter = null;
    this.muted = false;
    this.volume = CONFIG.audio.master;
    this.musicVolume = CONFIG.audio.music;
    this.sfxVolume = CONFIG.audio.sfx;
    this.manifest = null;
    this.assets = new Map();
    this.buffers = new Map();
    this.worldMix = null;
    this.limits = {
      sameSfxVoices: 3,
      globalSfxVoices: 12,
      enemyDissolveMinIntervalMs: 80,
      stepMinIntervalMs: 180,
    };
    this.started = false;
    this.unlocked = false;
    this.loading = null;
    this.scene = 'none';
    this.paused = false;
    this.hidden = false;
    this.gameplayEnabled = false;
    this.litCount = 0;
    this.litTotal = 0;
    this.chargeVoice = null;
    this.beamVoice = null;
    this.loops = new Map();
    this.voices = [];
    this.timers = new Set();
    this.warned = new Set();
    this.lastPlayAt = new Map();
    this.stepSide = 0;
    this.stepTimer = 0;
    this.stingerUntil = 0;
    this.introDuck = 1;
    this._unlockBound = false;
  }

  async loadManifest() {
    if (this.manifest) return this.manifest;
    try {
      const response = await fetch(MANIFEST_URL);
      if (!response.ok) throw new Error(`manifest ${response.status}`);
      const data = await response.json();
      this._ingestManifest(data);
    } catch (err) {
      this._warn('manifest', `Audio manifest non disponibile: ${err?.message || err}`);
      this.manifest = { assets: [] };
    }
    return this.manifest;
  }

  _ingestManifest(data) {
    this.manifest = data || { assets: [] };
    this.assets.clear();
    for (const asset of this.manifest.assets || []) {
      if (asset?.id) this.assets.set(asset.id, asset);
    }
    this.worldMix = this.manifest.worldMix || null;
    if (this.manifest.limits) this.limits = { ...this.limits, ...this.manifest.limits };
  }

  async unlock() {
    this._ensureContext();
    if (!this.ctx) return false;
    try {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
    } catch {
      this._bindUnlockRetry();
      return false;
    }
    if (this.ctx.state !== 'running') {
      this._bindUnlockRetry();
      return false;
    }
    this.unlocked = true;
    await this._ensureLoaded();
    this.started = true;
    this._applyGains();
    if (this.scene === 'menu') this._startLoop('menu_theme');
    if (this.scene === 'forest') this._startForestBeds();
    return true;
  }

  bindUnlock(target = typeof window !== 'undefined' ? window : null) {
    if (!target || this._unlockBound) return;
    this._unlockBound = true;
    const gesture = () => {
      this.unlock().catch(() => {});
    };
    target.addEventListener('pointerdown', gesture, { passive: true });
    target.addEventListener('keydown', gesture);
    target.addEventListener('touchstart', gesture, { passive: true });
  }

  _bindUnlockRetry() {
    this.bindUnlock();
  }

  _ensureContext() {
    if (this.ctx) return;
    const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!Ctx) return;
    try {
      this.ctx = new Ctx();
    } catch {
      this.ctx = null;
      return;
    }
    this.master = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.ambienceGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.uiGain = this.ctx.createGain();
    this.musicFilter = this.ctx.createBiquadFilter();
    this.ambienceFilter = this.ctx.createBiquadFilter();
    this.compressor = this.ctx.createDynamicsCompressor();
    this.musicFilter.type = 'lowpass';
    this.ambienceFilter.type = 'lowpass';
    this.musicFilter.frequency.value = 20000;
    this.ambienceFilter.frequency.value = 20000;
    this.musicFilter.Q.value = 0.7;
    this.ambienceFilter.Q.value = 0.7;
    this.compressor.threshold.value = -10;
    this.compressor.knee.value = 8;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.18;
    this.musicFilter.connect(this.musicGain);
    this.ambienceFilter.connect(this.ambienceGain);
    this.musicGain.connect(this.master);
    this.ambienceGain.connect(this.master);
    this.sfxGain.connect(this.master);
    this.uiGain.connect(this.sfxGain);
    this.master.connect(this.compressor);
    this.compressor.connect(this.ctx.destination);
    this._applyGains();
    this._applyForestMix(this.litCount, 0);
  }

  async _ensureLoaded() {
    if (this.loading) return this.loading;
    this.loading = (async () => {
      await this.loadManifest();
      if (!this.ctx) return;
      const jobs = [...this.assets.values()].map((asset) => this._loadBuffer(asset));
      await Promise.all(jobs);
    })();
    return this.loading;
  }

  async _loadBuffer(asset) {
    if (!asset?.id || this.buffers.has(asset.id)) return this.buffers.get(asset.id) || null;
    try {
      const response = await fetch(asset.src);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const raw = await response.arrayBuffer();
      const buffer = await this.ctx.decodeAudioData(raw.slice(0));
      this.buffers.set(asset.id, buffer);
      return buffer;
    } catch (err) {
      this.buffers.set(asset.id, null);
      this._warn(asset.id, `Audio non decodificato (${asset.id}): ${err?.message || err}`);
      return null;
    }
  }

  _warn(id, message) {
    if (this.warned.has(id)) return;
    this.warned.add(id);
    console.warn(message);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._applyGains();
  }

  setVolume(v) {
    this.volume = clamp(Number(v) || 0, 0, 1);
    this._applyGains();
  }

  setMusicVolume(v) {
    this.musicVolume = clamp(Number(v) || 0, 0, 1);
    this._applyGains();
  }

  setSfxVolume(v) {
    this.sfxVolume = clamp(Number(v) || 0, 0, 1);
    this._applyGains();
  }

  _applyGains() {
    if (!this.master) return;
    const master = this.muted ? 0 : this.volume;
    this.master.gain.value = master;
    const pauseMul = this.paused || this.hidden ? PAUSE_MUSIC : 1;
    const duckMul = nowMs() < this.stingerUntil ? DUCK_MUSIC : 1;
    const introMul = Number.isFinite(this.introDuck) ? this.introDuck : 1;
    this.musicGain.gain.value = this.musicVolume * pauseMul * duckMul * introMul;
    this.ambienceGain.gain.value = this.musicVolume * pauseMul * duckMul;
    const sfx = this.hidden ? 0 : this.sfxVolume;
    this.sfxGain.gain.value = sfx;
    this.uiGain.gain.value = 1;
  }

  _nyquist() {
    const rate = this.ctx?.sampleRate || 48000;
    return Math.max(400, rate * 0.5 - 200);
  }

  setLitTotal(total) {
    const n = Math.floor(Number(total));
    this.litTotal = Number.isFinite(n) && n > 0 ? n : 0;
  }

  _resolvedLitTotal(total) {
    const explicit = Math.floor(Number(total));
    if (Number.isFinite(explicit) && explicit > 0) return explicit;
    if (Number.isFinite(this.litTotal) && this.litTotal > 0) return this.litTotal;
    const required = Math.floor(Number(this.worldMix?.sanctuariesRequired));
    if (Number.isFinite(required) && required > 0) return required;
    return 3;
  }

  mixForLit(lit, total) {
    const stages = [...(this.worldMix?.stages || [])].sort((a, b) => (a.lit || 0) - (b.lit || 0));
    const fallback = {
      lit: 0,
      cutoffHz: 1800,
      musicMultiplier: 0.65,
      ambienceMultiplier: 0.5,
    };
    if (!stages.length) return fallback;
    const maxStage = Math.max(0, ...stages.map((stage) => Math.floor(Number(stage.lit) || 0)));
    const totalN = this._resolvedLitTotal(total);
    const litN = Math.max(0, Math.min(totalN, Math.floor(Number(lit) || 0)));
    const pos = totalN <= 0 ? 0 : (litN / totalN) * maxStage;
    const i0 = Math.max(0, Math.min(maxStage, Math.floor(pos)));
    const i1 = Math.max(0, Math.min(maxStage, i0 + 1));
    const frac = pos - i0;
    const s0 = stages.find((stage) => stage.lit === i0) || stages[0] || fallback;
    const s1 = stages.find((stage) => stage.lit === i1) || s0;
    return {
      lit: pos,
      cutoffHz: lerp(s0.cutoffHz ?? fallback.cutoffHz, s1.cutoffHz ?? fallback.cutoffHz, frac),
      musicMultiplier: lerp(s0.musicMultiplier ?? fallback.musicMultiplier, s1.musicMultiplier ?? fallback.musicMultiplier, frac),
      ambienceMultiplier: lerp(s0.ambienceMultiplier ?? fallback.ambienceMultiplier, s1.ambienceMultiplier ?? fallback.ambienceMultiplier, frac),
    };
  }

  _stageFor(lit, total) {
    return this.mixForLit(lit, total);
  }

  _applyForestMix(lit, seconds, total) {
    this.litCount = Math.max(0, Math.floor(Number(lit) || 0));
    if (total != null) this.setLitTotal(total);
    if (!this.ctx) return;
    const forest = this.scene === 'forest';
    const stage = this._stageFor(this.litCount, this.litTotal);
    const nyquist = this._nyquist();
    const cutoff = forest ? Math.min(nyquist, stage.cutoffHz || nyquist) : nyquist;
    const musicMul = forest ? (stage.musicMultiplier ?? 1) : 1;
    const ambMul = forest ? (stage.ambienceMultiplier ?? 1) : 1;
    const t = this.ctx.currentTime;
    const dur = Math.max(0, Number(seconds) || 0);
    this._rampParam(this.musicFilter.frequency, cutoff, t, dur);
    this._rampParam(this.ambienceFilter.frequency, cutoff, t, dur);
    const musicLoop = this.loops.get('forest_music');
    const ambLoop = this.loops.get('forest_ambience');
    if (musicLoop) this._rampParam(musicLoop.mix.gain, musicMul, t, dur);
    if (ambLoop) this._rampParam(ambLoop.mix.gain, ambMul, t, dur);
  }

  _rampParam(param, value, t, dur) {
    if (!param) return;
    try {
      param.cancelScheduledValues(t);
      param.setValueAtTime(param.value, t);
      if (dur <= 0.001) param.setValueAtTime(value, t);
      else param.linearRampToValueAtTime(value, t + dur);
    } catch {
      param.value = value;
    }
  }

  setWorldLit(lit, { immediate = false, total } = {}) {
    const seconds = immediate ? 0 : (this.worldMix?.transitionSeconds ?? 1.8);
    this._applyForestMix(lit, seconds, total);
  }

  enterMenu() {
    this.gameplayEnabled = false;
    this.paused = false;
    this.stopCharge();
    this.stopBeam();
    this._stopGameplayVoices();
    this._clearTimers();
    const fade = this.scene === 'forest' ? SCENE_FADE : 0.25;
    this.scene = 'menu';
    this.introDuck = 1;
    this._fadeOutLoop('forest_music', fade);
    this._fadeOutLoop('forest_ambience', fade);
    this._applyForestMix(0, fade);
    this._applyGains();
    if (this.unlocked) this._startLoop('menu_theme', fade);
  }

  enterIntro() {
    this.gameplayEnabled = false;
    this.paused = false;
    this.stopCharge();
    this.stopBeam();
    this._stopGameplayVoices();
    this.scene = 'menu';
    this._applyGains();
    if (this.unlocked) this._startLoop('menu_theme', 0.2);
    this._rampIntroDuck(0.74, 0.8);
  }

  leaveIntro() {
    this._rampIntroDuck(1, 0.45);
  }

  enterInterlude() {
    this.gameplayEnabled = false;
    this.paused = false;
    this.stopCharge();
    this.stopBeam();
    this._stopGameplayVoices();
    this._fadeOutLoop('forest_music', 0.45);
    this._fadeOutLoop('forest_ambience', 0.45);
    this.scene = 'menu';
    this._applyGains();
    if (this.unlocked) this._startLoop('menu_theme', 0.35);
    this._rampIntroDuck(0.74, 0.8);
  }

  leaveInterlude(litCount = this.litCount) {
    this._rampIntroDuck(1, 0.45);
    this._fadeOutLoop('menu_theme', 0.4);
    this.scene = 'forest';
    this.gameplayEnabled = false;
    this.litCount = Math.max(0, Math.floor(Number(litCount) || 0));
    if (this.unlocked) this._startForestBeds(0.35);
    this._applyForestMix(this.litCount, 0.35);
    this._applyGains();
  }

  _rampIntroDuck(target, seconds) {
    const next = Math.max(0.2, Math.min(1, Number(target) || 1));
    if (!this.ctx || !this.musicGain) {
      this.introDuck = next;
      return;
    }
    const from = Number.isFinite(this.introDuck) ? this.introDuck : 1;
    this.introDuck = next;
    const t = this.ctx.currentTime;
    const dur = Math.max(0.01, Number(seconds) || 0.01);
    const pauseMul = this.paused || this.hidden ? PAUSE_MUSIC : 1;
    const duckMul = nowMs() < this.stingerUntil ? DUCK_MUSIC : 1;
    const current = this.musicVolume * pauseMul * duckMul * from;
    const goal = this.musicVolume * pauseMul * duckMul * next;
    this._rampParam(this.musicGain.gain, goal, t, dur);
    if (Math.abs(current - this.musicGain.gain.value) > 1) this.musicGain.gain.value = current;
  }

  enterForest(litCount = 0) {
    this.gameplayEnabled = true;
    this.paused = false;
    this.stopCharge();
    this.stopBeam();
    this._stopGameplayVoices();
    this._clearTimers();
    const fade = this.scene === 'menu' ? SCENE_FADE : 0.2;
    this.scene = 'forest';
    this.introDuck = 1;
    this._fadeOutLoop('menu_theme', fade);
    this.litCount = Math.max(0, Math.floor(Number(litCount) || 0));
    if (this.unlocked) this._startForestBeds(fade);
    this._applyForestMix(this.litCount, this.loops.has('forest_music') ? (this.worldMix?.transitionSeconds ?? 1.8) : 0);
    this._applyGains();
  }

  restoreForest(litCount = 0) {
    this.gameplayEnabled = true;
    this.paused = false;
    this.stopCharge();
    this.stopBeam();
    this._stopGameplayVoices();
    this.scene = 'forest';
    if (this.unlocked) this._startForestBeds(0.15);
    this.setWorldLit(litCount, { immediate: false });
    this._applyGains();
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (this.paused) {
      this.stopCharge();
      this.stopBeam();
      this._stopGameplayVoices();
      this.gameplayEnabled = false;
    } else if (this.scene === 'forest' && !this.hidden) {
      this.gameplayEnabled = true;
    }
    this._applyGains();
  }

  setHidden(hidden) {
    this.hidden = Boolean(hidden);
    if (this.hidden) {
      this.stopCharge();
      this.stopBeam();
      this._stopGameplayVoices();
    }
    this._applyGains();
  }

  _startForestBeds(fade = 0.25) {
    this._startLoop('forest_music', fade);
    this._startLoop('forest_ambience', fade);
  }

  _startLoop(id, fade = 0.2) {
    if (!this.ctx || !this.unlocked) return;
    const existing = this.loops.get(id);
    if (existing?.source) {
      this._fadeVoice(existing, 1, fade);
      return;
    }
    const asset = this.assets.get(id);
    const buffer = this.buffers.get(id);
    if (!asset || !buffer) {
      if (asset && this.buffers.has(id) && !buffer) return;
      if (!asset) this._warn(id, `Audio ID assente dal manifest: ${id}`);
      return;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = Boolean(asset.loop);
    if (source.loop) {
      source.loopStart = Number.isFinite(asset.loopStart) ? asset.loopStart : 0;
      const end = Number.isFinite(asset.loopEnd) ? asset.loopEnd : buffer.duration;
      source.loopEnd = Math.min(buffer.duration, Math.max(source.loopStart + 0.05, end));
    }
    const voiceGain = this.ctx.createGain();
    const mix = this.ctx.createGain();
    const assetGain = Number.isFinite(asset.gain) ? asset.gain : 1;
    voiceGain.gain.value = 0.0001;
    mix.gain.value = 1;
    source.connect(voiceGain);
    voiceGain.connect(mix);
    const forest = FOREST_IDS.has(id);
    if (id === 'forest_ambience' || asset.bus === 'ambience') mix.connect(this.ambienceFilter);
    else if (forest) mix.connect(this.musicFilter);
    else mix.connect(this.musicGain);
    const voice = { id, source, gain: voiceGain, mix, asset, loop: true };
    this.loops.set(id, voice);
    source.onended = () => {
      if (this.loops.get(id) === voice) this.loops.delete(id);
      disconnectAll([source, voiceGain, mix]);
    };
    try {
      source.start();
    } catch {
      this.loops.delete(id);
      disconnectAll([source, voiceGain, mix]);
      return;
    }
    this._fadeVoice(voice, assetGain, fade);
    if (forest) this._applyForestMix(this.litCount, 0);
  }

  _fadeOutLoop(id, seconds) {
    const voice = this.loops.get(id);
    if (!voice) return;
    this._fadeVoice(voice, 0.0001, seconds, () => this._stopLoop(id));
  }

  _stopLoop(id) {
    const voice = this.loops.get(id);
    if (!voice) return;
    this.loops.delete(id);
    safeStop(voice.source);
    disconnectAll([voice.source, voice.gain, voice.mix]);
  }

  _fadeVoice(voice, target, seconds, done) {
    if (!this.ctx || !voice?.gain) return;
    const t = this.ctx.currentTime;
    const dur = Math.max(0.01, Number(seconds) || 0.01);
    try {
      voice.gain.gain.cancelScheduledValues(t);
      voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), t);
      voice.gain.gain.linearRampToValueAtTime(Math.max(0.0001, target), t + dur);
    } catch {
      voice.gain.gain.value = target;
    }
    if (done) this._after(dur * 1000 + 30, done);
  }

  _after(ms, fn) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      try {
        fn();
      } catch {
        /* keep the game running */
      }
    }, ms);
    this.timers.add(id);
    return id;
  }

  _clearTimers() {
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
  }

  _busFor(asset) {
    if (!asset) return this.sfxGain;
    if (asset.bus === 'ui') return this.uiGain;
    if (asset.bus === 'music') return this.musicGain;
    if (asset.bus === 'ambience') return this.ambienceGain;
    return this.sfxGain;
  }

  _countVoices(id) {
    let same = 0;
    let global = 0;
    for (const voice of this.voices) {
      if (voice.loop) continue;
      global += 1;
      if (voice.id === id) same += 1;
    }
    return { same, global };
  }

  play(id, options = {}) {
    if (!id) return null;
    const asset = this.assets.get(id);
    const ui = asset?.bus === 'ui' || options.ui;
    const stinger = id === 'victory' || id === 'defeat';
    if (FOREST_SFX.has(id) && this.scene !== 'forest') return null;
    if (!ui && !stinger && options.gameplay !== false) {
      if (!this.gameplayEnabled || this.paused || this.hidden) return null;
    }
    if (this.hidden && !ui) return null;
    if (!this.ctx || !this.unlocked) return null;
    const buffer = this.buffers.get(id);
    if (!asset) {
      this._warn(id, `Audio ID assente dal manifest: ${id}`);
      return null;
    }
    if (!buffer) return null;
    if (asset.loop && !options.forceOneShot) {
      this._startLoop(id);
      return this.loops.get(id) || null;
    }

    const debounce = options.debounceMs ?? 0;
    const last = this.lastPlayAt.get(id) || 0;
    if (debounce > 0 && nowMs() - last < debounce) return null;

    const { same, global } = this._countVoices(id);
    const sameLimit = options.sameLimit ?? this.limits.sameSfxVoices;
    if (same >= sameLimit || global >= this.limits.globalSfxVoices) return null;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = false;
    const gain = this.ctx.createGain();
    const base = (Number.isFinite(asset.gain) ? asset.gain : 1) * (options.gain ?? 1);
    gain.gain.value = Math.max(0.0001, base);
    source.connect(gain);
    gain.connect(this._busFor(asset));
    const voice = { id, source, gain, asset, loop: false, startedAt: this.ctx.currentTime };
    this.voices.push(voice);
    this.lastPlayAt.set(id, nowMs());
    source.onended = () => this._releaseVoice(voice);
    try {
      source.start();
    } catch {
      this._releaseVoice(voice);
      return null;
    }
    if (options.maxDuration) {
      this._after(options.maxDuration * 1000, () => this._stopVoice(voice, options.fadeOut ?? 0.06));
    }
    return voice;
  }

  playDelayed(id, delaySeconds, options = {}) {
    const wait = Math.max(0, Number(delaySeconds) || 0);
    if (wait <= 0) return this.play(id, options);
    this._after(wait * 1000, () => this.play(id, options));
    return null;
  }

  _releaseVoice(voice) {
    const index = this.voices.indexOf(voice);
    if (index >= 0) this.voices.splice(index, 1);
    disconnectAll([voice.source, voice.gain]);
    if (this.chargeVoice === voice) this.chargeVoice = null;
    if (this.beamVoice === voice) this.beamVoice = null;
  }

  _stopVoice(voice, fade = 0.05) {
    if (!voice?.source) return;
    if (!this.ctx || fade <= 0) {
      safeStop(voice.source);
      this._releaseVoice(voice);
      return;
    }
    const t = this.ctx.currentTime;
    try {
      voice.gain.gain.cancelScheduledValues(t);
      voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), t);
      voice.gain.gain.linearRampToValueAtTime(0.0001, t + fade);
    } catch {
      /* ignore */
    }
    this._after(fade * 1000 + 20, () => {
      safeStop(voice.source);
      this._releaseVoice(voice);
    });
  }

  _stopGameplayVoices() {
    const keep = new Set(['ui_hover', 'ui_confirm', 'ui_cancel', 'victory', 'defeat']);
    for (const voice of [...this.voices]) {
      if (keep.has(voice.id)) continue;
      this._stopVoice(voice, 0.04);
    }
  }

  stopAllTransient() {
    this.stopCharge();
    this.stopBeam();
    this._stopGameplayVoices();
    this._clearTimers();
  }

  playStinger(id) {
    const asset = this.assets.get(id);
    const duration = asset?.duration || 4.5;
    this.stingerUntil = nowMs() + duration * 1000;
    this._applyGains();
    const voice = this.play(id, { gameplay: false, sameLimit: 1 });
    this._after(duration * 1000, () => {
      this.stingerUntil = 0;
      this._applyGains();
    });
    return voice;
  }

  pickup() {
    this.play('pickup_light');
  }

  flame() {
    this.play('sanctuary_ignite', { sameLimit: 1 });
  }

  insufficient() {
    /* Nessun ID nel manifest: niente suono sintetico, niente attacco. */
  }

  wave(charge) {
    const t = Number(charge) || 0;
    if (t >= 0.5) this.play('pulse_charged', { sameLimit: 1 });
    else this.play('pulse_small', { sameLimit: 1 });
  }

  mega() {
    this.play('pulse_mega', { sameLimit: 1 });
  }

  playWave(stats) {
    if (!stats) return;
    if (stats.mega) this.mega();
    else this.wave(stats.charge);
  }

  beam() {
    this.stopBeam();
    this.beamVoice = this.play('beam', { sameLimit: 3 });
  }

  stopBeam() {
    if (!this.beamVoice) return;
    this._stopVoice(this.beamVoice, 0.08);
    this.beamVoice = null;
  }

  downgrade() {
    this.play('level_down', { sameLimit: 1, gain: 0.92 });
  }

  levelUp() {
    this.play('level_up', { sameLimit: 1 });
  }

  hurt() {
    this.play('hurt', { debounceMs: 90 });
  }

  die() {
    this.stopCharge();
    this.stopBeam();
    this.play('extinguish', { sameLimit: 1, gameplay: false });
  }

  complete() {
    this.playStinger('victory');
  }

  defeat() {
    this.playStinger('defeat');
  }

  jump() {
    this.play('jump', { debounceMs: 80, sameLimit: 1 });
  }

  land() {
    this.play('land', { debounceMs: 80, sameLimit: 1 });
  }

  step(moving, dt) {
    if (!moving) {
      this.stepTimer = 0;
      return;
    }
    this.stepTimer += dt;
    const interval = Math.max(0.18, (this.limits.stepMinIntervalMs || 180) / 1000);
    if (this.stepTimer < interval) return;
    this.stepTimer = 0;
    const id = this.stepSide % 2 === 0 ? 'step_1' : 'step_2';
    this.stepSide += 1;
    this.play(id, { debounceMs: this.limits.stepMinIntervalMs, sameLimit: 2 });
  }

  enemyDissolve() {
    this.play('enemy_dissolve', {
      debounceMs: this.limits.enemyDissolveMinIntervalMs,
      sameLimit: 2,
    });
  }

  sanctuaryIgnite() {
    this.play('sanctuary_ignite', { sameLimit: 3 });
  }

  checkpoint() {
    this.play('checkpoint', { sameLimit: 1 });
  }

  uiHover() {
    this.play('ui_hover', { ui: true, gameplay: false, debounceMs: 40, sameLimit: 1 });
  }

  uiConfirm() {
    this.play('ui_confirm', { ui: true, gameplay: false, debounceMs: 60, sameLimit: 1 });
  }

  uiCancel() {
    this.play('ui_cancel', { ui: true, gameplay: false, debounceMs: 60, sameLimit: 1 });
  }

  startCharge() {
    if (this.chargeVoice) return;
    this.chargeVoice = this.play('charge', { sameLimit: 1, forceOneShot: true });
  }

  updateCharge(charge) {
    if (!this.chargeVoice?.gain || !this.ctx) return;
    const assetGain = this.assets.get('charge')?.gain ?? 0.42;
    const intensity = 0.72 + clamp(Number(charge) || 0, 0, 1) * 0.28;
    try {
      this.chargeVoice.gain.gain.setTargetAtTime(assetGain * intensity, this.ctx.currentTime, 0.04);
    } catch {
      this.chargeVoice.gain.gain.value = assetGain * intensity;
    }
  }

  stopCharge() {
    if (!this.chargeVoice) return;
    const voice = this.chargeVoice;
    this.chargeVoice = null;
    this._stopVoice(voice, CHARGE_FADE);
  }
}
