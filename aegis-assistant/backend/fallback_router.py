"""Flask LLM fallback router for the Aegis desktop assistant.

Tries each configured provider in order (Gemini -> Groq -> Together AI) and
returns the first successful reply. A provider is skipped when its API key is
not set, and the next one is tried when a call fails or times out.

Run offline with fake replies:
    AEGIS_MOCK=1 python fallback_router.py

API keys are read from the environment only. See ../../.env.example.
"""

from __future__ import annotations

import logging
import os
import time
from collections.abc import Callable
from dataclasses import dataclass, field

import requests
from flask import Flask, jsonify, request

log = logging.getLogger("aegis.router")

TIMEOUT_SECONDS = float(os.environ.get("AEGIS_PROVIDER_TIMEOUT", "20"))
MAX_PROMPT_CHARS = 8_000


class ProviderError(Exception):
    """Raised when a provider can't produce a reply."""


@dataclass
class Provider:
    name: str
    env_key: str
    call: Callable[[str, list[dict]], str]
    # Simple circuit breaker: skip a provider for a while after it fails.
    cooldown_seconds: float = 30.0
    _down_until: float = field(default=0.0, repr=False)

    def api_key(self) -> str | None:
        return os.environ.get(self.env_key) or None

    def available(self) -> bool:
        return self.api_key() is not None and time.monotonic() >= self._down_until

    def mark_down(self) -> None:
        self._down_until = time.monotonic() + self.cooldown_seconds


# --- Provider adapters ------------------------------------------------------
# Each adapter takes (api_key, messages) and returns reply text.
# messages use the common shape [{"role": "user"|"assistant", "content": str}].


def call_gemini(api_key: str, messages: list[dict]) -> str:
    model = os.environ.get("GEMINI_MODEL", "gemini-2.0-flash")
    contents = [
        {"role": "model" if m["role"] == "assistant" else "user", "parts": [{"text": m["content"]}]}
        for m in messages
    ]
    resp = requests.post(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        headers={"x-goog-api-key": api_key},
        json={"contents": contents},
        timeout=TIMEOUT_SECONDS,
    )
    resp.raise_for_status()
    try:
        return resp.json()["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError) as exc:
        raise ProviderError("unexpected Gemini response shape") from exc


def _openai_style(base_url: str, model: str) -> Callable[[str, list[dict]], str]:
    """Groq and Together AI both expose an OpenAI-compatible chat endpoint."""

    def call(api_key: str, messages: list[dict]) -> str:
        resp = requests.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json={"model": model, "messages": messages},
            timeout=TIMEOUT_SECONDS,
        )
        resp.raise_for_status()
        try:
            return resp.json()["choices"][0]["message"]["content"]
        except (KeyError, IndexError) as exc:
            raise ProviderError("unexpected chat response shape") from exc

    return call


def call_mock(_api_key: str, messages: list[dict]) -> str:
    return f"[mock] You said: {messages[-1]['content']}"


def build_chain() -> list[Provider]:
    if os.environ.get("AEGIS_MOCK") == "1":
        os.environ.setdefault("AEGIS_MOCK_KEY", "not-a-real-key")
        return [Provider("mock", "AEGIS_MOCK_KEY", call_mock)]
    return [
        Provider("gemini", "GEMINI_API_KEY", call_gemini),
        Provider(
            "groq",
            "GROQ_API_KEY",
            _openai_style(
                "https://api.groq.com/openai/v1",
                os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile"),
            ),
        ),
        Provider(
            "together",
            "TOGETHER_API_KEY",
            _openai_style(
                "https://api.together.xyz/v1",
                os.environ.get("TOGETHER_MODEL", "meta-llama/Llama-3.3-70B-Instruct-Turbo"),
            ),
        ),
    ]


def route(chain: list[Provider], messages: list[dict]) -> tuple[str, str]:
    """Return (provider_name, reply) from the first provider that succeeds."""
    errors: list[str] = []
    for provider in chain:
        if not provider.available():
            continue
        try:
            reply = provider.call(provider.api_key(), messages)
            if reply and reply.strip():
                return provider.name, reply
            errors.append(f"{provider.name}: empty reply")
        except (requests.RequestException, ProviderError) as exc:
            # Log the type only: some HTTP errors echo the request URL.
            log.warning("provider %s failed: %s", provider.name, type(exc).__name__)
            errors.append(f"{provider.name}: {type(exc).__name__}")
        provider.mark_down()
    raise ProviderError("all providers failed: " + "; ".join(errors or ["none configured"]))


# --- Flask app ---------------------------------------------------------------


def create_app(chain: list[Provider] | None = None) -> Flask:
    app = Flask(__name__)
    providers = chain if chain is not None else build_chain()

    @app.post("/api/chat")
    def chat():
        body = request.get_json(silent=True) or {}
        messages = body.get("messages")
        if not isinstance(messages, list) or not messages:
            return jsonify(error="messages must be a non-empty list"), 400
        for m in messages:
            if (
                not isinstance(m, dict)
                or m.get("role") not in ("user", "assistant")
                or not isinstance(m.get("content"), str)
            ):
                return jsonify(error="each message needs a role and string content"), 400
        if sum(len(m["content"]) for m in messages) > MAX_PROMPT_CHARS:
            return jsonify(error="conversation too long"), 413

        try:
            provider, reply = route(providers, messages)
        except ProviderError as exc:
            return jsonify(error=str(exc)), 503
        return jsonify(provider=provider, reply=reply)

    @app.get("/api/health")
    def health():
        return jsonify(providers=[{"name": p.name, "available": p.available()} for p in providers])

    return app


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    # Bind to loopback only: the Tauri app talks to this on the same machine.
    create_app().run(host="127.0.0.1", port=int(os.environ.get("AEGIS_PORT", "5005")))
