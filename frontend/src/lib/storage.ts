/** localStorage that never throws (private windows, blocked storage). */

export function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the app still works without it */
  }
}

export function clearAll(): void {
  try {
    localStorage.clear();
  } catch {
    /* ignore */
  }
}

export const KEYS = {
  theme: "weightless.theme",
  history: "weightless.history",
  words: "weightless.words",
  milestone: "weightless.milestone",
} as const;
