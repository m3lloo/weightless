"""JSON API. Every route validates its input and never stores journal text."""

from flask import Blueprint, current_app, request

from .content import pick_echo, pick_reframe
from .errors import fail, ok
from .store import MOODS_AFTER, MOODS_BEFORE, SAFETY_LEVELS

bp = Blueprint("api", __name__, url_prefix="/api")

MAX_WORDS = 20000


def store():
    return current_app.extensions["store"]


def body() -> dict:
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def text(value, limit: int) -> str:
    return value.strip() if isinstance(value, str) and len(value.strip()) <= limit else ""


@bp.get("/health")
def health():
    return ok({"store": store().name})


@bp.get("/stats")
def stats():
    return ok({"total": store().total_words()})


@bp.post("/release")
def release():
    """Record the shape of a release. The text itself stays in the browser."""
    data = body()
    words = data.get("word_count")
    if not isinstance(words, int) or isinstance(words, bool) or not 1 <= words <= MAX_WORDS:
        return fail(f"word_count must be a whole number from 1 to {MAX_WORDS}.")
    mood = data.get("mood_before")
    if mood not in MOODS_BEFORE:
        mood = None

    release_id = store().add_release(words, mood, pick_echo())
    return ok({"release_id": release_id, "total": store().total_words()}, 201)


@bp.post("/release/<int:release_id>/after")
def release_after(release_id: int):
    mood = body().get("mood_after")
    if mood not in MOODS_AFTER:
        return fail("Unknown mood.")
    store().set_mood_after(release_id, mood)
    return ok()


@bp.get("/reframe")
def reframe():
    mood = request.args.get("mood")
    return ok({"reframe": pick_reframe(mood if mood in MOODS_BEFORE else None)})


@bp.get("/echoes")
def echoes():
    return ok({"echoes": store().echoes(50)})


@bp.post("/gratitude")
def gratitude():
    data = body()
    items = tuple(text(data.get(f"item_{i}"), 500) for i in (1, 2, 3))
    if not all(items):
        return fail("Three items are required, each up to 500 characters.")
    return ok({"id": store().add_gratitude(items)}, 201)


@bp.post("/grounding")
def grounding():
    data = body()
    technique = text(data.get("technique"), 100)
    seconds = data.get("duration_seconds", 0)
    if not technique:
        return fail("technique is required.")
    if not isinstance(seconds, int) or isinstance(seconds, bool) or not 0 <= seconds <= 86400:
        seconds = 0
    return ok({"id": store().add_grounding(technique, seconds)}, 201)


@bp.post("/support-checkin")
def support_checkin():
    level = body().get("personal_safety")
    if level not in SAFETY_LEVELS:
        return fail("personal_safety must be safe, concerning or crisis.")
    return ok({"id": store().add_support_check_in(level)}, 201)
