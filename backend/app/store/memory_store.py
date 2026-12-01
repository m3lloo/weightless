"""In-process store for local development and tests. Data is lost on restart."""

import threading
from datetime import datetime, timezone
from itertools import count


class MemoryStore:
    name = "memory"

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._ids = count(1)
        self._total = 0
        self._releases: list[dict] = []
        self._gratitude: list[dict] = []
        self._grounding: list[dict] = []
        self._support: list[dict] = []

    def total_words(self) -> int:
        return self._total

    def add_release(self, word_count, mood_before, echo) -> int:
        with self._lock:
            rid = next(self._ids)
            self._total += word_count
            self._releases.append({
                "id": rid, "word_count": word_count, "mood_before": mood_before,
                "mood_after": None, "echo_fragment": echo,
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
            return rid

    def set_mood_after(self, release_id, mood_after) -> None:
        with self._lock:
            for row in self._releases:
                if row["id"] == release_id:
                    row["mood_after"] = mood_after

    def echoes(self, limit):
        with self._lock:
            rows = list(reversed(self._releases))[:limit]
        return [{"fragment": r["echo_fragment"], "mood": r["mood_before"],
                 "words": r["word_count"], "time": r["created_at"]} for r in rows]

    def add_gratitude(self, items) -> int:
        with self._lock:
            rid = next(self._ids)
            self._gratitude.append({"id": rid, "items": items})
            return rid

    def add_grounding(self, technique, duration_seconds) -> int:
        with self._lock:
            rid = next(self._ids)
            self._grounding.append({"id": rid, "technique": technique, "duration": duration_seconds})
            return rid

    def add_support_check_in(self, personal_safety) -> int:
        with self._lock:
            rid = next(self._ids)
            self._support.append({"id": rid, "safety": personal_safety})
            return rid
