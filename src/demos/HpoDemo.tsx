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
import { useLang } from '@/lib/i18n';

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
  const { t, lang } = useLang();
  const num = (v: number, d: number) => v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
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
        title={t('Seminar mini · grid vs random, same budget', 'Seminar-Mini · Grid vs. Random, gleiches Budget')}
        status={
          shown >= n
            ? rBest > gBest
              ? t('random wins this run', 'Random gewinnt diesen Lauf')
              : rBest < gBest
                ? t('grid wins this run', 'Grid gewinnt diesen Lauf')
                : t('tie', 'Gleichstand')
            : t('racing…', 'läuft…')
        }
        statusTone={shown >= n ? (rBest > gBest ? 'ok' : 'care') : 'muted'}
        footer={t(
          'Toy objective where only one hyperparameter matters (the bright band). An illustration of the paper’s argument, not the seminar’s RBF-SVM experiment.',
          'Spielzeug-Zielfunktion, bei der nur ein Hyperparameter zählt (das helle Band). Eine Veranschaulichung des Arguments, nicht das RBF-SVM-Experiment aus dem Seminar.',
        )}
      >
        <div className="p-4">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-[10px] tracking-[0.16em] text-faint uppercase">{t('Budget', 'Budget')}</span>
            {BUDGETS.map((b) => (
              <DemoButton key={b} active={b === n} onClick={() => restart(b, seed)}>
                {b}
              </DemoButton>
            ))}
            <span className="mx-1 h-4 w-px bg-line-2" />
            <DemoButton onClick={() => restart(n, seed + 1)}>{t('New problem', 'Neues Problem')}</DemoButton>
            <DemoButton tone="proof" onClick={repeat}>
              {t('Repeat 2000×', '2000× wiederholen')}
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
                      {t('best', 'bester')} <span className="text-paper tabular-nums">{num(p.best, 3)}</span>
                    </span>
                  </div>
                  <svg viewBox="0 0 100 74" className="font-mono w-full rounded-lg border border-line bg-ink/60" role="img" aria-label={`${p.name}: ${tried.size} ${t('distinct values of the important hyperparameter tried', 'verschiedene Werte des wichtigen Hyperparameters getestet')}`}>
                    <defs>
                      <linearGradient id={`hpo-band-${pi}`} x1="0" x2="1">
                        {Array.from({ length: 41 }, (_, i) => {
                          const x = i / 40;
                          return <stop key={i} offset={x} stopColor={pal.accent} stopOpacity={f(x, 0, xs) * 0.55} />;
                        })}
                      </linearGradient>
                    </defs>
                    <rect x="0" y="0" width="100" height="56" fill={`url(#hpo-band-${pi})`} />
                    {p.pts.slice(0, k).map(([x, y], i) => (
                      <circle key={i} cx={x * 100} cy={2 + y * 52} r={1.4} fill={p.color} opacity={0.9} />
                    ))}
                    <line x1="0" x2="100" y1="62" y2="62" stroke={alpha(pal.paper, 0.15)} strokeWidth="0.4" />
                    {[...tried].map((x) => (
                      <line key={x} x1={Number(x) * 100} x2={Number(x) * 100} y1="58.5" y2="65.5" stroke={p.color} strokeWidth="0.5" />
                    ))}
                    <text x="0.5" y="72" fontSize="3.6" fill={pal.faint}>
                      {tried.size} {t('distinct values on the axis that matters', 'verschiedene Werte auf der relevanten Achse')}
                    </text>
                  </svg>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex h-[68px] items-center overflow-hidden rounded-lg border border-line bg-ink/40 px-3 py-2.5 text-sm">
            {stats ? (
              lang === 'de' ? (
                <span>
                  Über {stats.runs.toLocaleString('de')} Probleme bei Budget {n} schlug Random das Grid in{' '}
                  <span className="font-mono text-proof">{num((stats.wins / stats.runs) * 100, 1)} %</span> der Läufe (Mittel des besten Werts{' '}
                  <span className="font-mono">{num(stats.r, 3)}</span> vs. <span className="font-mono">{num(stats.g, 3)}</span>).
                </span>
              ) : (
                <span>
                  Over {stats.runs.toLocaleString('en')} problems at budget {n}, random beat the grid in{' '}
                  <span className="font-mono text-proof">{num((stats.wins / stats.runs) * 100, 1)}%</span> of runs (mean best{' '}
                  <span className="font-mono">{num(stats.r, 3)}</span> vs <span className="font-mono">{num(stats.g, 3)}</span>).
                </span>
              )
            ) : (
              <span className="text-muted">
                {t(
                  'The grid re-tests the same few values of the hyperparameter that matters. Random spends every trial on a new one.',
                  'Das Grid testet immer wieder dieselben wenigen Werte des relevanten Hyperparameters. Random nutzt jeden Versuch für einen neuen.',
                )}
              </span>
            )}
          </div>
        </div>
      </DemoFrame>
    </div>
  );
}
