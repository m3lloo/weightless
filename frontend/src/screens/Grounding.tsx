import { ArrowRight, Check, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { BackLink } from "../components/BackLink";
import { TECHNIQUES } from "../content";
import { navigate } from "../router";

function clock(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function Grounding({ technique }: { technique: string | null }) {
  const active = TECHNIQUES.find((t) => t.id === technique) ?? null;
  const [seconds, setSeconds] = useState(0);
  const [done, setDone] = useState(false);
  const started = useRef(Date.now());

  useEffect(() => {
    setDone(false);
    setSeconds(0);
    started.current = Date.now();
    if (!active) return;
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - started.current) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [active]);

  function finish() {
    if (!active) return;
    api.grounding(active.name, Math.floor((Date.now() - started.current) / 1000)).catch(() => undefined);
    setDone(true);
  }

  if (active && done) {
    return (
      <div className="solo">
        <h1 className="stage-title">You’re here.</h1>
        <p className="lead">You brought yourself back to the present moment. That takes awareness and strength.</p>
        <div className="stage-actions">
          <button type="button" className="btn btn--ghost" onClick={() => navigate("/")}>
            <RefreshCw size={16} aria-hidden="true" /> Return to center
          </button>
        </div>
      </div>
    );
  }

  if (active) {
    return (
      <div className="solo">
        <BackLink to="/grounding" />
        <h1 className="stage-title">{active.title}.</h1>
        <ol className="steps">
          {active.steps.map((s, i) => (
            <li key={i}><span className="num">{String(i + 1).padStart(2, "0")}</span><span>{s}</span></li>
          ))}
        </ol>
        <p className="elapsed" aria-label="Time spent">
          <span className="figure">{clock(seconds)}</span> of about {active.minutes} min
        </p>
        <div className="stage-actions">
          <button type="button" className="btn btn--primary" onClick={finish}>
            <Check size={18} aria-hidden="true" /> Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="solo">
      <BackLink to="/" />
      <h1 className="stage-title">Bring yourself back.</h1>
      <p className="lead">
        When anxiety or panic strikes, grounding techniques help you reconnect with the present moment.
        Choose a technique below.
      </p>
      <ul className="modes modes--compact">
        {TECHNIQUES.map((t, i) => (
          <li key={t.id}>
            <a className="mode" href={`#/grounding/${t.id}`}>
              <span className="mode__num num">{String(i + 1).padStart(2, "0")}</span>
              <span className="mode__name">{t.name}</span>
              <span className="mode__desc" />
              <span className="mode__time">About {t.minutes} min</span>
              <ArrowRight className="mode__go" size={20} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
