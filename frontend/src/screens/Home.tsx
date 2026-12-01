import { ArrowRight } from "lucide-react";
import { useApp } from "../context/AppContext";
import { MODES } from "../content";
import { useCountUp, useStaggerIn } from "../lib/anim";

export function Home() {
  const { globalTotal } = useApp();
  const count = useCountUp(globalTotal);
  const list = useStaggerIn<HTMLOListElement>("li");

  return (
    <div className="home">
      <h1 className="stage-display">What do you need today?</h1>

      <p className="counter">
        <span className="counter__figure figure" ref={count} aria-live="polite" />
        <span className="counter__label">words released globally</span>
        <a className="counter__link" href="#/echoes">Read the echoes</a>
      </p>

      <nav aria-label="Choose a practice">
        <ol className="modes" ref={list}>
          {MODES.map((m, i) => (
            <li key={m.path}>
              <a className="mode" href={`#${m.path}`}>
                <span className="mode__num num">{String(i + 1).padStart(2, "0")}</span>
                <span className="mode__name">{m.label}</span>
                <span className="mode__desc">{m.desc}</span>
                <ArrowRight className="mode__go" size={20} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
