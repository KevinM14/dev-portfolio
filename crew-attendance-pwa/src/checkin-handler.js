// Cloudflare Worker: POST /api/punch  { workerId, pin, action: "in"|"out", lat, lng, lang }
//
// The data store is injected, so the same handler runs against Supabase in
// production and an in-memory fake in tests and local demos.
// Everything in createMemoryStore() is fake sample data.

import { pickLang, t } from "./i18n.js";

const MAX_DISTANCE_METERS = 300;

/** Distance between two lat/lng points in meters (haversine formula). */
export function distanceMeters(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** SHA-256 hex digest, available in Workers and Node 20+. */
export async function sha256(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time string compare, so PIN checks don't leak timing. */
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export async function handleCheckIn(request, store, now = () => new Date()) {
  let body;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const lang = pickLang(body?.lang, request.headers.get("accept-language") ?? "");

  const { workerId, pin, action, lat, lng } = body ?? {};
  if (
    typeof workerId !== "string" ||
    typeof pin !== "string" ||
    (action !== "in" && action !== "out") ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return json({ ok: false, message: t(lang, "badRequest") }, 400);
  }

  const worker = await store.getWorker(workerId);
  // Same reply for unknown worker and wrong PIN, so IDs can't be guessed.
  if (!worker || !safeEqual(worker.pinHash, await sha256(`${worker.salt}:${pin}`))) {
    return json({ ok: false, message: t(lang, "badPin") }, 401);
  }

  const site = await store.getSite(worker.siteId);
  if (action === "in" && distanceMeters({ lat, lng }, site) > MAX_DISTANCE_METERS) {
    return json({ ok: false, message: t(lang, "outsideSite") }, 403);
  }

  const open = await store.getOpenShift(workerId);
  const at = now().toISOString();

  if (action === "in") {
    if (open) return json({ ok: false, message: t(lang, "alreadyIn") }, 409);
    await store.openShift({ workerId, siteId: site.id, inAt: at, inLat: lat, inLng: lng });
    return json({ ok: true, message: t(lang, "checkedIn"), at });
  }

  if (!open) return json({ ok: false, message: t(lang, "notIn") }, 409);
  await store.closeShift(open.id, { outAt: at, outLat: lat, outLng: lng });
  const hours = (Date.parse(at) - Date.parse(open.inAt)) / 3_600_000;
  return json({ ok: true, message: t(lang, "checkedOut"), at, hours: Math.round(hours * 100) / 100 });
}

/** In-memory store with fake data for tests and local demos. */
export async function createMemoryStore() {
  const salt = "demo-salt";
  const workers = new Map([
    ["worker-001", { id: "worker-001", siteId: "site-A", salt, pinHash: await sha256(`${salt}:1234`) }],
    ["worker-002", { id: "worker-002", siteId: "site-A", salt, pinHash: await sha256(`${salt}:5678`) }],
  ]);
  // Fake coordinates (open ocean at 0,0), not a real place.
  const sites = new Map([["site-A", { id: "site-A", lat: 0.0, lng: 0.0 }]]);
  const shifts = [];
  let nextId = 1;

  return {
    shifts,
    getWorker: async (id) => workers.get(id) ?? null,
    getSite: async (id) => sites.get(id),
    getOpenShift: async (workerId) => shifts.find((s) => s.workerId === workerId && !s.outAt) ?? null,
    openShift: async (row) => shifts.push({ id: nextId++, ...row }),
    closeShift: async (id, patch) => Object.assign(shifts.find((s) => s.id === id), patch),
  };
}

// Worker entry point. The production build swaps in a Supabase-backed store
// built from env.SUPABASE_URL and env.SUPABASE_SERVICE_KEY (Worker secrets).
let demoStore;
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/api/punch") {
      demoStore ??= await createMemoryStore();
      return handleCheckIn(request, demoStore);
    }
    return new Response("Not found", { status: 404 });
  },
};
