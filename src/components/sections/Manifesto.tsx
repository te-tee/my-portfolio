'use client';

/**
 * Pinned statement: each word sharpens from a faint blur to full ink as the visitor scrolls,
 * then a quiet line of credentials settles underneath.
 */
import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';

const TEXT =
  'I build machine learning and security systems that explain every verdict, publish their misses, and link each claim to the evidence behind it.';
const ACCENT = new Set(['evidence']);

const CREDS = ['BSc Cyber Security, Distinction', 'MSc Data Analytics, Universität Hildesheim', 'Lower Saxony State Scholarship', '3rd place, Smart City Hackathon 2026'];

function Word({ word, i, n, progress }: { word: string; i: number; n: number; progress: MotionValue<number> }) {
  const start = (i / n) * 0.72;
  const end = start + 0.72 / n + 0.06;
  const opacity = useTransform(progress, [start, end], [0.14, 1]);
  const blur = useTransform(progress, [start, end], [8, 0]);
  const filter = useTransform(blur, (b) => `blur(${b}px)`);
  const accent = ACCENT.has(word.replace(/[.,]/g, ''));
  return (
    <motion.span style={{ opacity, filter }} className={accent ? 'text-accent' : undefined}>
      {word}{' '}
    </motion.span>
  );
}

export default function Manifesto() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const credsOpacity = useTransform(scrollYProgress, [0.78, 0.92], [0, 1]);
  const credsY = useTransform(scrollYProgress, [0.78, 0.92], [20, 0]);
  const words = TEXT.split(' ');

  return (
    <section ref={ref} id="manifesto" aria-label="About" className={reduce ? 'relative py-40' : 'relative h-[260svh]'}>
      <div className={reduce ? '' : 'sticky top-0 flex h-[100svh] flex-col items-center justify-center'}>
        <p className="mx-auto max-w-[20ch] px-5 text-center font-display text-[clamp(2.1rem,5.4vw,5rem)] leading-[1.04] text-balance md:max-w-[24ch]">
          {reduce ? TEXT : words.map((w, i) => <Word key={i} word={w} i={i} n={words.length} progress={scrollYProgress} />)}
        </p>
        <motion.ul style={reduce ? undefined : { opacity: credsOpacity, y: credsY }} className="mx-auto mt-14 flex max-w-4xl flex-wrap justify-center gap-x-8 gap-y-3 px-5 text-[13px] text-muted">
          {CREDS.map((c) => (
            <li key={c} className="flex items-center gap-2.5">
              <span className="h-1 w-1 rounded-full bg-accent" aria-hidden />
              {c}
            </li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
