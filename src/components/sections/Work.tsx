'use client';

import Link from 'next/link';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { Evidence, MaskText, Reveal, ScrollGrow, SmartLink, Tag } from '@/components/ui';
import CountUp from '@/components/CountUp';
import Icon from '@/components/Icon';
import Demo from '@/demos';
import { cx } from '@/lib/utils';

export default function Work() {
  const { featured } = useContent();
  const { t, lang } = useLang();
  return (
    <section id="work" className="relative mx-auto max-w-[1400px] px-5 pt-32 md:px-10 md:pt-44">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <MaskText key={lang} text={t('Don’t read about it. Play it.', 'Nicht nur lesen. Ausprobieren.')} accent={lang === 'de' ? [3] : [4, 5]} className="font-display text-[clamp(2.6rem,6vw,5.75rem)] leading-[0.95] md:col-span-8" />
        <Reveal delay={0.3} className="max-w-md self-end text-lg leading-relaxed text-muted text-pretty md:col-span-4">
          {t(
            'Every project has a small live demo that shows its core idea in about ten seconds. Every number links to the benchmark, test or document behind it.',
            'Jedes Projekt hat eine kleine Live-Demo, die die Kernidee in etwa zehn Sekunden zeigt. Jede Zahl verlinkt auf den Benchmark, Test oder das Dokument dahinter.',
          )}
        </Reveal>
      </div>

      <div className="mt-24 space-y-32 md:mt-32 md:space-y-48">
        {featured.map((p, i) => (
          <article key={p.slug} aria-labelledby={`t-${p.slug}`} className="relative grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
            <Reveal from={i % 2 ? 'right' : 'left'} className={cx('min-w-0 lg:sticky lg:top-28 lg:col-span-5', i % 2 === 1 && 'lg:order-2')}>
              <h3 id={`t-${p.slug}`} className="font-display text-5xl leading-none md:text-6xl">
                {p.title}
              </h3>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
                <span className="h-2 w-2 rounded-full" style={{ background: p.accent }} aria-hidden />
                <span>{p.kicker}</span>
                {p.badge && <span className="rounded-full bg-paper px-2.5 py-0.5 text-[12px] font-semibold text-ink">{p.badge}</span>}
              </div>
              <p className="mt-6 text-2xl leading-snug font-medium text-paper text-pretty">{p.hook}</p>
              <p className="mt-4 text-[15.5px] leading-relaxed text-muted text-pretty">{p.summary}</p>

              <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6">
                {p.metrics.slice(0, 4).map((m) => (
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

              <div className="mt-8 flex flex-wrap gap-1.5">
                {p.stack.slice(0, 6).map((s) => (
                  <Tag key={s}>{s}</Tag>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
                <Link href={`/work/${p.slug}/`} className="group inline-flex items-center gap-2 rounded-full bg-paper px-4 py-2 font-medium text-ink transition hover:bg-accent hover:text-on-accent">
                  {t('Case study', 'Fallstudie')} <Icon name="arrowRight" size={15} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
                {p.links.map((l) => (
                  <SmartLink key={l.href} href={l.href} className="inline-flex items-center gap-1 text-muted link-u transition hover:text-paper">
                    {l.label} <Icon name="external" size={13} />
                  </SmartLink>
                ))}
              </div>
            </Reveal>

            <ScrollGrow className={cx('min-w-0 lg:col-span-7', i % 2 === 1 && 'lg:order-1')}>
              {p.demoHint && <p className="mb-3 text-[13px] text-muted">{p.demoHint}</p>}
              {p.demo && <Demo name={p.demo} />}
            </ScrollGrow>
          </article>
        ))}
      </div>
    </section>
  );
}
