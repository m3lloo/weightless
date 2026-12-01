"""Supabase (Postgres) store, using the service-role key from the server only."""

from supabase import Client, create_client


class SupabaseStore:
    name = "supabase"

    def __init__(self, url: str, service_key: str) -> None:
        self.client: Client = create_client(url, service_key)

    def total_words(self) -> int:
        res = (self.client.table("global_stat").select("total_words_released")
               .eq("id", 1).limit(1).execute())
        return int(res.data[0]["total_words_released"]) if res.data else 0

    def add_release(self, word_count, mood_before, echo) -> int:
        res = self.client.table("release").insert({
            "word_count": word_count, "mood_before": mood_before, "echo_fragment": echo,
        }).execute()
        self.client.rpc("add_words", {"n": word_count}).execute()
        return int(res.data[0]["id"])

    def set_mood_after(self, release_id, mood_after) -> None:
        self.client.table("release").update({"mood_after": mood_after}).eq("id", release_id).execute()

    def echoes(self, limit):
        res = (self.client.table("release")
               .select("echo_fragment, mood_before, word_count, created_at")
               .order("created_at", desc=True).limit(limit).execute())
        return [{"fragment": r["echo_fragment"], "mood": r["mood_before"],
                 "words": r["word_count"], "time": r["created_at"]} for r in res.data]

    def add_gratitude(self, items) -> int:
        res = self.client.table("gratitude_entry").insert(
            {"item_1": items[0], "item_2": items[1], "item_3": items[2]}).execute()
        return int(res.data[0]["id"])

    def add_grounding(self, technique, duration_seconds) -> int:
        res = self.client.table("grounding_entry").insert(
            {"technique": technique, "duration_seconds": duration_seconds}).execute()
        return int(res.data[0]["id"])

    def add_support_check_in(self, personal_safety) -> int:
        res = self.client.table("support_check_in").insert(
            {"personal_safety": personal_safety}).execute()
        return int(res.data[0]["id"])
