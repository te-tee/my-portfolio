'use client';

/**
 * An episode page (one project). Cold open with the key art, then the episode in acts:
 * Synopsis → Play the episode (live demo) → Scenes (how it works) → Reviews (metrics with sources)
 * → Director's commentary (decisions) → Known limitations → Up next.
 */
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { season } from '@/content/film';
import { Evidence, SmartLink } from '@/components/ui';
import { CutLink } from '@/components/system/Curtain';
import { scrollToId } from '@/lib/scroll';
import { cx } from '@/lib/utils';
import Demo from '@/demos';
import KeyArt from './KeyArt';
import YouTube from './YouTube';

const ease = [0.16, 1, 0.3, 1] as const;

function Act({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-28 border-t border-line pt-10 pb-24">
      <motion.div initial={{ y: 24, filter: 'blur(10px)' }} whileInView={{ y: 0, filter: 'blur(0px)' }} viewport={{ once: true, margin: '-8% 0px' }} transition={{ duration: 0.9, ease }}>
        <p className="slate text-accent">{String(n).padStart(2, '0')}</p>
        <h2 id={`${id}-h`} className="display-md mt-3 text-[clamp(2rem,3.6vw,3.4rem)]">
          {title}
        </h2>
        <div className="mt-10">{children}</div>
      </motion.div>
    </section>
  );
}

