import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { BackLink } from "../components/BackLink";
import { useStaggerIn } from "../lib/anim";
import type { Echo } from "../types";

type State = { kind: "loading" } | { kind: "error" } | { kind: "ready"; echoes: Echo[] };

export function Echoes() {
  const [state, setState] = useState<State>({ kind: "loading" });

  const load = useCallback(() => {
    setState({ kind: "loading" });
    api.echoes()
      .then((d) => setState({ kind: "ready", echoes: d.echoes }))
      .catch(() => setState({ kind: "error" }));
  }, []);

  useEffect(load, [load]);
  const body = useStaggerIn<HTMLTableSectionElement>("tr", [state.kind]);

  return (
    <div className="solo solo--wide">
      <BackLink to="/" />
      <h1 className="stage-title">What the world released.</h1>
      <p className="lead">Fragments only. Nothing you write is stored, and nothing identifiable is shown.</p>

      {state.kind === "loading" && (
        <ul className="echo-skeleton" aria-busy="true" aria-label="Loading echoes">
          {[0, 1, 2, 3].map((i) => <li key={i}><span className="skeleton" /></li>)}
        </ul>
      )}

      {state.kind === "error" && (
        <div className="empty" role="alert">
          <p>Could not load echoes.</p>
          <button type="button" className="btn btn--ghost" onClick={load}>Try again</button>
        </div>
      )}

      {state.kind === "ready" && state.echoes.length === 0 && (
        <div className="empty">
          <p>No echoes yet. Be the first to release.</p>
          <a className="btn btn--primary" href="#/release">Begin releasing</a>
        </div>
      )}

      {state.kind === "ready" && state.echoes.length > 0 && (
        <table className="echoes">
          <thead>
            <tr><th scope="col">Fragment</th><th scope="col">Mood</th><th scope="col" className="num">Words</th></tr>
          </thead>
          <tbody ref={body}>
            {state.echoes.map((e, i) => (
              <tr key={`${e.time}-${i}`}>
                <td className="echoes__text">{e.fragment}</td>
                <td>{e.mood ? e.mood.toLowerCase() : "released"}</td>
                <td className="num">{e.words}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
