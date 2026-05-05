from flask import Flask, render_template, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import os
import anthropic

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "weightless_dev_key_123")

# ─── Database ─────────────────────────────────────
env_db = os.environ.get("DATABASE_URL")
if env_db and env_db.startswith("postgres://"):
    env_db = env_db.replace("postgres://", "postgresql://", 1)

app.config['SQLALCHEMY_DATABASE_URI'] = env_db or 'sqlite:///database.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# ─── Models ───────────────────────────────────────


class GlobalStat(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    total_words_released = db.Column(db.Integer, default=0)


class JournalEntry(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    word_count = db.Column(db.Integer)
    mood_before = db.Column(db.String(50))
    # Echo fragment: an anonymized short phrase (max 8 words, AI-generated)
    echo_fragment = db.Column(db.String(200), nullable=True)
    echo_approved = db.Column(db.Boolean, default=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)


# ─── Init DB ──────────────────────────────────────
with app.app_context():
    db.create_all()
    if not GlobalStat.query.first():
        db.session.add(GlobalStat(total_words_released=0))
        db.session.commit()

# ─── Anthropic client ─────────────────────────────
anthropic_client = anthropic.Anthropic(
    api_key=os.environ.get("ANTHROPIC_API_KEY")
)

# ─── Routes ───────────────────────────────────────


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/burn', methods=['POST'])
def burn_thoughts():
    if not request.is_json:
        return jsonify(error="Expected JSON"), 400

    data = request.get_json(silent=True)
    if not data:
        return jsonify(error="Could not parse JSON"), 400

    content = data.get('content', '').strip()
    if not content:
        return jsonify(error="No content provided"), 400

    word_count = len(content.split())
    if word_count == 0:
        return jsonify(error="No words counted"), 400

    try:
        stats = GlobalStat.query.first()
        if not stats:
            stats = GlobalStat(total_words_released=0)
            db.session.add(stats)

        stats.total_words_released += word_count

        new_entry = JournalEntry(
            content=content,
            word_count=word_count,
            mood_before=data.get('mood_before')
        )
        db.session.add(new_entry)
        db.session.commit()

        # Generate echo fragment in background (non-blocking attempt)
        try:
            _generate_echo_fragment(
                new_entry.id, content, data.get('mood_before'))
        except Exception:
            pass  # Echo generation is non-critical

        print(
            f"[burn] +{word_count} words | total={stats.total_words_released}")
        return jsonify(total=stats.total_words_released)

    except Exception as e:
        db.session.rollback()
        print(f"[burn] ERROR: {e}")
        return jsonify(error="Database error", detail=str(e)), 500


def _generate_echo_fragment(entry_id, content, mood):
    """
    Ask Claude to distill the content into a short, anonymous 6-8 word
    emotional fragment. Nothing identifiable — just the feeling.
    """
    prompt = (
        "You are helping create an anonymous 'echo' from someone's private journal entry. "
        "Your job: distill the emotional core into a single poetic phrase of 6-8 words maximum. "
        "Remove all names, places, dates, relationships, and any identifying detail. "
        "The result should feel universal — something any human might recognize in themselves. "
        "Return ONLY the phrase, no quotes, no punctuation at the end, no explanation.\n\n"
        f"Journal entry:\n{content[:500]}"
    )

    response = anthropic_client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=60,
        messages=[{"role": "user", "content": prompt}]
    )

    fragment = response.content[0].text.strip()
    if len(fragment) > 0 and len(fragment) < 150:
        entry = JournalEntry.query.get(entry_id)
        if entry:
            entry.echo_fragment = fragment
            entry.echo_approved = True
            db.session.commit()
            print(f"[echo] Generated: '{fragment}'")


@app.route('/api/reframe', methods=['POST'])
def reframe():
    if not request.is_json:
        return jsonify(error="Expected JSON"), 400

    data = request.get_json(silent=True)
    content = (data or {}).get('content', '').strip()
    mood = (data or {}).get('mood_before', '')

    if not content:
        return jsonify(reframe="You showed up today. That's enough.")

    try:
        mood_context = f"Their mood before writing was: {mood}. " if mood else ""
        prompt = (
            "You are a gentle, wise presence — not a therapist, not a life coach. "
            "Someone has just written and released their private thoughts. "
            f"{mood_context}"
            "Read what they wrote and offer ONE single, short reframe: a gentle shift in perspective, "
            "a soft truth, or a quiet acknowledgment. "
            "Speak directly to them in second person. "
            "Maximum 2 sentences. No advice. No questions. No clichés. "
            "Be human, specific to what they wrote, and quietly powerful.\n\n"
            f"What they released:\n{content[:800]}"
        )

        response = anthropic_client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=120,
            messages=[{"role": "user", "content": prompt}]
        )

        reframe_text = response.content[0].text.strip()
        print(f"[reframe] Generated for mood={mood}")
        return jsonify(reframe=reframe_text)

    except Exception as e:
        print(f"[reframe] ERROR: {e}")
        return jsonify(reframe="You showed up today. That's enough.")


@app.route('/api/echoes', methods=['GET'])
def get_echoes():
    try:
        entries = (
            JournalEntry.query
            .filter(
                JournalEntry.echo_approved == True,
                JournalEntry.echo_fragment != None,
                JournalEntry.echo_fragment != ''
            )
            .order_by(JournalEntry.timestamp.desc())
            .limit(30)
            .all()
        )

        echoes = [
            {
                "fragment": e.echo_fragment,
                "mood": e.mood_before,
                "words": e.word_count,
                "time": e.timestamp.isoformat() if e.timestamp else None
            }
            for e in entries
        ]

        return jsonify(echoes=echoes)

    except Exception as e:
        print(f"[echoes] ERROR: {e}")
        return jsonify(echoes=[])


@app.route('/api/stats', methods=['GET'])
def get_stats():
    try:
        stats = GlobalStat.query.first()
        return jsonify(total=stats.total_words_released if stats else 0)
    except Exception as e:
        print(f"[stats] ERROR: {e}")
        return jsonify(error="Database error"), 500


if __name__ == '__main__':
    app.run(debug=True)
