'use client';

/**
 * An organic outline for cards: the rounded rectangle traced with a gently wavering line, like a
 * contour drawn by hand, plus a faint blurred accent echo slightly out of phase (ink bleeding into
 * paper). Both lines drift slowly between two shapes (SVG <animate>, no JS per frame).
 * Drop it inside a positioned card (whose own border is made transparent); it measures the card
 * and follows its corner radius. Static under reduced motion.
 */
import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/lib/hooks';
import { cx } from '@/lib/utils';

const AMP = 4.5; // px of waver, drawn inside the edge so overflow-hidden cards never clip it

/** Points around a rounded rect (inset by `inset`), pushed along their normals by a smooth noise. */
function outline(w: number, h: number, r: number, inset: number, phase: number) {
  const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset;
  const rr = Math.max(0, Math.min(r - inset, (x1 - x0) / 2, (y1 - y0) / 2));
  const per = 2 * (x1 - x0 + y1 - y0 - 4 * rr) + 2 * Math.PI * rr;
  const n = Math.max(48, Math.round(per / 9));
  const pt = (s: number): [number, number, number, number] => {
    // walk the perimeter: top, top-right arc, right, ... returning point + outward normal
    const segs: [number, (u: number) => [number, number, number, number]][] = [
      [x1 - x0 - 2 * rr, (u) => [x0 + rr + u, y0, 0, -1]],
      [(Math.PI / 2) * rr, (u) => { const a = -Math.PI / 2 + u / (rr || 1); return [x1 - rr + Math.cos(a) * rr, y0 + rr + Math.sin(a) * rr, Math.cos(a), Math.sin(a)]; }],
      [y1 - y0 - 2 * rr, (u) => [x1, y0 + rr + u, 1, 0]],
      [(Math.PI / 2) * rr, (u) => { const a = u / (rr || 1); return [x1 - rr + Math.cos(a) * rr, y1 - rr + Math.sin(a) * rr, Math.cos(a), Math.sin(a)]; }],
      [x1 - x0 - 2 * rr, (u) => [x1 - rr - u, y1, 0, 1]],
      [(Math.PI / 2) * rr, (u) => { const a = Math.PI / 2 + u / (rr || 1); return [x0 + rr + Math.cos(a) * rr, y1 - rr + Math.sin(a) * rr, Math.cos(a), Math.sin(a)]; }],
      [y1 - y0 - 2 * rr, (u) => [x0, y1 - rr - u, -1, 0]],
      [(Math.PI / 2) * rr, (u) => { const a = Math.PI + u / (rr || 1); return [x0 + rr + Math.cos(a) * rr, y0 + rr + Math.sin(a) * rr, Math.cos(a), Math.sin(a)]; }],
    ];
    for (const [len, f] of segs) {
      if (s <= len) return f(s);
      s -= len;
    }
    return [x0 + rr, y0, 0, -1];
  };
  let d = '';
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * per;
    const t = (s / per) * Math.PI * 2;
    // a few slow harmonics: soft swells, never zig-zag; closes seamlessly because t wraps at 2π
    const off = AMP * (0.6 * Math.sin(2 * t + phase) + 0.28 * Math.sin(5 * t + phase * 1.7) + 0.12 * Math.sin(9 * t - phase));
    const [x, y, nx, ny] = pt(s);
    d += `${i ? 'L' : 'M'}${(x + nx * off).toFixed(1)},${(y + ny * off).toFixed(1)}`;
  }
  return d + 'Z';
}

export default function WavyBorder({ seed = 1, className, accent = true }: { seed?: number; className?: string; accent?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState<{ w: number; h: number; r: number } | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const svg = ref.current;
    const host = svg?.parentElement;
    if (!svg || !host) return;
    const measure = () => {
      const w = host.clientWidth, h = host.clientHeight;
      const r = parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0;
      setBox((b) => (b && b.w === w && b.h === h && b.r === r ? b : { w, h, r }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => ro.disconnect();
  }, []);

  const inset = AMP + 1;
  const a = box ? outline(box.w, box.h, box.r, inset, seed) : '';
  const b = box ? outline(box.w, box.h, box.r, inset, seed + 2.4) : '';
  const c = box ? outline(box.w, box.h, box.r, inset + 2.5, seed + 1.1) : '';
  const e = box ? outline(box.w, box.h, box.r, inset + 2.5, seed + 3.6) : '';

  return (
    <svg ref={ref} aria-hidden className={cx('pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-visible', className)}>
      {box && (
        <>
          {accent && (
            <path d={c} fill="none" stroke="var(--accent)" strokeOpacity={0.42} strokeWidth={1.6} style={{ filter: 'blur(1.8px)' }}>
              {!reduced && <animate attributeName="d" dur="11s" repeatCount="indefinite" values={`${c};${e};${c}`} calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />}
            </path>
          )}
          <path d={a} fill="none" stroke="var(--line-2)" strokeWidth={1.1} style={{ filter: 'blur(0.4px)' }}>
            {!reduced && <animate attributeName="d" dur="8s" repeatCount="indefinite" values={`${a};${b};${a}`} calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />}
          </path>
        </>
      )}
    </svg>
  );
}
