'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useContent } from '@/content/useContent';
import type { Project } from '@/content/projects';
import { useLang } from '@/lib/i18n';
import { DemoPaused } from '@/lib/hooks';
import { Button, Evidence, MaskText, Reveal, ScrollGrow, SmartLink, SwapIcon, Tag } from '@/components/ui';
import CountUp from '@/components/CountUp';
import Demo from '@/demos';
import { cx } from '@/lib/utils';
import ContourTrace from '@/components/descent/ContourTrace';
import Paint from '@/components/descent/Paint';
import WavyBorder from '@/components/descent/WavyBorder';

/* Stacked cards only where there is room: a wide and reasonably tall window. Phones keep the flowing list. */
const STACK_QUERY = '(min-width: 1024px) and (min-height: 640px)';
function useStackMode() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(STACK_QUERY);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(STACK_QUERY).matches,
    () => false,
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
const NAV = 84; // px reserved for the fixed nav above a pinned card
const PEEK = 12; // px each later card sits lower, so the stack edges show

function Counter({ i, n, right }: { i: number; n: number; right?: string }) {
  return (
    <div className="flex items-center justify-between font-mono text-[12px] tracking-wide text-faint">
      <span>
        <span className="text-paper">{pad(i + 1)}</span> / {pad(n)}
      </span>
      {right && <span>{right}</span>}
    </div>
  );
}

function Links({ p }: { p: Project }) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
      <Button href={`/work/${p.slug}/`} variant="primary">
        {t('Case study', 'Fallstudie')} <SwapIcon name="arrowRight" size={15} />
      </Button>
      {p.links.map((l) => (
        <SmartLink key={l.href} href={l.href} className="group link-u inline-flex items-center gap-1 text-muted hover:text-paper">
          {l.label} <SwapIcon name="external" size={13} dir="ne" />
        </SmartLink>
      ))}
    </div>
  );
}

