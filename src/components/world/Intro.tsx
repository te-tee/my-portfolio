'use client';

/**
 * Lighting the lantern: a spark in the dark grows into a flame while one line is written,
 * then the night opens onto the lake. CSS only (html.intro is set before first paint, once per
 * session, never under reduced motion); this component only lets a click, key or scroll skip it
 * and clears the class when it is done.
 */
import { useEffect } from 'react';
import { useLang } from '@/lib/i18n';

export const INTRO_MS = 2900;

export default function Intro() {
  const { t } = useLang();
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('intro')) return;
    const end = () => {
      root.classList.add('intro-done');
      window.setTimeout(() => root.classList.remove('intro', 'intro-done'), 900);
      cleanup();
    };
    const id = window.setTimeout(end, INTRO_MS);
    const skip = () => {
      window.clearTimeout(id);
      end();
    };
    const opts = { once: true, passive: true } as const;
    window.addEventListener('pointerdown', skip, opts);
    window.addEventListener('keydown', skip, opts);
    window.addEventListener('wheel', skip, opts);
    window.addEventListener('touchmove', skip, opts);
    function cleanup() {
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchmove', skip);
    }
    return () => {
      window.clearTimeout(id);
      cleanup();
    };
  }, []);

  return (
    <div aria-hidden className="intro-veil fixed inset-0 z-[100] place-items-center bg-ink">
      <div className="flex flex-col items-center gap-8">
        <span className="intro-flame relative block h-3 w-3 rounded-full" />
        <p className="intro-line font-serif text-[clamp(1.4rem,3.4vw,2.4rem)] text-paper/90 italic">
          {t('Most of what matters can’t be seen.', 'Das meiste, was zählt, ist unsichtbar.')}
        </p>
      </div>
    </div>
  );
}
