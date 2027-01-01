import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryStore, distanceMeters, handleCheckIn } from "../src/checkin-handler.js";

const ON_SITE = { lat: 0.0005, lng: 0.0005 }; // about 80 m from the fake site
const OFF_SITE = { lat: 0.05, lng: 0.05 };

function punch(body, headers = {}) {
  return new Request("https://example.test/api/punch", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

test("check in then out returns hours", async () => {
  const store = await createMemoryStore();
  let clock = new Date("2026-01-05T08:00:00Z");
  const now = () => clock;

  const inRes = await handleCheckIn(punch({ workerId: "worker-001", pin: "1234", action: "in", ...ON_SITE }), store, now);
  assert.equal(inRes.status, 200);

  clock = new Date("2026-01-05T16:30:00Z");
  const outRes = await handleCheckIn(punch({ workerId: "worker-001", pin: "1234", action: "out", ...ON_SITE }), store, now);
  const body = await outRes.json();
  assert.equal(outRes.status, 200);
  assert.equal(body.hours, 8.5);
});

test("replies in Spanish from the header or explicit lang", async () => {
  const store = await createMemoryStore();
  const res = await handleCheckIn(
    punch({ workerId: "worker-002", pin: "5678", action: "in", ...ON_SITE }, { "accept-language": "es-MX,es;q=0.9" }),
    store,
  );
  assert.match((await res.json()).message, /Entrada registrada/);

  const again = await handleCheckIn(punch({ workerId: "worker-002", pin: "5678", action: "in", lang: "es", ...ON_SITE }), store);
  assert.equal(again.status, 409);
  assert.match((await again.json()).message, /Ya registraste/);
});

test("rejects wrong PIN and unknown worker the same way", async () => {
  const store = await createMemoryStore();
  const a = await handleCheckIn(punch({ workerId: "worker-001", pin: "0000", action: "in", ...ON_SITE }), store);
  const b = await handleCheckIn(punch({ workerId: "worker-999", pin: "1234", action: "in", ...ON_SITE }), store);
  assert.equal(a.status, 401);
  assert.deepEqual(await a.json(), await b.json());
});

test("rejects check-in away from the site", async () => {
  const store = await createMemoryStore();
  const res = await handleCheckIn(punch({ workerId: "worker-001", pin: "1234", action: "in", ...OFF_SITE }), store);
  assert.equal(res.status, 403);
});

test("rejects malformed requests", async () => {
  const store = await createMemoryStore();
  const res = await handleCheckIn(punch({ workerId: "worker-001", action: "nap" }), store);
  assert.equal(res.status, 400);
});

test("distance helper is roughly right", () => {
  const d = distanceMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 0.001 });
  assert.ok(d > 100 && d < 120);
});
