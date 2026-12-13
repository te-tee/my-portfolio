'use client';

import { useEffect, useRef, useState } from 'react';
import LanternLake, { type LakeHandle } from './LanternLake';
import { useLang } from '@/lib/i18n';
import { useContent } from '@/content/useContent';
import { profile } from '@/content/site';
import { useZoneTime } from '@/lib/night';
import { toggleMusic, useMusic, chime } from '@/lib/sound';
import { useUI } from '@/components/UIProvider';
import { Bars } from '@/components/SoundDock';
import { Button, SwapIcon } from '@/components/ui';
import Icon from '@/components/Icon';

/**
 * Dusk. The name over a lake of lanterns. The scroll pins nothing: the lake simply dims as the
 * night begins, and the text lifts away a little faster than the page.
 */
export default function Hero() {
  const { t, lang } = useLang();
  const { profile: p } = useContent();
  const { openRecruiter } = useUI();
  const music = useMusic();
  const time = useZoneTime(profile.timezone, lang);
  const lake = useRef<LakeHandle>(null);
  const fade = useRef(0);
  const copy = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const [released, setReleased] = useState(0);

  useEffect(() => {
    let raf = 0;
    const on = () => {
      raf = 0;
      const h = section.current?.offsetHeight || window.innerHeight;
      const k = Math.min(1, Math.max(0, window.scrollY / h));
      fade.current = k * 0.85;
      if (copy.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        copy.current.style.transform = `translate3d(0, ${-k * 90}px, 0)`;
        copy.current.style.opacity = String(1 - k * 1.3);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(on);
    };
    on();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const release = (x?: number, y?: number) => {
    lake.current?.release(x, y);
    chime();
  };

  return (
    <section ref={section} id="top" aria-labelledby="hero-name" className="relative isolate h-[100svh] min-h-[640px] overflow-hidden">
      {/* the lake; clicking the water releases a lantern */}
      <div
        className="fade-in absolute inset-0 cursor-crosshair"
        style={{ ['--i' as string]: 0 }}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          release(e.clientX - r.left, e.clientY - r.top);
        }}
      >
        <LanternLake ref={lake} fade={fade} onRelease={setReleased} className="absolute inset-0" />
      </div>
      {/* keep the left side calm enough to read */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(5_6_12/0.72)_0%,rgb(5_6_12/0.35)_38%,transparent_62%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink" />

      <div ref={copy} className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-center px-5 pt-16 md:px-10">
        <p className="rise font-mono text-[11px] tracking-[0.22em] text-muted uppercase" style={{ ['--i' as string]: 1 }}>
          {t('A field guide to invisible things', 'Ein Feldführer zu unsichtbaren Dingen')} <span className="text-faint">· No. 01</span>
        </p>

        <h1 id="hero-name" className="mt-6 font-serif text-[clamp(4rem,13vw,11.5rem)] leading-[0.86] tracking-[-0.03em]">
          <span className="rise block" style={{ ['--i' as string]: 2 }}>
            Phyo Wai
          </span>
          <span className="rise block" style={{ ['--i' as string]: 3 }}>
            <em className="lin-glow text-accent">Lin</em>
            <a
              href="#name-note"
              className="pointer-events-auto ml-2 align-super font-mono text-[0.14em] tracking-normal text-accent/80 not-italic hover:text-accent"
              aria-label={t('What Lin means', 'Was Lin bedeutet')}
            >
              *
            </a>
            <span className="text-accent">.</span>
          </span>
        </h1>

        <p className="rise mt-7 max-w-[34rem] text-lg leading-relaxed text-paper/85 md:text-xl" style={{ ['--i' as string]: 4 }}>
          {t('I build machine learning and security systems that make ', 'Ich baue Machine-Learning- und Sicherheitssysteme, die ')}
          <em className="font-serif text-[1.18em] text-accent">{t('invisible things visible', 'Unsichtbares sichtbar machen')}</em>
          {t(', and show their evidence.', ' und ihre Belege zeigen.')}
        </p>

        <div className="rise pointer-events-auto mt-9 flex flex-wrap items-center gap-3" style={{ ['--i' as string]: 5 }}>
          <Button href="#prologue" variant="primary">
            {t('Light the way', 'Den Weg beleuchten')} <SwapIcon name="arrowDown" dir="down" />
          </Button>
          <Button onClick={openRecruiter}>
            <Icon name="bolt" size={14} className="text-accent" /> {t('30-second version', '30-Sekunden-Version')}
          </Button>
        </div>

        <p id="name-note" className="rise mt-10 max-w-md font-mono text-[11.5px] leading-relaxed text-muted" style={{ ['--i' as string]: 6 }}>
          <span className="text-accent">*</span> <span className="font-mm text-[13px] text-paper/90">{profile.nameNative}</span> ·{' '}
          {t('In Burmese, ', 'Auf Birmanisch bedeutet ')}
          <span className="font-mm text-[13px] text-paper/90">{profile.linNative}</span> (Lin)
          {t(' means “bright”.', ' „hell“.')}
        </p>
      </div>

      {/* bottom bar */}
      <div className="fade-in absolute inset-x-0 bottom-0 z-10 mx-auto flex max-w-[1400px] flex-wrap items-end justify-between gap-4 px-5 pb-5 md:px-10 md:pb-7" style={{ ['--i' as string]: 8 }}>
        <div className="flex flex-col gap-1.5 text-[13px]">
          <span className="flex items-center gap-2.5 text-paper/85">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-proof text-proof" aria-hidden />
            {p.availability}
          </span>
          <span className="font-mono text-[11px] text-faint" suppressHydrationWarning>
            {time ? `${time} ${t('in Hildesheim', 'in Hildesheim')}` : 'Hildesheim'} · 52.15°N 9.95°E
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => release()}
            className="press hidden items-center gap-2 rounded-full border border-line-2 bg-ink/40 px-3.5 py-2 text-xs text-muted backdrop-blur-md hover:border-accent/50 hover:text-paper sm:flex"
          >
            <span className="css-lantern text-[9px]" aria-hidden />
            {released > 0
              ? t(`${released} released tonight`, `${released} heute Nacht losgelassen`)
              : t('Release a lantern (or click the water)', 'Laterne loslassen (oder aufs Wasser klicken)')}
          </button>
          <button
            type="button"
            onClick={toggleMusic}
            aria-pressed={music}
            aria-label={music ? t('Sound: pause the music', 'Ton: Musik pausieren') : t('Sound: play soft piano, Satie, Gymnopédie No. 1', 'Ton: leise Klaviermusik, Satie, Gymnopédie Nr. 1')}
            className="press flex h-9 items-center gap-2 rounded-full border border-line-2 bg-ink/40 px-3.5 text-xs text-muted backdrop-blur-md hover:border-accent/50 hover:text-paper"
          >
            {music ? <Bars className="text-accent" /> : <span aria-hidden>♪</span>}
            {t('Sound', 'Ton')}
          </button>
        </div>
      </div>
    </section>
  );
}
