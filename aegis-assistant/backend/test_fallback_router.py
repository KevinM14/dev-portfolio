"""Offline tests for the fallback router. No network, no real keys."""

import pytest
import requests

from fallback_router import Provider, ProviderError, create_app, route

MSGS = [{"role": "user", "content": "hello"}]


def ok(text):
    return lambda _key, _msgs: text


def boom(_key, _msgs):
    raise requests.ConnectionError("simulated outage")


@pytest.fixture(autouse=True)
def fake_keys(monkeypatch):
    for name in ("FAKE_A", "FAKE_B", "FAKE_C"):
        monkeypatch.setenv(name, "placeholder")


def test_first_healthy_provider_wins():
    chain = [Provider("a", "FAKE_A", ok("from a")), Provider("b", "FAKE_B", ok("from b"))]
    assert route(chain, MSGS) == ("a", "from a")


def test_falls_through_on_error_and_empty_reply():
    chain = [
        Provider("a", "FAKE_A", boom),
        Provider("b", "FAKE_B", ok("   ")),
        Provider("c", "FAKE_C", ok("from c")),
    ]
    assert route(chain, MSGS) == ("c", "from c")


def test_skips_provider_without_key(monkeypatch):
    monkeypatch.delenv("FAKE_A")
    chain = [Provider("a", "FAKE_A", ok("never")), Provider("b", "FAKE_B", ok("from b"))]
    assert route(chain, MSGS)[0] == "b"


def test_failed_provider_is_cooled_down():
    calls = []

    def flaky(_k, _m):
        calls.append(1)
        raise requests.Timeout()

    chain = [Provider("a", "FAKE_A", flaky), Provider("b", "FAKE_B", ok("b"))]
    route(chain, MSGS)
    route(chain, MSGS)
    assert len(calls) == 1


def test_all_fail_raises():
    with pytest.raises(ProviderError):
        route([Provider("a", "FAKE_A", boom)], MSGS)


def test_chat_endpoint():
    client = create_app([Provider("a", "FAKE_A", ok("hi there"))]).test_client()
    resp = client.post("/api/chat", json={"messages": MSGS})
    assert resp.status_code == 200
    assert resp.get_json() == {"provider": "a", "reply": "hi there"}


def test_chat_endpoint_validates_input():
    client = create_app([Provider("a", "FAKE_A", ok("x"))]).test_client()
    assert client.post("/api/chat", json={"messages": []}).status_code == 400
    assert client.post("/api/chat", json={"messages": [{"role": "system"}]}).status_code == 400


def test_chat_endpoint_503_when_all_down():
    client = create_app([Provider("a", "FAKE_A", boom)]).test_client()
    assert client.post("/api/chat", json={"messages": MSGS}).status_code == 503
