'use client';

/**
 * Section motion primitives.
 * <Heading>: each word rises out of its own mask with a slight tilt, staggered, when it scrolls in.
 * <Scramble>: digits roll through random values and settle left to right, like a readout locking on.
 * Both render the final text on the server, so content and layout never depend on the animation.
 */
import { useEffect, useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

export function Heading({
  text,
  className,
  as: Tag = 'h2',
  id,
  delay = 0,
}: {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
  id?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const seen = useInView(ref, { once: true, margin: '-12% 0px' });
  const reduced = useReducedMotion();
  const words = text.split(' ');
  return (
    <Tag ref={ref} id={id} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <motion.span
              className="inline-block origin-bottom-left will-change-transform"
              initial={false}
              animate={reduced || seen ? { y: '0%', rotate: 0 } : { y: '108%', rotate: 7 }}
              transition={{ duration: 1.1, delay: delay + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
            >
              {w}
            </motion.span>
            {i < words.length - 1 && ' '}
          </span>
        ))}
      </span>
    </Tag>
  );
}

export function Scramble({ text, className, duration = 1100 }: { text: string; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: '-10% 0px' });
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || !seen || reduced) return;
    const chars = [...text];
    const digits = chars.map((c, i) => (/\d/.test(c) ? i : -1)).filter((i) => i >= 0);
    if (!digits.length) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / duration);
      const out = chars.map((c, i) => {
        const at = digits.indexOf(i);
        if (at < 0) return c;
        const settle = 0.35 + (at / digits.length) * 0.65; // left settles first
        return k >= settle ? c : String(Math.floor(Math.random() * 10));
      });
      el.textContent = out.join('');
      if (k < 1) raf = requestAnimationFrame(tick);
      else el.textContent = text;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.textContent = text;
    };
  }, [seen, reduced, text, duration]);
  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
}
