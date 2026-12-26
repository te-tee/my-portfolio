'use client';

/**
 * /projects · every project as one row: its key art, number, title, the question it answers, one result
 * and its links. The main page shows only the highlights (Season.tsx).
 */
import { motion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { SmartLink } from '@/components/ui';
import { CutLink } from '@/components/system/Curtain';
import KeyArt from './KeyArt';
import PageFooter from './PageFooter';
import { Heading } from './Reveal';

const ease = [0.16, 1, 0.3, 1] as const;

export default function AllProjects() {
  const { t } = useLang();
  const { projects } = useContent();

  return (
    <>
      <div className="mx-auto max-w-[1600px] px-[5vw] pt-32 pb-24 md:pt-40">
        <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 pb-12">
          <div>
            <CutLink href="/" className="slate text-faint hover:text-paper">
              ← {t('Home', 'Startseite')}
            </CutLink>
            <Heading as="h1" id="projects-h" className="display mt-8 text-[clamp(2.8rem,7.5vw,8rem)]" text={t('All projects', 'Alle Projekte')} />
          </div>
          <p className="max-w-[38ch] text-muted">
            {t(
              `${projects.length} projects, 2024–2026. Each page opens with a live demo, links its numbers to their source and ends with its limitations.`,
              `${projects.length} Projekte, 2024–2026. Jede Seite beginnt mit einer Live-Demo, verlinkt ihre Zahlen mit der Quelle und endet mit den Grenzen.`,
            )}
          </p>
        </header>

        <ol aria-labelledby="projects-h" className="border-b border-line">
          {projects.map((p, i) => {
            const m = p.metrics[0];
            return (
              <motion.li
                key={p.slug}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '0px 0px -6% 0px' }}
                transition={{ duration: 0.8, ease }}
                // the title's link covers the whole row; the links out sit above it
                className="group relative grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-5 border-t border-line py-7 md:grid-cols-[clamp(11rem,19vw,19rem)_minmax(0,1fr)] md:gap-x-[3vw] md:py-9 lg:grid-cols-[clamp(11rem,19vw,19rem)_minmax(0,1fr)_minmax(13rem,20rem)]"
              >
                <div className="relative aspect-[4/5] self-start overflow-hidden rounded-[6px] ring-1 ring-line transition-shadow duration-500 group-hover:ring-accent/50 md:aspect-[4/3]">
                  <KeyArt slug={p.slug} className="absolute inset-0 h-full w-full transition-transform duration-[1200ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.06]" />
                </div>

                <div className="min-w-0">
                  <p className="slate flex flex-wrap items-center gap-x-4 gap-y-2 text-faint">
                    <span className="text-paper tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                    <span>{p.when}</span>
                    {p.badge && <span className="rounded-full bg-accent px-2.5 py-0.5 text-on-accent">{p.badge}</span>}
                  </p>
                  <h2 className="display mt-3 text-[clamp(1.7rem,3.6vw,3.6rem)] leading-[0.95] transition-colors duration-500 group-hover:text-accent">
                    <CutLink href={`/work/${p.slug}`} data-cursor="play" className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-accent">
                      {p.title}
                    </CutLink>
                  </h2>
                  <p className="mt-3 max-w-[46ch] text-[clamp(1rem,1.3vw,1.2rem)] leading-snug text-paper">{p.hook}</p>
                  <p className="slate mt-3 text-faint">{p.kicker}</p>
                </div>

                <div className="col-start-2 mt-5 flex flex-col justify-between gap-4 lg:col-start-3 lg:mt-0">
                  {m && (
                    <p>
                      <span className="display-md block text-[1.6rem] text-accent">{m.value}</span>
                      <span className="mt-1.5 block text-sm leading-snug text-muted">{m.label}</span>
                    </p>
                  )}
                  {p.links.length > 0 && (
                    <p className="slate flex flex-wrap gap-x-5 gap-y-1">
                      {p.links.map((l) => (
                        <SmartLink key={l.href} href={l.href} className="relative z-10 inline-flex min-h-8 items-center text-paper hover:text-accent">
                          {l.label}&nbsp;↗
                        </SmartLink>
                      ))}
                    </p>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ol>
      </div>
      <PageFooter />
    </>
  );
}
