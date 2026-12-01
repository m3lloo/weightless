import type { Echo, MoodAfter, MoodBefore, Safety } from "./types";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError("Can't reach the server.", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success) {
    throw new ApiError(data?.error ?? "Request failed.", res.status);
  }
  return data as T;
}

const post = <T,>(path: string, body: unknown) =>
  request<T>(path, { method: "POST", body: JSON.stringify(body) });

export const api = {
  stats: () => request<{ total: number }>("/stats"),
  release: (word_count: number, mood_before: MoodBefore | null) =>
    post<{ release_id: number; total: number }>("/release", { word_count, mood_before }),
  releaseAfter: (id: number, mood_after: MoodAfter) =>
    post<unknown>(`/release/${id}/after`, { mood_after }),
  reframe: (mood: MoodBefore | null) =>
    request<{ reframe: string }>(`/reframe${mood ? `?mood=${mood}` : ""}`),
  echoes: () => request<{ echoes: Echo[] }>("/echoes"),
  gratitude: (items: [string, string, string]) =>
    post<{ id: number }>("/gratitude", { item_1: items[0], item_2: items[1], item_3: items[2] }),
  grounding: (technique: string, duration_seconds: number) =>
    post<{ id: number }>("/grounding", { technique, duration_seconds }),
  supportCheckIn: (personal_safety: Safety) =>
    post<{ id: number }>("/support-checkin", { personal_safety }),
};
