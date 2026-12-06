import { useEffect, useRef } from 'react';

// Rockets: when to launch (s after mount) and where to burst (share of the viewport).
// The four big ones line up with the pops in peelSound's congrats().
const SHOW: { at: number; x: number; y: number; size: number }[] = [
  { at: 0.1, x: 0.3, y: 0.28, size: 1 },
  { at: 0.5, x: 0.72, y: 0.22, size: 1.1 },
  { at: 0.95, x: 0.5, y: 0.16, size: 1.25 },
  { at: 1.45, x: 0.18, y: 0.38, size: 0.9 },
  { at: 1.6, x: 0.84, y: 0.4, size: 0.8 },
  { at: 1.9, x: 0.6, y: 0.3, size: 0.7 },
];
const RISE = 0.45;
const PALETTES = [
  ['#7a62e8', '#b9a8ff', '#ffffff'],
  ['#ff6fb5', '#ffd1e8', '#ffffff'],
  ['#ffd166', '#fff3c4', '#ff9f43'],
  ['#5ce1e6', '#c8f7ff', '#7a62e8'],
];

interface Spark {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  twinkle: boolean;
}

/** One-off fireworks over the whole page. Purely decorative; calls `onDone` when the sky is dark again. */
export function Fireworks({ onDone }: { onDone?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio, 2);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const sparks: Spark[] = [];
    const scale = Math.min(w, h) / 700 + 0.35;
    const burst = (x: number, y: number, size: number, palette: string[]) => {
      const n = Math.round(80 * size);
      const speed = 330 * size * scale;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.1;
        // Mostly a ring, some filled in: reads as a classic peony shell.
        const v = speed * (0.55 + Math.random() * 0.45) * (Math.random() < 0.7 ? 1 : 0.55);
        sparks.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0,
          max: 1.1 + Math.random() * 0.7,
          color: palette[i % palette.length],
          size: (1.6 + Math.random() * 1.4) * Math.min(scale, 1.4),
          twinkle: Math.random() < 0.35,
        });
      }
    };

    const rockets = SHOW.map((s, i) => ({ ...s, palette: PALETTES[i % PALETTES.length], fired: false, x0: s.x + (Math.random() - 0.5) * 0.08 }));
    const start = performance.now();
    let last = start;
    let raf = 0;
    const frame = (now: number) => {
      const t = (now - start) / 1000;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      for (const r of rockets) {
        if (r.fired || t < r.at) continue;
        const k = Math.min(1, (t - r.at) / RISE);
        const ease = 1 - (1 - k) * (1 - k);
        const x = (r.x0 + (r.x - r.x0) * ease) * w;
        const y = h + 20 - (h + 20 - r.y * h) * ease;
        // Rising trail.
        ctx.strokeStyle = 'rgba(255,240,210,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 26 * (1 - k * 0.6));
        ctx.stroke();
        if (k >= 1) {
          r.fired = true;
          burst(r.x * w, r.y * h, r.size, r.palette);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.max) {
          sparks.splice(i, 1);
          continue;
        }
        s.px = s.x;
        s.py = s.y;
        s.vx *= Math.pow(0.18, dt); // air drag
        s.vy = s.vy * Math.pow(0.18, dt) + 260 * scale * dt; // gravity
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const fade = 1 - s.life / s.max;
        const flick = s.twinkle && fade < 0.6 ? (Math.sin(s.life * 40 + i) > 0 ? 1 : 0.2) : 1;
        ctx.globalAlpha = fade * flick;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.px - (s.x - s.px) * 2, s.py - (s.y - s.py) * 2);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      if (rockets.every((r) => r.fired) && sparks.length === 0) {
        ctx.clearRect(0, 0, w, h);
        doneRef.current?.();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[60] h-full w-full" />;
}
