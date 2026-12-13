'use client';

/**
 * Pinned statement: each word sharpens from a faint blur to full ink as the visitor scrolls,
 * then a quiet line of credentials settles underneath.
 */
import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { useMounted } from '@/lib/hooks';
import ContourTrace from '@/components/descent/ContourTrace';

const COPY = {
  en: {
    text: 'I build machine learning and security systems that explain every verdict, publish their misses, and link each claim to the evidence behind it.',
    creds: ['BSc Cyber Security, Distinction', 'MSc Data Analytics, Universität Hildesheim', 'Lower Saxony State Scholarship', '3rd place, Smart City Hackathon 2026'],
  },
  de: {
    text: 'Ich entwickle Machine-Learning- und Security-Systeme, die jedes Urteil erklären, ihre Fehler offenlegen und jede Aussage mit dem Beleg dahinter verknüpfen.',
    creds: ['B.Sc. Cyber Security, mit Auszeichnung', 'M.Sc. Data Analytics, Universität Hildesheim', 'Stipendium des Landes Niedersachsen', '3. Platz, Smart City Hackathon 2026'],
  },
};
const ACCENT = new Set(['evidence', 'Beleg']);

function Word({ word, i, n, progress, live }: { word: string; i: number; n: number; progress: MotionValue<number>; live: boolean }) {
  const start = (i / n) * 0.72;
  const end = start + 0.72 / n + 0.06;
  const opacity = useTransform(progress, [start, end], [0.14, 1]);
  const blur = useTransform(progress, [start, end], [8, 0]);
  const filter = useTransform(blur, (b) => `blur(${b}px)`);
  const accent = ACCENT.has(word.replace(/[.,]/g, ''));
  return (
    <motion.span style={live ? { opacity, filter } : undefined} className={accent ? 'text-accent' : undefined}>
      {word}{' '}
    </motion.span>
  );
}

export default function Manifesto() {
  const ref = useRef<HTMLElement>(null);
  // Structure only switches for reduced-motion visitors after mount; scroll styles wait for mount (hydration-safe).
  const mounted = useMounted();
  const reduce = (useReducedMotion() ?? false) && mounted;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const credsOpacity = useTransform(scrollYProgress, [0.78, 0.92], [0, 1]);
  const credsY = useTransform(scrollYProgress, [0.78, 0.92], [20, 0]);
  const { lang, t } = useLang();
  const { text: TEXT, creds: CREDS } = COPY[lang];
  const words = TEXT.split(' ');

  return (
    <section ref={ref} id="manifesto" aria-label={t('About', 'Über mich')} className={reduce ? 'relative py-40' : 'relative h-[260svh]'}>
      <div className={reduce ? 'relative isolate' : 'sticky top-0 isolate flex h-[100svh] flex-col items-center justify-center'}>
        <ContourTrace seed={3} at={0.1} className="top-1/2 left-1/2 w-[min(980px,130vw)] -translate-x-1/2 -translate-y-1/2 opacity-60" />
        <p className="mx-auto max-w-[20ch] px-5 text-center font-display text-[clamp(2.1rem,5.4vw,5rem)] leading-[1.04] text-balance md:max-w-[24ch]">
          {reduce ? TEXT : words.map((w, i) => <Word key={`${lang}-${i}`} word={w} i={i} n={words.length} progress={scrollYProgress} live={mounted} />)}
        </p>
        <motion.ul style={reduce || !mounted ? undefined : { opacity: credsOpacity, y: credsY }} className="mx-auto mt-14 flex max-w-4xl flex-col items-start gap-y-3 px-5 text-[13px] text-muted sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-8">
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
