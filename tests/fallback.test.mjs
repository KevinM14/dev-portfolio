import assert from "node:assert/strict";
import { test } from "node:test";
import { FallbackRouter } from "../docs/js/fallback.js";

function setup() {
  const clock = { time: 0 };
  const down = new Set();
  const provider = (name) => ({
    name,
    call: async () => {
      if (down.has(name)) throw new Error("offline");
      return `hello from ${name}`;
    },
  });
  const router = new FallbackRouter([provider("a"), provider("b")], { cooldownMs: 1000, now: () => clock.time });
  return { clock, down, router };
}
const results = ({ steps }) => steps.map((s) => `${s.name} ${s.result}`);

test("uses the first provider when it works", async () => {
  const { router } = setup();
  assert.equal((await router.send("hi")).reply, "hello from a");
});

test("falls back, then skips the failed provider while it rests", async () => {
  const { down, router } = setup();
  down.add("a");
  assert.deepEqual(results(await router.send("hi")), ["a failed", "b answered"]);
  assert.deepEqual(results(await router.send("hi")), ["a skipped", "b answered"]);
});

test("tries a provider again after its cooldown", async () => {
  const { clock, down, router } = setup();
  down.add("a");
  await router.send("hi");
  down.clear();
  clock.time = 1000;
  assert.deepEqual(results(await router.send("hi")), ["a answered"]);
});

test("returns no reply when every provider is down", async () => {
  const { down, router } = setup();
  down.add("a").add("b");
  assert.equal((await router.send("hi")).reply, null);
});
