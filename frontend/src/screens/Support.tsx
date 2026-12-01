import { ExternalLink, RefreshCw } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { BackLink } from "../components/BackLink";
import { COPING, REMEMBER } from "../content";
import { navigate } from "../router";
import type { Safety } from "../types";

const CHECKS: { value: Safety; label: string }[] = [
  { value: "safe", label: "I'm safe" },
  { value: "concerning", label: "I'm struggling" },
  { value: "crisis", label: "Crisis now" },
];

export function Support() {
  const [answered, setAnswered] = useState<Safety | null>(null);

  function check(level: Safety) {
    setAnswered(level);
    api.supportCheckIn(level).catch(() => undefined);
  }

  return (
    <div className="support">
      <BackLink to="/" />
      <h1 className="stage-title">You’re not alone.</h1>
      <p className="lead">
        If you’re struggling, having suicidal thoughts, or just need to talk, help is available right now.
      </p>

      <section className="alert" aria-labelledby="crisis-title">
        <h2 id="crisis-title">In crisis?</h2>
        <a className="alert__number figure" href="tel:988">988</a>
        <p>Suicide &amp; Crisis Lifeline. Call or text, any hour.</p>
      </section>

      <table className="resources">
        <caption className="visually-hidden">Crisis resources</caption>
        <thead>
          <tr><th scope="col">Resource</th><th scope="col">How it helps</th><th scope="col"><span className="visually-hidden">Contact</span></th></tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">In crisis</th>
            <td>Immediate support available 24/7</td>
            <td><a href="tel:988">Call 988</a></td>
          </tr>
          <tr>
            <th scope="row">Crisis text</th>
            <td>Text when you can’t talk</td>
            <td>Text HOME to 741741</td>
          </tr>
          <tr>
            <th scope="row">International</th>
            <td>Helplines worldwide</td>
            <td>
              <a href="https://findahelpline.com/" target="_blank" rel="noreferrer">
                Find a helpline <ExternalLink size={14} aria-hidden="true" />
              </a>
            </td>
          </tr>
        </tbody>
      </table>

      <section className="check" aria-labelledby="check-title">
        <h2 id="check-title">How are you feeling?</h2>
        <div className="check__buttons">
          {CHECKS.map((c) => (
            <button
              key={c.value}
              type="button"
              className={`btn ${c.value === "crisis" ? "btn--primary" : "btn--ghost"}`}
              aria-pressed={answered === c.value}
              onClick={() => check(c.value)}
            >
              {c.label}
            </button>
          ))}
        </div>
        {answered && (
          <div className="remember" role="status">
            <h3>Remember:</h3>
            <ul>{REMEMBER.map((r) => <li key={r}>{r}</li>)}</ul>
            {answered === "crisis" && (
              <a className="btn btn--primary" href="tel:988">Call 988 now</a>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="coping-title">
        <h2 id="coping-title">Coping strategies that might help</h2>
        <ul className="coping">{COPING.map((c) => <li key={c}>{c}</li>)}</ul>
      </section>

      <div className="stage-actions">
        <button type="button" className="btn btn--ghost" onClick={() => navigate("/")}>
          <RefreshCw size={16} aria-hidden="true" /> Return to center
        </button>
      </div>
    </div>
  );
}
