import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { api } from "../api";
import { BackLink } from "../components/BackLink";
import { useApp } from "../context/AppContext";
import type { MoodAfter, MoodBefore } from "../types";
import { BreathStep } from "./release/BreathStep";
import { DoneStep } from "./release/DoneStep";
import { MoodAfterStep, MoodBeforeStep } from "./release/MoodStep";
import { ReframeStep } from "./release/ReframeStep";
import { WriteStep } from "./release/WriteStep";

type Step = "breath" | "mood" | "write" | "reframe" | "after" | "done";
const ORDER: Step[] = ["breath", "mood", "write", "reframe", "after", "done"];
const BACK: Partial<Record<Step, Step>> = { mood: "breath", write: "mood" };

export function Release() {
  const { setGlobalTotal, recordSession } = useApp();
  const [step, setStep] = useState<Step>("breath");
  const [mood, setMood] = useState<MoodBefore | null>(null);
  const [words, setWords] = useState(0);
  const releaseId = useRef<number | null>(null);

  async function released(count: number) {
    setWords(count);
    setStep("reframe");
    recordSession({ time: Date.now(), words: count, type: "release" });
    try {
      const res = await api.release(count, mood);
      releaseId.current = res.release_id;
      setGlobalTotal(res.total);
    } catch {
      /* the release already happened on this device; the shared counter can wait */
    }
  }

  function afterPicked(m: MoodAfter) {
    if (releaseId.current !== null) api.releaseAfter(releaseId.current, m).catch(() => undefined);
    setStep("done");
  }

  const progress = (ORDER.indexOf(step) + 1) / ORDER.length;
  const back = BACK[step];

  return (
    <div className="flow">
      <div className="flow__bar">
        {back ? <BackLink onClick={() => setStep(back)}>Back</BackLink> : <BackLink to="/" />}
        <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={ORDER.length} aria-valuenow={ORDER.indexOf(step) + 1} aria-label="Progress">
          <motion.i
            initial={false}
            animate={{ scaleX: progress }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.section
          key={step}
          className="flow__stage"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        >
          {step === "breath" && (
            <>
              <h1 className="stage-title">Take a breath.</h1>
              <BreathStep onDone={() => setStep("mood")} />
              <div className="stage-actions">
                <button type="button" className="btn btn--quiet" onClick={() => setStep("mood")}>Skip</button>
              </div>
            </>
          )}
          {step === "mood" && <MoodBeforeStep onPick={(m) => { setMood(m); setStep("write"); }} />}
          {step === "write" && <WriteStep mood={mood} onRelease={released} />}
          {step === "reframe" && <ReframeStep mood={mood} onNext={() => setStep("after")} />}
          {step === "after" && <MoodAfterStep onPick={afterPicked} />}
          {step === "done" && <DoneStep words={words} />}
        </motion.section>
      </AnimatePresence>
    </div>
  );
}
