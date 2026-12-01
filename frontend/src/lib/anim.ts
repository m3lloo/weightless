/** Anime.js helpers. Motion (motion/react) owns layout and presence; Anime owns numbers, staggers and SVG. */

import { animate, createDrawable, stagger } from "animejs";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Counts a number up inside an element. The text is set to the final value first, so nothing depends on the animation. */
export function useCountUp(target: number | null, duration = 1100): RefObject<HTMLElement> {
  const ref = useRef<HTMLElement>(null);
  const shown = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (target === null) { el.textContent = ""; return; }
    if (prefersReducedMotion() || shown.current === target) {
      shown.current = target;
      el.textContent = target.toLocaleString();
      return;
    }
    const state = { value: shown.current };
    const anim = animate(state, {
      value: target,
      duration,
      ease: "outExpo",
      onUpdate: () => { el.textContent = Math.round(state.value).toLocaleString(); },
      onComplete: () => { shown.current = target; el.textContent = target.toLocaleString(); },
    });
    return () => { shown.current = Math.round(state.value); anim.pause(); };
  }, [target, duration]);

  return ref;
}

/** Fades children in with a short stagger, once, when the container mounts. */
export function useStaggerIn<T extends HTMLElement>(selector: string, deps: unknown[] = []): RefObject<T> {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return;
    const items = root.querySelectorAll(selector);
    if (items.length === 0) return;
    const anim = animate(items, {
      opacity: [0, 1],
      translateY: [10, 0],
      delay: stagger(45),
      duration: 520,
      ease: "outCubic",
    });
    return () => { anim.revert(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/** Draws an SVG path from nothing, for check marks. */
export function drawIn(selector: string, duration = 420): void {
  if (prefersReducedMotion()) return;
  animate(createDrawable(selector), { draw: ["0 0", "0 1"], duration, ease: "outCubic" });
}

/** Lights journey squares one after another. */
export function useLightUp<T extends HTMLElement>(count: number): RefObject<T> {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || count === 0 || prefersReducedMotion()) return;
    const lit = Array.from(root.querySelectorAll('[data-on="true"]'));
    const anim = animate(lit, {
      opacity: [0, 1],
      scale: [0.4, 1],
      delay: stagger(30),
      duration: 380,
      ease: "outBack",
    });
    return () => { anim.revert(); };
  }, [count]);
  return ref;
}
