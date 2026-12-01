import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../../api";
import type { MoodBefore } from "../../types";

const FALLBACK = "You showed up today. That's enough.";

export function ReframeStep({ mood, onNext }: { mood: MoodBefore | null; onNext: () => void }) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    api.reframe(mood)
      .then((d) => live && setText(d.reframe))
      .catch(() => live && setText(FALLBACK));
    return () => { live = false; };
  }, [mood]);

  return (
    <>
      <h1 className="stage-title">One thought back.</h1>
      <blockquote className="reframe" aria-busy={text === null}>
        {text ?? <span className="skeleton" aria-label="Loading" />}
      </blockquote>
      <div className="stage-actions">
        <button type="button" className="btn btn--primary" onClick={onNext} disabled={text === null}>
          Continue <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