export default function Episode({ slug }: { slug: string }) {
  const { t } = useLang();
  const { projects } = useContent();
  const order = season.map((s) => projects.find((p) => p.slug === s)!);
  const i = order.findIndex((p) => p.slug === slug);
  const p = order[i];
  const next = order[(i + 1) % order.length];
  const n = String(i + 1).padStart(2, '0');

  const acts = [
    { id: 'synopsis', title: t('Synopsis', 'Inhalt'), show: true },
    { id: 'play', title: t('Play the episode', 'Episode abspielen'), show: !!(p.demo || p.video) },
    { id: 'scenes', title: t('Scenes: how it works', 'Szenen: so funktioniert es'), show: p.approach.length > 0 },
    { id: 'reviews', title: t('Reviews: the numbers', 'Kritiken: die Zahlen'), show: p.metrics.length > 0 },
    { id: 'commentary', title: t('Director’s commentary', 'Kommentar der Regie'), show: p.decisions.length > 0 },
    { id: 'limits', title: t('Known limitations', 'Bekannte Grenzen'), show: p.limits.length > 0 },
  ].filter((a) => a.show);

  const [active, setActive] = useState(acts[0].id);
  useEffect(() => {
    const els = acts.map((a) => document.getElementById(a.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const num = (id: string) => acts.findIndex((a) => a.id === id) + 1;

  return (
    <article>
      {/* cold open */}
      <header className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden pb-14">
        <motion.div
          aria-hidden
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 2.2, ease }}
          className="absolute inset-0"
        >
          <KeyArt slug={p.slug} className="absolute top-0 right-0 h-full w-full opacity-70 md:w-[62%]" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/60" />
        </motion.div>

        <div className="relative mx-auto w-full max-w-[1600px] px-[5vw]">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, delay: 0.25, ease }}>
            <CutLink href="/#season" className="slate text-faint hover:text-paper">
              ← {t('Season one', 'Staffel eins')}
            </CutLink>
            <p className="slate mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 text-faint">
              <span className="text-paper">S1 · E{n}</span>
              <span>{p.when}</span>
              {p.badge && <span className="rounded-full bg-accent px-2.5 py-1 text-on-accent">{p.badge}</span>}
            </p>
            <h1 className="display mt-5 max-w-[12ch] text-[clamp(3.4rem,10vw,10rem)]">{p.title}</h1>
            <p className="mt-8 max-w-[30ch] text-[clamp(1.3rem,2.2vw,2rem)] leading-tight text-paper">{p.hook}</p>
            <p className="slate mt-4 text-faint">{p.kicker}</p>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.2, delay: 0.7 }}
            className="mt-14 grid grid-cols-2 gap-6 border-t border-line pt-6 md:grid-cols-4"
          >
            <div>
              <dt className="slate text-faint">{t('Runtime', 'Laufzeit')}</dt>
              <dd className="mt-1.5 text-paper">{p.when}</dd>
            </div>
            <div>
              <dt className="slate text-faint">{t('Role', 'Rolle')}</dt>
              <dd className="mt-1.5 text-paper">{p.role ?? t('Design & build', 'Konzeption & Umsetzung')}</dd>
            </div>
            <div className="col-span-2">
              <dt className="slate text-faint">{t('Watch / read', 'Ansehen / lesen')}</dt>
              <dd className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1">
                {p.links.length ? (
                  p.links.map((l) => (
                    <SmartLink key={l.href} href={l.href} className="link-u text-paper">
                      {l.label} ↗
                    </SmartLink>
                  ))
                ) : (
                  <span className="text-muted">{t('Repository coming soon', 'Repository folgt in Kürze')}</span>
                )}
              </dd>
            </div>
          </motion.dl>
        </div>
      </header>

      {/* the acts, with a chapter index on wide screens */}
      <div className="mx-auto grid max-w-[1600px] gap-10 px-[5vw] lg:grid-cols-[220px_1fr] lg:gap-20">
        <nav aria-label={t('Chapters', 'Kapitel')} className="hidden lg:block">
          <ol className="sticky top-28 space-y-1 pt-10">
            {acts.map((a, k) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => scrollToId(a.id)}
                  className={cx('slate flex w-full items-center gap-3 py-1.5 text-left transition-colors', active === a.id ? 'text-paper' : 'text-faint hover:text-paper')}
                >
                  <span className={cx('h-px transition-all duration-500', active === a.id ? 'w-8 bg-accent' : 'w-3 bg-line-2')} />
                  {String(k + 1).padStart(2, '0')} {a.title.split(':')[0]}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0">
          <Act id="synopsis" n={num('synopsis')} title={t('Synopsis', 'Inhalt')}>
            <p className="max-w-[40ch] text-[clamp(1.25rem,1.9vw,1.7rem)] leading-snug text-paper">{p.summary}</p>
            {p.problem.length > 0 && (
              <div className="mt-10 grid max-w-4xl gap-6 text-[1.05rem] leading-relaxed text-muted md:grid-cols-2">
                {p.problem.map((para, k) => (
                  <p key={k}>{para}</p>
                ))}
              </div>
            )}
          </Act>

          {(p.demo || p.video) && (
            <Act id="play" n={num('play')} title={t('Play the episode', 'Episode abspielen')}>
              {p.demo && (
                <>
                  {p.demoHint && <p className="slate mb-4 text-faint">▸ {p.demoHint}</p>}
                  <Demo name={p.demo} />
                </>
              )}
              {p.video && (
                <div className={p.demo ? 'mt-10' : undefined}>
                  <YouTube id={p.video} title={`${p.title} ${t('demo', 'Demo')}`} />
                </div>
              )}
            </Act>
          )}

          {p.approach.length > 0 && (
            <Act id="scenes" n={num('scenes')} title={t('Scenes: how it works', 'Szenen: so funktioniert es')}>
              <ol className="grid gap-px overflow-hidden rounded-[6px] bg-line md:grid-cols-2">
                {p.approach.map((a, k) => (
                  <li key={k} className="bg-ink p-6 md:p-8">
                    <p className="slate text-faint">
                      {t('Scene', 'Szene')} {String(k + 1).padStart(2, '0')}
                    </p>
                    <h3 className="display-md mt-4 text-[1.45rem]">{a.title}</h3>
                    <p className="mt-3 leading-relaxed text-muted">{a.body}</p>
                  </li>
                ))}
              </ol>
            </Act>
          )}

          {p.metrics.length > 0 && (
            <Act id="reviews" n={num('reviews')} title={t('Reviews: the numbers', 'Kritiken: die Zahlen')}>
              <ul className="grid gap-x-10 gap-y-12 sm:grid-cols-2">
                {p.metrics.map((m) => (
                  <li key={m.value + m.label} className="border-t border-line-2 pt-5">
                    <p className="display text-[clamp(3rem,5.5vw,5.5rem)] leading-[0.9]">{m.value}</p>
                    <p className="mt-4 text-[1.05rem] text-paper">{m.label}</p>
                    <p className="mt-3">
                      <Evidence source={m.source} href={m.href} />
                    </p>
                  </li>
                ))}
              </ul>
            </Act>
          )}

          {p.decisions.length > 0 && (
            <Act id="commentary" n={num('commentary')} title={t('Director’s commentary', 'Kommentar der Regie')}>
              <ul className="space-y-10">
                {p.decisions.map((d, k) => (
                  <li key={k} className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10">
                    <h3 className="display-md text-[1.35rem] text-paper">{d.title}</h3>
                    <p className="leading-relaxed text-muted">{d.why}</p>
                  </li>
                ))}
              </ul>
            </Act>
          )}

          {p.limits.length > 0 && (
            <Act id="limits" n={num('limits')} title={t('Known limitations', 'Bekannte Grenzen')}>
              <p className="slate mb-6 text-faint">{t('What it got wrong, in its own words', 'Was nicht klappte, ehrlich gesagt')}</p>
              <ul className="space-y-4">
                {p.limits.map((l, k) => (
                  <li key={k} className="flex max-w-3xl gap-4 leading-relaxed text-paper/85">
                    <span className="slate mt-1 shrink-0 text-accent">!</span>
                    {l}
                  </li>
                ))}
              </ul>
              {p.stack.length > 0 && (
                <div className="mt-16 border-t border-line pt-6">
                  <p className="slate text-faint">{t('Crew & equipment', 'Crew & Ausrüstung')}</p>
                  <p className="mt-3 max-w-4xl leading-relaxed text-paper">{p.stack.join(' · ')}</p>
                </div>
              )}
            </Act>
          )}
        </div>
      </div>

      {/* up next */}
      <CutLink href={`/work/${next.slug}`} data-cursor="play" className="group relative block overflow-hidden border-t border-line">
        <KeyArt slug={next.slug} className="absolute inset-0 h-full w-full opacity-30 transition-all duration-[1400ms] ease-[var(--ease-out-expo)] group-hover:scale-105 group-hover:opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-transparent" />
        <div className="relative mx-auto max-w-[1600px] px-[5vw] py-[clamp(5rem,14vh,9rem)]">
          <p className="slate text-faint">
            {t('Up next', 'Als Nächstes')} · S1 · E{String(((i + 1) % order.length) + 1).padStart(2, '0')}
          </p>
          <p className="display mt-5 text-[clamp(2.8rem,8vw,8rem)] transition-colors duration-500 group-hover:text-accent">{next.title}</p>
          <p className="mt-5 max-w-[40ch] text-[1.15rem] text-paper/85">{next.hook}</p>
          <div className="mt-10 h-px w-full max-w-md bg-line-2">
            <div className="h-px w-full origin-left scale-x-0 bg-accent transition-transform duration-[1600ms] ease-[var(--ease-out-expo)] group-hover:scale-x-100" />
          </div>
        </div>
      </CutLink>

      <footer className="slate mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 border-t border-line px-[5vw] py-8 text-faint">
        <span>© 2026 Phyo Wai Lin</span>
        <CutLink href="/#contact" className="hover:text-paper">
          {t('Get in touch', 'Kontakt aufnehmen')} →
        </CutLink>
      </footer>
    </article>
  );
}
