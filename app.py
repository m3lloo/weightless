from flask import Flask, render_template, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text
from datetime import datetime
import os
import threading
import anthropic
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "weightless_dev_key_123")

# ─── Database ─────────────────────────────────────
env_db = os.environ.get("DATABASE_URL")
if env_db and env_db.startswith("postgres://"):
    env_db = env_db.replace("postgres://", "postgresql://", 1)

app.config['SQLALCHEMY_DATABASE_URI'] = env_db or 'sqlite:///database.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
    "pool_pre_ping": True,
    "pool_recycle": 300,
}

db = SQLAlchemy(app)


# ─── Models ───────────────────────────────────────

class GlobalStat(db.Model):
    __tablename__ = 'global_stat'
    id = db.Column(db.Integer, primary_key=True)
    total_words_released = db.Column(db.Integer, default=0)


class JournalEntry(db.Model):
    __tablename__ = 'journal_entry'
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    word_count = db.Column(db.Integer, default=0)
    mood_before = db.Column(db.String(50), nullable=True)
    echo_fragment = db.Column(db.String(200), nullable=True)
    echo_approved = db.Column(db.Boolean, default=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)


class GratitudeEntry(db.Model):
    __tablename__ = 'gratitude_entry'
    id = db.Column(db.Integer, primary_key=True)
    item_1 = db.Column(db.Text, nullable=False)
    item_2 = db.Column(db.Text, nullable=False)
    item_3 = db.Column(db.Text, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)


# ─── Init DB ──────────────────────────────────────
with app.app_context():
    db.create_all()
    if not GlobalStat.query.first():
        db.session.add(GlobalStat(total_words_released=0))
        db.session.commit()
    print("[startup] DB initialized successfully")

# ─── Anthropic client ─────────────────────────────
_api_key = os.environ.get("ANTHROPIC_API_KEY")
if not _api_key:
    print("[WARNING] ANTHROPIC_API_KEY not set — AI features will use fallback text")

anthropic_client = anthropic.Anthropic(api_key=_api_key) if _api_key else None


# ─── Helper: get current global total (always fresh) ──────────────────

def _get_fresh_total():
    """
    Read the global word count directly via raw SQL to bypass
    SQLAlchemy's identity map / session cache and always get
    the true value from the database.
    """
    result = db.session.execute(
        text("SELECT total_words_released FROM global_stat WHERE id = 1")
    ).fetchone()
    return result[0] if result else 0


# ─── Helper: generate echo fragment (runs in background thread) ───

def _generate_echo_fragment(entry_id, content, mood):
    """
    Calls Claude in a background thread with its own app context.
    This avoids blocking the request and prevents SQLAlchemy session conflicts.
    """
    if not anthropic_client:
        return

    def _worker():
        try:
            prompt = (
                "You are helping create an anonymous 'echo' from someone's private journal entry. "
                "Distill the emotional core into a single poetic phrase of 6-8 words maximum. "
                "Remove all names, places, dates, relationships, and any identifying detail. "
                "The result should feel universal. "
                "Return ONLY the phrase — no quotes, no punctuation at the end, no explanation.\n\n"
                f"Journal entry:\n{content[:500]}"
            )

            response = anthropic_client.messages.create(
                model="claude-3-5-sonnet-20240620",
                max_tokens=60,
                messages=[{"role": "user", "content": prompt}]
            )

            fragment = response.content[0].text.strip()
            if not fragment or len(fragment) >= 150:
                print(f"[echo] Fragment invalid or too long: '{fragment}'")
                return

            # Use a dedicated app context for this thread
            with app.app_context():
                entry = db.session.get(JournalEntry, entry_id)
                if entry:
                    entry.echo_fragment = fragment
                    entry.echo_approved = True
                    db.session.commit()
                    print(f"[echo] Saved for entry {entry_id}: '{fragment}'")
                else:
                    print(
                        f"[echo] Entry {entry_id} not found in background thread")

        except Exception as e:
            print(f"[echo] ERROR in background thread: {e}")
            import traceback
            traceback.print_exc()

    t = threading.Thread(target=_worker, daemon=True)
    t.start()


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
    mood = data.get('mood_before', '').strip()

    try:
        # ── ATOMIC increment: never read-then-write, just UPDATE directly ──
        # This is the core fix — avoids stale SQLAlchemy cache and race conditions.
        db.session.execute(
            text(
                "UPDATE global_stat SET total_words_released = total_words_released + :wc WHERE id = 1"
            ),
            {"wc": word_count}
        )

        entry = JournalEntry(
            content=content,
            word_count=word_count,
            mood_before=mood or None,
            echo_approved=False
        )
        db.session.add(entry)
        db.session.commit()

        # Read back the fresh total after commit
        total = _get_fresh_total()

        entry_id = entry.id
        print(
            f"[burn] entry_id={entry_id} words={word_count} total={total} mood='{mood}'")

        # Fire-and-forget: echo generation in background thread
        _generate_echo_fragment(entry_id, content, mood)

        return jsonify(total=total)

    except Exception as e:
        db.session.rollback()
        print(f"[burn] DB ERROR: {e}")
        import traceback
        traceback.print_exc()
        return jsonify(error="Database error", detail=str(e)), 500


