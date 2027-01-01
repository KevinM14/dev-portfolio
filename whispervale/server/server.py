"""Whispervale game server: asyncio + websockets.

The server owns the world state. Clients send intents ("move left", "say hi"),
the server validates them, and a fixed-rate tick loop broadcasts snapshots.

Run:
    python server.py
Then connect any websocket client and send:
    {"type": "join", "name": "traveler"}
    {"type": "move", "dx": 1, "dy": 0}
"""

from __future__ import annotations

import asyncio
import itertools
import json
import logging
import os
from dataclasses import asdict, dataclass

from websockets.asyncio.server import ServerConnection, broadcast, serve
from websockets.exceptions import ConnectionClosed

log = logging.getLogger("whispervale")

TICK_RATE = 20  # snapshots per second
WORLD_W, WORLD_H = 64, 64
MAX_MESSAGE_BYTES = 1024
MAX_MSGS_PER_SECOND = 30
MAX_NAME_LEN = 16
MAX_CHAT_LEN = 200


@dataclass
class Player:
    id: int
    name: str
    x: int = WORLD_W // 2
    y: int = WORLD_H // 2


class World:
    def __init__(self) -> None:
        self.players: dict[ServerConnection, Player] = {}
        self.chat: list[dict] = []  # chat lines waiting for the next tick
        self._ids = itertools.count(1)
        self.dirty = False

    def join(self, conn: ServerConnection, raw_name: object) -> Player:
        name = str(raw_name or "traveler").strip()[:MAX_NAME_LEN] or "traveler"
        player = Player(id=next(self._ids), name=name)
        self.players[conn] = player
        self.dirty = True
        return player

    def leave(self, conn: ServerConnection) -> None:
        if self.players.pop(conn, None):
            self.dirty = True

    def move(self, player: Player, dx: object, dy: object) -> None:
        # Clients may only step one tile per message; anything else is ignored.
        if dx not in (-1, 0, 1) or dy not in (-1, 0, 1):
            return
        player.x = min(max(player.x + dx, 0), WORLD_W - 1)
        player.y = min(max(player.y + dy, 0), WORLD_H - 1)
        self.dirty = True

    def say(self, player: Player, text: object) -> None:
        text = str(text).strip()[:MAX_CHAT_LEN]
        if text:
            self.chat.append({"from": player.id, "text": text})

    def snapshot(self) -> str:
        msg = {
            "type": "snapshot",
            "players": [asdict(p) for p in self.players.values()],
            "chat": self.chat,
        }
        self.chat = []
        self.dirty = False
        return json.dumps(msg)


world = World()


async def handle_connection(conn: ServerConnection) -> None:
    """One task per client. Reads intents until the socket closes."""
    player: Player | None = None
    loop = asyncio.get_running_loop()
    window_start, count = loop.time(), 0
    try:
        async for raw in conn:
            # Basic flood protection.
            now = loop.time()
            if now - window_start >= 1:
                window_start, count = now, 0
            count += 1
            if count > MAX_MSGS_PER_SECOND:
                continue

            try:
                msg = json.loads(raw)
            except (TypeError, ValueError):
                continue
            if not isinstance(msg, dict):
                continue

            kind = msg.get("type")
            if player is None:
                if kind == "join":
                    player = world.join(conn, msg.get("name"))
                    await conn.send(json.dumps({"type": "welcome", "id": player.id}))
                continue
            if kind == "move":
                world.move(player, msg.get("dx"), msg.get("dy"))
            elif kind == "chat":
                world.say(player, msg.get("text", ""))
    except ConnectionClosed:
        pass
    finally:
        world.leave(conn)


async def tick_loop() -> None:
    """Fixed-rate loop: send a snapshot whenever something changed."""
    interval = 1 / TICK_RATE
    while True:
        if world.dirty or world.chat:
            broadcast(world.players.keys(), world.snapshot())
        await asyncio.sleep(interval)


async def main(host: str, port: int) -> None:
    async with serve(handle_connection, host, port, max_size=MAX_MESSAGE_BYTES) as server:
        log.info("Whispervale listening on %s:%s", host, port)
        ticker = asyncio.create_task(tick_loop())
        try:
            await server.serve_forever()
        finally:
            ticker.cancel()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(
        main(
            os.environ.get("WHISPERVALE_HOST", "127.0.0.1"),
            int(os.environ.get("WHISPERVALE_PORT", "8765")),
        )
    )
