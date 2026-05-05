from flask import Flask, render_template, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import os

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "weightless_dev_key_123")

# --- DATABASE CONFIGURATION ---
env_db = os.environ.get("DATABASE_URL")
if env_db and env_db.startswith("postgres://"):
    env_db = env_db.replace("postgres://", "postgresql://", 1)

app.config['SQLALCHEMY_DATABASE_URI'] = env_db or 'sqlite:///database.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# --- MODELS ---


class GlobalStat(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    total_words_released = db.Column(db.Integer, default=0)


class JournalEntry(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    word_count = db.Column(db.Integer)
    mood_before = db.Column(db.String(50))
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

# --- INIT DB ---


with app.app_context():
    db.create_all()
    if not GlobalStat.query.first():
        db.session.add(GlobalStat(total_words_released=0))
        db.session.commit()

# --- ROUTES ---


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/burn', methods=['POST'])
def burn_thoughts():
    # Guard: ensure request has JSON body
    if not request.is_json:
        return jsonify(error="Expected JSON body"), 400

    data = request.get_json(silent=True)
    if not data:
        return jsonify(error="Could not parse JSON"), 400

    content = data.get('content', '').strip()

    # Guard: reject empty submissions
    if not content:
        return jsonify(error="No content provided"), 400

    words = content.split()
    current_words = len(words)

    # Guard: reject zero-word submissions
    if current_words == 0:
        return jsonify(error="No words counted"), 400

    try:
        stats = GlobalStat.query.first()

        # Safety: re-create GlobalStat row if somehow missing
        if not stats:
            stats = GlobalStat(total_words_released=0)
            db.session.add(stats)

        stats.total_words_released += current_words

        new_entry = JournalEntry(
            content=content,
            word_count=current_words,
            mood_before=data.get('mood_before')
        )
        db.session.add(new_entry)
        db.session.commit()

        print(
            f"[burn] +{current_words} words | total={stats.total_words_released}")

        return jsonify(total=stats.total_words_released)

    except Exception as e:
        db.session.rollback()
        print(f"[burn] ERROR: {e}")
        return jsonify(error="Database error", detail=str(e)), 500


@app.route('/api/stats', methods=['GET'])
def get_stats():
    try:
        stats = GlobalStat.query.first()
        if not stats:
            return jsonify(total=0)
        return jsonify(total=stats.total_words_released)
    except Exception as e:
        print(f"[stats] ERROR: {e}")
        return jsonify(error="Database error", detail=str(e)), 500


if __name__ == '__main__':
    app.run(debug=True)
