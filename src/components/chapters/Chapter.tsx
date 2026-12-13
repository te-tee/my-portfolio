'use client';

import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import type { Project } from '@/content/projects';
import type { Chapter as ChapterT } from '@/content/world';
import { useLang } from '@/lib/i18n';
import { useMounted } from '@/lib/hooks';
import { Button, Evidence, Reveal, SmartLink, SwapIcon } from '@/components/ui';
import Ink from '@/components/world/Ink';
import Demo from '@/demos';
import Specimen from './Specimen';

/**
 * One chapter of the field guide: a title card with the specimen drawing, then the case in brief
 * (what is invisible, how it becomes visible, the evidence), the playable demo, and the limits,
 * written in ink so the lamp finds them.
 */
export default function Chapter({ c, p, index, total }: { c: ChapterT; p: Project; index: number; total: number }) {
  const { t, lang } = useLang();
  const card = useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const reduce = useReducedMotion() || !mounted;
  const { scrollYProgress } = useScroll({ target: card, offset: ['start end', 'end start'] });
  const titleY = useTransform(scrollYProgress, [0, 1], [80, -80]);
  const artY = useTransform(scrollYProgress, [0, 1], [-40, 40]);
  const artO = useTransform(scrollYProgress, [0.1, 0.35, 0.75, 0.95], [0, 1, 1, 0.2]);

  return (
    <article id={`ch-${c.slug}`} aria-labelledby={`ch-${c.slug}-title`} className="relative scroll-mt-16" style={{ ['--acc' as string]: p.accent }}>
      {/* title card */}
      <div ref={card} className="relative flex min-h-[84svh] items-center overflow-hidden px-5 py-20 md:px-10">
        <motion.div style={reduce ? undefined : { y: artY, opacity: artO }} className="absolute inset-0">
          <Specimen slug={c.slug} accent={p.accent} className="absolute inset-y-0 right-0 h-full w-full md:w-[62%]" />
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,var(--ink)_0%,color-mix(in_oklab,var(--ink)_70%,transparent)_35%,transparent_65%)] max-md:bg-[linear-gradient(180deg,transparent_30%,var(--ink)_85%)]" />
        </motion.div>
        <motion.div style={reduce ? undefined : { y: titleY }} className="relative mx-auto w-full max-w-[1400px] max-md:pt-[34vh]">
          <p className="font-mono text-[11px] tracking-[0.22em] text-faint uppercase">
            {t('Chapter', 'Kapitel')} <span className="text-[var(--acc)]">{c.numeral}</span> / {['I', 'II', 'III', 'IV', 'V', 'VI'][total - 1]}
            <span className="mx-2 text-line-2">·</span>
            {t('an invisible thing', 'ein unsichtbares Ding')}
          </p>
          <h2 id={`ch-${c.slug}-title`} className="mt-6 max-w-[14ch] font-serif text-[clamp(3rem,8.4vw,7.6rem)] leading-[0.92] tracking-[-0.025em] text-balance">
            <em>{c.thing[lang]}</em>
            <span className="text-[var(--acc)]">.</span>
          </h2>
          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="font-serif text-2xl">{p.title}</span>
            <span className="text-faint">·</span>
            <span className="text-muted">{p.kicker}</span>
            {p.badge && <span className="rounded-full border border-[var(--acc)]/40 px-2.5 py-0.5 font-mono text-[10.5px] tracking-wide text-[var(--acc)] uppercase">{p.badge}</span>}
          </div>
          {c.aside && <Ink className="mt-6 max-w-md font-serif text-xl text-paper italic">{c.aside[lang]}</Ink>}
        </motion.div>
      </div>

      {/* the case in brief */}
      <div className="relative px-5 pb-16 md:px-10 md:pb-20">
        <div className="mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-5">
            <Reveal>
              <p className="font-serif text-[clamp(1.7rem,2.6vw,2.4rem)] leading-[1.15] text-balance">“{p.hook}”</p>
              <p className="mt-6 leading-relaxed text-muted">{p.summary}</p>
            </Reveal>

            <Reveal delay={0.05}>
              <h3 className="mt-12 font-mono text-[10.5px] tracking-[0.2em] text-faint uppercase">{t('What makes it visible', 'Was es sichtbar macht')}</h3>
              <p className="mt-3 text-lg leading-relaxed text-paper/90">{c.seen[lang]}</p>
              <ol className="mt-6 space-y-4 border-l border-line pl-5">
                {p.approach.slice(0, 3).map((a, i) => (
                  <li key={a.title} className="relative">
                    <span aria-hidden className="absolute top-2 -left-[23.5px] h-1.5 w-1.5 rounded-full bg-[var(--acc)]" />
                    <span className="font-mono text-[10.5px] text-faint">0{i + 1}</span> <span className="font-medium">{a.title}.</span>{' '}
                    <span className="text-muted">{a.body}</span>
                  </li>
                ))}
              </ol>
            </Reveal>

            <Reveal delay={0.1}>
              <h3 className="mt-12 font-mono text-[10.5px] tracking-[0.2em] text-faint uppercase">{t('Evidence', 'Belege')}</h3>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-6">
                {p.metrics.slice(0, 4).map((m) => (
                  <div key={m.label} className="border-t border-line pt-4">
                    <dt className="sr-only">{m.label}</dt>
                    <dd className="font-serif text-[2.6rem] leading-none tracking-tight text-paper">{m.value}</dd>
                    <dd className="mt-2 text-[13px] leading-snug text-muted">{m.label}</dd>
                    <dd className="mt-2.5">
                      <Evidence source={m.source} href={m.href} />
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <Reveal from="scale" className="lg:sticky lg:top-24">
              {p.demoHint && <p className="mb-4 font-mono text-[11.5px] text-muted">{p.demoHint}</p>}
              {p.demo && <Demo name={p.demo} />}
              <div className="mt-8 rounded-2xl border border-dashed border-line-2 p-5">
                <p className="font-mono text-[10.5px] tracking-[0.2em] text-faint uppercase">
                  {t('What the lamp also shows: the limits', 'Was die Lampe auch zeigt: die Grenzen')}
                </p>
                <ul className="mt-3 space-y-2 text-[14px] leading-relaxed">
                  {p.limits.slice(0, 2).map((l) => (
                    <li key={l}>
                      <Ink>{l}</Ink>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Button href={`/work/${p.slug}/`} variant="primary">
                  {t('Full case study', 'Ganze Fallstudie')} <SwapIcon name="arrowRight" />
                </Button>
                {p.links.map((l) => (
                  <SmartLink key={l.href} href={l.href} className="link-u group inline-flex items-center gap-1 text-sm text-muted hover:text-paper">
                    {l.label} <SwapIcon name="external" size={12} dir="ne" />
                  </SmartLink>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
        {index < total - 1 && (
          <div aria-hidden className="mx-auto mt-20 flex max-w-[1400px] items-center gap-4 md:mt-28">
            <span className="hairline flex-1" />
            <span className="css-lantern sway text-[10px]" />
            <span className="hairline flex-1" />
          </div>
        )}
      </div>
    </article>
  );
}
