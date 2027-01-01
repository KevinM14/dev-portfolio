[← Back to portfolio](../README.md)

# crew-attendance-pwa

A bilingual (English / Spanish) clock-in app for small work crews. Workers
check in and out from their phones, and admins see hours, late arrivals, and
weekly totals.

## What it does

- **Worker portal.** A big check-in / check-out button, worker ID + PIN login,
  and every message shown in English or Spanish based on the phone's language
  or the worker's choice.
- **Admin portal.** Live view of who is on site, timesheets per worker and per
  week, and CSV export for payroll.
- **Location check.** A check-in is only accepted near the job site.
- **Installable PWA.** Works from the home screen, with an offline shell; failed
  punches are queued and retried when the signal comes back.

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | HTML, CSS, vanilla JS, Web App Manifest, Service Worker |
| API | Cloudflare Workers |
| Database / auth | Supabase (Postgres + row level security) |
| i18n | Small message catalog (`en`, `es`) |
| Tests | Node's built-in test runner |

## Architecture

```
Phone (PWA) ── POST /api/punch ──> Cloudflare Worker ──> Supabase (workers, sites, shifts)
Admin (PWA) ── GET  /api/admin/* ──┘   validates PIN, location, shift state
```

The handler takes its data store as a parameter. Production passes a
Supabase-backed store, and tests pass an in-memory store with fake data. PINs
are stored as salted hashes and compared in constant time. Unknown IDs and
wrong PINs get the same reply so worker IDs can't be guessed.

## Sample files

| File | What it shows |
| --- | --- |
| [`src/checkin-handler.js`](src/checkin-handler.js) | The Worker check-in/out handler and a fake in-memory store |
| [`src/i18n.js`](src/i18n.js) | English and Spanish messages and language detection |
| [`test/checkin-handler.test.js`](test/checkin-handler.test.js) | Tests for the main flows, all with fake data |

## Run it

Needs Node 20 or newer. No install step: the sample has no dependencies.

```bash
npm test
```

To run it as a local Worker with the fake store:

```bash
npx wrangler dev src/checkin-handler.js
```

A real deployment stores `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` as Worker
secrets (`wrangler secret put`), never in code.
