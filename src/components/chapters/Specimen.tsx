'use client';

/**
 * Specimens: one generative drawing per chapter, in the same hand (thin lines of light on the
 * night). Each shows its invisible thing, and reacts to the lamp. They are illustrations, not data;
 * the playable demo below each one is where the real logic lives.
 */
import { useEffect, useRef } from 'react';
import { mulberry32 } from '@/lib/utils';

type Ctx = {
  g: CanvasRenderingContext2D;
  w: number;
  h: number;
  t: number;
  mx: number; // lamp, -1 if none
  my: number;
  acc: string;
};
type Draw = (c: Ctx) => void;

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const near = (c: Ctx, x: number, y: number, r = 160) => (c.mx < 0 ? 0 : Math.exp(-((x - c.mx) ** 2 + (y - c.my) ** 2) / (r * r)));
const MOON = '#c9d6ff';
const MONO = '11px ui-monospace, SFMono-Regular, Menlo, monospace';

/* I. Telltale: three speed traces that agree, and one that quietly flatlines. */
const telltale: Draw = (c) => {
  const { g, w, h, t, acc } = c;
  const mid = h * 0.55;
  const span = w * 0.9, x0 = w * 0.05;
  const N = 160;
  const lie = (t * 0.12) % 1; // where the lie begins, travelling across
  const signal = (u: number) => Math.sin(u * 9 + t * 0.8) * 0.5 + Math.sin(u * 23 + t * 1.3) * 0.18 + Math.sin(u * 4.1) * 0.3;
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      let v = signal(u) + Math.sin(u * 140 + k * 7 + t * 3) * 0.025;
      const liar = k === 3 && u > lie && u < lie + 0.35;
      if (liar) v = signal(lie) * (1 - (u - lie) * 0.2);
      const x = x0 + u * span, y = mid - v * h * 0.18 + (k - 1.5) * 3;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokeStyle = k === 3 ? rgba(acc, 0.9) : rgba(MOON, 0.35 + k * 0.1);
    g.lineWidth = k === 3 ? 1.6 : 1;
    g.stroke();
  }
  // the residual marker, brighter under the lamp
  const lx = x0 + Math.min(lie + 0.2, 1) * span;
  const ly = mid - signal(Math.min(lie + 0.2, 1)) * h * 0.18;
  const lit = 0.35 + near(c, lx, ly, 220) * 0.65;
  g.strokeStyle = rgba(acc, lit);
  g.setLineDash([3, 4]);
  g.beginPath();
  g.moveTo(lx, ly);
  g.lineTo(lx, mid - signal(lie) * h * 0.18);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = rgba(acc, lit);
  g.font = MONO;
  g.fillText('robust z ≫ floor · the sensor, not the physics', lx + 10, ly - 10);
};

/* II. Flashback: past incidents as faint marks on a timeline, arcs of memory reaching today. */
const flashback: Draw = (c) => {
  const { g, w, h, t, acc } = c;
  const base = h * 0.72;
  const today = w * 0.86;
  const r = mulberry32(5);
  g.strokeStyle = rgba(MOON, 0.25);
  g.beginPath();
  g.moveTo(w * 0.04, base);
  g.lineTo(w * 0.96, base);
  g.stroke();
  for (let i = 0; i < 26; i++) {
    const x = w * 0.06 + r() * (today - w * 0.1);
    const relevant = r() < 0.3;
    const lit = near(c, x, base, 200);
    const a = relevant ? 0.25 + lit * 0.75 : 0.12 + lit * 0.3;
    g.fillStyle = rgba(relevant ? acc : MOON, a);
    g.fillRect(x - 1, base - 6 - r() * 10, 2, 6 + r() * 10);
    if (relevant) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.2 + x * 0.01);
      g.strokeStyle = rgba(acc, (0.12 + lit * 0.6) * (0.6 + 0.4 * pulse));
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, base - 8);
      const mx = (x + today) / 2;
      g.quadraticCurveTo(mx, base - (today - x) * 0.45 - 20, today, base - 8);
      g.stroke();
    }
  }
  g.fillStyle = rgba(acc, 1);
  g.beginPath();
  g.arc(today, base, 4, 0, 6.283);
  g.fill();
  g.font = MONO;
  g.fillStyle = rgba(acc, 0.85);
  g.fillText('today · TIX-167', today - 40, base + 22);
  g.fillStyle = rgba(MOON, 0.45);
  g.fillText('“re-check the seat hold before resale”', w * 0.06, base + 22);
};

