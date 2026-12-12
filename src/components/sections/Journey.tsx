'use client';

/**
 * Desktop: the section pins and vertical scroll drives a horizontal rail of milestones,
 * oldest to newest; the rail line fills as you travel. Mobile: the same rail, vertical.
 * Text only: a big year, a dot on the line, then the facts.
 */
import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import type { TimelineItem } from '@/content/site';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { MaskText, Reveal } from '@/components/ui';
import { cx } from '@/lib/utils';

const KIND = {
  award: { en: 'Award', de: 'Auszeichnung', color: 'var(--care)' },
  edu: { en: 'Education', de: 'Ausbildung', color: 'var(--accent)' },
  research: { en: 'Research', de: 'Forschung', color: 'var(--violet)' },
} as const;

const yearOf = (when: string) => (when.match(/\d{4}/g) ?? ['']).slice(-1)[0];

function Stop({ j, desktop, latest }: { j: TimelineItem; desktop: boolean; latest: boolean }) {
  const k = KIND[j.kind];
  const { t } = useLang();
  return (
    <li className={cx('relative', desktop ? 'w-[300px] shrink-0 pr-10' : 'pb-12 pl-8')}>
      {!desktop && <span aria-hidden className="absolute top-3 bottom-0 left-[5px] w-px bg-line-2" />}
      <div className={cx('font-display leading-none tabular-nums', desktop ? 'text-[5.25rem]' : 'text-5xl', latest ? 'text-accent' : 'text-paper')}>
        {yearOf(j.when)}
      </div>
      <span
        aria-hidden
        className={cx('absolute h-[11px] w-[11px] rounded-full ring-4 ring-ink', desktop ? 'top-[6.55rem] left-0' : 'top-3 left-0')}
        style={{ background: k.color }}
      />
      <div className={cx(desktop ? 'mt-12' : 'mt-4')}>
        <div className="flex items-center gap-2 text-[12.5px] text-muted">
          <span style={{ color: k.color }} className="font-semibold">
            {t(k.en, k.de)}
          </span>
          <span aria-hidden>·</span>
          <span className="tabular-nums">{j.when}</span>
        </div>
        <h3 className="mt-2 text-[1.2rem] leading-snug font-semibold text-balance">{j.title}</h3>
        <div className="mt-1 text-[14px] text-muted">{j.org}</div>
        {j.highlight && <div className="mt-3 inline-flex rounded-full bg-paper px-3 py-1 text-[12.5px] font-semibold text-ink tabular-nums">{j.highlight}</div>}
        {j.detail && <p className="mt-3 text-[14px] leading-relaxed text-muted text-pretty">{j.detail}</p>}
      </div>
    </li>
  );
}

export default function Journey() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const [m, setM] = useState({ desktop: false, distance: 0, vh: 0 });
  const { journey } = useContent();
  const { t, lang } = useLang();
  const items = [...journey].reverse();

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const measure = () => setM({ desktop: mq.matches, distance: Math.max(0, el.scrollWidth - window.innerWidth), vh: window.innerHeight });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    mq.addEventListener('change', measure);
    return () => {
      ro.disconnect();
      mq.removeEventListener('change', measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -m.distance]);

  return (
    <section ref={section} id="journey" className="relative" style={m.desktop ? { height: m.vh + m.distance + m.vh * 0.2 } : undefined}>
      <div className={m.desktop ? 'sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden pt-16' : 'pt-32'}>
        <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-6 px-5 md:grid-cols-12 md:px-10">
          <MaskText key={lang} text={t('Myanmar → Singapore → Germany.', 'Myanmar → Singapur → Deutschland.')} accent={[4]} className="font-display text-[clamp(2.3rem,4.6vw,4.4rem)] leading-[0.98] md:col-span-8" />
          <Reveal delay={0.2} className="self-end text-muted text-pretty md:col-span-4">
            {t(
              'A diploma and a cybersecurity degree in Singapore, both with top marks. Now an MSc in Data Analytics in Lower Saxony on a state scholarship.',
              'Ein Diplom und ein Bachelor in Cyber Security in Singapur, beide mit Bestnoten. Jetzt ein Master in Data Analytics in Niedersachsen, gefördert durch ein Landesstipendium.',
            )}
          </Reveal>
        </div>

        <div className="relative mt-16">
          <motion.ol
            ref={track}
            style={m.desktop ? { x } : undefined}
            className="relative flex w-full flex-col px-5 lg:w-max lg:flex-row lg:px-[max(2.5rem,calc((100vw-1400px)/2+2.5rem))]"
          >
            {m.desktop && (
              <>
                <span aria-hidden className="absolute top-[6.85rem] right-0 left-0 h-px bg-line-2" />
                <motion.span aria-hidden style={{ scaleX: scrollYProgress }} className="absolute top-[6.85rem] right-0 left-0 h-px origin-left bg-paper" />
              </>
            )}
            {items.map((j, i) => (
              <Stop key={`${j.when}-${i}`} j={j} desktop={m.desktop} latest={i === items.length - 1} />
            ))}
          </motion.ol>
        </div>
      </div>
    </section>
  );
}
