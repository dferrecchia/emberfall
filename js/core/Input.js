const GAME_KEYS = new Set([
  'KeyA', 'KeyD', 'KeyW', 'KeyX', 'KeyC', 'KeyP',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'Escape',
]);

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.chargeHeld = false;
    this.enabled = true;
    this._onKeyDown = (e) => this._handleDown(e);
    this._onKeyUp = (e) => this._handleUp(e);
    this._onBlur = () => this._handleBlur();
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  _isPauseKey(code) {
    return code === 'KeyP' || code === 'Escape';
  }

  _handleDown(e) {
    if (!GAME_KEYS.has(e.code)) return;
    if (!this.enabled) {
      if (!this._isPauseKey(e.code) || e.repeat) return;
      this.down.add(e.code);
      this.pressed.add(e.code);
      return;
    }
    e.preventDefault();
    if (e.repeat && this.down.has(e.code)) return;
    this.down.add(e.code);
    this.pressed.add(e.code);
    if (e.code === 'KeyX') this.chargeHeld = true;
  }

  _handleUp(e) {
    if (!GAME_KEYS.has(e.code)) return;
    if (!this.enabled) {
      if (!this._isPauseKey(e.code)) return;
      this.down.delete(e.code);
      this.released.add(e.code);
      return;
    }
    e.preventDefault();
    this.down.delete(e.code);
    this.released.add(e.code);
    if (e.code === 'KeyX') this.chargeHeld = false;
  }

  _handleBlur() {
    this.clearAll();
    this.blurred = true;
  }

  consumeBlur() {
    const flag = this.blurred;
    this.blurred = false;
    return flag;
  }

  clearAll() {
    this.down.clear();
    this.pressed.clear();
    this.released.clear();
    this.chargeHeld = false;
  }

  endFrame() {
    this.pressed.clear();
    this.released.clear();
  }

  isDown(code) {
    return this.enabled && this.down.has(code);
  }

  wasPressed(code) {
    return this.enabled && this.pressed.has(code);
  }

  wasReleased(code) {
    return this.released.has(code);
  }

  axisX() {
    let x = 0;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    return x;
  }

  jumpHeld() {
    return this.isDown('Space') || this.isDown('ArrowUp') || this.isDown('KeyW');
  }

  jumpPressed() {
    return this.wasPressed('Space') || this.wasPressed('ArrowUp') || this.wasPressed('KeyW');
  }

  pausePressed() {
    return this.pressed.has('KeyP') || this.pressed.has('Escape');
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
