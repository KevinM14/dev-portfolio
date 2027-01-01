// Token bucket: allows short bursts, then holds callers to a steady rate.
// Tokens are topped up when the bucket is read, so no timer is needed.

export class TokenBucket {
  #tokens;
  #updatedAt;

  /**
   * @param {object} opts
   * @param {number} opts.capacity  largest burst allowed
   * @param {number} opts.refillPerSecond  steady rate once the burst is used
   * @param {() => number} [opts.now]  clock in milliseconds; replaced in tests
   */
  constructor({ capacity, refillPerSecond, now = () => performance.now() }) {
    if (!(capacity > 0) || !(refillPerSecond > 0)) {
      throw new RangeError("capacity and refillPerSecond must be positive");
    }
    this.capacity = capacity;
    this.refillPerSecond = refillPerSecond;
    this.now = now;
    this.#tokens = capacity;
    this.#updatedAt = now();
  }

  get tokens() {
    const time = this.now();
    const elapsed = Math.max(0, time - this.#updatedAt) / 1000;
    this.#tokens = Math.min(this.capacity, this.#tokens + elapsed * this.refillPerSecond);
    this.#updatedAt = time;
    return this.#tokens;
  }

  /** Spend one token. Returns false, and spends nothing, when none is left. */
  tryTake() {
    if (this.tokens < 1) return false;
    this.#tokens -= 1;
    return true;
  }
}
