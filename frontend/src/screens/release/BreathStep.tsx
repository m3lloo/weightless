import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

const PHASES = [
  { name: "Inhale", sub: "Breathe in slowly", ms: 4000, scale: 1 },
  { name: "Hold", sub: "Hold gently", ms: 4000, scale: 1 },
  { name: "Exhale", sub: "Release everything", ms: 6000, scale: 0.6 },
  { name: "Rest", sub: "A moment of stillness", ms: 2000, scale: 0.6 },
];
const CYCLES = 3;
const CIRCUMFERENCE = 339.3;

export function BreathStep({ onDone }: { onDone: () => void }) {
  const [idx, setIdx] = useState(0);
  const arc = useRef<SVGCircleElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let raf = 0;
    let phase = 0;
    let cycles = 0;
    let start = performance.now();
    let alive = true;

    const tick = (now: number) => {
      if (!alive) return;
      const progress = Math.min((now - start) / PHASES[phase].ms, 1);
      arc.current?.style.setProperty("stroke-dashoffset", String(CIRCUMFERENCE * (1 - progress)));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
        return;
      }
      phase = (phase + 1) % PHASES.length;
      if (phase === 0 && ++cycles >= CYCLES) {
        done.current();
        return;
      }
      start = now;
      setIdx(phase);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, []);

  const phase = PHASES[idx];
  const sweeping = phase.name === "Inhale" || phase.name === "Exhale";
  return (
    <div className="breath">
      <motion.div
        className="breath__ring"
        initial={{ scale: 0.6 }}
        animate={{ scale: phase.scale }}
        transition={{ duration: sweeping ? phase.ms / 1000 : 0.4, ease: "easeInOut" }}
      >
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle className="breath__track" cx="60" cy="60" r="54" />
          <circle ref={arc} className="breath__arc" cx="60" cy="60" r="54" />
        </svg>
      </motion.div>
      <p className="breath__label" aria-live="polite">{phase.name}</p>
      <p className="breath__sub">{phase.sub}</p>
    </div>
  );
}
