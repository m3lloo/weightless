"""Persistence. Supabase when credentials are set, memory otherwise."""

from typing import Protocol

MOODS_BEFORE = ("Heavy", "Sharp", "Noisy", "Empty")
MOODS_AFTER = ("Lighter", "Quieter", "Stronger", "Tired")
SAFETY_LEVELS = ("safe", "concerning", "crisis")


class Store(Protocol):
    name: str

    def total_words(self) -> int: ...
    def add_release(self, word_count: int, mood_before: str | None, echo: str) -> int: ...
    def set_mood_after(self, release_id: int, mood_after: str) -> None: ...
    def echoes(self, limit: int) -> list[dict]: ...
    def add_gratitude(self, items: tuple[str, str, str]) -> int: ...
    def add_grounding(self, technique: str, duration_seconds: int) -> int: ...
    def add_support_check_in(self, personal_safety: str) -> int: ...


def build_store(config) -> Store:
    if config.SUPABASE_URL and config.SUPABASE_SERVICE_KEY:
        from .supabase_store import SupabaseStore

        return SupabaseStore(config.SUPABASE_URL, config.SUPABASE_SERVICE_KEY)

    from .memory_store import MemoryStore

    return MemoryStore()
