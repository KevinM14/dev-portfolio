"""Tests for the summary route, using a fake LLM client (no network, no key)."""

from types import SimpleNamespace

import pytest

from app import create_app
from app.models import Business, Review, db


class FakeModels:
    def __init__(self, text="Customers love the coffee; some say service is slow."):
        self.text, self.calls = text, []

    def generate_content(self, **kwargs):
        self.calls.append(kwargs)
        return SimpleNamespace(text=self.text)


def make_app(fake):
    client = SimpleNamespace(models=fake)
    return create_app({"SQLALCHEMY_DATABASE_URI": "sqlite://", "TESTING": True, "LLM_CLIENT": client})


@pytest.fixture
def fake():
    return FakeModels()


@pytest.fixture
def app(fake):
    app = make_app(fake)
    with app.app_context():
        cafe = Business(name="Sample Cafe", category="cafe")
        cafe.reviews = [Review(rating=5, body="Great latte."), Review(rating=3, body="Long line.")]
        db.session.add_all([cafe, Business(name="Empty Diner")])
        db.session.commit()
    return app


def test_summary_returns_stats_and_text(app, fake):
    resp = app.test_client().get("/businesses/1/summary")
    data = resp.get_json()
    assert resp.status_code == 200
    assert data["review_count"] == 2
    assert data["average_rating"] == 4.0
    assert data["summary"].startswith("Customers love")
    prompt = fake.calls[0]["contents"]
    assert "Great latte." in prompt and "(3/5)" in prompt


def test_no_reviews_skips_llm(app, fake):
    data = app.test_client().get("/businesses/2/summary").get_json()
    assert data["summary"] is None
    assert fake.calls == []


def test_blocked_response_returns_null_summary(fake):
    fake.text = None
    app = make_app(fake)
    with app.app_context():
        b = Business(name="Sample Shop")
        b.reviews = [Review(rating=4, body="Nice.")]
        db.session.add(b)
        db.session.commit()
    assert app.test_client().get("/businesses/1/summary").get_json()["summary"] is None


def test_missing_business_404(app):
    assert app.test_client().get("/businesses/999/summary").status_code == 404
