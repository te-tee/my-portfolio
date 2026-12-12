'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, useInView } from 'motion/react';

/**
 * Animates the first number inside a string ("71.6%", "71,6 %", "4 / 5") when scrolled into view.
 * Counts once; if the value later changes (language switch) it is shown directly.
 */
export default function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-10% 0px' });
  const m = value.match(/^(\D*?)(\d+(?:[.,]\d+)?)(.*)$/);
  const [shown, setShown] = useState(value);
  const [prev, setPrev] = useState(value);
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  if (value !== prev) {
    setPrev(value);
    setShown(value);
  }

  useEffect(() => {
    if (!m || !inView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const [, pre, num, post] = m;
    const sep = num.includes(',') ? ',' : '.';
    const target = parseFloat(num.replace(',', '.'));
    const decimals = num.includes(sep) ? num.split(sep)[1].length : 0;
    const ctl = animate(0, target, {
      duration: 1.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(`${pre}${v.toFixed(decimals).replace('.', sep)}${post}`),
      onComplete: () => setShown(latest.current),
    });
    return () => ctl.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  return (
    <span ref={ref} className={className}>
      {shown}
    </span>
  );
}
