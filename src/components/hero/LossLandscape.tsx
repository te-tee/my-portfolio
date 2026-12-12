'use client';

/**
 * Hero background: a live loss landscape drawn as topographic contours (marching squares),
 * with "learners" descending it by gradient descent with momentum.
 * - The cursor digs a valley, so the learners chase it.
 * - Clicking drops a new learner (max 4).
 * - Every 4th contour is an index line, like a printed survey map.
 * Plain canvas 2D. Pauses off-screen; draws one still frame under reduced motion.
 */
import { useEffect, useRef } from 'react';
import type { MotionValue } from 'motion/react';
import { usePrefersReducedMotion } from '@/lib/hooks';
import { alpha, palette, useTheme } from '@/lib/theme';

export type DescentStats = { step: number; loss: number; learners: number };

type Bump = { x: number; y: number; a: number; s: number; fx: number; fy: number; ph: number };
type Learner = { x: number; y: number; vx: number; vy: number; trail: [number, number][]; still: number; born: number };

// Hills (+) and valleys (−) in unit coordinates; they drift slowly so the map breathes.
const BUMPS: Bump[] = [
  { x: 0.72, y: 0.58, a: -1.25, s: 0.13, fx: 0.07, fy: 0.05, ph: 0 },
  { x: 0.9, y: 0.22, a: -0.7, s: 0.1, fx: 0.05, fy: 0.08, ph: 1.3 },
  { x: 0.5, y: 0.82, a: -0.6, s: 0.11, fx: 0.06, fy: 0.04, ph: 2.1 },
  { x: 0.62, y: 0.28, a: 0.95, s: 0.12, fx: 0.04, fy: 0.06, ph: 0.7 },
  { x: 0.86, y: 0.84, a: 0.8, s: 0.12, fx: 0.05, fy: 0.05, ph: 2.8 },
  { x: 0.34, y: 0.45, a: 0.55, s: 0.16, fx: 0.03, fy: 0.05, ph: 4.1 },
  { x: 0.12, y: 0.85, a: -0.45, s: 0.12, fx: 0.04, fy: 0.03, ph: 5.2 },
];
const LEVELS = 22;

