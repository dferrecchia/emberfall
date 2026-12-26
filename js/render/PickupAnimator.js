export class PickupAnimator {
  constructor(phase = 0) {
    this.reset(phase);
  }

  reset(phase = 0) {
    this.state = 'idle';
    this.time = phase;
    this.frameIndex = 0;
    this.clipDone = false;
    this.visualDone = false;
  }

  playCollect(sheet) {
    if (this.state !== 'idle') return;
    this.state = 'collect';
    this.time = 0;
    this.clipDone = false;
    this.frameIndex = sheet?.animations?.collect?.frames?.[0] ?? 6;
  }

  update(dt, sheet) {
    if (!sheet || this.visualDone) return;
    this.time += dt;
    const anim = sheet.animations[this.state] || sheet.animations.idle;
    this.frameIndex = this._pickFrame(anim);
    this.clipDone = this._clipFinished(anim);

    if (this.state === 'collect' && this.clipDone) {
      this.state = 'absorb';
      this.time = 0;
      this.clipDone = false;
      this.frameIndex = sheet.animations.absorb.frames[0];
      return;
    }

    if (this.state === 'absorb' && this.clipDone) {
      this.state = 'done';
      this.visualDone = true;
    }
  }

  _pickFrame(anim) {
    const frames = anim.frames;
    const fps = anim.fps || 8;
    if (anim.loop) return frames[Math.floor(this.time * fps) % frames.length];
    const idx = Math.min(frames.length - 1, Math.floor(this.time * fps));
    return frames[idx];
  }

  _clipFinished(anim) {
    if (anim.loop) return false;
    return this.time >= anim.frames.length / (anim.fps || 8);
  }
}
