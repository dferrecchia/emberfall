const REF_SPEED = {
  ombretto: 46,
  guscio: 28,
  pipistrello: 52,
  spettro: 36,
};

export class EnemyAnimator {
  constructor(type, refSpeed) {
    this.type = type;
    this.refSpeed = refSpeed;
    this.reset();
  }

  reset() {
    this.state = 'move';
    this.time = 0;
    this.frameIndex = 6;
    this.clipDone = false;
    this.fade = 1;
    this.visualDone = false;
    this.hurtLeft = 0;
    this.specialLeft = 0;
    this.specialCool = 0.4 + Math.random() * 0.8;
  }

  playHurt() {
    if (this.state === 'defeat') return;
    this.hurtLeft = 0.4;
    this._enter('hurt');
  }

  playSpecial() {
    if (this.state === 'defeat' || this.state === 'hurt' || this.specialLeft > 0) return;
    this.specialLeft = 0.5;
    this.specialCool = 1.6 + Math.random() * 1.1;
    this._enter('special');
  }

  playDefeat() {
    this.hurtLeft = 0;
    this.specialLeft = 0;
    this.visualDone = false;
    this.fade = 1;
    this._enter('defeat');
  }

  update(dt, enemy, sheet) {
    if (!sheet) return;
    this.hurtLeft = Math.max(0, this.hurtLeft - dt);
    this.specialLeft = Math.max(0, this.specialLeft - dt);
    this.specialCool = Math.max(0, this.specialCool - dt);

    const next = this._resolve(enemy);
    if (next !== this.state) this._enter(next);

    this.time += dt;
    const anim = sheet.animations[this.state] || sheet.animations.move;
    this.frameIndex = this._pickFrame(enemy, anim);
    this.clipDone = this._clipFinished(anim);

    if (this.state === 'defeat') {
      const duration = clipDuration(anim);
      if (this.time >= duration) {
        const fadeT = (this.time - duration) / 0.28;
        this.fade = Math.max(0, 1 - fadeT);
        if (this.fade <= 0) this.visualDone = true;
      }
    } else {
      this.fade = 1;
    }
  }

  _resolve(enemy) {
    if (!enemy.alive) return 'defeat';
    if (this.hurtLeft > 0) return 'hurt';
    if (this.specialLeft > 0) return 'special';
    if (enemy.moving) return 'move';
    return 'idle';
  }

  _enter(state) {
    this.state = state;
    this.time = 0;
    this.clipDone = false;
  }

  _pickFrame(enemy, anim) {
    const frames = anim.frames;
    const fps = this._fps(enemy, anim);
    if (anim.loop) {
      return frames[Math.floor(this.time * fps) % frames.length];
    }
    const idx = Math.min(frames.length - 1, Math.floor(this.time * fps));
    return frames[idx];
  }

  _fps(enemy, anim) {
    const base = anim.fps || 8;
    if (this.state !== 'move') return base;
    const ref = this.refSpeed || REF_SPEED[this.type] || enemy.speed || 40;
    const speed = Math.max(8, enemy.speed || ref);
    return base * Math.max(0.72, Math.min(1.35, speed / ref));
  }

  _clipFinished(anim) {
    if (anim.loop) return false;
    return this.time >= clipDuration(anim);
  }
}

function clipDuration(anim) {
  const fps = anim.fps || 8;
  return anim.frames.length / fps;
}
