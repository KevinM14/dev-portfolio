"""App factory for review-hub."""

from __future__ import annotations

import os

from flask import Flask

from .models import db


def create_app(config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.update(
        SQLALCHEMY_DATABASE_URI=os.environ.get("REVIEW_HUB_DATABASE_URL", "sqlite:///review_hub.db"),
        SECRET_KEY=os.environ.get("FLASK_SECRET_KEY", "dev-only-not-secret"),
        # Tests swap in a fake client here; None means "build a real one lazily".
        LLM_CLIENT=None,
    )
    if config:
        app.config.update(config)

    db.init_app(app)

    from .routes import bp

    app.register_blueprint(bp)

    with app.app_context():
        db.create_all()
    return app
