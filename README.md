<div align="center">

<img src="assets/banner.png" alt="KevinM14, software developer: AI tools, game systems and web apps" width="100%">

**[Live demos](https://kevinm14.github.io/dev-portfolio/)** · [Featured work](#featured-work) · [More projects](#more-projects) · [How I work](#how-i-work) · [Run the samples](#running-the-samples)

[![CI](https://github.com/KevinM14/dev-portfolio/actions/workflows/lint.yml/badge.svg?branch=main)](https://github.com/KevinM14/dev-portfolio/actions/workflows/lint.yml)

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![Java](https://img.shields.io/badge/Java_21-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Luau](https://img.shields.io/badge/Luau-00A2FF?style=flat-square&logo=lua&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?style=flat-square&logo=flask&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)

</div>

---

I build software people actually interact with: a personal AI assistant,
multiplayer game servers, Minecraft server plugins, and web apps. This
portfolio shows how I design and write it.

## Live demos

Three small projects you can [try in your browser](https://kevinm14.github.io/dev-portfolio/).
Plain JavaScript, no dependencies, and the logic is tested on every push.

| Demo | What it shows | Code |
| --- | --- | --- |
| Pathfinding map | A* search with a binary heap, checked against breadth-first search on 300 random maps | [pathfinding.js](docs/js/pathfinding.js) · [tests](tests/pathfinding.test.mjs) |
| AI fallback router | Moves to the next provider when one fails, and rests the broken one | [fallback.js](docs/js/fallback.js) · [tests](tests/fallback.test.mjs) |
| Rate limiter | Token bucket that allows bursts and blocks spam | [rate-limiter.js](docs/js/rate-limiter.js) · [tests](tests/rate-limiter.test.mjs) |

## Featured work

### [C.E.L.I.N.A](celina) · Personal AI assistant
Voice chat, a coding studio with live preview, document reading, browser
automation and device control, in an installable web app.
`Python` `Flask` `JavaScript` `Playwright`

### [Minecraft plugins](minecraft-plugins) · 40+ server plugins
Java and Bedrock crossplay, economy, moderation, AI companion players, weather
and world systems. [See the full list](minecraft-plugins/PLUGINS.md).
`Java` `Paper/Purpur` `Geyser` `Gradle`

### [Whispervale](whispervale) · Multiplayer game server
Server-authoritative 2D sandbox RPG with a 20 Hz tick loop, input validation
and rate limiting. `Python` `asyncio` `websockets`

## Under the hood

How the Whispervale server keeps every player in sync:

```mermaid
flowchart LR
    C[Players] -- intents --> V{Validate and rate limit}
    V -- accepted --> W[(World state)]
    W --> T[20 Hz tick loop]
    T -- snapshots --> C
```

## More projects

| Project | What it is | Stack |
| --- | --- | --- |
| [Aegis Assistant](aegis-assistant) | Desktop AI assistant with automatic model fallback | Python, Flask, Tauri |
| [Lantern and Ladle](lantern-and-ladle) | Night market tycoon game | JavaScript, Canvas, Cloudflare |
| [Crew Attendance](crew-attendance-pwa) | Bilingual (EN/ES) clock-in app | PWA, Cloudflare, Supabase |
| [Lanternline](lanternline) | Co-op survival game on Roblox | Luau, Rojo |
| [Review Hub](review-hub) | Business reviews with AI summaries | Python, SQLAlchemy, Gemini |

## How I work

- **Never trust the client.** Game servers validate every request.
- **Fail gracefully.** AI features handle timeouts, rate limits and outages.
- **Keep secrets out of code.** Keys live in environment variables, and CI scans for leaks.
- **Automate checks.** Every push runs linting, tests and builds.

## Running the samples

Tests use fakes, so no API keys are needed.

| Sample | Requirements | Command (from the project folder) |
| --- | --- | --- |
| minecraft-plugins | JDK 21, Gradle | `gradle build` |
| aegis-assistant | Python 3.11+ | `cd backend && pip install -r requirements.txt && pytest` |
| live demos (repo root) | Node 20+, Python 3 | `node --test tests/*.test.mjs`, then `python3 -m http.server -d docs 8000` |
| lantern-and-ladle | Node 20+, Python 3 | `node --test`, then `python3 -m http.server 8000` |
| crew-attendance-pwa | Node 20+ | `npm test` |
| lanternline | Roblox Studio, Rojo | `rojo serve` |
| whispervale | Python 3.11+ | `cd server && pip install -r requirements.txt && pytest` |
| review-hub | Python 3.11+ | `pip install -r requirements.txt && pytest` |

## Contact

I'm looking for a developer role. Reach me through [my GitHub profile](https://github.com/KevinM14).

---

<sub>© KevinM14. All rights reserved. These are samples and demos; full projects
are private. See [LICENSE](LICENSE).</sub>
