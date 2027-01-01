[← Back to portfolio](../README.md)

# lanternline

A co-op survival game on Roblox. A small team holds out through the night by
keeping campfires and lanterns lit, gathering fuel, and defending the light
line from creatures in the dark.

## What it does

- **Shared campfires.** Fires burn down every second. Players gather wood,
  coal, and oil and feed the fires to keep safe zones lit.
- **Co-op roles.** Gatherers, builders, and defenders share one goal.
- **Night cycle.** Each night is harder; the team survives until dawn.
- **Server-authoritative.** The server owns inventories and fire state. Every
  client request is validated before anything changes.

## Tech stack

| Area | Tools |
| --- | --- |
| Engine | Roblox |
| Language | Luau (`--!strict`) |
| Project sync | Rojo |
| Formatting | StyLua |

## Architecture

```
Client                              Server
  AddFuel:FireServer(fire, "Wood") ──> CampfireService
                                        types → rate limit → real campfire?
                                        → alive + in reach? → owns fuel?
                                        → update Fuel attribute
  CampfireUpdated <── FireAllClients ──┘
```

Remotes are created in one module (`Remotes.luau`) so names never drift
between client and server. Campfires are found with `CollectionService` tags
instead of hard-coded paths.

## Sample files

| File | What it shows |
| --- | --- |
| [`src/server/CampfireService.server.luau`](src/server/CampfireService.server.luau) | A RemoteEvent handler with type, rate limit, distance, and inventory checks |
| [`src/shared/Remotes.luau`](src/shared/Remotes.luau) | Shared helper that creates or looks up RemoteEvents |

## Run it

1. Install Rojo and its Roblox Studio plugin.
2. Run `rojo serve` in this folder and connect from Roblox Studio.
3. Add a Model to Workspace, tag it `Campfire`, and press Play.

Formatting is checked in CI with StyLua (`stylua --check lanternline`).
