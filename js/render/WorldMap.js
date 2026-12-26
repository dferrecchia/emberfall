import {
  SHARED_ASSETS,
  worldMapAssetPath,
  worldMapContract,
  worldMapManifestPath,
  worldMapRoot,
} from '../core/AssetPaths.js?v=map2';
import {
  buildMapProgress,
  containFit,
  imageToScreen,
  inspectCopy,
  validateMapManifest,
} from '../worlds/WorldMapModel.js?v=map2';
import { WorldMapLife } from './WorldMapLife.js?v=maplife1';
import { mountMapSkin, syncMapSkin } from './WorldMapSkin.js?v=maplife1';

const LOGICAL_W = 960;
const LOGICAL_H = 540;
const PARTICLE_CAP = 20;
const EMBER_FPS = 6;

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

async function loadJson(src) {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function prefersReducedMotion(settingsFlag) {
  const media = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return Boolean(settingsFlag || media);
}

export async function probeWorldMap(worldId, world = null) {
  const contract = worldMapContract(worldId, world);
  const manifest = await loadJson(worldMapManifestPath(worldId, contract.manifestFile));
  const checked = validateMapManifest(manifest, {
    expectedNodeCount: contract.expectedNodeCount,
    worldId,
    worldNumber: contract.worldNumber,
  });
  if (!checked.ok) return { ok: false, manifest: null, errors: checked.errors };
  const root = worldMapRoot(worldId);
  const background = await loadImage(worldMapAssetPath(worldId, manifest.background.file));
  const atlas = await loadImage(worldMapAssetPath(worldId, manifest.nodeAtlas.file));
  if (!background || !atlas) {
    return { ok: false, manifest, errors: ['immagini mappa non disponibili'] };
  }
  if (background.naturalWidth !== manifest.background.width || background.naturalHeight !== manifest.background.height) {
    return { ok: false, manifest, errors: ['dimensioni fondale non corrispondono'] };
  }
  if (atlas.naturalWidth !== manifest.nodeAtlas.width || atlas.naturalHeight !== manifest.nodeAtlas.height) {
    return { ok: false, manifest, errors: ['dimensioni atlas non corrispondono'] };
  }
  return { ok: true, manifest, background, atlas, root, errors: [] };
}

export class WorldMapOverlay {
  constructor() {
    this.el = null;
    this.canvas = null;
    this.ctx = null;
    this.ui = null;
    this.game = null;
    this.manifest = null;
    this.background = null;
    this.atlas = null;
    this.hero = null;
    this.progress = null;
    this.selectedId = null;
    this.worldId = 'forest';
    this.running = false;
    this.raf = 0;
    this.clock = 0;
    this.last = 0;
    this.particles = [];
    this.reducedMotion = false;
    this.life = new WorldMapLife();
    this._fitReduced = false;
    this._handlers = {};
    this._onKey = (event) => this._handleKey(event);
    this._onResize = () => this._layout();
    this._onVisibility = () => this._handleVisibility();
    this._focusables = [];
  }

  mount(el, game) {
    this.el = el || null;
    this.game = game || null;
    if (!this.el) return false;
    this.el.hidden = true;
    this.el.innerHTML = `
      <canvas class="wm-canvas" aria-hidden="true"></canvas>
      <div class="wm-ui">
        <div class="wm-top">
          <div class="wm-heading">
            <h1 class="wm-title">Foresta dei Sussurri</h1>
            <p class="wm-count">0 / 0</p>
          </div>
          <button type="button" class="wm-back">Indietro</button>
        </div>
        <div class="wm-nodes" role="list"></div>
        <div class="wm-panel">
          <div class="wm-panel-copy">
            <h2 class="wm-panel-title"></h2>
            <p class="wm-panel-body"></p>
            <p class="wm-panel-status"></p>
          </div>
          <div class="wm-actions">
            <button type="button" class="wm-action wm-play">Gioca</button>
            <button type="button" class="wm-action wm-memory" hidden>Rivedi ricordo</button>
          </div>
        </div>
      </div>
    `;
    this.canvas = this.el.querySelector('.wm-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.ui = {
      title: this.el.querySelector('.wm-title'),
      count: this.el.querySelector('.wm-count'),
      back: this.el.querySelector('.wm-back'),
      nodes: this.el.querySelector('.wm-nodes'),
      panelTitle: this.el.querySelector('.wm-panel-title'),
      panelBody: this.el.querySelector('.wm-panel-body'),
      panelStatus: this.el.querySelector('.wm-panel-status'),
      play: this.el.querySelector('.wm-play'),
      memory: this.el.querySelector('.wm-memory'),
    };
    mountMapSkin(this.el, this.ui);
    this.ui.back.addEventListener('click', () => this._handlers.onBack?.());
    this.ui.play.addEventListener('click', () => this._confirmPlay());
    this.ui.memory.addEventListener('click', () => this._confirmMemory());
    this.ui.back.addEventListener('pointerenter', () => this.game?.audio?.uiHover?.());
    this.ui.play.addEventListener('pointerenter', () => this.game?.audio?.uiHover?.());
    this.ui.memory.addEventListener('pointerenter', () => this.game?.audio?.uiHover?.());
    return true;
  }

  isVisible() {
    return Boolean(this.el && !this.el.hidden);
  }

  async prepare(worldId = 'forest', world = null) {
    if (this.manifest && this.background && this.atlas && this.worldId === worldId) {
      return { ok: true, manifest: this.manifest, background: this.background, atlas: this.atlas, errors: [] };
    }
    this.worldId = worldId;
    const probed = await probeWorldMap(worldId, world);
    if (!probed.ok) {
      this.manifest = null;
      this.background = null;
      this.atlas = null;
      return probed;
    }
    this.manifest = probed.manifest;
    this.background = probed.background;
    this.atlas = probed.atlas;
    if (!this.hero) {
      this.hero = await loadImage(`${SHARED_ASSETS.ember}/ember-scintilla.png`);
    }
    return probed;
  }

  show({ progress, selectedId, reducedMotion, handlers } = {}) {
    if (!this.el || !this.manifest) return false;
    this._handlers = handlers || {};
    this.progress = progress;
    this.life.sync(this.progress, this.clock);
    this.reducedMotion = prefersReducedMotion(reducedMotion);
    this.el.classList.toggle('wm-reduced-motion', this.reducedMotion);
    this.selectedId = selectedId || progress?.playableId || progress?.nodes?.[0]?.id || null;
    this.el.hidden = false;
    this._buildNodes();
    this._syncPanel();
    this._layout();
    this._ensureParticles();
    this.running = true;
    this.last = 0;
    window.removeEventListener('keydown', this._onKey);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    window.addEventListener('keydown', this._onKey);
    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);
    this._schedule();
    const selected = this.ui.nodes.querySelector(`[data-node-id="${this.selectedId}"]`);
    selected?.focus?.({ preventScroll: true });
    return true;
  }

  hide() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.last = 0;
    window.removeEventListener('keydown', this._onKey);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    if (this.el) this.el.hidden = true;
  }

  setProgress(progress, selectedId = this.selectedId) {
    this.progress = progress;
    this.life.sync(this.progress, this.clock);
    if (selectedId) this.selectedId = selectedId;
    if (!this.isVisible()) return;
    this._buildNodes();
    this._syncPanel();
    this._layout();
  }

  setReducedMotion(value) {
    this.reducedMotion = prefersReducedMotion(value);
    this.el?.classList.toggle('wm-reduced-motion', this.reducedMotion);
    if (this.reducedMotion && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    this._draw();
    this._schedule();
  }

  destroy() {
    this.hide();
    this.el?.replaceChildren();
  }

  _buildNodes() {
    if (!this.ui?.nodes || !this.progress) return;
    this.ui.nodes.replaceChildren();
    for (const node of this.progress.nodes) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'wm-node';
      button.dataset.nodeId = node.id;
      button.setAttribute('aria-label', `${node.number} ${node.mapTitle}. ${node.statusText}`);
      if (node.y >= 0.68) button.classList.add('wm-label-above');
      button.innerHTML = `<span class="wm-node-label">${node.number}</span>`;
      button.addEventListener('click', () => this._select(node.id, { focus: true }));
      button.addEventListener('pointerenter', () => this.game?.audio?.uiHover?.());
      button.addEventListener('focus', () => {
        button.classList.add('wm-focused');
        this._select(node.id, { focus: false });
      });
      button.addEventListener('blur', () => button.classList.remove('wm-focused'));
      this.ui.nodes.append(button);
    }
  }

  _select(id, { focus = false } = {}) {
    if (!this.progress?.nodes?.some((node) => node.id === id)) return;
    this.selectedId = id;
    this._syncPanel();
    this._layout();
    if (focus) this.game?.audio?.uiConfirm?.();
    this._handlers.onInspect?.(id);
  }

  _selectedNode() {
    return this.progress?.nodes?.find((node) => node.id === this.selectedId) || this.progress?.nodes?.[0] || null;
  }

  _syncPanel() {
    const node = this._selectedNode();
    if (!node || !this.ui) return;
    const copy = inspectCopy(node, node);
    this.ui.title.textContent = this.progress.title || 'Foresta dei Sussurri';
    this.ui.count.textContent = `${this.progress.completedCount} / ${this.progress.totalCount} completati`;
    this.ui.panelTitle.textContent = `${node.number} · ${copy.title}`;
    this.ui.panelBody.textContent = node.description || '';
    const extras = [];
    extras.push(node.statusText);
    if (node.registered && Number.isFinite(node.flames)) extras.push(`${node.flames} santuari`);
    if (node.registered && Number.isFinite(node.difficulty)) extras.push(`Difficoltà ${node.difficulty}`);
    this.ui.panelStatus.textContent = extras.join(' · ');
    this.ui.play.textContent = copy.action;
    this.ui.play.disabled = !copy.launchable;
    this.ui.play.setAttribute('aria-disabled', copy.launchable ? 'false' : 'true');
    const memoryBtn = this.ui.memory;
    if (copy.memoryId) {
      memoryBtn.hidden = false;
      memoryBtn.textContent = node.memoryViewed ? 'Rivedi ricordo' : 'Riprova ricordo';
    } else {
      memoryBtn.hidden = true;
    }
    for (const button of this.ui.nodes.querySelectorAll('.wm-node')) {
      button.classList.toggle('wm-selected', button.dataset.nodeId === node.id);
    }
    syncMapSkin(this.el, this.ui, this.progress, node);
  }

  _confirmPlay() {
    const node = this._selectedNode();
    if (!node?.launchable) return;
    this.game?.audio?.uiConfirm?.();
    this._handlers.onPlay?.(node.id);
  }

  _confirmMemory() {
    const node = this._selectedNode();
    if (!node?.memoryId) return;
    this.game?.audio?.uiConfirm?.();
    this._handlers.onReplayMemory?.(node.memoryId);
  }

  _handleKey(event) {
    if (!this.isVisible()) return;
    if (event.code === 'Escape') {
      event.preventDefault();
      this.game?.audio?.uiCancel?.();
      this._handlers.onBack?.();
      return;
    }
    const nodes = this.progress?.nodes || [];
    if (!nodes.length) return;
    const index = Math.max(0, nodes.findIndex((node) => node.id === this.selectedId));
    let next = null;
    if (event.code === 'ArrowRight' || event.code === 'ArrowDown') next = nodes[Math.min(nodes.length - 1, index + 1)];
    if (event.code === 'ArrowLeft' || event.code === 'ArrowUp') next = nodes[Math.max(0, index - 1)];
    if (next) {
      event.preventDefault();
      this._select(next.id);
      this.ui.nodes.querySelector(`[data-node-id="${next.id}"]`)?.focus?.({ preventScroll: true });
      return;
    }
    if ((event.code === 'Enter' || event.code === 'Space') && event.target?.classList?.contains('wm-node')) {
      event.preventDefault();
      this._select(event.target.dataset.nodeId, { focus: true });
    }
  }

  _layout() {
    if (!this.el || !this.canvas || !this.progress) return;
    const rect = this.el.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(1, rect.width);
    const cssH = Math.max(1, rect.height);
    this.canvas.width = Math.max(1, Math.round(cssW * dpr));
    this.canvas.height = Math.max(1, Math.round(cssH * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._view = { cssW, cssH };
    const imgW = this.manifest.background.width;
    const imgH = this.manifest.background.height;
    this._fitReduced = false;
    this._fit = containFit(cssW, cssH, imgW, imgH);
    const visual = this.manifest.presentation?.nodeVisualSize || 64;
    let hitPx = Math.max(44, visual * (cssW / LOGICAL_W));
    const panel = this.el.querySelector('.wm-panel');
    if (panel) {
      const host = this.el.getBoundingClientRect();
      const panelBox = panel.getBoundingClientRect();
      const panelTop = panelBox.top - host.top;
      let overlaps = false;
      for (const node of this.progress.nodes) {
        const pos = imageToScreen(node.x, node.y, this._fit);
        if (pos.y + hitPx * 0.5 > panelTop - 4) overlaps = true;
      }
      if (overlaps) {
        const availableHeight = Math.max(1, panelTop - 8);
        this._fit = containFit(cssW, availableHeight, imgW, imgH);
        this._fitReduced = true;
        hitPx = Math.max(44, visual * (this._fit.width / LOGICAL_W));
      }
    }
    for (const node of this.progress.nodes) {
      const button = this.ui.nodes.querySelector(`[data-node-id="${node.id}"]`);
      if (!button) continue;
      const pos = imageToScreen(node.x, node.y, this._fit);
      button.style.left = `${pos.x}px`;
      button.style.top = `${pos.y}px`;
      button.style.width = `${hitPx}px`;
      button.style.height = `${hitPx}px`;
    }
    this._draw();
  }

  _ensureParticles() {
    if (this.particles.length) return;
    this.particles = Array.from({ length: PARTICLE_CAP }, (_, i) => ({
      x: (i * 0.137) % 1,
      y: (i * 0.271) % 1,
      r: 0.7 + (i % 4) * 0.35,
      phase: i * 1.7,
      drift: 6 + (i % 5),
      leaf: false,
    }));
  }

  _handleVisibility() {
    if (!this.running) return;
    if (document.hidden) {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.last = 0;
      return;
    }
    this._schedule();
  }

  _schedule() {
    if (!this.running || this.raf || document.hidden) return;
    if (this.reducedMotion) {
      this._draw();
      return;
    }
    this.raf = requestAnimationFrame((t) => this._frame(t));
  }

  _frame(now) {
    this.raf = 0;
    if (!this.running) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;
    this.clock += dt;
    this._draw();
    this._schedule();
  }

  _drawMedal(ctx, node, pos) {
    const frames = this.manifest.nodeAtlas.frames;
    const frame = frames[node.medal] || frames.locked;
    const [sx, sy, sw, sh] = frame.rect;
    const [px, py] = frame.pivot;
    const visual = this.manifest.presentation?.nodeVisualSize || 64;
    const scaleX = this._fitReduced ? this._fit.width / LOGICAL_W : this._view.cssW / LOGICAL_W;
    const medalScale = (visual / 512) * scaleX;
    const dw = sw * medalScale;
    const dh = sh * medalScale;
    ctx.save();
    if (node.status === 'planned') ctx.globalAlpha = 0.72;
    ctx.drawImage(this.atlas, sx, sy, sw, sh, pos.x - px * medalScale, pos.y - py * medalScale, dw, dh);
    ctx.restore();
    if (node.boss && node.status !== 'available') {
      ctx.save();
      ctx.fillStyle = node.status === 'completed' ? 'rgba(255, 215, 107, 0.9)' : 'rgba(180, 190, 210, 0.9)';
      ctx.beginPath();
      ctx.arc(pos.x + 16 * medalScale * 4, pos.y + 16 * medalScale * 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawEmber(ctx) {
    const reachableId = this.progress?.reachableId;
    const node = this.progress?.nodes?.find((item) => item.id === reachableId);
    if (!node) return;
    const pos = imageToScreen(node.x, node.y, this._fit);
    const scaleY = this._fitReduced ? this._fit.height / LOGICAL_H : this._view.cssH / LOGICAL_H;
    const heroHeight = (this.manifest.presentation?.heroHeight || 43) * scaleY;
    const offsetY = (this.manifest.presentation?.heroOffsetY || -36) * scaleY;
    const manifest = this.game?.assets?.manifest;
    const sheet = manifest?.lightForms?.['1'];
    const frames = manifest?.sheets?.[sheet]?.frames || [];
    const idle = manifest?.animations?.idle || { frames: [0, 1, 2, 3], fps: EMBER_FPS };
    const valid = (idle.frames || []).filter((index) => frames[index]);
    if (!this.hero || !valid.length) return;
    const fps = idle.fps || EMBER_FPS;
    const frameIndex = this.reducedMotion ? valid[0] : valid[Math.floor(this.clock * fps) % valid.length];
    const frame = frames[frameIndex];
    if (!frame) return;
    const bodyH = frame.bodyBounds?.h || frame.h;
    const scale = heroHeight / Math.max(1, bodyH);
    const dx = pos.x - frame.pivot.x * scale;
    const dy = pos.y + offsetY - frame.pivot.y * scale;
    ctx.drawImage(this.hero, frame.x, frame.y, frame.w, frame.h, dx, dy, frame.w * scale, frame.h * scale);
  }

  _drawRoutes(ctx) {
    this.life.drawRoutes(ctx, this._fit, this.clock, this.reducedMotion);
  }

  _drawLighting(ctx) {
    const fit = this._fit;
    ctx.save();
    ctx.beginPath();
    ctx.rect(fit.left, fit.top, fit.width, fit.height);
    ctx.clip();
    for (const node of this.progress.nodes) {
      const pos = imageToScreen(node.x, node.y, fit);
      const reached = node.status === 'available' || node.status === 'completed';
      const radius = Math.max(fit.width, fit.height) * (node.completed ? 0.16 : 0.13);
      if (!reached) {
        const dim = ctx.createRadialGradient(pos.x, pos.y, radius * 0.15, pos.x, pos.y, radius);
        dim.addColorStop(0, 'rgba(28, 22, 58, 0.08)');
        dim.addColorStop(1, 'rgba(22, 18, 52, 0.42)');
        ctx.fillStyle = dim;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (node.completed) {
        const glow = ctx.createRadialGradient(pos.x, pos.y, 6, pos.x, pos.y, radius * 0.7);
        glow.addColorStop(0, 'rgba(255, 196, 96, 0.2)');
        glow.addColorStop(1, 'rgba(255, 196, 96, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const unreached = this.progress.nodes.filter((node) => node.status === 'planned' || node.status === 'locked');
    if (unreached.length) {
      ctx.fillStyle = 'rgba(18, 16, 42, 0.16)';
      ctx.fillRect(fit.left, fit.top, fit.width, fit.height);
    }
    ctx.restore();
  }

  _drawParticles(ctx) {
    const fit = this._fit;
    ctx.save();
    ctx.beginPath();
    ctx.rect(fit.left, fit.top, fit.width, fit.height);
    ctx.clip();
    const t = this.reducedMotion ? 0 : this.clock;
    for (const p of this.particles) {
      const x = fit.left + ((p.x + Math.sin(t * 0.21 + p.phase) * 0.02 + 1) % 1) * fit.width;
      const y = fit.top + ((p.y - (this.reducedMotion ? 0 : (t * p.drift * 0.012) % 1) + 1) % 1) * fit.height;
      ctx.globalAlpha = this.reducedMotion ? 0.18 : 0.16 + 0.12 * (0.5 + 0.5 * Math.sin(t * 1.1 + p.phase));
      ctx.fillStyle = p.leaf ? '#c9e7b0' : '#ffe7a0';
      ctx.beginPath();
      ctx.ellipse(x, y, p.r, p.leaf ? p.r * 0.55 : p.r, p.phase, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _draw() {
    if (!this.ctx || !this._view || !this.manifest || !this.progress) return;
    const ctx = this.ctx;
    const { cssW, cssH } = this._view;
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = '#070914';
    ctx.fillRect(0, 0, cssW, cssH);
    if (this.background) {
      ctx.drawImage(this.background, this._fit.left, this._fit.top, this._fit.width, this._fit.height);
    }
    this._drawLighting(ctx);
    this.life.drawEnvironment(ctx, this._fit, this.clock, this.reducedMotion);
    this._drawRoutes(ctx);
    this._drawParticles(ctx);
    for (const node of this.progress.nodes) {
      const pos = imageToScreen(node.x, node.y, this._fit);
      this.life.drawNodeAura(ctx, node, pos, this._fit, this.clock, this.reducedMotion,
        this.manifest.presentation?.nodeVisualSize || 64);
      this._drawMedal(ctx, node, pos);
    }
    this._drawSelection(ctx);
    this._drawEmber(ctx);
  }

  _drawSelection(ctx) {
    const node = this._selectedNode();
    if (!node || !this._fit || !this._view) return;
    const pos = imageToScreen(node.x, node.y, this._fit);
    this.life.drawSelection(ctx, node, pos, this._fit, this.clock, this.reducedMotion,
      this.manifest.presentation?.nodeVisualSize || 64);
  }
}
