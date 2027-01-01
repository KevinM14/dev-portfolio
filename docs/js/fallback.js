// Try providers in order. One that fails is skipped until its cooldown ends, so
// an outage slows down one request instead of every request.

export class FallbackRouter {
  #restingUntil = new Map();

  /**
   * @param {{name: string, call: (message: string) => Promise<string>}[]} providers
   * @param {{cooldownMs?: number, now?: () => number}} [opts]
   */
  constructor(providers, { cooldownMs = 8000, now = () => performance.now() } = {}) {
    this.providers = providers;
    this.cooldownMs = cooldownMs;
    this.now = now;
  }

  /** Milliseconds until a provider will be tried again; 0 when it's ready. */
  restingFor(name) {
    return Math.max(0, (this.#restingUntil.get(name) ?? 0) - this.now());
  }

  /**
   * @returns {Promise<{reply: string | null, steps: {name: string, result: "answered" | "failed" | "skipped"}[]}>}
   */
  async send(message) {
    const steps = [];
    for (const { name, call } of this.providers) {
      if (this.restingFor(name) > 0) {
        steps.push({ name, result: "skipped" });
        continue;
      }
      try {
        const reply = await call(message);
        steps.push({ name, result: "answered" });
        return { reply, steps };
      } catch {
        this.#restingUntil.set(name, this.now() + this.cooldownMs);
        steps.push({ name, result: "failed" });
      }
    }
    return { reply: null, steps };
  }
}
