"""End-to-end test: start the server on a free port and play a few moves."""

import asyncio
import json

from websockets.asyncio.client import connect
from websockets.asyncio.server import serve

import server


async def recv_type(ws, kind):
    while True:
        msg = json.loads(await asyncio.wait_for(ws.recv(), timeout=2))
        if msg["type"] == kind:
            return msg


async def scenario():
    server.world = server.World()
    async with serve(server.handle_connection, "127.0.0.1", 0) as srv:
        port = srv.sockets[0].getsockname()[1]
        ticker = asyncio.create_task(server.tick_loop())
        try:
            async with connect(f"ws://127.0.0.1:{port}") as ws:
                await ws.send(json.dumps({"type": "move", "dx": 1, "dy": 0}))  # ignored before join
                await ws.send(json.dumps({"type": "join", "name": "  tester  "}))
                welcome = await recv_type(ws, "welcome")

                await ws.send(json.dumps({"type": "move", "dx": 1, "dy": 0}))
                await ws.send(json.dumps({"type": "move", "dx": 50, "dy": 0}))  # cheat, ignored
                await ws.send(json.dumps({"type": "chat", "text": "hello vale"}))
                await ws.send("not json")
                await asyncio.sleep(0.15)

                snap = await recv_type(ws, "snapshot")
                while not snap["chat"]:
                    snap = await recv_type(ws, "snapshot")
                me = next(p for p in snap["players"] if p["id"] == welcome["id"])
                assert me["name"] == "tester"
                assert (me["x"], me["y"]) == (server.WORLD_W // 2 + 1, server.WORLD_H // 2)
                assert snap["chat"] == [{"from": welcome["id"], "text": "hello vale"}]
        finally:
            ticker.cancel()


def test_join_move_chat():
    asyncio.run(scenario())