/* III. Umbra: scatter from the tube blooms as isodose rings; a shield casts a shadow wedge. */
const umbra: Draw = (c) => {
  const { g, w, h, t, acc } = c;
  const sx = w * 0.5, sy = h * 0.52;
  const shieldA = -0.5 + Math.sin(t * 0.25) * 0.35; // shadow direction
  const half = 0.42;
  for (let k = 1; k <= 11; k++) {
    const rr = k * Math.min(w, h) * 0.06 * (1 + 0.02 * Math.sin(t * 1.5 - k));
    g.beginPath();
    const steps = 120;
    let pen = false;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const d = Math.atan2(Math.sin(a - shieldA), Math.cos(a - shieldA));
      const inShadow = Math.abs(d) < half && k > 2;
      // tube side (lower half) runs hotter: rings bulge there
      const bulge = 1 + 0.18 * Math.max(0, Math.sin(a));
      const x = sx + Math.cos(a) * rr * bulge, y = sy + Math.sin(a) * rr * bulge * 0.7;
      if (inShadow) {
        pen = false;
        continue;
      }
      if (!pen) g.moveTo(x, y);
      else g.lineTo(x, y);
      pen = true;
    }
    g.strokeStyle = rgba(acc, Math.max(0.05, 0.6 - k * 0.05));
    g.lineWidth = 1;
    g.stroke();
  }
  // shield
  const shx = sx + Math.cos(shieldA) * Math.min(w, h) * 0.12, shy = sy + Math.sin(shieldA) * Math.min(w, h) * 0.084;
  g.strokeStyle = rgba(MOON, 0.8);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(shx - Math.sin(shieldA) * 22, shy + Math.cos(shieldA) * 15);
  g.lineTo(shx + Math.sin(shieldA) * 22, shy - Math.cos(shieldA) * 15);
  g.stroke();
  g.fillStyle = rgba(acc, 0.9);
  g.beginPath();
  g.arc(sx, sy, 3.5, 0, 6.283);
  g.fill();
  // the lamp is the nurse: read the relative dose where you stand
  if (c.mx >= 0) {
    const dx = (c.mx - sx) / (Math.min(w, h) * 0.06), dy = (c.my - sy) / (Math.min(w, h) * 0.042);
    const dist = Math.max(1, Math.hypot(dx, dy));
    const a = Math.atan2(c.my - sy, c.mx - sx);
    const dd = Math.atan2(Math.sin(a - shieldA), Math.cos(a - shieldA));
    const shadow = Math.abs(dd) < half && dist > 2 ? 0.2 : 1;
    const dose = (4 / (dist * dist)) * shadow;
    g.font = MONO;
    g.fillStyle = rgba(shadow < 1 ? MOON : acc, 0.95);
    g.fillText(`relative dose ${dose.toFixed(2)}× ${shadow < 1 ? '· in the shadow' : ''}`, c.mx + 14, c.my - 12);
  }
};

/* IV. ElectSG: a ring of possible signers; every member glows the same, so the signer stays hidden. */
const electsg: Draw = (c) => {
  const { g, w, h, t, acc } = c;
  const cx = w * 0.5, cy = h * 0.52, R = Math.min(w, h) * 0.3;
  const n = 11;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + t * 0.06;
    return [cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.82] as const;
  });
  g.lineWidth = 1;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if ((i * 7 + j * 3) % 4) continue;
      g.strokeStyle = rgba(MOON, 0.07);
      g.beginPath();
      g.moveTo(...pts[i]);
      g.lineTo(...pts[j]);
      g.stroke();
    }
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.6);
  for (const [x, y] of pts) {
    g.strokeStyle = rgba(acc, 0.18 + pulse * 0.25);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(cx, cy);
    g.stroke();
    g.fillStyle = rgba(acc, 0.55 + pulse * 0.35);
    g.beginPath();
    g.arc(x, y, 4, 0, 6.283);
    g.fill();
  }
  // key image at the centre
  g.strokeStyle = rgba(acc, 0.9);
  g.beginPath();
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = cx + Math.cos(a) * 14, y = cy + Math.sin(a) * 14;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  }
  g.stroke();
  g.font = MONO;
  g.fillStyle = rgba(MOON, 0.55);
  g.fillText('key image', cx + 22, cy + 4);
  if (c.mx >= 0) {
    g.fillStyle = rgba(acc, 0.9);
    g.fillText('still one of 11', c.mx + 14, c.my - 12);
  }
};

