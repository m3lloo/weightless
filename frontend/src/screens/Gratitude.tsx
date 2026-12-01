import { Heart, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../api";
import { BackLink } from "../components/BackLink";
import { useApp } from "../context/AppContext";
import { drawIn } from "../lib/anim";
import { playChime } from "../lib/audio";
import { navigate } from "../router";

function CheckMark({ id }: { id: string }) {
  useEffect(() => { drawIn(`#${id} path`); }, [id]);
  return (
    <span className="grat__check" id={id} role="img" aria-label="Kept">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

const PLACEHOLDERS = ["Something small that was good…", "Another small thing…", "One more…"];

export function Gratitude() {
  const { sound, recordSession, toast } = useApp();
  const [values, setValues] = useState(["", "", ""]);
  const [kept, setKept] = useState(0);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const refs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];

  useEffect(() => { refs[Math.min(kept, 2)].current?.focus(); }, [kept]); // eslint-disable-line react-hooks/exhaustive-deps

  function keep(e: FormEvent) {
    e.preventDefault();
    if (!values[kept].trim()) { toast("Write something small first."); return; }
    setKept(kept + 1);
  }

  async function hold() {
    setSaving(true);
    if (sound) playChime();
    recordSession({ time: Date.now(), words: 3, type: "gratitude" });
    try {
      await api.gratitude(values.map((v) => v.trim()) as [string, string, string]);
    } catch {
      toast("Saved on this device only. We couldn't reach the server.");
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="solo">
        <h1 className="stage-title">Well done.</h1>
        <ol className="held">
          {values.map((v, i) => (
            <li key={i}><span className="num">{String(i + 1).padStart(2, "0")}</span><span>{v}</span></li>
          ))}
        </ol>
        <div className="stage-actions">
          <button type="button" className="btn btn--ghost" onClick={() => navigate("/")}>
            <RefreshCw size={16} aria-hidden="true" /> Return to center
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="solo">
      <BackLink to="/" />
      <h1 className="stage-title">Three small things.</h1>
      <form onSubmit={keep} className="gratitude">
        {values.map((v, i) => (
          <div key={i} className="grat" data-state={i < kept ? "kept" : i === kept ? "active" : "locked"}>
            <label htmlFor={`g${i}`} className="num">{String(i + 1).padStart(2, "0")}</label>
            <input
              id={`g${i}`}
              ref={refs[i]}
              className="field"
              type="text"
              autoComplete="off"
              maxLength={500}
              placeholder={PLACEHOLDERS[i]}
              value={v}
              disabled={i !== kept}
              onChange={(e) => setValues(values.map((x, j) => (j === i ? e.target.value : x)))}
            />
            {i < kept ? (
              <CheckMark id={`kept-${i}`} />
            ) : (
              <button type="submit" className="btn btn--ghost btn--sm" disabled={i !== kept}>Keep</button>
            )}
          </div>
        ))}
      </form>

      {kept === 3 && (
        <div className="grat__done">
          <p>These are yours. They happened.</p>
          <button type="button" className="btn btn--primary" onClick={hold} disabled={saving}>
            <Heart size={18} aria-hidden="true" /> Hold them
          </button>
        </div>
      )}
    </div>
  );
}
