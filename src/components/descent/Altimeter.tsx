'use client';

/**
 * Loss altimeter: a compact lab-notebook readout in the nav that replaces the plain scroll bar.
 * It reads the traveller's progress (lib/descent), plots the training curve up to that point,
 * counts the loss down and flips to "converged" when the traveller lands on the contact badge.
 * DOM is updated from its own animation frame through refs: no React re-render per frame.
 * Fades in once the traveller leaves the hero (the hero has its own live readout).
 */
import { useEffect, useRef, useState } from 'react';
import { descent, lossAt } from '@/lib/descent';
import { useLang } from '@/lib/i18n';
import { usePrefersReducedMotion } from '@/lib/hooks';
import { cx } from '@/lib/utils';

const W = 56, H = 16, N = 48;

function curve(p: number) {
  let d = '';
  const n = Math.max(1, Math.round(N * p));
  for (let i = 0; i <= n; i++) d += `${i ? 'L' : 'M'}${((i / N) * W).toFixed(1)},${(1.5 + (1 - lossAt(i / N)) * (H - 3)).toFixed(1)}`;
  return d;
}

export default function Altimeter() {
  const { t, lang } = useLang();
  const reduced = usePrefersReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const value = useRef<HTMLSpanElement>(null);
  const path = useRef<SVGPathElement>(null);
  const head = useRef<SVGCircleElement>(null);
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    if (reduced) return;
    let raf = 0, lastP = -1, lastLanded = false;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = box.current;
      if (!el) return;
      const show = descent.visible;
      el.style.opacity = String(show);
      el.style.transform = `translateY(${((1 - show) * -6).toFixed(2)}px)`;

      const p = descent.landed ? 1 : descent.progress;
      if (descent.landed !== lastLanded) {
        lastLanded = descent.landed;
        setLanded(descent.landed);
      }
      if (Math.abs(p - lastP) < 0.0005 && !(p === 1 && lastP !== 1)) return;
      lastP = p;
      const loss = lossAt(p);
      if (value.current) value.current.textContent = lang === 'de' ? loss.toFixed(3).replace('.', ',') : loss.toFixed(3);
      path.current?.setAttribute('d', curve(p));
      head.current?.setAttribute('cx', (p * W).toFixed(1));
      head.current?.setAttribute('cy', (1.5 + (1 - loss) * (H - 3)).toFixed(1));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // lang restarts the loop so the number re-formats (decimal comma) even at rest
  }, [reduced, lang]);

  if (reduced) return null;
  return (
    <div
      ref={box}
      role="status"
      aria-label={landed ? t('Converged: you reached the contact section', 'Konvergiert: Sie sind beim Kontakt angekommen') : t('Loss falls as you scroll down the page', 'Der Loss sinkt, während Sie nach unten scrollen')}
      className="pointer-events-none flex h-8 items-center gap-2 rounded-full border border-line-2 px-2.5 font-mono text-[11px] opacity-0 md:h-[30px]"
    >
      <span className="text-faint max-lg:hidden">{t('loss', 'Loss')}</span>
      <span ref={value} className="text-paper tabular-nums">
        1.000
      </span>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="overflow-visible max-sm:hidden" aria-hidden>
        <line x1={0} x2={W} y1={H - 1} y2={H - 1} stroke="var(--line-2)" strokeDasharray="1.5 3" />
        <path ref={path} fill="none" stroke="var(--accent)" strokeWidth={1.4} strokeLinejoin="round" />
        <circle ref={head} r={2} fill="var(--accent)" />
      </svg>
      <span className={cx('transition-colors duration-500', landed ? 'text-proof' : 'text-accent')} aria-hidden>
        {landed ? '✓' : '↓'}
      </span>
    </div>
  );
}
