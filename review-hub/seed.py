"""Create a local SQLite database with fake sample data."""

from app import create_app
from app.models import Business, Review, db

app = create_app()
with app.app_context():
    if not db.session.query(Business).first():
        cafe = Business(name="Sample Cafe", category="cafe")
        cafe.reviews = [
            Review(rating=5, body="Friendly staff and great pastries."),
            Review(rating=4, body="Good coffee, a bit pricey."),
            Review(rating=2, body="Waited twenty minutes for a sandwich."),
        ]
        db.session.add(cafe)
        db.session.commit()
    print("Seeded. Try GET /businesses/1/summary")