/* V. Procurement: bids as columns of criteria, each score tied to a written reason. */
const procurement: Draw = (c) => {
  const { g, w, h, t, acc } = c;
  const bids = 4, crit = 4;
  const r = mulberry32(9);
  const colW = Math.min(64, w * 0.07), gap = colW * 1.6;
  const total = bids * colW + (bids - 1) * gap;
  const x0 = (w - total) / 2, base = h * 0.8;
  for (let b = 0; b < bids; b++) {
    const x = x0 + b * (colW + gap);
    let y = base;
    for (let k = 0; k < crit; k++) {
      const v = (0.25 + r() * 0.75) * h * 0.13 * (1 + 0.04 * Math.sin(t + b + k));
      const lit = near(c, x + colW / 2, y - v / 2, 120);
      g.fillStyle = rgba(k % 2 ? MOON : acc, 0.1 + 0.12 * k + lit * 0.4);
      g.fillRect(x, y - v, colW, v - 2);
      if (lit > 0.3) {
        g.strokeStyle = rgba(acc, lit);
        g.beginPath();
        g.moveTo(x + colW, y - v / 2);
        g.lineTo(x + colW + 18, y - v / 2 - 10);
        g.stroke();
        g.font = MONO;
        g.fillStyle = rgba(acc, lit);
        g.fillText(['price → written reason', 'delivery → written reason', 'quality → written reason', 'supplier → written reason'][k], x + colW + 22, y - v / 2 - 12);
      }
      y -= v;
    }
  }
  // the person who decides
  const px = x0 + total + gap * 0.9;
  g.strokeStyle = rgba(MOON, 0.75);
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(px, base - 54, 7, 0, 6.283);
  g.moveTo(px, base - 46);
  g.lineTo(px, base - 18);
  g.moveTo(px, base - 18);
  g.lineTo(px - 8, base);
  g.moveTo(px, base - 18);
  g.lineTo(px + 8, base);
  g.stroke();
  g.font = MONO;
  g.fillStyle = rgba(MOON, 0.6);
  g.fillText('decides', px - 22, base + 18);
};

/* VI. HPO: a grid and random points; projected onto the axis that matters, the grid collapses. */
const hpo: Draw = (c) => {
  const { g, w, h, t, acc } = c;
  const S = Math.min(w * 0.36, h * 0.6);
  const ox = w * 0.5 - S / 2, oy = h * 0.42 - S / 2;
  const k = 4;
  const r = mulberry32(3);
  const rand = Array.from({ length: k * k }, () => [r(), r()]);
  const shift = Math.sin(t * 0.4) * 0.5 + 0.5;
  g.strokeStyle = rgba(MOON, 0.2);
  g.strokeRect(ox, oy, S, S);
  // important-axis curve along the bottom
  const peak = 0.2 + shift * 0.6;
  g.beginPath();
  for (let i = 0; i <= 100; i++) {
    const u = i / 100;
    const y = oy + S + 54 - Math.exp(-((u - peak) ** 2) / 0.004) * 40;
    if (i) g.lineTo(ox + u * S, y);
    else g.moveTo(ox + u * S, y);
  }
  g.strokeStyle = rgba(acc, 0.6);
  g.stroke();
  const pts: [number, number, boolean][] = [];
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) pts.push([(i + 0.5) / k, (j + 0.5) / k, false]);
  rand.forEach(([x, y]) => pts.push([x, y, true]));
  for (const [x, y, isR] of pts) {
    const X = ox + x * S, Y = oy + y * S;
    g.fillStyle = isR ? rgba(acc, 0.9) : rgba(MOON, 0.55);
    g.beginPath();
    g.arc(X, Y, isR ? 3 : 2.5, 0, 6.283);
    g.fill();
    const lit = near(c, X, Y, 140);
    g.strokeStyle = isR ? rgba(acc, 0.08 + lit * 0.5) : rgba(MOON, 0.05 + lit * 0.4);
    g.beginPath();
    g.moveTo(X, Y);
    g.lineTo(X, oy + S + 54);
    g.stroke();
    g.fillStyle = isR ? rgba(acc, 0.9) : rgba(MOON, 0.7);
    g.fillRect(X - 0.5, oy + S + (isR ? 60 : 66), 1.5, 6);
  }
  g.font = MONO;
  g.fillStyle = rgba(MOON, 0.6);
  g.fillText(`grid: ${k} distinct values`, ox, oy + S + 90);
  g.fillStyle = rgba(acc, 0.85);
  g.fillText(`random: ${k * k} distinct values`, ox + S * 0.52, oy + S + 90);
};

const DRAW: Record<string, Draw> = { telltale, flashback, umbra, electsg, procurement, hpo };

export default function Specimen({ slug, accent, className }: { slug: string; accent: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext('2d');
    const draw = DRAW[slug];
    if (!g || !draw) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, dpr = 1, mx = -1, my = -1, visible = false, raf = 0;
    const t0 = performance.now();
    const paint = (now: number) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      draw({ g, w, h, t: reduced ? 6 : (now - t0) / 1000, mx, my, acc: accent });
    };
    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      paint(performance.now());
    };
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    let last = 0;
    const loop = (now: number) => {
      raf = 0;
      if (!visible) return;
      if (now - last > 30 && !document.hidden) {
        last = now;
        paint(now);
      }
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduced) raf = requestAnimationFrame(loop);
    });
    io.observe(cv);
    const host = cv.parentElement!;
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      if (reduced) paint(performance.now());
    };
    const onLeave = () => {
      mx = my = -1;
      if (reduced) paint(performance.now());
    };
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
    };
  }, [slug, accent]);
  return <canvas ref={ref} aria-hidden className={className} />;
}
