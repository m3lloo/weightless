from flask import Flask, render_template, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text
from datetime import datetime
import os
import random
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


# ─── Fallbacks ────────────────────────────────────

# General reframe fallbacks — shown randomly when Claude is unavailable
REFRAME_FALLBACKS = [
    "You showed up today. That's enough.",
    "The weight you carried here was real. So is the courage it took to set it down.",
    "Naming something difficult is the first act of healing. You just did that.",
    "Whatever brought you here tonight — you didn't ignore it. That matters.",
    "Some things don't need to be solved. They just need to be released. You released something today.",
    "You are not the heaviest thing you feel right now.",
    "The fact that you wrote it means part of you is already ready to let it go.",
    "Carrying less is not weakness. It is how you go further.",
    "You gave your pain somewhere to be. That is a quiet form of courage.",
    "Today you chose to feel it instead of bury it. That is harder than it looks.",
    "What you released was real. So is the space it left behind.",
    "You are allowed to put things down. Even the things that feel permanent.",
    "Something in you knew this needed to come out. Trust that part of you.",
    "Not every heavy thing is yours to carry forever. You just proved that.",
    "The words are gone. But the relief — that part stays.",
    "Writing it made it smaller. You are already bigger than what you released.",
    "Whatever you felt in those words — you survived it long enough to write it down.",
    "You didn't look away today. That takes more strength than most people know.",
]

# Mood-specific reframes — more personal when we know how they were feeling
MOOD_REFRAME_FALLBACKS = {
    "Heavy": [
        "The heaviest things are the ones we stop naming. You named yours today.",
        "Something burdened you enough to bring you here. Letting it land on the page is the first step to setting it down.",
        "You carried that weight all the way here. You don't have to carry it back.",
        "Heavy doesn't mean permanent. You just made it a little lighter.",
    ],
    "Sharp": [
        "Anxiety sharpens everything — including the parts of you that know how to cope. You're using one right now.",
        "The edge you feel is real. So is your ability to survive it.",
        "You brought the sharpness here instead of turning it inward. That is wisdom.",
        "The tension needed somewhere to go. You gave it one.",
    ],
    "Noisy": [
        "The noise was loud enough to bring you here. The silence after release is yours.",
        "You gave the chaos a shape. That is how it loses its power over you.",
        "All that noise — and you still sat down and wrote through it. That is remarkable.",
        "You turned the noise into words. Words can be released. Noise cannot.",
    ],
    "Empty": [
        "Empty isn't broken. Sometimes it's just what comes after carrying too much for too long.",
        "You showed up even when you felt hollow. That quiet act of presence is not small.",
        "Numbness is the mind protecting itself. You are safe enough to feel again whenever you're ready.",
        "Even empty, you came here. That means something is still looking for light.",
    ],
}

# Echo fallbacks — used when Claude can't generate a fragment
# Written to feel like they could be real journal distillations
ECHO_FALLBACKS = [
    "something heavy left the body today",
    "the words finally found somewhere to go",
    "what was held is now released",
    "the weight had a name after all",
    "silence where the noise used to be",
    "letting go looks different every time",
    "the heart put something down today",
    "what burned needed to burn",
    "the unnamed thing finally got words",
    "carried long enough now set free",
    "some things only shrink when spoken",
    "the chest a little lighter now",
    "it was real and now it is gone",
    "the mind exhaled what it held",
    "grief or relief both need release",
    "the page held what the heart could not",
    "a long time coming finally here",
    "put down what was never mine to carry",
    "the storm passed through instead of staying",
    "something true was finally allowed to leave",
]


def get_reframe_fallback(mood=None):
    """Return a mood-aware fallback if possible, else a random general one."""
    if mood and mood in MOOD_REFRAME_FALLBACKS:
        # 65% chance mood-specific, 35% general — avoids feeling too mechanical
        if random.random() < 0.65:
            return random.choice(MOOD_REFRAME_FALLBACKS[mood])
    return random.choice(REFRAME_FALLBACKS)


def get_echo_fallback():
    return random.choice(ECHO_FALLBACKS)


# ─── Helper: get current global total (always fresh) ──────────────────

def _get_fresh_total():
    result = db.session.execute(
        text("SELECT total_words_released FROM global_stat WHERE id = 1")
    ).fetchone()
    return result[0] if result else 0


# ─── Helper: generate echo fragment (runs in background thread) ───

def _generate_echo_fragment(entry_id, content, mood):
    if not anthropic_client:
        # No API key — save a fallback echo so the Echoes wall isn't empty
        with app.app_context():
            try:
                entry = db.session.get(JournalEntry, entry_id)
                if entry:
                    entry.echo_fragment = get_echo_fallback()
                    entry.echo_approved = True
                    db.session.commit()
                    print(f"[echo] Saved fallback echo for entry {entry_id}")
            except Exception as e:
                print(f"[echo] Fallback save error: {e}")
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
                model="claude-sonnet-4-20250514",
                max_tokens=60,
                messages=[{"role": "user", "content": prompt}]
            )

            fragment = response.content[0].text.strip()
            if not fragment or len(fragment) >= 150:
                print(f"[echo] Fragment invalid — using fallback")
                fragment = get_echo_fallback()

            with app.app_context():
                entry = db.session.get(JournalEntry, entry_id)
                if entry:
                    entry.echo_fragment = fragment
                    entry.echo_approved = True
                    db.session.commit()
                    print(f"[echo] Saved for entry {entry_id}: '{fragment}'")

        except Exception as e:
            print(f"[echo] ERROR: {e} — saving fallback instead")
            # Claude failed mid-way — still save a fallback so echoes wall has content
            with app.app_context():
                try:
                    entry = db.session.get(JournalEntry, entry_id)
                    if entry and not entry.echo_fragment:
                        entry.echo_fragment = get_echo_fallback()
                        entry.echo_approved = True
                        db.session.commit()
                        print(
                            f"[echo] Saved fallback after error for entry {entry_id}")
                except Exception as e2:
                    print(f"[echo] Fallback save also failed: {e2}")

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

        total = _get_fresh_total()
        entry_id = entry.id
        print(
            f"[burn] entry_id={entry_id} words={word_count} total={total} mood='{mood}'")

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

    # No API key — return mood-aware fallback immediately
    if not content or not anthropic_client:
        return jsonify(reframe=get_reframe_fallback(mood))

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
        print(f"[reframe] ERROR: {e} — using fallback")
        return jsonify(reframe=get_reframe_fallback(mood))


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
