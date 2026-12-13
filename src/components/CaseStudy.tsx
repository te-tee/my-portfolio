'use client';

import Link from 'next/link';
import { useContent } from '@/content/useContent';
import { useLang } from '@/lib/i18n';
import { Evidence, Reveal, SmartLink, SwapIcon, Tag } from '@/components/ui';
import CountUp from '@/components/CountUp';
import YouTube from '@/components/YouTube';
import Demo from '@/demos';
import Specimen from '@/components/chapters/Specimen';
import { chapterFor } from '@/content/world';

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Reveal className="grid grid-cols-1 gap-6 border-t border-line pt-10 md:grid-cols-12">
      <div className="md:col-span-4">
        <h2 className="font-display text-4xl leading-none">{title}</h2>
      </div>
      <div className="md:col-span-8">{children}</div>
    </Reveal>
  );
}

export default function CaseStudy({ slug }: { slug: string }) {
  const { featured } = useContent();
  const { t, lang } = useLang();
  const ch = chapterFor(slug);
  const idx = featured.findIndex((f) => f.slug === slug);
  const p = featured[idx];
  const next = featured[(idx + 1) % featured.length];

  return (
    <article className="relative">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[700px] opacity-[0.12] blur-3xl" style={{ background: `radial-gradient(40% 50% at 70% 20%, ${p.accent}, transparent 70%)` }} />
      {/* the chapter's specimen, drifting behind the title */}
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[760px] opacity-70 [mask-image:linear-gradient(180deg,#000_55%,transparent)]">
        <Specimen slug={p.slug} accent={p.accent} className="absolute top-20 right-0 h-[620px] w-full md:w-[60%]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--ink)_10%,transparent_70%)]" />
      </div>
      <header className="mx-auto max-w-[1200px] px-5 pt-36 md:px-10 md:pt-44">
        <Reveal>
          <Link href="/#work" className="group inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-paper">
            <SwapIcon name="arrowLeft" size={14} dir="left" /> {t('All work', 'Alle Projekte')}
          </Link>
          {ch && (
            <p className="mt-10 font-mono text-[11px] tracking-[0.22em] text-faint uppercase">
              {t('Chapter', 'Kapitel')} <span style={{ color: p.accent }}>{ch.numeral}</span> · <span className="font-serif text-[15px] tracking-normal normal-case italic text-paper/80">{ch.thing[lang]}</span>
            </p>
          )}
          <h1 className="mt-4 font-display text-[clamp(3.5rem,10vw,8.5rem)] leading-[0.9]">{p.title}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: p.accent }} aria-hidden />
            <span>{p.kicker}</span>
            {p.badge && <span className="rounded-full bg-paper px-2.5 py-0.5 text-[13px] font-semibold text-ink">{p.badge}</span>}
          </div>
          <p className="mt-10 max-w-3xl font-display text-3xl leading-tight md:text-[2.6rem]">{p.hook}</p>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted text-pretty">{p.summary}</p>
        </Reveal>

        <Reveal delay={0.1}>
          <dl className="mt-12 grid grid-cols-2 gap-6 border-t border-line pt-6 font-mono text-xs md:grid-cols-4">
            <div>
              <dt className="text-faint uppercase">{t('When', 'Zeitraum')}</dt>
              <dd className="mt-1 text-sm text-paper">{p.when}</dd>
            </div>
            <div>
              <dt className="text-faint uppercase">{t('Role', 'Rolle')}</dt>
              <dd className="mt-1 text-sm text-paper">{p.role ?? t('Design & build', 'Konzeption & Umsetzung')}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-faint uppercase">Links</dt>
              <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {p.links.length ? (
                  p.links.map((l) => (
                    <SmartLink key={l.href} href={l.href} className="group link-u inline-flex items-center gap-1 text-paper">
                      {l.label} <SwapIcon name="external" size={13} dir="ne" />
                    </SmartLink>
                  ))
                ) : (
                  <span className="text-muted">{t('Repository coming soon', 'Repository folgt in Kürze')}</span>
                )}
              </dd>
            </div>
          </dl>
        </Reveal>
      </header>

      <div className="mx-auto mt-16 max-w-[1200px] space-y-24 px-5 pb-10 md:px-10">
        {p.video && (
          <Reveal>
            <YouTube id={p.video} title={`${p.title} ${t('demo', 'Demo')}`} />
          </Reveal>
        )}

        {p.demo && (
          <Reveal>
            <p className="mb-3 text-[13px] text-muted">{p.demoHint}</p>
            <Demo name={p.demo} />
          </Reveal>
        )}

        {p.problem.length > 0 && (
          <Block title={t('The problem', 'Das Problem')}>
            <div className="space-y-4 text-lg leading-relaxed text-paper/85 text-pretty">
              {p.problem.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </Block>
        )}

        {p.approach.length > 0 && (
          <Block title={t('How it works', 'So funktioniert es')}>
            <ol className="grid gap-4 sm:grid-cols-2">
              {p.approach.map((a, i) => (
                <li key={i} className="rounded-2xl border border-line bg-ink-2/70 p-5">
                  <div className="font-mono text-xs" style={{ color: p.accent }}>
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  <h3 className="mt-3 text-lg font-medium">{a.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{a.body}</p>
                </li>
              ))}
            </ol>
          </Block>
        )}

        <Block title={t('Results', 'Ergebnisse')}>
          <dl className="grid gap-4 sm:grid-cols-2">
            {p.metrics.map((m) => (
              <div key={m.value + m.source} className="rounded-2xl border border-line p-5">
                <dt className="sr-only">{m.label}</dt>
                <dd>
                  <CountUp value={m.value} className="font-display text-5xl tracking-tight" />
                  <div className="mt-2 text-sm text-muted">{m.label}</div>
                  <Evidence source={m.source} href={m.href} className="mt-3" />
                </dd>
              </div>
            ))}
          </dl>
        </Block>

        {p.decisions.length > 0 && (
          <Block title={t('Trade-offs I’d defend', 'Entscheidungen, die ich vertrete')}>
            <ul className="divide-y divide-line">
              {p.decisions.map((d, i) => (
                <li key={i} className="grid gap-2 py-5 first:pt-0 md:grid-cols-[240px_1fr] md:gap-8">
                  <span className="font-medium">{d.title}</span>
                  <span className="text-muted">{d.why}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {p.limits.length > 0 && (
          <Block title={t('Honest limits', 'Ehrliche Grenzen')}>
            <ul className="space-y-3">
              {p.limits.map((l, i) => (
                <li key={i} className="flex gap-3 text-muted">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-care" />
                  {l}
                </li>
              ))}
            </ul>
          </Block>
        )}

        <Block title={t('Built with', 'Technologien')}>
          <div className="flex flex-wrap gap-2">
            {p.stack.map((s) => (
              <Tag key={s} className="text-sm text-paper/85">
                {s}
              </Tag>
            ))}
          </div>
        </Block>

        <Reveal>
          <Link href={`/work/${next.slug}/`} className="group mt-10 block rounded-3xl border border-line p-8 transition-colors hover:border-line-2 hover:bg-paper/[0.02] md:p-12">
            <div className="text-sm text-muted">{t('Next case study', 'Nächste Fallstudie')}</div>
            <div className="mt-4 flex items-end justify-between gap-6">
              <div>
                <div className="font-display text-5xl tracking-tight md:text-7xl">{next.title}</div>
                <div className="mt-3 max-w-xl text-muted">{next.hook}</div>
              </div>
              <SwapIcon name="arrowRight" size={40} className="text-muted transition-colors duration-500 group-hover:text-accent" />
            </div>
          </Link>
        </Reveal>
      </div>
    </article>
  );
}