function Metrics({ p, count }: { p: Project; count: number }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6">
      {p.metrics.slice(0, count).map((m) => (
        <div key={m.value + m.source} className="border-t border-line pt-3">
          <dt className="sr-only">{m.label}</dt>
          <dd>
            <CountUp value={m.value} className="font-display text-3xl tabular-nums" />
            <div className="mt-1 text-[12.5px] leading-snug text-muted">{m.label}</div>
            <Evidence source={m.source} href={m.href} className="mt-2" />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Heading({ p, size }: { p: Project; size: 'lg' | 'md' }) {
  return (
    <>
      <h3 id={`t-${p.slug}`} className={cx('font-display leading-none', size === 'lg' ? 'text-5xl md:text-6xl' : 'text-5xl xl:text-6xl')}>
        {p.title}
      </h3>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
        <span className="h-2 w-2 rounded-full" style={{ background: p.accent }} aria-hidden />
        <span>{p.kicker}</span>
        {p.badge && <span className="rounded-full bg-paper px-2.5 py-0.5 text-[12px] font-semibold text-ink">{p.badge}</span>}
      </div>
    </>
  );
}

/**
 * Desktop: one pinned card per project. Each wrapper is a full screen tall and sticky, so the next card
 * slides up over the previous one; covered cards shrink a little and dim, and their demo pauses.
 * All cards share one height (the tallest card's) and one fit-to-screen scale, so a card further back
 * can never stick out below the one in front.
 */
function StackCard({
  p,
  i,
  n,
  progress,
  height,
  fit,
  onMeasure,
}: {
  p: Project;
  i: number;
  n: number;
  progress: MotionValue<number>;
  height: number;
  fit: number;
  onMeasure: (i: number, h: number) => void;
}) {
  const span = Math.max(1, n - 1);
  const start = i / span;
  // Motion may hand these ranges to the browser's scroll timeline, which requires offsets within [0, 1].
  const next = Math.min(1, (i + 1) / span);
  const last = i === n - 1;
  const shrink = useTransform(progress, [start, 1], [1, 1 - (n - 1 - i) * 0.035]);
  const dim = useTransform(progress, [start, next], [0, last ? 0 : 0.45]);
  const [covered, setCovered] = useState(false);
  useMotionValueEvent(progress, 'change', (v) => setCovered(!last && v >= next - 0.02));

  // Report the content's natural height: the taller of the demo column and the text column's stacked
  // children (ignoring the stretchable gap above the links), plus padding. Measuring natural sizes rather
  // than the rendered card keeps the shared height honest in both directions (font swap, resize).
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const grid = contentRef.current;
    if (!grid) return;
    const [left, right] = Array.from(grid.children) as HTMLElement[];
    const measure = () => {
      const kids = Array.from(left.children) as HTMLElement[];
      const textH = kids.reduce((sum, c, k) => sum + c.offsetHeight + (k === kids.length - 1 ? 0 : parseFloat(getComputedStyle(c).marginTop) || 0), 0);
      const cs = getComputedStyle(grid);
      const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      onMeasure(i, Math.ceil(Math.max(textH, right.offsetHeight) + padY));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(right);
    Array.from(left.children).forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, [i, onMeasure]);

  return (
    <div className="sticky top-0 h-[100svh]" style={{ paddingTop: NAV + i * PEEK }}>
      <div style={{ transform: `scale(${fit})`, transformOrigin: 'top center' }}>
        <motion.article
          aria-labelledby={`t-${p.slug}`}
          style={{ scale: shrink, transformOrigin: 'top center', minHeight: Number.isFinite(height) && height > 0 ? height : undefined }}
          className="relative isolate overflow-hidden rounded-[2rem] border border-transparent bg-panel shadow-[0_-24px_60px_-30px_rgb(0_0_0/0.35)]"
        >
          <WavyBorder seed={i * 1.9 + 1} />
          <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 -z-10 h-[420px] w-[420px] rounded-full opacity-[0.16] blur-3xl" style={{ background: p.accent }} />
          <div ref={contentRef} className="grid grid-cols-12 gap-10 p-8 xl:gap-14 xl:p-10" style={{ minHeight: 'inherit' }}>
            <div className="col-span-5 flex min-w-0 flex-col">
              <Counter i={i} n={n} right={p.when} />
              <div className="mt-7">
                <Heading p={p} size="md" />
              </div>
              <p className="mt-5 text-[1.4rem] leading-snug font-medium text-pretty"><Paint color="var(--paper)">{p.hook}</Paint></p>
              <div className="mt-6">
                <Metrics p={p} count={2} />
              </div>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {p.stack.slice(0, 5).map((s) => (
                  <Tag key={s}>{s}</Tag>
                ))}
              </div>
              <div className="mt-auto pt-6">
                <Links p={p} />
              </div>
            </div>
            <div className="col-span-7 min-w-0 self-start">
              {p.demoHint && <p className="mb-3 text-[13px]"><Paint>{p.demoHint}</Paint></p>}
              <DemoPaused.Provider value={covered}>{p.demo && <Demo name={p.demo} />}</DemoPaused.Provider>
            </div>
          </div>
          {/* dims as the next card arrives; ignores the pointer so a half-covered card stays usable */}
          <motion.div aria-hidden style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-ink" />
        </motion.article>
      </div>
    </div>
  );
}

function StackedList({ items }: { items: Project[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const n = items.length;

  // Natural content heights reported by each card; the tallest sets everyone's height.
  const [heights, setHeights] = useState<number[]>([]);
  const onMeasure = useCallback((i: number, h: number) => {
    setHeights((hs) => (hs[i] === h ? hs : Object.assign([...hs], { [i]: h })));
  }, []);
  const height = heights.length ? Math.max(...heights.filter(Boolean)) : 0;

  // One scale for all cards: sized so the front-most (lowest) card still fits above the fold.
  const [vh, setVh] = useState(0);
  useEffect(() => {
    const f = () => setVh(window.innerHeight);
    f();
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  const fit = height && vh ? Math.min(1, (vh - NAV - (n - 1) * PEEK - 16) / height) : 1;

  return (
    <div ref={ref} className="relative mt-16">
      {items.map((p, i) => (
        <StackCard key={p.slug} p={p} i={i} n={n} progress={scrollYProgress} height={height} fit={fit} onMeasure={onMeasure} />
      ))}
    </div>
  );
}

/** Phones and short windows: the original flowing layout, now with a counter. */
function FlowList({ items }: { items: Project[] }) {
  return (
    <div className="mt-24 space-y-32 md:mt-32 md:space-y-48">
      {items.map((p, i) => (
        <article key={p.slug} aria-labelledby={`t-${p.slug}`} className="relative grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <Reveal from={i % 2 ? 'right' : 'left'} className={cx('min-w-0 lg:sticky lg:top-28 lg:col-span-5', i % 2 === 1 && 'lg:order-2')}>
            <div className="mb-6">
              <Counter i={i} n={items.length} />
            </div>
            <Heading p={p} size="lg" />
            <p className="mt-6 text-2xl leading-snug font-medium text-pretty"><Paint color="var(--paper)">{p.hook}</Paint></p>
            <p className="mt-4 text-[15.5px] leading-relaxed text-pretty"><Paint>{p.summary}</Paint></p>
            <div className="mt-8">
              <Metrics p={p} count={4} />
            </div>
            <div className="mt-8 flex flex-wrap gap-1.5">
              {p.stack.slice(0, 6).map((s) => (
                <Tag key={s}>{s}</Tag>
              ))}
            </div>
            <div className="mt-8">
              <Links p={p} />
            </div>
          </Reveal>

          <ScrollGrow className={cx('min-w-0 lg:col-span-7', i % 2 === 1 && 'lg:order-1')}>
            {p.demoHint && <p className="mb-3 text-[13px] text-muted">{p.demoHint}</p>}
            {p.demo && <Demo name={p.demo} />}
          </ScrollGrow>
        </article>
      ))}
    </div>
  );
}

export default function Work() {
  const { featured } = useContent();
  const { t, lang } = useLang();
  const stack = useStackMode();
  return (
    <section id="work" className="relative isolate mx-auto max-w-[1400px] px-5 pt-32 md:px-10 md:pt-44">
      <ContourTrace seed={7} at={0.3} className="-top-28 -right-[16%] w-[540px] max-md:-top-10 max-md:w-[380px]" />
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <MaskText key={lang} text={t('Don’t read about it. Play it.', 'Nicht nur lesen. Ausprobieren.')} accent={lang === 'de' ? [3] : [4, 5]} className="font-display text-[clamp(2.6rem,6vw,5.75rem)] leading-[0.95] md:col-span-8" />
        <p className="max-w-md self-end text-lg leading-relaxed text-pretty md:col-span-4">
          <Paint>
            {t(
              'Every project has a small live demo that shows its core idea in about ten seconds. Every number links to the benchmark, test or document behind it.',
              'Jedes Projekt hat eine kleine Live-Demo, die die Kernidee in etwa zehn Sekunden zeigt. Jede Zahl verlinkt auf den Benchmark, Test oder das Dokument dahinter.',
            )}
          </Paint>
        </p>
      </div>

      {stack ? <StackedList items={featured} /> : <FlowList items={featured} />}
    </section>
  );
}
