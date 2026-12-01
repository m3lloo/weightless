import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from "react";
import { api } from "../api";
import { MILESTONES } from "../content";
import { stopSoundscape } from "../lib/audio";
import { KEYS, clearAll, read, write } from "../lib/storage";
import type { HistoryItem, Theme } from "../types";

interface AppState {
  globalTotal: number | null;
  setGlobalTotal: (n: number) => void;
  personalWords: number;
  history: HistoryItem[];
  recordSession: (item: HistoryItem) => void;
  resetJourney: () => void;
  sound: boolean;
  toggleSound: () => void;
  theme: Theme;
  toggleTheme: () => void;
  toast: (message: string) => void;
  notice: string | null;
  hidden: boolean;
  hide: () => void;
  reveal: () => void;
}

const Ctx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const value = useContext(Ctx);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [globalTotal, setGlobalTotal] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => read(KEYS.history, []));
  const [personalWords, setPersonalWords] = useState<number>(() => read(KEYS.words, 0));
  const [sound, setSound] = useState(true);
  const [theme, setTheme] = useState<Theme>(() => read<Theme>(KEYS.theme, "dark"));
  const [notice, setNotice] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const timer = useRef<number>();

  const hide = useCallback(() => { stopSoundscape(); setHidden(true); }, []);
  const reveal = useCallback(() => setHidden(false), []);

  useEffect(() => {
    api.stats().then((d) => setGlobalTotal(d.total)).catch(() => setGlobalTotal(null));
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    write(KEYS.theme, theme);
  }, [theme]);

  const toast = useCallback((message: string) => {
    setNotice(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(null), 4500);
  }, []);

  const recordSession = useCallback((item: HistoryItem) => {
    setHistory((prev) => {
      const next = [...prev, item];
      write(KEYS.history, next);
      const reached = read<number>(KEYS.milestone, 0);
      const hit = MILESTONES.find((m) => m.sessions === next.length && next.length > reached);
      if (hit) {
        write(KEYS.milestone, next.length);
        toast(hit.msg);
      }
      return next;
    });
    if (item.words > 0 && item.type !== "gratitude") {
      setPersonalWords((prev) => {
        write(KEYS.words, prev + item.words);
        return prev + item.words;
      });
    }
  }, [toast]);

  const resetJourney = useCallback(() => {
    clearAll();
    setHistory([]);
    setPersonalWords(0);
    setTheme("dark");
  }, []);

  const value = useMemo<AppState>(() => ({
    globalTotal, setGlobalTotal, personalWords, history, recordSession, resetJourney,
    sound,
    toggleSound: () => setSound((s) => { if (s) stopSoundscape(); return !s; }),
    theme,
    toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
    toast, notice, hidden, hide, reveal,
  }), [globalTotal, personalWords, history, recordSession, resetJourney, sound, theme, toast, notice, hidden, hide, reveal]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
