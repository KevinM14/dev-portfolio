import assert from "node:assert/strict";
import { test } from "node:test";
import { TokenBucket } from "../docs/js/rate-limiter.js";

function setup() {
  const clock = { time: 0 };
  return { clock, bucket: new TokenBucket({ capacity: 3, refillPerSecond: 2, now: () => clock.time }) };
}

test("allows a full burst, then blocks", () => {
  const { bucket } = setup();
  assert.deepEqual([1, 2, 3, 4].map(() => bucket.tryTake()), [true, true, true, false]);
});

test("refills at the steady rate", () => {
  const { clock, bucket } = setup();
  for (let i = 0; i < 3; i += 1) bucket.tryTake();
  clock.time = 499;
  assert.equal(bucket.tryTake(), false);
  clock.time = 500;
  assert.equal(bucket.tryTake(), true);
});

test("never holds more than its capacity", () => {
  const { clock, bucket } = setup();
  clock.time = 60_000;
  assert.equal(bucket.tokens, 3);
});

test("rejects settings that could never allow a request", () => {
  assert.throws(() => new TokenBucket({ capacity: 0, refillPerSecond: 1 }), RangeError);
});
