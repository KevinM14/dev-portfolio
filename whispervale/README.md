[← Back to portfolio](../README.md)

# whispervale

A multiplayer 2D sandbox RPG. Players explore a shared tile world, gather
resources, build, and chat in real time. The server is written in Python with
`asyncio` and `websockets`.

## What it does

- Players join a shared world and see each other move in real time.
- The server is authoritative: clients send intents (move, chat, build) and the
  server decides what actually happens. Out-of-range moves are ignored.
- A fixed-rate tick loop (20 per second) batches changes into snapshots, so
  network traffic stays steady no matter how fast clients send input.
- Simple protections: message size limit, per-connection rate limit, length
  limits on names and chat.

## Tech stack

| Area | Tools |
| --- | --- |
| Server | Python 3.11+, `asyncio`, `websockets` |
| Protocol | JSON messages over WebSocket |
| Client | Browser canvas client (not included) |
| Tests | pytest, real socket on a random local port |

## Architecture

```
client ──ws──┐
client ──ws──┼──> handle_connection()  (one task per client)
client ──ws──┘          │ validated intents
                        ▼
                     World  (players, chat queue, dirty flag)
                        ▲
                 tick_loop() every 50 ms ──> broadcast(snapshot)
```

## Message protocol

| Direction | Message |
| --- | --- |
| client → server | `{"type": "join", "name": "traveler"}` |
| client → server | `{"type": "move", "dx": -1, "dy": 0}` (each of dx, dy is -1, 0 or 1) |
| client → server | `{"type": "chat", "text": "hello"}` |
| server → client | `{"type": "welcome", "id": 1}` |
| server → client | `{"type": "snapshot", "players": [...], "chat": [...]}` |

## Sample files

| File | What it shows |
| --- | --- |
| [`server/server.py`](server/server.py) | The connection handler, world state, and tick loop |
| [`server/test_server.py`](server/test_server.py) | An end-to-end test with a real websocket client |

## Run it

```bash
cd server
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pytest
python server.py
```

The server listens on `127.0.0.1:8765` by default. Change it with
`WHISPERVALE_HOST` and `WHISPERVALE_PORT`.
