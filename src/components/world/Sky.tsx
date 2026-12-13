'use client';

/**
 * The night behind every page: a starfield that turns slowly with scroll, a rare shooting star, and a
 * horizon glow that goes from dusk ember to midnight to the rose of first light as the page is read.
 * One fixed canvas at ≤ 30 fps, paused while the tab is hidden; a single still frame under reduced motion.
 */
import { useEffect, useRef } from 'react';
import { mulberry32 } from '@/lib/utils';
import { night, subscribeNight } from '@/lib/night';

type Star = { x: number; y: number; r: number; a: number; tw: number; ph: number; warm: boolean };

// horizon glow keyframes over the page: [p, r, g, b, alpha]
const GLOW: [number, number, number, number, number][] = [
  [0, 255, 122, 69, 0.22],
  [0.1, 140, 80, 160, 0.12],
  [0.35, 60, 70, 160, 0.06],
  [0.75, 60, 70, 160, 0.06],
  [0.9, 190, 110, 150, 0.16],
  [1, 255, 170, 120, 0.3],
];

function glowAt(p: number) {
  let i = 0;
  while (i < GLOW.length - 2 && p > GLOW[i + 1][0]) i++;
  const [p0, ...a] = GLOW[i];
  const [p1, ...b] = GLOW[i + 1];
  const k = Math.min(1, Math.max(0, (p - p0) / (p1 - p0)));
  return a.map((v, j) => v + (b[j] - v) * k);
}

export default function Sky() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const paintGlow = () => {
      const [r, g, b, a] = glowAt(night.p);
      glow.current?.style.setProperty('--glow', `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`);
    };
    paintGlow();
    return subscribeNight(paintGlow);
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, dpr = 1;
    let stars: Star[] = [];
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const rnd = mulberry32(7);
      const n = Math.round(Math.min(320, (w * h) / 5200));
      // stars live on a band 1.6 viewports tall so scrolling can drift them
      stars = Array.from({ length: n }, () => ({
        x: rnd() * w,
        y: rnd() * h * 1.6,
        r: rnd() < 0.08 ? 1.1 + rnd() * 0.7 : 0.35 + rnd() * 0.6,
        a: 0.25 + rnd() * 0.65,
        tw: 0.4 + rnd() * 1.8,
        ph: rnd() * 6.28,
        warm: rnd() < 0.18,
      }));
      draw(performance.now());
    };

    let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let nextShoot = performance.now() + 9000;

    const draw = (now: number) => {
      const t = now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      // stars fade out as dawn comes
      const dawn = Math.max(0, (night.p - 0.88) / 0.12);
      const vis = 1 - dawn * 0.85;
      const drift = (night.p * h * 0.6) % (h * 1.6);
      for (const s of stars) {
        let y = s.y - drift;
        if (y < -2) y += h * 1.6;
        if (y > h + 2) continue;
        const tw = reduced ? 1 : 0.65 + 0.35 * Math.sin(t * s.tw + s.ph);
        ctx.globalAlpha = s.a * tw * vis;
        ctx.fillStyle = s.warm ? '#ffd9a8' : '#dfe6ff';
        ctx.beginPath();
        ctx.arc(s.x, y, s.r, 0, 6.283);
        ctx.fill();
      }
      if (!reduced) {
        if (!shoot && now > nextShoot) {
          shoot = { x: w * (0.2 + Math.random() * 0.7), y: h * Math.random() * 0.35, vx: -(380 + Math.random() * 260), vy: 140 + Math.random() * 90, life: 0 };
        }
        if (shoot) {
          shoot.life += 1 / 30;
          const k = shoot.life / 0.9;
          const x = shoot.x + shoot.vx * shoot.life;
          const y = shoot.y + shoot.vy * shoot.life;
          const g = ctx.createLinearGradient(x, y, x - shoot.vx * 0.18, y - shoot.vy * 0.18);
          g.addColorStop(0, `rgba(255,236,210,${0.85 * (1 - k) * vis})`);
          g.addColorStop(1, 'rgba(255,236,210,0)');
          ctx.globalAlpha = 1;
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - shoot.vx * 0.18, y - shoot.vy * 0.18);
          ctx.stroke();
          if (k >= 1) {
            shoot = null;
            nextShoot = now + 14000 + Math.random() * 16000;
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    resize();
    window.addEventListener('resize', resize);
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || now - last < 33) return;
      last = now;
      draw(now);
    };
    const unsub = reduced ? subscribeNight(() => draw(performance.now())) : () => {};
    if (!reduced) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      unsub();
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,#0d1030_0%,#05060c_60%)]" />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <div ref={glow} className="sky-glow absolute inset-x-0 bottom-0 h-[55vh]" />
      <div className="grain absolute inset-0" />
    </div>
  );
}
