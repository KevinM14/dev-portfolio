[← Back to portfolio](../README.md)

# review-hub

A review app for local businesses. Customers leave 1 to 5 star reviews, and
each business page shows an AI-written summary of what people like and dislike.

## What it does

- Stores businesses and reviews with Flask and SQLAlchemy.
- Shows each business's review count and average rating.
- Summarizes recent reviews with the Gemini API, so visitors get
  the gist without reading every review.
- Treats review text as data, not instructions, in the prompt, and handles
  rate limits, API errors, and blocked responses cleanly.

## Tech stack

| Area | Tools |
| --- | --- |
| Backend | Python, Flask (app factory + blueprints) |
| Database | SQLAlchemy 2.0 via Flask-SQLAlchemy (SQLite locally) |
| AI | Google Gen AI Python SDK |
| Tests | pytest with a fake LLM client |

## Architecture

```
Browser ──> Flask blueprint ──> SQLAlchemy models (Business 1─* Review)
                  │
                  └──> summarize_reviews() ──> Gemini API
```

The LLM client is stored in `app.config["LLM_CLIENT"]`, so tests swap in a fake
without patching imports.

## Sample files

| File | What it shows |
| --- | --- |
| [`app/models.py`](app/models.py) | Typed SQLAlchemy 2.0 models with a relationship and a computed property |
| [`app/routes.py`](app/routes.py) | The summary route and its Gemini API call |
| [`tests/test_summary.py`](tests/test_summary.py) | Route tests with fake data and a fake client |

## Run it

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pytest
```

To run the app against the real API, set `GEMINI_API_KEY` (see
`.env.example` at the repo root), then:

```bash
python seed.py
flask --app "app:create_app()" run
```

Open `/businesses/1/summary` on the local server.
