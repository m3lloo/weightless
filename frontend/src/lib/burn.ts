/** Canvas particles for the burn and shred effects. Colours come from the CSS tokens. */

import type { ReleaseKind } from "../types";

interface Particle {
  x: number; y: number; vx: number; vy: number;
  size: number; life: number; rot: number; spin: number;
}

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function burn(canvas: HTMLCanvasElement, area: DOMRect, kind: ReleaseKind): void {
  const c = canvas.getContext("2d");
  if (!c) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const hot = [token("--heat-6"), token("--heat-4"), token("--heat-2")];
  const paper = token("--color-ink-2");
  const fire = kind === "fire";
  const particles: Particle[] = Array.from({ length: fire ? 180 : 120 }, () => ({
    x: area.left + Math.random() * area.width,
    y: area.top + Math.random() * area.height,
    vx: (Math.random() - 0.5) * (fire ? 3 : 8),
    vy: fire ? -(Math.random() * 4 + 2) : Math.random() * 4 + 1,
    size: fire ? Math.random() * 8 + 4 : Math.random() * 4 + 2,
    life: 1,
    rot: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.3,
  }));

  canvas.dataset.active = "true";
  const frame = () => {
    c.clearRect(0, 0, canvas.width, canvas.height);
    let alive = 0;
    for (const p of particles) {
      if (p.life <= 0) continue;
      alive++;
      p.x += p.vx; p.y += p.vy;
      p.life -= fire ? 0.018 : 0.022;
      if (fire) { p.vy -= 0.08; p.vx *= 0.98; } else { p.vy += 0.15; p.rot += p.spin; }

      c.save();
      c.globalAlpha = Math.max(0, p.life);
      if (fire) {
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        g.addColorStop(0, hot[0]); g.addColorStop(0.45, hot[1]); g.addColorStop(1, hot[2]);
        c.fillStyle = g;
        c.beginPath(); c.arc(p.x, p.y, p.size, 0, Math.PI * 2); c.fill();
      } else {
        c.translate(p.x, p.y); c.rotate(p.rot);
        c.fillStyle = paper;
        c.fillRect(-p.size * 2, -p.size / 2, p.size * 4, p.size);
      }
      c.restore();
    }
    if (alive > 0) requestAnimationFrame(frame);
    else { c.clearRect(0, 0, canvas.width, canvas.height); canvas.dataset.active = "false"; }
  };
  requestAnimationFrame(frame);
}
