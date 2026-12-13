'use client';

/**
 * The intro: your name is the global minimum.
 *
 * A loss landscape fills the hero, drawn as faint contour lines. Its valleys are the letters of
 * the name: the loss is a signed distance to the glyphs, lowest along each stroke's spine, plus
 * gentle hills further out so the paths down curve. A few hundred particles start at random and
 * run gradient descent with momentum, leaving fading trails; they overshoot, curve back and settle
 * into the strokes, so the trails write the name. Then the real text fades in and the screen calms.
 *
 *  · Hover: the cursor raises a hill; nearby particles are knocked out and roll back in.
 *  · Click: a burst of fresh particles drops in from that point and finds its way down.
 *
 * Canvas 2D only: the landscape and its gradient live on a 3 px grid, built once from the real
 * <h1> (same font, same line boxes), so the DOM text stays the source of truth.
 */
import { useEffect, useRef } from 'react';

export type DescentState = { step: number; loss: number; done: boolean };

const rand = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** two-pass chamfer distance (in cells) to the nearest cell where `on` is true */
function chamfer(on: Uint8Array, W: number, H: number) {
  const D = new Float32Array(W * H);
  const INF = 1e9, A = 1, B = Math.SQRT2;
  for (let i = 0; i < W * H; i++) D[i] = on[i] ? 0 : INF;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let d = D[i];
      if (x > 0) d = Math.min(d, D[i - 1] + A);
      if (y > 0) {
        d = Math.min(d, D[i - W] + A);
        if (x > 0) d = Math.min(d, D[i - W - 1] + B);
        if (x < W - 1) d = Math.min(d, D[i - W + 1] + B);
      }
      D[i] = d;
    }
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      let d = D[i];
      if (x < W - 1) d = Math.min(d, D[i + 1] + A);
      if (y < H - 1) {
        d = Math.min(d, D[i + W] + A);
        if (x < W - 1) d = Math.min(d, D[i + W + 1] + B);
        if (x > 0) d = Math.min(d, D[i + W - 1] + B);
      }
      D[i] = d;
    }
  return D;
}