export default function LossLandscape({ progress, onStats }: { progress?: MotionValue<number>; onStats?: (s: DescentStats) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const theme = useTheme();
  const statsRef = useRef(onStats);
  useEffect(() => {
    statsRef.current = onStats;
  });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0, h = 0, raf = 0, visible = true, t = 0, step = 0, frame = 0;
    let last = performance.now();
    const pointer = { x: 0, y: 0, on: false, well: 0 };
    let learners: Learner[] = [];
    let cell = 12, nx = 0, ny = 0;
    let field = new Float32Array(0);
    let lo = 0, hi = 1; // contour range of the current field
    const tint = document.createElement('canvas'); // low-res hypsometric shading, upscaled

    const mobile = () => w < 768;

    // ---- the loss function (pixel coords) ----
    const f = (px: number, py: number) => {
      const u = px / w, v = py / h;
      const ar = w / h;
      let z = 0.15 * ((u - 0.7) ** 2 + (v - 0.55) ** 2); // gentle global bowl
      for (const b of BUMPS) {
        const bx = b.x + 0.035 * Math.sin(t * b.fx * 6 + b.ph);
        const by = b.y + 0.035 * Math.cos(t * b.fy * 6 + b.ph);
        const dx = (u - (mobile() ? 0.5 + (bx - 0.6) * 0.9 : bx)) * ar, dy = v - by;
        z += b.a * Math.exp(-(dx * dx + dy * dy) / (2 * b.s * b.s));
      }
      if (pointer.well > 0.01) {
        const dx = (px - pointer.x) / w * ar, dy = (py - pointer.y) / h;
        z -= 1.5 * pointer.well * Math.exp(-(dx * dx + dy * dy) / (2 * 0.075 * 0.075));
      }
      return z;
    };

    const spawn = (x?: number, y?: number) => {
      // start somewhere high on the right side unless placed by a click
      let bx = x ?? 0, by = y ?? 0;
      if (x === undefined) {
        let best = -Infinity;
        for (let i = 0; i < 24; i++) {
          const cx = w * (mobile() ? 0.1 + Math.random() * 0.8 : 0.45 + Math.random() * 0.5);
          const cy = h * (0.15 + Math.random() * 0.7);
          const z = f(cx, cy);
          if (z > best) {
            best = z;
            bx = cx;
            by = cy;
          }
        }
      }
      learners.push({ x: bx, y: by, vx: 0, vy: 0, trail: [], still: 0, born: t });
      if (learners.length > 4) learners.shift();
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = w < 768 ? 10 : 12;
      nx = Math.ceil(w / cell) + 1;
      ny = Math.ceil(h / cell) + 1;
      field = new Float32Array(nx * ny);
      if (!learners.length) spawn();
      render(0, true);
    };

    // ---- marching squares for one level, appended to the current path ----
    const isoPath = (lv: number) => {
      ctx.beginPath();
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const a = field[j * nx + i], b = field[j * nx + i + 1];
          const c = field[(j + 1) * nx + i + 1], d = field[(j + 1) * nx + i];
          const idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
          if (idx === 0 || idx === 15) continue;
          const x = i * cell, y = j * cell;
          const top = () => [x + ((lv - a) / (b - a)) * cell, y] as const;
          const right = () => [x + cell, y + ((lv - b) / (c - b)) * cell] as const;
          const bottom = () => [x + ((lv - d) / (c - d)) * cell, y + cell] as const;
          const left = () => [x, y + ((lv - a) / (d - a)) * cell] as const;
          const seg = (p: readonly [number, number], q: readonly [number, number]) => {
            ctx.moveTo(p[0], p[1]);
            ctx.lineTo(q[0], q[1]);
          };
          switch (idx) {
            case 1: case 14: seg(left(), bottom()); break;
            case 2: case 13: seg(bottom(), right()); break;
            case 3: case 12: seg(left(), right()); break;
            case 4: case 11: seg(top(), right()); break;
            case 5: seg(left(), top()); seg(bottom(), right()); break;
            case 6: case 9: seg(top(), bottom()); break;
            case 7: case 8: seg(left(), top()); break;
            case 10: seg(top(), right()); seg(left(), bottom()); break;
          }
        }
      }
    };

    function render(dt: number, recompute: boolean) {
      const pal = palette();
      const p = progress?.get() ?? 0;
      const light = pal.theme === 'light';
      const fade = 1 - Math.min(1, p * 1.6);

      if (recompute) {
        lo = Infinity;
        hi = -Infinity;
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const z = f(i * cell, j * cell);
            field[j * nx + i] = z;
            if (z < lo) lo = z;
            if (z > hi) hi = z;
          }
      }

      ctx!.clearRect(0, 0, w, h);

      // hypsometric tint: valleys wash cobalt, peaks warm; drawn from the same field
      if (recompute) {
        if (tint.width !== nx || tint.height !== ny) {
          tint.width = nx;
          tint.height = ny;
        }
        const tctx = tint.getContext('2d')!;
        const img = tctx.createImageData(nx, ny);
        const hexRgb = (hex: string) => {
          const n = parseInt(hex.replace('#', ''), 16);
          return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
        };
        const [ar, ag, ab] = hexRgb(pal.accent);
        const [cr, cg, cb] = hexRgb(pal.care);
        const span = hi - lo || 1;
        for (let k = 0; k < nx * ny; k++) {
          const v = (field[k] - lo) / span; // 0 valley … 1 peak
          const o = k * 4;
          if (v < 0.45) {
            const a = ((0.45 - v) / 0.45) ** 1.6;
            img.data[o] = ar; img.data[o + 1] = ag; img.data[o + 2] = ab;
            img.data[o + 3] = a * (light ? 72 : 70);
          } else if (v > 0.7) {
            const a = ((v - 0.7) / 0.3) ** 1.4;
            img.data[o] = cr; img.data[o + 1] = cg; img.data[o + 2] = cb;
            img.data[o + 3] = a * (light ? 34 : 26);
          }
        }
        tctx.putImageData(img, 0, 0);
      }
      ctx!.globalAlpha = fade;
      ctx!.imageSmoothingEnabled = true;
      ctx!.drawImage(tint, 0, 0, nx * cell, ny * cell);
      ctx!.globalAlpha = 1;
      ctx!.lineJoin = 'round';
      for (let k = 1; k < LEVELS; k++) {
        const lv = lo + ((hi - lo) * k) / LEVELS;
        const deep = 1 - k / LEVELS; // 1 = valley floor
        const index = k % 4 === 0;
        isoPath(lv);
        const ink = deep > 0.62 ? pal.accent : pal.paper;
        const a = (index ? (light ? 0.34 : 0.3) : light ? 0.14 : 0.13) * (deep > 0.62 ? 1.5 : 1) * fade;
        ctx!.strokeStyle = alpha(ink, Math.min(0.75, a));
        ctx!.lineWidth = index ? 1.4 : 0.9;
        ctx!.stroke();
      }

      // learners
      const g = (x: number, y: number) => {
        const e = 2;
        return [(f(x + e, y) - f(x - e, y)) / (2 * e), (f(x, y + e) - f(x, y - e)) / (2 * e)];
      };
      let lossNow = 0;
      for (const L of learners) {
        if (dt > 0) {
          for (let s = 0; s < 2; s++) {
            const [gx, gy] = g(L.x, L.y);
            L.vx = 0.9 * L.vx - gx * 1600 * dt;
            L.vy = 0.9 * L.vy - gy * 1600 * dt;
            const sp = Math.hypot(L.vx, L.vy);
            const max = 6;
            if (sp > max) {
              L.vx *= max / sp;
              L.vy *= max / sp;
            }
            L.x = Math.min(w - 4, Math.max(4, L.x + L.vx));
            L.y = Math.min(h - 4, Math.max(4, L.y + L.vy));
          }
          L.trail.push([L.x, L.y]);
          if (L.trail.length > 160) L.trail.shift();
          L.still = Math.hypot(L.vx, L.vy) < 0.08 ? L.still + dt : 0;
          step++;
        }
        lossNow = Math.max(0, (f(L.x, L.y) - lo) / (hi - lo || 1));

        // trail
        ctx!.lineWidth = 2;
        for (let i = 1; i < L.trail.length; i++) {
          ctx!.strokeStyle = alpha(pal.accent, (i / L.trail.length) * 0.9 * fade);
          ctx!.beginPath();
          ctx!.moveTo(L.trail[i - 1][0], L.trail[i - 1][1]);
          ctx!.lineTo(L.trail[i][0], L.trail[i][1]);
          ctx!.stroke();
        }
        // ball + halo
        const pulse = 1 + 0.25 * Math.sin(t * 4 + L.born);
        ctx!.fillStyle = alpha(pal.accent, 0.16 * fade);
        ctx!.beginPath();
        ctx!.arc(L.x, L.y, 16 * pulse, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = alpha(pal.accent, fade);
        ctx!.beginPath();
        ctx!.arc(L.x, L.y, 5.5, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.strokeStyle = alpha(pal.ink, fade);
        ctx!.lineWidth = 1.5;
        ctx!.stroke();
        // label
        if (!mobile()) {
          ctx!.font = `500 10.5px ${pal.mono}`;
          ctx!.fillStyle = alpha(pal.paper, 0.7 * fade);
          ctx!.fillText(`loss ${lossNow.toFixed(3)}`, L.x + 14, L.y - 10);
        }
      }

      // converged and nobody steering? start a fresh learner from high ground
      if (dt > 0 && !pointer.on) {
        const done = learners.filter((L) => L.still > 1.4);
        if (done.length === learners.length && learners.length) {
          learners = learners.slice(-1);
          learners[0].still = 0;
          spawn();
        }
      }

      if (dt > 0 && frame % 8 === 0) statsRef.current?.({ step, loss: lossNow, learners: learners.length });
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      t += dt;
      frame++;
      pointer.well += ((pointer.on ? 1 : 0) - pointer.well) * Math.min(1, dt * 3);
      render(dt, frame % 2 === 0);
    };

    const local = (e: PointerEvent | MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, inside: e.clientY >= r.top && e.clientY <= r.bottom };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const p = local(e);
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.on = p.inside && (progress?.get() ?? 0) < 0.3;
    };
    const onLeave = () => (pointer.on = false);
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('a,button,input')) return; // never steal real clicks
      const p = local(e);
      if (p.inside && (progress?.get() ?? 0) < 0.3) spawn(p.x, p.y);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    if (!reduced) {
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      window.addEventListener('click', onClick);
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('click', onClick);
    };
  }, [reduced, progress, theme]);

  return <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full" />;
}
