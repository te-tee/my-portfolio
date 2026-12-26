'use client';

/**
 * Projects on the main page: the highlights (the first few of the running order in content/film.ts) on a
 * horizontal rail that the vertical scroll drives (desktop), a vertical list on narrow screens and a wrapping
 * grid under reduced motion. The last card leads to the full list at /projects.
 * Each card: generative key art, number, the project's hook, one metric with its source.
 */
import { useRef, type CSSProperties, type FocusEvent } from 'react';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { HIGHLIGHTS } from '@/content/film';
import { useSectionProgress } from '@/lib/progress';
import { smoothScrollTo } from '@/lib/scroll';
import { CutLink } from '@/components/system/Curtain';
import KeyArt from './KeyArt';
import { Heading, Scramble } from './Reveal';

export default function Season() {
  const { t } = useLang();
  const { projects } = useContent();
  const eps = projects.slice(0, HIGHLIGHTS);
  const more = projects.slice(HIGHLIGHTS);
  const total = projects.length;
  const track = useRef<HTMLOListElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const arts = useRef<(HTMLDivElement | null)[]>([]);

  const ref = useSectionProgress<HTMLElement>((k) => {
    const el = track.current;
    if (!el || window.innerWidth < 900 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (el) el.style.transform = '';
      return;
    }
    const max = Math.max(0, el.scrollWidth - window.innerWidth); // very wide, low windows fit it all
    el.style.transform = `translate3d(${-k * max}px,0,0)`;
    if (bar.current) bar.current.style.transform = `scaleX(${k})`;
    // depth: each poster's art drifts against the rail, so the frame feels like a window
    const vw = window.innerWidth;
    arts.current.forEach((a) => {
      if (!a) return;
      const r = a.parentElement!.getBoundingClientRect();
      const off = (r.left + r.width / 2 - vw / 2) / vw;
      a.style.transform = `translate3d(${(-off * 12).toFixed(2)}%,0,0) scale(1.18)`;
    });
  });

  // tabbing to a card that is still off screen: scroll the page to where the rail shows it
  const onFocus = (e: FocusEvent<HTMLOListElement>) => {
    const sec = ref.current, el = track.current;
    const li = (e.target as HTMLElement).closest('li');
    if (!sec || !el || !li || !e.target.matches(':focus-visible')) return;
    if (window.innerWidth < 900 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.parentElement!.scrollLeft = 0; // the browser scrolls the clipped frame itself; the rail moves instead
    const max = Math.max(1, el.scrollWidth - window.innerWidth);
    const k = Math.min(1, Math.max(0, (li.offsetLeft + li.offsetWidth / 2 - window.innerWidth / 2) / max));
    smoothScrollTo(sec.getBoundingClientRect().top + window.scrollY + k * (sec.offsetHeight - window.innerHeight));
  };

  return (
    // the section is as tall as the rail is long, so the cards pass at the same pace however many there are:
    // --n cards of --card, each with a 3vw gap, plus 15vw for the left margin and the spacer at the end, less one screen
    <section
      ref={ref}
      id="work"
      aria-labelledby="work-h"
      style={{ '--card': 'min(28vw, 40svh)', '--n': eps.length + 1 } as CSSProperties}
      className="relative min-[900px]:motion-safe:h-[calc(100svh+2.35*max(0px,var(--n)*(var(--card)+3vw)+15vw-100vw))]"
    >
      <div className="min-[900px]:flex min-[900px]:flex-col min-[900px]:justify-center min-[900px]:motion-safe:sticky min-[900px]:motion-safe:top-0 min-[900px]:motion-safe:h-[100svh] min-[900px]:motion-safe:overflow-hidden">
        <header className="mx-auto flex w-full max-w-[1600px] items-end justify-between gap-6 px-[5vw] pt-28 pb-8 min-[900px]:pt-24">
          <div>
            <p className="slate text-faint">{t('Selected work', 'Ausgewählte Arbeiten')}</p>
            <Heading id="work-h" className="display mt-3 text-[clamp(2.8rem,5.6vw,6rem)]" text={t('Projects', 'Projekte')} />
          </div>
          <p className="slate hidden max-w-[34ch] text-right text-faint md:block">
            {t(`${eps.length} of ${total} projects, the newest first. Each opens with a live demo and ends with its limitations.`, `${eps.length} von ${total} Projekten, die neuesten zuerst. Jedes beginnt mit einer Live-Demo und endet mit seinen Grenzen.`)}
          </p>
        </header>

        <ol
          ref={track}
          onFocus={onFocus}
          className="flex flex-col gap-14 px-[5vw] pb-24 will-change-transform min-[900px]:flex-row min-[900px]:gap-x-[3vw] min-[900px]:motion-safe:pb-0 min-[900px]:motion-reduce:flex-wrap"
        >
          {eps.map((p, i) => {
            const m = p.metrics[0];
            return (
              <li key={p.slug} className="shrink-0 min-[900px]:w-[var(--card)]">
                <CutLink href={`/work/${p.slug}`} data-cursor="play" className="group block focus-visible:outline-offset-8">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-[6px] bg-ink-2 ring-1 ring-line transition-[box-shadow,transform] duration-700 ease-[var(--ease-out-expo)] group-hover:-translate-y-1.5 group-hover:shadow-[0_40px_80px_-30px_color-mix(in_oklab,var(--accent)_35%,transparent)] group-hover:ring-accent/50">
                    <div
                      ref={(el) => {
                        arts.current[i] = el;
                      }}
                      className="absolute inset-0 will-change-transform"
                    >
                      <KeyArt slug={p.slug} className="absolute inset-0 h-full w-full transition-transform duration-[1200ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.06]" />
                    </div>
                    {/* poster typography */}
                    <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-ink/90 via-ink/10 to-transparent p-5">
                      <div className="slate flex justify-between text-paper/80">
                        <span>{String(i + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
                        <span>{p.when}</span>
                      </div>
                      <div>
                        {p.badge && <p className="slate mb-3 inline-block rounded-full bg-accent px-2.5 py-1 text-on-accent">{p.badge}</p>}
                        <h3 className="display text-[clamp(1.8rem,2.4vw,2.6rem)] leading-[0.92]">{p.title}</h3>
                      </div>
                    </div>
                  </div>
                  <p className="mt-4 text-[1rem] leading-snug text-paper">{p.hook}</p>
                  <p className="slate mt-2 text-faint">{p.kicker}</p>
                  {m && (
                    <p className="mt-3 flex items-baseline gap-3 border-t border-line pt-3">
                      <Scramble className="display-md shrink-0 whitespace-nowrap text-[1.6rem] text-accent" text={m.value} />
                      <span className="text-sm text-muted">{m.label}</span>
                    </p>
                  )}
                  <span className="slate mt-3 inline-flex items-center gap-2 text-paper">
                    <span className="inline-block transition-transform duration-500 group-hover:translate-x-1">▸</span>
                    {t('View project', 'Projekt ansehen')}
                  </span>
                </CutLink>
              </li>
            );
          })}
          {/* the last card: everything else */}
          <li className="shrink-0 min-[900px]:w-[var(--card)]">
            <CutLink
              href="/projects"
              className="group flex flex-col justify-between gap-10 rounded-[6px] bg-ink-2/60 p-5 ring-1 ring-line-2 transition-[box-shadow] duration-500 hover:ring-accent/60 focus-visible:outline-offset-8 min-[900px]:aspect-[4/5]"
            >
              <span>
                <span className="slate block text-faint">{t(`${more.length} more`, `${more.length} weitere`)}</span>
                <span className="mt-4 block">
                  {more.map((p) => (
                    <span key={p.slug} className="flex items-center gap-3 border-t border-line py-2.5">
                      <KeyArt slug={p.slug} className="h-11 w-11 shrink-0 rounded-[4px]" />
                      <span className="display-md text-[1.05rem] text-paper">{p.title}</span>
                    </span>
                  ))}
                </span>
              </span>
              <span className="btn slate flex min-h-12 items-center justify-between gap-3 rounded-full bg-paper px-5 text-ink group-hover:bg-accent group-hover:text-on-accent">
                {t(`All ${total} projects`, `Alle ${total} Projekte`)}
                <span aria-hidden className="transition-transform duration-500 group-hover:translate-x-1">→</span>
              </span>
            </CutLink>
          </li>
          <li aria-hidden className="hidden w-[10vw] shrink-0 min-[900px]:motion-safe:block" />
        </ol>

        <div aria-hidden className="mx-auto mt-6 hidden w-full max-w-[1600px] px-[5vw] min-[900px]:motion-safe:block">
          <div className="h-px w-full bg-line">
            <div ref={bar} className="h-px origin-left bg-accent" style={{ transform: 'scaleX(0)' }} />
          </div>
        </div>
      </div>
    </section>
  );
}
