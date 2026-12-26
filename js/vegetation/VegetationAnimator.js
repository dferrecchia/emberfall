/**
 * Reusable clip player for vegetation instances.
 * Uses delta time, optional looping, reverse playback and frame blending.
 */

export function clipDuration(anim) {
  if (!anim?.frames?.length) return 0;
  return anim.frames.length / Math.max(0.001, anim.fps || 8);
}

export function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export function easeInOut(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2;
}

export class VegetationAnimator {
  constructor(phase = 0) {
    this.reset(phase);
  }

  reset(phase = 0) {
    this.state = 'dormant';
    this.time = phase;
    this.phase = phase;
    this.frameIndex = 0;
    this.clipDone = false;
    this.prevState = 'dormant';
    this.crossfade = 1;
    this.reverse = false;
    this.loopTime = phase;
  }

  play(state, options = {}) {
    const reverse = Boolean(options.reverse);
    if (this.state === state && this.reverse === reverse && !options.restart) return false;
    this.prevState = this.state;
    this.state = state;
    this.reverse = reverse;
    this.time = reverse ? Number.POSITIVE_INFINITY : 0;
    this.clipDone = false;
    this.crossfade = 0;
    return true;
  }

  update(dt, animations) {
    this.loopTime += dt;
    this.crossfade = Math.min(1, this.crossfade + dt / 0.18);

    const anim = animations?.[this.state];
    if (!anim?.frames?.length) {
      this.frameIndex = 0;
      this.clipDone = true;
      return;
    }

    const duration = clipDuration(anim);
    if (this.reverse && this.time === Number.POSITIVE_INFINITY) {
      this.time = duration;
    }

    if (this.reverse) this.time = Math.max(0, this.time - dt);
    else this.time += dt;

    this.frameIndex = pickFrame(anim, this.reverse ? Math.max(0, duration - this.time) : this.time);
    if (anim.loop) {
      this.clipDone = false;
    } else if (this.reverse) {
      this.clipDone = this.time <= 0;
    } else {
      this.clipDone = this.time >= duration;
    }
  }

  blend(animations) {
    const anim = animations?.[this.state];
    if (!anim?.frames?.length) {
      return { frameA: 0, frameB: 0, blend: 0 };
    }
    const time = this.reverse
      ? Math.max(0, clipDuration(anim) - this.time)
      : this.time;
    return frameBlend(anim, time);
  }

  progress(animations) {
    const anim = animations?.[this.state];
    const duration = clipDuration(anim);
    if (duration <= 0) return 1;
    if (anim.loop) return (this.time % duration) / duration;
    if (this.reverse) return 1 - Math.max(0, Math.min(1, this.time / duration));
    return Math.max(0, Math.min(1, this.time / duration));
  }
}

export function pickFrame(anim, time) {
  const frames = anim.frames;
  const fps = anim.fps || 8;
  if (anim.loop) return frames[Math.floor(Math.max(0, time) * fps) % frames.length];
  const idx = Math.min(frames.length - 1, Math.max(0, Math.floor(Math.max(0, time) * fps)));
  return frames[idx];
}

export function frameBlend(anim, time) {
  const frames = anim.frames;
  const fps = anim.fps || 8;
  const t = Math.max(0, time) * fps;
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

export function loopBlend(anim, loopTime) {
  if (!anim?.frames?.length) return { frameA: 0, frameB: 0, blend: 0 };
  return frameBlend({ ...anim, loop: true }, loopTime);
}
