export class CheckpointAura {
  constructor() {
    this.reset();
  }

  reset() {
    this.flameId = null;
    this.mode = null;
    this.time = 0;
    this.alpha = 1;
    this.previous = null;
    this.respawn = null;
  }

  register(flameId, manifest) {
    if (!flameId) return;
    if (this.flameId && this.flameId !== flameId) {
      this.previous = { flameId: this.flameId, alpha: this.alpha, mode: 'active', time: this.time };
    }
    this.flameId = flameId;
    this.mode = 'activation';
    this.time = 0;
    this.alpha = 1;
    this.activationDuration = manifest?.animations?.activation?.duration ?? 0.68;
  }

  playRespawn(x, y) {
    this.respawn = { x, y, time: 0 };
  }

  update(dt, manifest) {
    const activation = manifest?.animations?.activation?.duration ?? 0.68;
    const respawnDur = manifest?.animations?.respawn?.duration ?? 0.48;

    if (this.mode === 'activation') {
      this.time += dt;
      if (this.time >= activation) {
        this.mode = 'active';
        this.time = 0;
      }
    } else if (this.mode === 'active') {
      this.time += dt;
    }

    if (this.previous) {
      this.previous.alpha = Math.max(0, this.previous.alpha - dt / 0.45);
      this.previous.time += dt;
      if (this.previous.alpha <= 0) this.previous = null;
    }

    if (this.respawn) {
      this.respawn.time += dt;
      if (this.respawn.time >= respawnDur) this.respawn = null;
    }
  }
}