export default function LossDescent({
  source,
  onState,
  className,
}: {
  /** the element whose [data-line] children are the valleys */
  source: React.RefObject<HTMLElement | null>;
  onState?: (s: DescentState) => void;
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const terrainRef = useRef<HTMLCanvasElement>(null);
  const trailRef = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onState);
  useEffect(() => {
    cb.current = onState;
  });

  useEffect(() => {
    const host = wrap.current, tc = terrainRef.current, pc = trailRef.current, src = source.current;
    if (!host || !tc || !pc || !src) return;
    const tctx = tc.getContext('2d'), pctx = pc.getContext('2d');
    if (!tctx || !pctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const CELL = 3; // css px per landscape cell
    let w = 0, h = 0, dpr = 1, GW = 0, GH = 0;
    let L = new Float32Array(0), GX = new Float32Array(0), GY = new Float32Array(0);
    let Lmin = 0;

    /** rasterise the name, build the signed-distance landscape, its gradient and the contour image */
    const build = () => {
      const r = host.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      for (const c of [tc, pc]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      GW = Math.ceil(w / CELL);
      GH = Math.ceil(h / CELL);

      const off = document.createElement('canvas');
      off.width = GW;
      off.height = GH;
      const o = off.getContext('2d', { willReadFrequently: true })!;
      o.scale(1 / CELL, 1 / CELL);
      o.fillStyle = '#fff';
      o.textBaseline = 'alphabetic';
      let any = false;
      src.querySelectorAll<HTMLElement>('[data-line]').forEach((el) => {
        const b = el.getBoundingClientRect();
        if (!b.width) return;
        any = true;
        const cs = getComputedStyle(el);
        o.save();
        const ox = o as CanvasRenderingContext2D & { fontStretch?: string; letterSpacing?: string };
        if ('fontStretch' in ox) ox.fontStretch = 'expanded';
        if ('letterSpacing' in ox) ox.letterSpacing = cs.letterSpacing;
        o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const text = el.textContent || '';
        const m = o.measureText(text);
        const sx = m.width > 0 ? b.width / m.width : 1;
        o.translate(b.left - r.left, b.top - r.top + (b.height + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent)) / 2);
        o.scale(sx, 1);
        o.fillText(text, 0, 0);
        o.restore();
      });
      if (!any) return false;
      const img = o.getImageData(0, 0, GW, GH).data;
      const inside = new Uint8Array(GW * GH), outside = new Uint8Array(GW * GH);
      for (let i = 0; i < GW * GH; i++) {
        inside[i] = img[i * 4 + 3] > 127 ? 1 : 0;
        outside[i] = 1 - inside[i];
      }
      const dOut = chamfer(inside, GW, GH); // distance to the letters, from outside
      const dIn = chamfer(outside, GW, GH); // distance to the edge, from inside

      // the landscape (unitless): a sharp-ish bowl into the letters, a soft gutter along each
      // stroke's spine, and slow hills far out so the way down curves
      const S = h * 0.32;
      L = new Float32Array(GW * GH);
      Lmin = Infinity;
      for (let y = 0; y < GH; y++)
        for (let x = 0; x < GW; x++) {
          const i = y * GW + x;
          const px = x * CELL, py = y * CELL;
          let v: number;
          if (inside[i]) v = -Math.min(dIn[i] * CELL, 34) / 34 * 0.03; // a shallow floor: particles stop where they land
          else {
            const d = dOut[i] * CELL;
            const far = Math.min(1, d / 50);
            const hills =
              0.16 * Math.sin(px / w * 7.1 + py / h * 2.3) * Math.cos(py / h * 5.3 - px / w * 1.7) +
              0.08 * Math.sin(px / w * 15.7 - py / h * 9.1);
            v = Math.pow(d / S, 0.72) + hills * far * far;
          }
          L[i] = v;
          if (v < Lmin) Lmin = v;
        }
      GX = new Float32Array(GW * GH);
      GY = new Float32Array(GW * GH);
      for (let y = 1; y < GH - 1; y++)
        for (let x = 1; x < GW - 1; x++) {
          const i = y * GW + x;
          GX[i] = (L[i + 1] - L[i - 1]) / (2 * CELL);
          GY[i] = (L[i + GW] - L[i - GW]) / (2 * CELL);
        }

      // contour image: marching squares on the grid, denser close to the valleys
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      tctx.clearRect(0, 0, w, h);
      tctx.lineCap = 'round';
      const levels: number[] = [0];
      for (let k = 1; k <= 22; k++) levels.push(Math.pow(k / 22, 1.6) * 1.9);
      for (const lv of levels) {
        tctx.beginPath();
        for (let y = 0; y < GH - 1; y++)
          for (let x = 0; x < GW - 1; x++) {
            const i = y * GW + x;
            const a = L[i] - lv, b = L[i + 1] - lv, c = L[i + GW + 1] - lv, d = L[i + GW] - lv;
            const pts: number[] = [];
            const edge = (p: number, q: number, x0: number, y0: number, x1: number, y1: number) => {
              if ((p < 0) !== (q < 0)) {
                const t = p / (p - q);
                pts.push((x0 + (x1 - x0) * t) * CELL, (y0 + (y1 - y0) * t) * CELL);
              }
            };
            edge(a, b, x, y, x + 1, y);
            edge(b, c, x + 1, y, x + 1, y + 1);
            edge(c, d, x + 1, y + 1, x, y + 1);
            edge(d, a, x, y + 1, x, y);
            for (let k = 0; k + 3 < pts.length; k += 4) {
              tctx.moveTo(pts[k], pts[k + 1]);
              tctx.lineTo(pts[k + 2], pts[k + 3]);
            }
          }
        if (lv === 0) {
          tctx.strokeStyle = 'rgba(255,173,66,.32)';
          tctx.lineWidth = 1;
        } else {
          tctx.strokeStyle = `rgba(200,225,235,${(0.16 - lv * 0.05).toFixed(3)})`;
          tctx.lineWidth = 0.8;
        }
        tctx.stroke();
      }
      return true;
    };

    // gradient by bilinear lookup (px units)
    const grad = (x: number, y: number) => {
      const gx = Math.min(GW - 2, Math.max(0, x / CELL)), gy = Math.min(GH - 2, Math.max(0, y / CELL));
      const x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const i = y0 * GW + x0;
      const lerp = (A: Float32Array) =>
        (A[i] * (1 - fx) + A[i + 1] * fx) * (1 - fy) + (A[i + GW] * (1 - fx) + A[i + GW + 1] * fx) * fy;
      return [lerp(GX), lerp(GY), lerp(L)];
    };

    // particles
    const small = window.innerWidth < 768;
    const N = small ? 700 : 1500;
    const P = { x: new Float32Array(N), y: new Float32Array(N), vx: new Float32Array(N), vy: new Float32Array(N), px: new Float32Array(N), py: new Float32Array(N), born: new Float32Array(N) };
    const R = rand(5);
    const seed = () => {
      for (let i = 0; i < N; i++) {
        P.x[i] = P.px[i] = R() * w;
        P.y[i] = P.py[i] = R() * h;
        P.vx[i] = (R() - 0.5) * 2;
        P.vy[i] = (R() - 0.5) * 2;
        P.born[i] = R() * 0.6;
      }
    };

    let pointer: { x: number; y: number } | null = null;
    let hill = 0; // grows while the pointer is in, so the hill rises rather than pops
    let t = 0, step = 0, done = false, loss0 = 0, lastRep = '';
    const ETA = 60, VMAX = 9;
    const report = (loss: number) => {
      const rep = `${Math.round(step / 10)}|${loss.toFixed(3)}|${done}`;
      if (rep === lastRep) return;
      lastRep = rep;
      cb.current?.({ step, loss, done });
    };

    let lastNow = 0;
    const tick = (now: number) => {
      // real time, so a slow device converges on the same schedule (with fewer, longer steps)
      const dt = lastNow ? Math.min(1 / 20, (now - lastNow) / 1000) : 1 / 60;
      lastNow = now;
      t += dt;
      step += 4;
      const anneal = Math.min(1, t / 6);
      const beta = 0.93 - 0.11 * anneal; // momentum, cooled as it converges
      const noise = 0.5 * Math.exp(-t / 1.6);
      hill += ((pointer ? 1 : 0) - hill) * 0.12;
      let sum = 0, n = 0;
      for (let i = 0; i < N; i++) {
        if (t < P.born[i]) continue;
        n++;
        let [gx, gy, l] = grad(P.x[i], P.y[i]);
        if (pointer && hill > 0.01) {
          // the hill: a Gaussian bump under the cursor
          const dx = P.x[i] - pointer.x, dy = P.y[i] - pointer.y, R2 = 95 * 95;
          const e = Math.exp(-(dx * dx + dy * dy) / (2 * R2)) * 1.6 * hill;
          gx -= (dx / R2) * e;
          gy -= (dy / R2) * e;
          l += e;
        }
        sum += l - Lmin;
        const b = l < 0 ? 0.72 : beta; // friction on the valley floor
        let vx = b * P.vx[i] - ETA * gx + (R() - 0.5) * noise;
        let vy = b * P.vy[i] - ETA * gy + (R() - 0.5) * noise;
        const sp = Math.hypot(vx, vy);
        if (sp > VMAX) {
          vx *= VMAX / sp;
          vy *= VMAX / sp;
        }
        P.vx[i] = vx;
        P.vy[i] = vy;
        P.px[i] = P.x[i];
        P.py[i] = P.y[i];
        P.x[i] = Math.min(w, Math.max(0, P.x[i] + vx));
        P.y[i] = Math.min(h, Math.max(0, P.y[i] + vy));
      }
      const mean = sum / Math.max(1, n);
      if (t < 0.7 || !loss0) loss0 = mean; // reference: the loss of the random start
      const q = mean / loss0;
      const loss = 2.31 * q * q; // squared so the readout falls like a real training curve
      if (!done && (t > 6 || (t > 4 && loss < 0.008))) {
        done = true;
        src.dataset.done = '1';
      }
      report(loss);
    };

    const COLORS = ['158,200,218', '214,206,178', '255,196,120', '255,173,66'];
    const draw = () => {
      pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // trails fade: longer while converging, short once settled
      pctx.globalCompositeOperation = 'destination-out';
      pctx.fillStyle = `rgba(0,0,0,${done ? 0.14 : 0.045})`;
      pctx.fillRect(0, 0, w, h);
      pctx.globalCompositeOperation = 'source-over';
      pctx.lineCap = 'round';
      pctx.lineWidth = 1.3;
      // bin by height on the landscape: cold and high → warm and low
      const bins: number[][] = [[], [], [], []];
      for (let i = 0; i < N; i++) {
        if (t < P.born[i]) continue;
        // once converged, only what is moving is drawn: the name stays clean, disturbances show
        if (done && Math.abs(P.vx[i]) + Math.abs(P.vy[i]) < 0.6) continue;
        const l = grad(P.x[i], P.y[i])[2] - Lmin;
        const b = l > 0.5 ? 0 : l > 0.2 ? 1 : l > 0.09 ? 2 : 3;
        bins[b].push(i);
      }
      bins.forEach((list, b) => {
        pctx.strokeStyle = `rgba(${COLORS[b]},${done ? 0.5 : 0.85})`;
        pctx.beginPath();
        for (const i of list) {
          pctx.moveTo(P.px[i], P.py[i]);
          pctx.lineTo(P.x[i] + 0.01, P.y[i]);
        }
        pctx.stroke();
      });
      // the landscape recedes as the run converges
      tc.style.opacity = String(1 - 0.6 * Math.min(1, t / 7));
    };

    const toLocal = (e: PointerEvent | MouseEvent) => {
      const r = host.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const stage = host.parentElement!;
    const onMove = (e: PointerEvent) => {
      if (reduced) return;
      pointer = toLocal(e);
      kick();
    };
    const onLeave = () => {
      pointer = null;
    };
    const onClick = (e: MouseEvent) => {
      if (reduced) return;
      const p = toLocal(e);
      // re-drop the 70 particles that are furthest along: they burst out of the click and descend again
      const order = Array.from({ length: N }, (_, i) => i).sort(() => R() - 0.5).slice(0, 70);
      for (const i of order) {
        const a = R() * Math.PI * 2, s = 4 + R() * 7;
        P.x[i] = P.px[i] = p.x;
        P.y[i] = P.py[i] = p.y;
        P.vx[i] = Math.cos(a) * s;
        P.vy[i] = Math.sin(a) * s;
      }
      kick();
    };
    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerleave', onLeave);
    stage.addEventListener('click', onClick);

    let raf = 0, visible = true, idle = 0;
    const loop = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) {
        lastNow = 0;
        return;
      }
      tick(now);
      draw();
      // once settled and untouched for a while, stop drawing: the screen is calm and nothing burns
      idle = pointer ? 0 : idle + 1;
      if (done && idle > 240 && hill < 0.01) return;
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      idle = 0;
      if (!raf && visible && !reduced) {
        lastNow = 0;
        raf = requestAnimationFrame(loop);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    const onVis = () => kick();

    let alive = true, rw = 0;
    const ro = new ResizeObserver(() => {
      const nw = host.getBoundingClientRect().width;
      if (Math.abs(nw - rw) < 2) return;
      rw = nw;
      if (!build()) return;
      if (!reduced) {
        // keep the run going on the new landscape: particles keep their place proportionally
        pctx.clearRect(0, 0, pc.width, pc.height);
        kick();
      }
    });
    document.fonts.ready.then(() => {
      if (!alive) return;
      if (!build()) {
        src.dataset.done = '1';
        return;
      }
      rw = host.getBoundingClientRect().width;
      ro.observe(host);
      host.dataset.ready = '1';
      if (reduced) {
        // a still, converged picture: the faint landscape and the name
        tc.style.opacity = '0.45';
        done = true;
        src.dataset.done = '1';
        cb.current?.({ step: 1200, loss: 0.004, done: true });
        return;
      }
      seed();
      io.observe(host);
      document.addEventListener('visibilitychange', onVis);
      kick();
    });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
      stage.removeEventListener('click', onClick);
      delete src.dataset.done;
    };
  }, [source]);

  return (
    <div ref={wrap} aria-hidden className={className}>
      <canvas ref={terrainRef} className="absolute inset-0 h-full w-full transition-opacity duration-1000" />
      <canvas ref={trailRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
