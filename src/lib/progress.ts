'use client';

/**
 * Scroll progress through a tall section, delivered as a number 0..1 to a callback (and as the
 * CSS variable --p on the element). No React state per frame: scenes write styles directly.
 * Mode 'sticky': 0 when the section top hits the viewport top, 1 when its bottom hits the bottom.
 * Mode 'pass': 0 when the top enters at the bottom, 1 when the bottom leaves at the top.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';

export function useSectionProgress<T extends HTMLElement>(cb: (p: number) => void, mode: 'sticky' | 'pass' = 'sticky') {
  const ref = useRef<T>(null);
  const cbRef = useRef(cb);
  useLayoutEffect(() => {
    cbRef.current = cb;
  });
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const measure = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p =
        mode === 'sticky'
          ? -r.top / Math.max(1, r.height - vh)
          : (vh - r.top) / Math.max(1, r.height + vh);
      const k = Math.min(1, Math.max(0, p));
      if (Math.abs(k - last) < 0.0002) return;
      last = k;
      el.style.setProperty('--p', k.toFixed(4));
      cbRef.current(k);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, [mode]);
  return ref;
}

export const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
