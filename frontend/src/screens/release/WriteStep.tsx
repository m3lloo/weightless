import { Flame, Scissors, Shuffle } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { HeatGauge } from "../../components/HeatGauge";
import { useApp } from "../../context/AppContext";
import { MOOD_SOUNDSCAPE, PROMPTS, SOUNDSCAPES } from "../../content";
import { playRelease, startSoundscape, stopSoundscape } from "../../lib/audio";
import { burn } from "../../lib/burn";
import type { MoodBefore, ReleaseKind, Soundscape } from "../../types";

const WORDS_PER_STEP = 30;

export function WriteStep({ mood, onRelease }: {
  mood: MoodBefore | null;
  onRelease: (words: number) => void;
}) {
  const { sound, toast } = useApp();
  const [text, setText] = useState("");
  const [flow, setFlow] = useState(false);
  const [veiled, setVeiled] = useState(false);
  const [prompt, setPrompt] = useState("The silence is waiting for your words…");
  const [burning, setBurning] = useState<ReleaseKind | null>(null);
  const [scape, setScape] = useState<Soundscape>(mood ? MOOD_SOUNDSCAPE[mood] : "none");

  const area = useRef<HTMLTextAreaElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pool = useRef<string[]>([]);
  const veil = useRef<number>();

  const words = useMemo(() => (text.trim() ? text.trim().split(/\s+/).length : 0), [text]);
  const lit = Math.min(6, Math.ceil(words / WORDS_PER_STEP));
  const weight = (words * 0.5).toFixed(1);

  useEffect(() => {
    if (sound) startSoundscape(scape); else stopSoundscape();
    return stopSoundscape;
  }, [scape, sound]);

  useEffect(() => { area.current?.focus(); }, []);
  useEffect(() => () => window.clearTimeout(veil.current), []);

  function onInput(value: string) {
    setText(value);
    if (!flow) return;
    setVeiled(false);
    window.clearTimeout(veil.current);
    veil.current = window.setTimeout(() => setVeiled(true), 1200);
  }

  function toggleFlow(on: boolean) {
    setFlow(on);
    setVeiled(false);
    window.clearTimeout(veil.current);
  }

  function nextPrompt() {
    if (pool.current.length === 0) pool.current = [...PROMPTS];
    const i = Math.floor(Math.random() * pool.current.length);
    setPrompt(pool.current.splice(i, 1)[0]);
  }

  function release(kind: ReleaseKind) {
    if (words < 1) { toast("Name the weight first."); return; }
    if (sound) playRelease(kind);
    stopSoundscape();
    if (canvas.current && area.current) burn(canvas.current, area.current.getBoundingClientRect(), kind);
    setBurning(kind);
    window.setTimeout(() => onRelease(words), 1400);
  }

  return (
    <>
      <canvas ref={canvas} className="burn-canvas" aria-hidden="true" />
      <div className="write__top">
        <p className="prompt" aria-live="polite">{prompt}</p>
        <button type="button" className="btn btn--ghost btn--sm" onClick={nextPrompt} disabled={!!burning}>
          <Shuffle size={16} aria-hidden="true" /> Give me a prompt
        </button>
      </div>

      <label className="visually-hidden" htmlFor="journal">Write what weighs on you</label>
      <textarea
        id="journal"
        ref={area}
        className="sheet"
        data-veiled={veiled}
        data-burning={burning ?? undefined}
        value={text}
        disabled={!!burning}
        onChange={(e) => onInput(e.target.value)}
        placeholder={"Write here. Everything written here is forgotten when you release it.\n\nPress Esc to hide instantly."}
      />

      <div className="write__gauge">
        <HeatGauge lit={lit} label={`${words} words written`} />
        <p className="gauge__read">
          <span className="figure">{words}</span> {words === 1 ? "word" : "words"},{" "}
          <span className="figure">{weight}</span> mg
        </p>
      </div>

      <div className="write__controls">
        <div className="control">
          <span className="control__label" id="scape-label">Soundscape</span>
          <div className="segmented" role="radiogroup" aria-labelledby="scape-label">
            {SOUNDSCAPES.map((s) => (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={scape === s.value}
                onClick={() => setScape(s.value)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <label className="switch">
          <input type="checkbox" checked={flow} onChange={(e) => toggleFlow(e.target.checked)} />
          <span className="switch__track" aria-hidden="true" />
          <span>Flow mode</span>
        </label>
      </div>

      <div className="write__actions">
        <button type="button" className="btn btn--primary" onClick={() => release("fire")} disabled={!!burning}>
          <Flame size={18} aria-hidden="true" /> Burn it
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => release("shred")} disabled={!!burning}>
          <Scissors size={18} aria-hidden="true" /> Shred it
        </button>
      </div>
    </>
  );
}
