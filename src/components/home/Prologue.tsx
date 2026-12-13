'use client';

import Link from 'next/link';
import { useContent } from '@/content/useContent';
import { chapters } from '@/content/world';
import { profile } from '@/content/site';
import { useLang } from '@/lib/i18n';
import { asset, cx } from '@/lib/utils';
import { Reveal } from '@/components/ui';
import Ink from '@/components/world/Ink';
import Icon from '@/components/Icon';

/**
 * Prologue: who is holding the lamp, and the index of the six invisible things.
 * The portrait sits like a moon: dim and colourless until the lamp passes over it.
 */
export default function Prologue() {
  const { t, lang } = useLang();
  const { profile: p, projects, languages } = useContent();

  return (
    <section id="prologue" aria-labelledby="prologue-title" className="relative scroll-mt-20 px-5 pt-28 pb-24 md:px-10 md:pt-40">
      <div className="mx-auto max-w-[1400px]">
        <div className="grid gap-14 md:grid-cols-12 md:gap-10">
          <Reveal className="md:col-span-4">
            <figure data-ink className="ink portrait relative mx-auto aspect-square w-[min(78vw,360px)] md:mx-0">
              {/* eslint-disable-next-line @next/next/no-img-element -- static export, 720px source */}
              <img loading="lazy" src={asset(profile.photo)} alt={t('Portrait of Phyo Wai Lin', 'Porträt von Phyo Wai Lin')} className="ink-base portrait-dim h-full w-full rounded-full object-cover" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" src={asset(profile.photo)} alt="" aria-hidden className="ink-lit portrait-lit h-full w-full rounded-full object-cover" />
              <span aria-hidden className="pointer-events-none absolute -inset-6 rounded-full border border-line" />
              <span aria-hidden className="pointer-events-none absolute -inset-14 rounded-full border border-line/60" />
              <figcaption className="absolute -bottom-12 left-0 font-mono text-[11px] text-faint md:left-auto md:right-0">
                {t('Fig. 1: the one holding the lamp', 'Abb. 1: die Person mit der Lampe')}
              </figcaption>
            </figure>
          </Reveal>

          <div className="md:col-span-7 md:col-start-6">
            <p className="font-mono text-[11px] tracking-[0.22em] text-accent uppercase">{t('Prologue', 'Prolog')}</p>
            <h2 id="prologue-title" className="mt-5 font-serif text-[clamp(2.6rem,6vw,5.2rem)] leading-[0.98] tracking-[-0.02em] text-balance">
              {t('Most of what matters ', 'Das meiste, was zählt, ')}
              <em className="text-accent">{t('can’t be seen.', 'ist unsichtbar.')}</em>
            </h2>
            <Reveal delay={0.1}>
              <p className="mt-8 max-w-2xl text-lg leading-relaxed text-paper/85 md:text-[1.3rem] md:leading-[1.6]">
                {t(
                  'A sensor that is quietly lying. A warning someone wrote down months ago. Radiation filling a room. I like problems where the important thing is invisible, and I build systems that bring it into the light, then show the evidence so you don’t have to take my word for it.',
                  'Ein Sensor, der still und leise lügt. Eine Warnung, die vor Monaten jemand aufgeschrieben hat. Strahlung, die einen Raum füllt. Mich reizen Probleme, bei denen das Wichtige unsichtbar ist. Ich baue Systeme, die es ans Licht holen, und zeige die Belege, damit man mir nicht einfach glauben muss.',
                )}
              </p>
              <p className="mt-5 max-w-2xl leading-relaxed text-muted">{p.intro}</p>
            </Reveal>

            <Reveal delay={0.15}>
              <dl className="mt-12 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-line pt-8 text-sm md:grid-cols-4">
                {[
                  [t('Now', 'Jetzt'), t('M.Sc. Data Analytics, Universität Hildesheim', 'M.Sc. Data Analytics, Universität Hildesheim')],
                  [t('Before', 'Davor'), t('B.Comp.Sc. Cyber Security, Distinction', 'B.Comp.Sc. Cyber Security, mit Auszeichnung')],
                  [t('Speaks', 'Spricht'), languages.map((l) => `${l.name} (${l.level})`).join(', ')],
                  [t('Looking for', 'Sucht'), p.availability],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="font-mono text-[10.5px] tracking-[0.16em] text-faint uppercase">{k}</dt>
                    <dd className="mt-2 leading-snug text-paper/90">{v}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </div>

        {/* the index */}
        <div className="mt-32 md:mt-44">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h3 className="font-serif text-[clamp(2rem,4vw,3.4rem)] leading-none">
              {t('Six invisible things', 'Sechs unsichtbare Dinge')}
            </h3>
            <Ink className="max-w-sm font-mono text-[11.5px] leading-relaxed text-muted">
              {t(
                'Hold the lamp over faint text. It shows the sources, and the limits too.',
                'Halte die Lampe über blasse Schrift. Sie zeigt die Quellen, und auch die Grenzen.',
              )}
            </Ink>
          </div>
          <ol className="mt-10 border-t border-line">
            {chapters.map((c, i) => {
              const proj = projects.find((x) => x.slug === c.slug)!;
              return (
                <li key={c.slug}>
                  <Link
                    href={`#ch-${c.slug}`}
                    className="index-row group grid grid-cols-[3rem_1fr_auto] items-baseline gap-4 border-b border-line py-5 transition-colors md:grid-cols-[5rem_1.4fr_1fr_auto] md:py-7"
                    style={{ ['--acc' as string]: proj.accent }}
                  >
                    <span className="font-serif text-xl text-faint italic transition-colors group-hover:text-[var(--acc)] md:text-2xl">{c.numeral}</span>
                    <span className="font-serif text-[clamp(1.5rem,3vw,2.6rem)] leading-tight transition-transform duration-500 group-hover:translate-x-2">
                      {c.thing[lang]}
                    </span>
                    <span className="col-start-2 font-mono text-[11.5px] text-muted md:col-start-auto">
                      <span className="text-paper/80">{proj.title}</span> · {proj.when}
                    </span>
                    <Icon
                      name="arrowDown"
                      size={18}
                      className={cx('row-start-1 col-start-3 text-faint transition-all duration-500 group-hover:translate-y-1 group-hover:text-[var(--acc)] md:col-start-4')}
                    />
                  </Link>
                  <span className="sr-only">{i + 1}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
