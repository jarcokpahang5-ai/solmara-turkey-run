// Input: keyboard and mouse (and touch taps) for Gobble Run.
// Keys are edge-triggered through `pressed` so a single jump never
// fires twice, while `held` covers ducking and the dash.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onFirstGesture = null;

    window.addEventListener('keydown', (event) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.mouse.clicked = true;
      this.pressed.add('Pointer');
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener('blur', () => this.held.clear());
  }

  jumpPressed() {
    return this.pressed.has('Space') || this.pressed.has('ArrowUp') ||
      this.pressed.has('KeyW') || this.pressed.has('Pointer');
  }

  duckHeld() {
    return this.held.has('ArrowDown') || this.held.has('KeyS');
  }

  dashPressed() {
    return this.pressed.has('ShiftLeft') || this.pressed.has('ShiftRight');
  }

  confirmPressed() {
    return this.pressed.has('Enter') || this.pressed.has('Space') ||
      this.pressed.has('Pointer');
  }

  mutePressed() {
    return this.pressed.has('KeyM');
  }

  pausePressed() {
    return this.pressed.has('KeyP') || this.pressed.has('Escape');
  }

  restartPressed() {
    return this.pressed.has('KeyR');
  }

  // Call once per frame after the game has read the input.
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
