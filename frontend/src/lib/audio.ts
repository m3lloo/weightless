/** Web Audio soundscapes and release sounds. Everything is synthesised; no files. */

import type { ReleaseKind, Soundscape } from "../types";

let ctx: AudioContext | null = null;
let node: { stop: () => void } | null = null;
let bed: GainNode | null = null;

function audio(): AudioContext {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noise(c: AudioContext, seconds: number): AudioBuffer {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

export function stopSoundscape(): void {
  try { node?.stop(); } catch { /* already stopped */ }
  try { bed?.disconnect(); } catch { /* already disconnected */ }
  node = null;
  bed = null;
}

export function startSoundscape(type: Soundscape): void {
  stopSoundscape();
  if (type === "none") return;
  const c = audio();
  bed = c.createGain();
  bed.gain.setValueAtTime(0, c.currentTime);
  bed.gain.linearRampToValueAtTime(0.06, c.currentTime + 2);
  bed.connect(c.destination);

  if (type === "drone") {
    const a = c.createOscillator();
    const b = c.createOscillator();
    a.frequency.value = 55;
    b.frequency.value = 82.4;
    const mix = c.createGain();
    mix.gain.value = 0.5;
    a.connect(mix); b.connect(mix); mix.connect(bed);
    a.start(); b.start();
    node = { stop: () => { a.stop(); b.stop(); } };
    return;
  }

  const src = c.createBufferSource();
  src.buffer = noise(c, 2);
  src.loop = true;
  const filter = c.createBiquadFilter();
  if (type === "rain") {
    filter.type = "bandpass"; filter.frequency.value = 1200; filter.Q.value = 0.4;
  } else {
    filter.type = "lowpass"; filter.frequency.value = 600;
  }
  src.connect(filter); filter.connect(bed);
  src.start();
  node = src;
}

export function playRelease(kind: ReleaseKind): void {
  const c = audio();
  if (kind === "fire") {
    for (let i = 0; i < 8; i++) {
      const src = c.createBufferSource();
      src.buffer = noise(c, 0.08);
      const f = c.createBiquadFilter();
      f.type = "bandpass"; f.frequency.value = 800 + Math.random() * 1200;
      const g = c.createGain();
      g.gain.value = 0.06 + Math.random() * 0.08;
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(c.currentTime + i * 0.09);
    }
    return;
  }
  const g = c.createGain();
  g.gain.setValueAtTime(0.12, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.5);
  g.connect(c.destination);
  const src = c.createBufferSource();
  src.buffer = noise(c, 0.6);
  const f = c.createBiquadFilter();
  f.type = "highpass";
  f.frequency.setValueAtTime(3000, c.currentTime);
  f.frequency.exponentialRampToValueAtTime(400, c.currentTime + 0.5);
  src.connect(f); f.connect(g);
  src.start();
}

export function playChime(): void {
  const c = audio();
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.frequency.value = 528;
  g.gain.setValueAtTime(0, c.currentTime);
  g.gain.linearRampToValueAtTime(0.06, c.currentTime + 0.3);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 2);
  osc.connect(g); g.connect(c.destination);
  osc.start(); osc.stop(c.currentTime + 2);
}
