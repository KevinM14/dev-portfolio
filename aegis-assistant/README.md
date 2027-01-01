[← Back to portfolio](../README.md)

# aegis-assistant

A desktop AI assistant with a HUD-style interface. A local Flask backend handles
LLM calls, text to speech, and document search, and a Tauri v2 app provides the
desktop window.

## What it does

- **Chat with automatic fallback.** Requests go to Gemini first. If it fails,
  times out, or has no key configured, the router tries Groq, then Together AI.
  A failing provider is put on a short cooldown so the next request skips it.
- **Text to speech.** Replies can be read aloud through a local TTS engine.
- **PDF retrieval (RAG).** PDFs are split into chunks, embedded, and stored in a
  local vector index. Relevant chunks are added to the prompt before the LLM call.
- **HUD-style UI.** A transparent, always-on-top overlay with a status ring,
  live transcript, and quick actions.

## Tech stack

| Area | Tools |
| --- | --- |
| Desktop shell | Tauri v2 (Rust) with a web frontend |
| Backend | Python, Flask |
| LLMs | Gemini, Groq, Together AI |
| Retrieval | PDF text extraction, embeddings, local vector index |
| Speech | Local text-to-speech engine |

## Architecture

```
┌──────────── Tauri v2 window (HUD) ────────────┐
│  chat panel · status ring · voice controls     │
└───────────────┬───────────────────────────────┘
                │ HTTP on 127.0.0.1
┌───────────────▼───────────────────────────────┐
│ Flask backend                                  │
│  /api/chat ──> RAG: find relevant PDF chunks   │
│            ──> fallback router                 │
│                 Gemini → Groq → Together AI    │
│  /api/tts  ──> local TTS engine                │
└────────────────────────────────────────────────┘
```

The backend binds to loopback only, so nothing is exposed to the network.
API keys stay in the backend's environment and are never sent to the UI.

## Sample files

| File | What it shows |
| --- | --- |
| [`backend/fallback_router.py`](backend/fallback_router.py) | The provider chain, cooldowns, input validation, and Flask routes |
| [`backend/test_fallback_router.py`](backend/test_fallback_router.py) | Offline tests using fake providers |

## Run it

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pytest
AEGIS_MOCK=1 python fallback_router.py
```

`AEGIS_MOCK=1` uses a fake provider that echoes your message, so no keys are
needed. To use real providers, set `GEMINI_API_KEY`, `GROQ_API_KEY`, and/or
`TOGETHER_API_KEY` in your environment (see `.env.example` at the repo root).

Try it with:

```bash
curl -s -X POST 127.0.0.1:5005/api/chat -H "Content-Type: application/json" -d '{"messages":[{"role":"user","content":"hello"}]}'
```
