const STATE_ORDER = ['dormant', 'ignition', 'active'];

const DEFAULT_ANIMS = {
  dormant: { frames: [0, 1, 2, 3, 4, 5], fps: 4, loop: true },
  ignition: { frames: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], fps: 12, loop: false },
  active: { frames: [18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29], fps: 12, loop: true },
};

export class SanctuaryAnimator {
  constructor(phase = 0) {
    this.reset(phase);
  }

  reset(phase = 0) {
    this.state = 'dormant';
    this.time = phase;
    this.frameIndex = 0;
    this.ignited = false;
    this.clipDone = false;
    this.prevState = 'dormant';
    this.crossfade = 1;
  }

  beginIgnition() {
    if (this.ignited || this.state !== 'dormant') return false;
    this.ignited = true;
    this._enter('ignition');
    return true;
  }

  settleActive() {
    this.ignited = true;
    this.state = 'active';
    this.prevState = 'active';
    this.time = 0;
    this.clipDone = false;
    this.crossfade = 1;
    this.frameIndex = 18;
  }

  update(dt, manifest) {
    this.time += dt;
    this.crossfade = Math.min(1, this.crossfade + dt / 0.16);

    const anim = animOf(manifest, this.state);
    this.frameIndex = pickFrame(anim, this.time);
    this.clipDone = clipFinished(anim, this.time);

    if (this.state === 'ignition' && this.clipDone) {
      this._enter('active');
    }
  }

  blend(manifest) {
    return frameBlend(animOf(manifest, this.state), this.time);
  }

  ignitionProgress(manifest) {
    if (this.state === 'dormant') return 0;
    if (this.state === 'active') return 1;
    const duration = clipDuration(animOf(manifest, 'ignition'));
    return Math.max(0, Math.min(1, this.time / Math.max(0.001, duration)));
  }

  _enter(state) {
    if (!STATE_ORDER.includes(state)) return;
    this.prevState = this.state;
    this.state = state;
    this.time = 0;
    this.clipDone = false;
    this.crossfade = 0;
  }
}

export function clipDuration(anim) {
  if (!anim?.frames?.length) return 0;
  return anim.frames.length / (anim.fps || 8);
}

function animOf(manifest, state) {
  return manifest?.animations?.[state] || DEFAULT_ANIMS[state] || DEFAULT_ANIMS.dormant;
}

function pickFrame(anim, time) {
  const frames = anim.frames;
  const fps = anim.fps || 8;
  if (anim.loop) return frames[Math.floor(time * fps) % frames.length];
  const idx = Math.min(frames.length - 1, Math.floor(time * fps));
  return frames[idx];
}

function clipFinished(anim, time) {
  if (anim.loop) return false;
  return time >= clipDuration(anim);
}

function frameBlend(anim, time) {
  const frames = anim.frames;
  const fps = anim.fps || 8;
  const t = time * fps;
  if (anim.loop) {
    const i = Math.floor(t);
    const raw = t - i;
    return {
      frameA: frames[((i % frames.length) + frames.length) % frames.length],
      frameB: frames[(((i + 1) % frames.length) + frames.length) % frames.length],
      blend: smoothstep(raw),
    };
  }
  const i = Math.min(frames.length - 1, Math.max(0, Math.floor(t)));
  const next = Math.min(frames.length - 1, i + 1);
  const raw = next === i ? 0 : Math.min(1, t - i);
  return {
    frameA: frames[i],
    frameB: frames[next],
    blend: smoothstep(raw),
  };
}

function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}
