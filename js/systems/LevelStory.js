/**
 * Forest-01 narrative cues. Presentation only: never changes gameplay rules.
 */
export function matchesStoryCondition(condition = {}, context = {}) {
  if (condition.freshEntry != null && Boolean(context.freshEntry) !== Boolean(condition.freshEntry)) {
    return false;
  }
  if (condition.newlyLit != null && Boolean(context.newlyLit) !== Boolean(condition.newlyLit)) {
    return false;
  }
  if (condition.portalCrossed != null && Boolean(context.portalCrossed) !== Boolean(condition.portalCrossed)) {
    return false;
  }
  if (condition.litCount != null && Number(context.litCount) !== Number(condition.litCount)) {
    return false;
  }
  return true;
}

export class LevelStory {
  constructor() {
    this.data = null;
    this.seen = new Set();
    this.queue = [];
    this.active = null;
    this.phase = 'idle';
    this.timer = 0;
    this.completeText = null;
  }

  get presentation() {
    return this.data?.narrativePresentation || {
      blocking: false,
      startDelayMs: 900,
      durationMs: 3800,
      fadeMs: 250,
      avoidHud: true,
      oneMessageAtATime: true,
    };
  }

  load(data) {
    this.data = data && data.levelId ? data : null;
    this.resetRun();
  }

  resetRun() {
    this.seen.clear();
    this.completeText = null;
    this.cancel();
  }

  cancel() {
    this.queue = [];
    this.active = null;
    this.phase = 'idle';
    this.timer = 0;
  }

  emit(event, context = {}) {
    if (!this.data?.events) return null;
    let completion = null;
    for (const entry of this.data.events) {
      if (entry.event !== event) continue;
      if (entry.oncePerRun && this.seen.has(entry.id)) continue;
      if (!matchesStoryCondition(entry.condition, context)) continue;
      this.seen.add(entry.id);
      if (event === 'levelComplete') {
        this.completeText = entry.text;
        completion = entry.text;
        continue;
      }
      this.queue.push(entry);
    }
    if (this.phase === 'idle') this._advance();
    return completion;
  }

  update(dt) {
    if (this.phase === 'idle') return this.snapshot();
    this.timer -= dt;
    if (this.timer > 0) return this.snapshot();
    if (this.phase === 'delay') {
      this.phase = 'show';
      this.timer = (this.presentation.durationMs || 3800) / 1000;
    } else if (this.phase === 'show') {
      this.phase = 'fade';
      this.timer = (this.presentation.fadeMs || 250) / 1000;
    } else {
      this.active = null;
      this.phase = 'idle';
      this._advance();
    }
    return this.snapshot();
  }

  snapshot() {
    const fadeMs = this.presentation.fadeMs || 250;
    let opacity = 0;
    if (this.active && this.phase === 'show') opacity = 1;
    if (this.active && this.phase === 'fade') opacity = Math.max(0, this.timer / (fadeMs / 1000));
    if (this.active && this.phase === 'delay') opacity = 0;
    return {
      text: this.active?.text || '',
      visible: Boolean(this.active && this.phase !== 'idle' && opacity > 0),
      opacity,
      blocking: false,
    };
  }

  _advance() {
    if (this.active || !this.queue.length) return;
    this.active = this.queue.shift();
    this.phase = 'delay';
    this.timer = (this.presentation.startDelayMs || 0) / 1000;
    if (this.timer <= 0) {
      this.phase = 'show';
      this.timer = (this.presentation.durationMs || 3800) / 1000;
    }
  }
}