@app.route('/api/reframe', methods=['POST'])
def reframe():
    if not request.is_json:
        return jsonify(error="Expected JSON"), 400

    data = request.get_json(silent=True) or {}
    content = data.get('content', '').strip()
    mood = data.get('mood_before', '').strip()
    fallback = "You showed up today. That's enough."

    if not content or not anthropic_client:
        return jsonify(reframe=fallback)

    try:
        mood_context = f"Their mood before writing was: {mood}. " if mood else ""
        prompt = (
            "You are a gentle, wise presence — not a therapist, not a life coach. "
            "Someone has just written and released their private thoughts. "
            f"{mood_context}"
            "Offer ONE single short reframe: a gentle shift in perspective, "
            "a soft truth, or a quiet acknowledgment. "
            "Speak directly in second person. "
            "Maximum 2 sentences. No advice. No questions. No clichés. "
            "Be human and quietly powerful.\n\n"
            f"What they released:\n{content[:800]}"
        )

        response = anthropic_client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=120,
            messages=[{"role": "user", "content": prompt}]
        )

        reframe_text = response.content[0].text.strip()
        print(f"[reframe] Generated for mood='{mood}'")
        return jsonify(reframe=reframe_text)

    except Exception as e:
        print(f"[reframe] ERROR: {e}")
        return jsonify(reframe=fallback)


@app.route('/api/gratitude', methods=['POST'])
def save_gratitude():
    if not request.is_json:
        return jsonify(error="Expected JSON"), 400

    data = request.get_json(silent=True)
    if not data:
        return jsonify(error="Could not parse JSON"), 400

    item_1 = data.get('item_1', '').strip()
    item_2 = data.get('item_2', '').strip()
    item_3 = data.get('item_3', '').strip()

    print(f"[gratitude] Received: '{item_1}' | '{item_2}' | '{item_3}'")

    if not item_1 or not item_2 or not item_3:
        return jsonify(error="All three gratitude items are required"), 400

    try:
        entry = GratitudeEntry(item_1=item_1, item_2=item_2, item_3=item_3)
        db.session.add(entry)
        db.session.commit()
        print(f"[gratitude] Saved id={entry.id}")
        return jsonify(success=True, id=entry.id)

    except Exception as e:
        db.session.rollback()
        print(f"[gratitude] DB ERROR: {e}")
        import traceback
        traceback.print_exc()
        return jsonify(error="Database error", detail=str(e)), 500


@app.route('/api/echoes', methods=['GET'])
def get_echoes():
    try:
        entries = (
            JournalEntry.query
            .filter(
                JournalEntry.echo_approved == True,
                JournalEntry.echo_fragment.isnot(None),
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
        # Always read fresh from DB — bypasses SQLAlchemy identity map cache
        total = _get_fresh_total()
        return jsonify(total=total)
    except Exception as e:
        print(f"[stats] ERROR: {e}")
        return jsonify(error="Database error"), 500


# ─── Debug route (remove before production) ───────
@app.route('/api/debug')
def debug_entries():
    journal = [
        {"id": e.id, "words": e.word_count, "mood": e.mood_before,
         "echo": e.echo_fragment, "approved": e.echo_approved, "time": str(e.timestamp)}
        for e in JournalEntry.query.order_by(JournalEntry.id.desc()).limit(10).all()
    ]
    gratitude = [
        {"id": e.id, "item_1": e.item_1, "item_2": e.item_2,
         "item_3": e.item_3, "time": str(e.timestamp)}
        for e in GratitudeEntry.query.order_by(GratitudeEntry.id.desc()).limit(10).all()
    ]
    total = _get_fresh_total()
    return jsonify(
        journal_entries=journal,
        gratitude_entries=gratitude,
        total_words=total
    )


if __name__ == '__main__':
    app.run(debug=True)
