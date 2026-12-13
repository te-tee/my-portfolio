'use client';

/**
 * Text that paints itself in when its section arrives: an accent-coloured edge sweeps through it
 * in reading order and leaves the final colour behind (see .paint in globals.css).
 * The trick: an inline span with background-clip: text and box-decoration-break: slice, so one
 * gradient runs across all its line fragments end to end, which is reading order. Moving the
 * background-position moves the brush.
 * Re-paints after a language switch while on screen. Instant under reduced motion.
 */
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { cx } from '@/lib/utils';

export default function Paint({ children, color = 'var(--muted)', className }: { children: React.ReactNode; color?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const { lang } = useLang();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.dataset.painted = '1';
      return;
    }
    // longer text, slower brush (1.4–3.4 s)
    const len = el.textContent?.length ?? 0;
    el.style.transitionDuration = `${Math.min(3.4, 1.4 + len / 110).toFixed(2)}s`;
    // start unpainted (also after a language switch), without animating the reset
    el.style.transitionProperty = 'none';
    el.dataset.painted = '';
    void el.offsetWidth;
    el.style.transitionProperty = '';
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.dataset.painted = '1';
        io.disconnect();
      },
      { rootMargin: '0px 0px -18% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [lang, reduce]);

  return (
    <span ref={ref} className={cx('paint', className)} style={{ '--paint': color } as React.CSSProperties}>
      {children}
    </span>
  );
}
