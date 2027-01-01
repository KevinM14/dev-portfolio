[← Back to portfolio](../README.md)

# minecraft-plugins

A set of Paper/Purpur server plugins built for a crossplay server, where Java
and Bedrock players share one world through Geyser and Floodgate.

The full list of plugins is in [PLUGINS.md](PLUGINS.md).

## What it does

- **Nanotech armor suit.** Players toggle a suit with `/suit` and switch between
  three energy-based modes:
  - `armor` absorbs part of incoming damage and slowly recharges energy
  - `speed` gives a movement boost and drains energy
  - `cloak` makes hostile mobs lose track of the player and drains energy fast
  When energy runs out, the suit drops back to `armor` mode.
- **AI voice companions.** NPC companions that players can talk to over
  proximity voice. Speech from the player is captured through the Simple Voice
  Chat API, sent to a speech-to-text and LLM backend, and the reply is spoken
  back through a positional audio channel attached to the NPC.
- **Crossplay-safe design.** Commands and events avoid Java-only UI (like
  complex inventories) so Bedrock players get the same experience. Floodgate
  players are normal `Player` objects on the server, so most code needs no
  special casing.

## Tech stack

| Area | Tools |
| --- | --- |
| Server | Paper / Purpur 1.21 |
| Language | Java 21 |
| Build | Gradle (Kotlin DSL) |
| Crossplay | Geyser, Floodgate |
| Voice | Simple Voice Chat plugin API |
| Text | Adventure components |

## Architecture

```
NanoSuitPlugin (entry point)
 ├── SuitManager      per-player state: mode + energy, ticked once per second
 ├── SuitCommand      /suit on|off|status|mode <m>, with tab completion
 └── SuitListener     damage, mob targeting, movement, quit cleanup

Voice companions (not included as a sample)
 Player mic ──> Simple Voice Chat API ──> STT ──> LLM ──> TTS
                                                         │
 NPC positional audio channel <──────────────────────────┘
```

All suit state lives in `SuitManager`. The command and listener only read or
change state through it, which keeps game rules in one place and easy to test.

## Sample files

| File | What it shows |
| --- | --- |
| [`SuitCommand.java`](src/main/java/dev/sample/nanosuit/command/SuitCommand.java) | A `TabExecutor` with subcommands, input validation, and tab completion |
| [`SuitListener.java`](src/main/java/dev/sample/nanosuit/listener/SuitListener.java) | Event handlers for damage, mob targeting, movement, and cleanup |
| [`SuitManager.java`](src/main/java/dev/sample/nanosuit/SuitManager.java) | The state and energy rules the other two depend on |

## Run it

These samples compile into a working plugin.

```bash
gradle build
```

Copy `build/libs/nanosuit-sample-0.1.0.jar` into a Paper 1.21 server's
`plugins/` folder and start the server. In game: `/suit on`, then
`/suit mode speed`.
