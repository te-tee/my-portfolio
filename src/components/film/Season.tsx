'use client';

/**
 * Scene 3 · Season One. Six episodes on a horizontal rail that the vertical scroll drives
 * (desktop), a plain vertical list on touch/narrow screens and under reduced motion.
 * Each card: generative key art, episode number, logline (the project's hook), one metric with its source.
 */
import { useRef } from 'react';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { season } from '@/content/film';
import { useSectionProgress } from '@/lib/progress';
import { CutLink } from '@/components/system/Curtain';
import KeyArt from './KeyArt';
import { Heading, Scramble } from './Reveal';

export default function Season() {
  const { t } = useLang();
  const { projects } = useContent();
  const eps = season.map((s) => projects.find((p) => p.slug === s)!).filter(Boolean);
  const track = useRef<HTMLOListElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const arts = useRef<(HTMLDivElement | null)[]>([]);

  const ref = useSectionProgress<HTMLElement>((k) => {
    const el = track.current;
    if (!el || window.innerWidth < 900 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (el) el.style.transform = '';
      return;
    }
    const max = el.scrollWidth - window.innerWidth;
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

  return (
    <section ref={ref} id="work" aria-labelledby="work-h" className="relative min-[900px]:h-[420vh]">
      <div className="min-[900px]:sticky min-[900px]:top-0 min-[900px]:flex min-[900px]:h-[100svh] min-[900px]:flex-col min-[900px]:justify-center min-[900px]:overflow-hidden">
        <header className="mx-auto flex w-full max-w-[1600px] items-end justify-between gap-6 px-[5vw] pt-28 pb-8 min-[900px]:pt-24">
          <div>
            <p className="slate text-faint">{t('Selected work', 'Ausgewählte Arbeiten')}</p>
            <Heading id="work-h" className="display mt-3 text-[clamp(2.8rem,5.6vw,6rem)]" text={t('Projects', 'Projekte')} />
          </div>
          <p className="slate hidden max-w-[34ch] text-right text-faint md:block">
            {t('Six projects, 2024–2026. Each opens with a live demo and ends with its limitations.', 'Sechs Projekte, 2024–2026. Jedes beginnt mit einer Live-Demo und endet mit seinen Grenzen.')}
          </p>
        </header>

        <ol
          ref={track}
          className="flex flex-col gap-14 px-[5vw] pb-24 will-change-transform min-[900px]:flex-row min-[900px]:gap-[3vw] min-[900px]:pb-0"
        >
          {eps.map((p, i) => {
            const m = p.metrics[0];
            return (
              <li key={p.slug} className="shrink-0 min-[900px]:w-[min(28vw,40svh)]">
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
                        <span>{String(i + 1).padStart(2, '0')} / {String(eps.length).padStart(2, '0')}</span>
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
          <li aria-hidden className="hidden w-[10vw] shrink-0 min-[900px]:block" />
        </ol>

        <div aria-hidden className="mx-auto mt-6 hidden w-full max-w-[1600px] px-[5vw] min-[900px]:block">
          <div className="h-px w-full bg-line">
            <div ref={bar} className="h-px origin-left bg-accent" style={{ transform: 'scaleX(0)' }} />
          </div>
        </div>
      </div>
    </section>
  );
}
