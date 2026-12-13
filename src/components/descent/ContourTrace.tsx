'use client';

/**
 * A patch of survey map that draws itself when its section arrives: contour rings around a valley,
 * inner rings first so the map spreads outward (the same gesture as the hero's entrance), then a
 * survey benchmark at the valley floor. `at` (position in the page's descent) sets how strong it is.
 * Decorative only (aria-hidden), behind the content. Deterministic per seed, so it never shifts
 * between renders; static under reduced motion.
 */
import { motion, useReducedMotion } from 'motion/react';
import { useMemo } from 'react';
import { lossAt } from '@/lib/descent';
import { cx } from '@/lib/utils';

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rings(seed: number, count: number) {
  const r = rng(seed);
  const p1 = r() * 6, p2 = r() * 6, p3 = r() * 6;
  const cx = 200 + (r() - 0.5) * 40, cy = 150 + (r() - 0.5) * 30;
  // a smaller secondary dip so it reads as terrain, not a target
  const sx = cx + (r() > 0.5 ? 1 : -1) * (120 + r() * 30), sy = cy + (r() - 0.5) * 90;
  const out: { d: string; index: boolean; i: number }[] = [];
  const ring = (ox: number, oy: number, base: number, k: number, sq: number) => {
    let d = '';
    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * Math.PI * 2;
      const rad = base * (1 + 0.13 * Math.sin(3 * a + p1 + k * 0.28) + 0.07 * Math.sin(5 * a + p2 - k * 0.2) + 0.04 * Math.sin(2 * a + p3));
      d += `${i ? 'L' : 'M'}${(ox + Math.cos(a) * rad * 1.3).toFixed(1)},${(oy + Math.sin(a) * rad * sq).toFixed(1)}`;
    }
    return d + 'Z';
  };
  for (let k = 0; k < count; k++) out.push({ d: ring(cx, cy, 9 + k * 13, k, 0.82), index: k % 4 === 3, i: k });
  for (let k = 0; k < 4; k++) out.push({ d: ring(sx, sy, 7 + k * 11, k + 2, 0.75), index: false, i: k + 1 });
  return { paths: out, cx, cy };
}

export default function ContourTrace({
  seed,
  at,
  className,
  count = 11,
}: {
  seed: number;
  /** where this section sits in the page's descent (0 = top, 1 = contact): sets the elevation label */
  at: number;
  className?: string;
  count?: number;
}) {
  const reduce = useReducedMotion();
  const { paths, cx: mx, cy: my } = useMemo(() => rings(seed, count), [seed, count]);
  // deeper down the page = calmer map: fewer, fainter rings
  const strength = 1 - 0.35 * lossAt(1 - at);
  const view = { once: true, margin: '-12% 0px' } as const;

  return (
    <svg
      viewBox="0 0 400 300"
      aria-hidden
      className={cx('pointer-events-none absolute -z-10 [mask-image:radial-gradient(closest-side,black_55%,transparent)]', className)}
    >
      {paths.map((p, i) => (
        <motion.path
          key={i}
          d={p.d}
          fill="none"
          stroke={p.index ? 'var(--accent)' : 'var(--line-2)'}
          strokeWidth={p.index ? 1.1 : 0.8}
          strokeOpacity={Math.round((p.index ? 0.4 : 0.7) * strength * 1000) / 1000}
          initial={reduce ? false : { pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={view}
          transition={{ pathLength: { duration: 1.8, delay: 0.15 + p.i * 0.09, ease: [0.65, 0, 0.35, 1] }, opacity: { duration: 0.4, delay: 0.15 + p.i * 0.09 } }}
        />
      ))}
      {/* benchmark: a survey mark at the valley floor */}
      <motion.g initial={reduce ? false : { opacity: 0, y: 6 }} whileInView={{ opacity: 1, y: 0 }} viewport={view} transition={{ delay: 1.4, duration: 0.8 }}>
        <path d={`M${mx - 5},${my + 4}L${mx},${my - 5}L${mx + 5},${my + 4}Z`} fill="none" stroke="var(--accent)" strokeWidth={1.2} />
      </motion.g>
    </svg>
  );
}
