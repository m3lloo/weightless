import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import create_app  # noqa: E402
from app.config import TestConfig  # noqa: E402


@pytest.fixture()
def client():
    return create_app(TestConfig).test_client()


def test_release_updates_total_and_echo_wall(client):
    res = client.post("/api/release", json={"word_count": 12, "mood_before": "Heavy"})
    assert res.status_code == 201
    assert res.get_json()["total"] == 12
    assert client.get("/api/stats").get_json()["total"] == 12
    echoes = client.get("/api/echoes").get_json()["echoes"]
    assert len(echoes) == 1 and echoes[0]["mood"] == "Heavy"


def test_release_stores_no_journal_text(client):
    client.post("/api/release", json={"word_count": 3, "content": "secret words here"})
    assert "secret" not in client.get("/api/echoes").get_data(as_text=True)


@pytest.mark.parametrize("bad", [0, -1, 20001, "5", True, None])
def test_release_rejects_bad_word_count(client, bad):
    assert client.post("/api/release", json={"word_count": bad}).status_code == 400


def test_mood_after(client):
    rid = client.post("/api/release", json={"word_count": 2}).get_json()["release_id"]
    assert client.post(f"/api/release/{rid}/after", json={"mood_after": "Lighter"}).status_code == 200
    assert client.post(f"/api/release/{rid}/after", json={"mood_after": "x"}).status_code == 400


def test_reframe_is_curated(client):
    assert client.get("/api/reframe?mood=Sharp").get_json()["reframe"]


def test_gratitude_needs_three(client):
    assert client.post("/api/gratitude", json={"item_1": "a", "item_2": "b"}).status_code == 400
    ok = client.post("/api/gratitude", json={"item_1": "a", "item_2": "b", "item_3": "c"})
    assert ok.status_code == 201


def test_support_checkin_validates(client):
    assert client.post("/api/support-checkin", json={"personal_safety": "crisis"}).status_code == 201
    assert client.post("/api/support-checkin", json={"personal_safety": "meh"}).status_code == 400


def test_unknown_api_route_is_json_404(client):
    res = client.get("/api/nope")
    assert res.status_code == 404 and res.is_json
