// Keyboard and pointer input manager: WASD/Arrows movement, Shift sprint,
// E interact/mount, M/Tab full map, J journal, P pause, N mute, mouse lantern aim & click waypoint.

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouseX = 640;
    this.mouseY = 360;
    this.clickEvent = null;

    this._onKeyDown = (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
      }
      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.canvas.width;
      this.mouseY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.canvas.height;
    };

    this._onMouseDown = (e) => {
      if (e.button !== 0) return;
      this._onMouseMove(e);
      this.clickEvent = { x: this.mouseX, y: this.mouseY };
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
  }

  getMoveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  isSprinting() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  consumePress(codes) {
    const list = Array.isArray(codes) ? codes : [codes];
    for (const c of list) {
      if (this.justPressed.has(c)) {
        this.justPressed.delete(c);
        return true;
      }
    }
    return false;
  }

  consumeClick() {
    const ev = this.clickEvent;
    this.clickEvent = null;
    return ev;
  }

  endFrame() {
    this.justPressed.clear();
    this.clickEvent = null;
  }
}
