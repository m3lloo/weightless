import { RefreshCw } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { useCountUp, useLightUp } from "../../lib/anim";
import { navigate } from "../../router";

const CELLS = 35;

export function DoneStep({ words }: { words: number }) {
  const { personalWords, history, resetJourney } = useApp();
  const weight = (words * 0.5).toFixed(1);
  const wordsRef = useCountUp(words, 900);
  const grid = useLightUp<HTMLDivElement>(history.length);

  function reset() {
    if (window.confirm("This will erase your journey record on this device. Continue?")) {
      resetJourney();
    }
  }

  return (
    <>
      <h1 className="stage-title">You let it go.</h1>

      <div className="summary">
        <p className="summary__line">
          You released <strong className="figure" ref={wordsRef}>{words}</strong> {words === 1 ? "word" : "words"}.
        </p>
        <p className="summary__sub">
          That’s <strong className="figure">{weight} mg</strong> you no longer carry.
        </p>
        <p className="summary__total">
          Your lifetime total: <span className="figure">{personalWords.toLocaleString()}</span> words
        </p>
      </div>

      <section className="journey" aria-labelledby="journey-title">
        <div className="journey__head">
          <h2 id="journey-title">Your journey</h2>
          <button type="button" className="btn btn--quiet btn--sm" onClick={reset}>Reset</button>
        </div>
        <div className="journey__grid" ref={grid} role="img" aria-label={`${history.length} sessions completed`}>
          {Array.from({ length: CELLS }, (_, i) => (
            <i
              key={i}
              data-on={i < history.length ? "true" : "false"}
              data-recent={i === history.length - 1 ? "true" : "false"}
            />
          ))}
        </div>
        <p className="journey__hint">Each square is a session completed.</p>
      </section>

      <div className="stage-actions">
        <button type="button" className="btn btn--ghost" onClick={() => navigate("/")}>
          <RefreshCw size={16} aria-hidden="true" /> Return to center
        </button>
      </div>
    </>
  );
}
