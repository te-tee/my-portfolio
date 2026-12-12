'use client';

/**
 * Grid vs. random search on a toy objective with low effective dimensionality:
 * only the x axis matters. A k×k grid tries k distinct x values; n random points try n.
 * That is Bergstra & Bengio's core argument, made playable.
 */
import { useMemo, useState } from 'react';
import DemoFrame, { DemoButton } from './DemoFrame';
import { useFrame, useInView, usePrefersReducedMotion } from '@/lib/hooks';
import { mulberry32 } from '@/lib/utils';
import { alpha, usePalette } from '@/lib/theme';

const BUDGETS = [9, 16, 25, 36, 64];
const WIDTH = 0.045;
const f = (x: number, y: number, xs: number) => Math.exp(-((x - xs) ** 2) / (2 * WIDTH * WIDTH)) * (0.94 + 0.06 * Math.cos(4 * y));

function gridPts(n: number) {
  const k = Math.round(Math.sqrt(n));
  const pts: [number, number][] = [];
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) pts.push([(i + 0.5) / k, (j + 0.5) / k]);
  // visit in a scan order so the race is fair visually
  return pts;
}
function randPts(n: number, seed: number) {
  const r = mulberry32(seed);
  return Array.from({ length: n }, () => [r(), r()] as [number, number]);
}

export default function HpoDemo() {
  const pal = usePalette();
  const [ref, inView] = useInView<HTMLDivElement>();
  const reduced = usePrefersReducedMotion();
  const [n, setN] = useState(16);
  const [seed, setSeed] = useState(3);
  const [shown, setShown] = useState(reduced ? 999 : 0);
  const [stats, setStats] = useState<null | { wins: number; ties: number; runs: number; g: number; r: number }>(null);
  const xs = useMemo(() => 0.08 + mulberry32(seed * 977)() * 0.84, [seed]);
  const grid = useMemo(() => gridPts(n), [n]);
  const rand = useMemo(() => randPts(n, seed), [n, seed]);

  useFrame(
    (dt) => {
      if (shown < n) setShown((s) => Math.min(n, s + dt * (n / 1.6)));
    },
    inView && shown < n && !reduced,
  );

  const restart = (nn = n, ss = seed) => {
    setN(nn);
    setSeed(ss);
    setShown(reduced ? 999 : 0);
    setStats(null);
  };

  const repeat = () => {
    let wins = 0, ties = 0, gSum = 0, rSum = 0;
    const R = 2000;
    const r = mulberry32(42);
    const g = gridPts(n);
    for (let i = 0; i < R; i++) {
      const x0 = 0.08 + r() * 0.84;
      const gb = Math.max(...g.map(([x, y]) => f(x, y, x0)));
      let rb = 0;
      for (let k = 0; k < n; k++) rb = Math.max(rb, f(r(), r(), x0));
      if (rb > gb + 1e-6) wins++;
      else if (Math.abs(rb - gb) <= 1e-6) ties++;
      gSum += gb;
      rSum += rb;
    }
    setStats({ wins, ties, runs: R, g: gSum / R, r: rSum / R });
  };

  const k = reduced ? n : Math.ceil(shown);
  const best = (pts: [number, number][]) => pts.slice(0, k).reduce((m, [x, y]) => Math.max(m, f(x, y, xs)), 0);
  const gBest = best(grid), rBest = best(rand);

  return (
    <div ref={ref}>
      <DemoFrame
        title="Seminar mini · grid vs random, same budget"
        status={shown >= n ? (rBest > gBest ? 'random wins this run' : rBest < gBest ? 'grid wins this run' : 'tie') : 'racing…'}
        statusTone={shown >= n ? (rBest > gBest ? 'ok' : 'care') : 'muted'}
        footer="Toy objective where only one hyperparameter matters (the bright band). An illustration of the paper’s argument, not the seminar’s RBF-SVM experiment."
      >
        <div className="p-4">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-[10px] tracking-[0.16em] text-faint uppercase">Budget</span>
            {BUDGETS.map((b) => (
              <DemoButton key={b} active={b === n} onClick={() => restart(b, seed)}>
                {b}
              </DemoButton>
            ))}
            <span className="mx-1 h-4 w-px bg-line-2" />
            <DemoButton onClick={() => restart(n, seed + 1)}>New problem</DemoButton>
            <DemoButton tone="proof" onClick={repeat}>
              Repeat 2000×
            </DemoButton>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { name: `Grid ${Math.sqrt(n)}×${Math.sqrt(n)}`, pts: grid, best: gBest, color: pal.care },
              { name: `Random ${n}`, pts: rand, best: rBest, color: pal.proof },
            ].map((p, pi) => {
              const tried = new Set(p.pts.slice(0, k).map(([x]) => x.toFixed(3)));
              return (
                <div key={p.name}>
                  <div className="mb-1.5 flex items-baseline justify-between font-mono text-[11px]">
                    <span style={{ color: p.color }}>{p.name}</span>
                    <span className="text-faint">
                      best <span className="text-paper tabular-nums">{p.best.toFixed(3)}</span>
                    </span>
                  </div>
                  <svg viewBox="0 0 100 116" className="font-mono w-full rounded-lg border border-line bg-ink/60" role="img" aria-label={`${p.name}: ${tried.size} distinct values of the important hyperparameter tried`}>
                    <defs>
                      <linearGradient id={`hpo-band-${pi}`} x1="0" x2="1">
                        {Array.from({ length: 41 }, (_, i) => {
                          const x = i / 40;
                          return <stop key={i} offset={x} stopColor={pal.accent} stopOpacity={f(x, 0, xs) * 0.55} />;
                        })}
                      </linearGradient>
                    </defs>
                    <rect x="0" y="0" width="100" height="100" fill={`url(#hpo-band-${pi})`} />
                    {p.pts.slice(0, k).map(([x, y], i) => (
                      <circle key={i} cx={x * 100} cy={y * 100} r={1.6} fill={p.color} opacity={0.9} />
                    ))}
                    <line x1="0" x2="100" y1="106" y2="106" stroke={alpha(pal.paper, 0.15)} strokeWidth="0.4" />
                    {[...tried].map((x) => (
                      <line key={x} x1={Number(x) * 100} x2={Number(x) * 100} y1="102" y2="110" stroke={p.color} strokeWidth="0.5" />
                    ))}
                    <text x="0.5" y="115" fontSize="3.6" fill={pal.faint}>
                      {tried.size} distinct values on the axis that matters
                    </text>
                  </svg>
                </div>
              );
            })}
          </div>
          <div className="mt-4 min-h-[44px] rounded-lg border border-line bg-ink/40 px-3 py-2.5 text-sm">
            {stats ? (
              <span>
                Over {stats.runs.toLocaleString('en')} problems at budget {n}, random beat the grid in{' '}
                <span className="font-mono text-proof">{((stats.wins / stats.runs) * 100).toFixed(1)}%</span> of runs (mean best{' '}
                <span className="font-mono">{stats.r.toFixed(3)}</span> vs <span className="font-mono">{stats.g.toFixed(3)}</span>).
              </span>
            ) : (
              <span className="text-muted">
                The grid re-tests the same few values of the hyperparameter that matters. Random spends every trial on a new one.
              </span>
            )}
          </div>
        </div>
      </DemoFrame>
    </div>
  );
}
