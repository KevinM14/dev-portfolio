// Quick check of the fixed-step loop with fake timers (no browser needed).
import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};
globalThis.performance ??= { now: () => 0 };

const { GameLoop } = await import("./src/game-loop.js");

test("runs a steady number of updates regardless of frame timing", () => {
  let updates = 0;
  const loop = new GameLoop({ update: () => updates++, render: () => {} });
  loop.running = true;
  loop.last = 0;
  // 1 second in uneven frames: 10 ms, 40 ms, then 950 ms (clamped to 250 ms).
  loop.frame(10);
  loop.frame(50);
  loop.frame(1000);
  // 10 + 40 + 250 = 300 ms of simulated time = 18 steps at 60 Hz.
  assert.equal(updates, 18);
});
