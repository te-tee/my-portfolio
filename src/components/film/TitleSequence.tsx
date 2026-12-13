'use client';

/**
 * Scene 1 · Title sequence. A slate in the corners and the name in the middle, as a point cloud that finds a
 * shape and then converges on the letters. As you scroll, the letterbox closes and the points condense into
 * the little robot that rides along the rest of the page.
 */
import { useCallback, useEffect, useRef } from 'react';
import ShapeCloud, { SHAPES, type CloudState } from './ShapeCloud';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { profile } from '@/content/site';
import { useZoneTime } from '@/lib/clock';
import { useUI } from '@/components/UIProvider';

export default function TitleSequence() {
  const { t, lang } = useLang();
  const { profile: p } = useContent();
  const { openRecruiter } = useUI();
  const time = useZoneTime(profile.timezone, lang);
  const wrap = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const shapeLabel = useRef<HTMLSpanElement>(null);
  const slate = useRef<HTMLDivElement>(null);
  const bars = useRef<HTMLDivElement>(null);

  const onState = useCallback((s: CloudState) => {
    if (!readout.current) return;
    const de = document.documentElement.lang === 'de';
    const n = s.points.toLocaleString(de ? 'de-DE' : 'en-US');
    const name = SHAPES[s.shape][de ? 'de' : 'en'];
    if (shapeLabel.current) shapeLabel.current.textContent = name;
    readout.current.textContent =
      s.phase === 'shape'
        ? `${n} ${de ? 'Punkte' : 'points'} · ${de ? 'Form' : 'shape'}`
        : s.phase === 'converging'
          ? `${de ? 'Verlust' : 'loss'} ${s.loss.toFixed(3)} · ${de ? 'konvergiert …' : 'converging'}`
          : `${de ? 'Verlust' : 'loss'} 0.000 · ${de ? 'konvergiert' : 'converged'}`;
  }, []);

  // scroll choreography: bars close, title recedes, everything fades to black
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const on = () => {
      raf = 0;
      const el = wrap.current;
      if (!el) return;
      const total = el.offsetHeight - window.innerHeight;
      const k = Math.min(1, Math.max(0, window.scrollY / Math.max(1, total)));
      el.style.setProperty('--k', k.toFixed(4));
      if (reduced) return;
      // the points stay put (they become the robot); the words around them leave
      const fade = String(Math.max(0, 1 - k * 2.2));
      if (slate.current) slate.current.style.opacity = fade;
      if (title.current) title.current.style.opacity = fade;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(on);
    };
    on();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <section ref={wrap} id="top" aria-labelledby="title" className="relative h-[170vh]" style={{ ['--k' as string]: 0 }}>
      {/* the points live on a fixed layer: the name scrolls away with the intro, the robot they become stays */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[15]">
        <ShapeCloud source={title} frame={frame} onState={onState} className="absolute inset-0 h-full w-full select-none opacity-0 transition-opacity duration-500 data-[ready='1']:opacity-100" />
      </div>
      <div ref={frame} className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={stage} className="absolute inset-0 z-[15]" data-cursor="reshape" style={{ touchAction: 'pan-y' }}>
          <h1
            ref={title}
            id="title"
            className="display pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 px-[4vw] text-center text-[clamp(4.5rem,24vw,9rem)] md:text-[clamp(3.6rem,12.4vw,14rem)] transition-colors duration-1000 data-[gl='1']:text-transparent data-[formed='1']:text-paper/[0.06]"
          >
            <span className="sr-only">{profile.name}</span>
            {/* one line on wide screens, stacked on narrow ones; it is one name either way */}
            <span aria-hidden className="hidden md:block">
              <span data-line className="inline-block">
                Phyo Wai Lin
              </span>
            </span>
            <span aria-hidden className="md:hidden">
              <span data-line className="block w-fit mx-auto">Phyo</span>
              <span data-line className="block w-fit mx-auto">Wai</span>
              <span data-line className="block w-fit mx-auto">Lin</span>
            </span>
          </h1>
        </div>

        {/* letterbox */}
        <div ref={bars} aria-hidden className="pointer-events-none absolute inset-0 z-10">
          <div className="absolute inset-x-0 top-0 bg-ink" style={{ height: 'calc(var(--k) * 13vh)' }} />
          <div className="absolute inset-x-0 bottom-0 bg-ink" style={{ height: 'calc(var(--k) * 13vh)' }} />
        </div>

        {/* slate */}
        <div ref={slate} className="pointer-events-none absolute inset-0 z-20 mx-auto flex max-w-[1600px] flex-col justify-between px-[5vw] pt-24 pb-8 md:pt-28 md:pb-10">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            <p className="slate text-faint">
              <span className="text-paper">{t('Portfolio', 'Portfolio')} 2026</span>
              <br />
              {t('6 projects · 2024–2026', '6 Projekte · 2024–2026')}
            </p>
            <p className="slate hidden text-faint md:block">
              {t('Role', 'Rolle')}
              <br />
              <span className="text-paper">{p.role}</span>
            </p>
            <p className="slate hidden text-faint md:block">
              {t('Location', 'Ort')}
              <br />
              <span className="text-paper" suppressHydrationWarning>
                Hildesheim, DE{time ? ` · ${time}` : ''}
              </span>
            </p>
            <p className="slate text-right text-faint">
              {t('Point cloud', 'Punktwolke')} · <span ref={shapeLabel} className="text-paper">&nbsp;</span>
              <br />
              <span ref={readout} className="text-accent tabular-nums max-md:!text-[11px] md:whitespace-nowrap">
                &nbsp;
              </span>
              <span className="hidden lg:inline">
                <br />
                {t('Hover to push · click for a new shape', 'Hover zum Anstoßen · Klick für eine neue Form')}
              </span>
            </p>
          </div>

          <div className="grid items-end gap-6 md:grid-cols-[1fr_auto]">
            <div className="pointer-events-auto max-w-xl">
              <p className="text-[clamp(1.05rem,1.4vw,1.3rem)] leading-snug text-paper">
                {t(
                  'Machine learning and security systems that explain their decisions. Every claim here links to its evidence.',
                  'Machine-Learning- und Sicherheitssysteme, die ihre Entscheidungen erklären. Jede Aussage hier verlinkt ihren Beleg.',
                )}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a href="#work" className="btn slate inline-flex h-11 items-center gap-3 rounded-full bg-paper px-5 !text-[11.5px] font-medium text-ink hover:bg-accent">
                  {t('View projects', 'Projekte ansehen')} ↓
                </a>
                <button type="button" onClick={openRecruiter} className="btn slate inline-flex h-11 items-center gap-2 rounded-full border border-line-2 px-5 !text-[11.5px] text-paper hover:border-paper">
                  {t('30-second overview', '30-Sekunden-Überblick')}
                </button>
              </div>
            </div>
            <div className="slate flex items-center gap-2.5 text-faint md:text-right">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-proof text-proof" aria-hidden />
              <span className="text-paper/90">{p.availability}</span>
            </div>
          </div>
        </div>


      </div>
    </section>
  );
}
