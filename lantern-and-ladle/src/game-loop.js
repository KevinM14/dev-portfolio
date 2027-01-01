// Fixed-timestep game loop.
//
// Game logic runs at a steady 60 updates per second no matter the display's
// refresh rate, so customers walk at the same speed on every device. Rendering
// happens once per animation frame and gets an `alpha` value for smoothing.

export class GameLoop {
  /**
   * @param {object} opts
   * @param {(dt: number) => void} opts.update  advance the game by dt seconds
   * @param {(alpha: number) => void} opts.render  draw; alpha is 0..1 between updates
   * @param {number} [opts.stepHz=60]
   */
  constructor({ update, render, stepHz = 60 }) {
    this.update = update;
    this.render = render;
    this.step = 1 / stepHz;
    this.maxFrame = 0.25; // never simulate more than this per frame (tab was hidden, etc.)
    this.acc = 0;
    this.last = 0;
    this.running = false;
    this.rafId = 0;
    this.frame = this.frame.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  /** Runs one browser frame. Public so it can be tested with fake timestamps. */
  frame(nowMs) {
    if (!this.running) return;
    const elapsed = Math.min((nowMs - this.last) / 1000, this.maxFrame);
    this.last = nowMs;
    this.acc += elapsed;

    while (this.acc >= this.step) {
      this.update(this.step);
      this.acc -= this.step;
    }
    this.render(this.acc / this.step);
    this.rafId = requestAnimationFrame(this.frame);
  }
}
