'use client';

/**
 * EN/DE language switch without routing (the site is a static export).
 * The source of truth is <html lang>, set before first paint by the boot script (theme-boot.ts),
 * so this mirrors the theme store: useSyncExternalStore renders English on the server and during
 * hydration, then switches to the stored language with no hydration mismatch.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { liveOverlay, waveClip, wavePath } from './transitions';

export type Lang = 'en' | 'de';
export const LANG_KEY = 'lang';

const listeners = new Set<() => void>();
const read = (): Lang => (document.documentElement.lang === 'de' ? 'de' : 'en');
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

function applyLang(lang: Lang) {
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {}
  listeners.forEach((l) => l());
}

/**
 * Switching language is a contour wave: a wavy contour-line edge sweeps left to right and the new
 * language is revealed behind it, with two fainter contour lines trailing the edge (live overlay).
 * View Transitions API; flushSync makes React commit inside the callback, so the browser snapshots
 * the translated page. The nav is lifted out of the snapshot (.vt-lang) so the toggle's own pill
 * animation stays live. No API or reduced motion: instant swap.
 */
export function setLang(lang: Lang) {
  const root = document.documentElement;
  if (root.lang === lang) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    applyLang(lang);
    return;
  }
  root.classList.add('vt-lang');
  let overlay: ReturnType<typeof liveOverlay> | null = null;
  const vt = document.startViewTransition(() => {
    flushSync(() => applyLang(lang));
    // the edge and two trailing contour lines, in a 0–100 viewBox stretched over the viewport
    overlay = liveOverlay(
      [0, -2.2, -4.6]
        .map((dx, i) => `<path d="${wavePath(dx)}" fill="none" stroke="var(--accent)" stroke-width="${[2, 1.2, 0.8][i]}" stroke-opacity="${[0.9, 0.5, 0.28][i]}" vector-effect="non-scaling-stroke"/>`)
        .join(''),
      '0 0 100 100',
    );
  });
  const anims: Animation[] = [];
  const timing = { duration: 1150, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'both' as const };
  vt.ready
    .then(() => {
      // the edge travels from just off-screen left to just off-screen right
      anims.push(root.animate({ clipPath: [waveClip(-8), waveClip(108)] }, { ...timing, pseudoElement: '::view-transition-new(root)' }));
      if (overlay) anims.push(overlay.el.animate({ transform: ['translateX(-8vw)', 'translateX(108vw)'] }, timing));
    })
    .catch(() => {});
  // Filled animations outlive the transition and would hit the next one's pseudo-elements
  // (the theme switch's old snapshot stayed at opacity 0), so cancel them when it ends.
  vt.finished.finally(() => {
    anims.forEach((a) => a.cancel());
    overlay?.remove();
    root.classList.remove('vt-lang');
  });
}

/** `t('English', 'Deutsch')`: translations sit next to the markup that uses them. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => 'en' as Lang);
  const t = useCallback((en: string, de: string) => (lang === 'de' ? de : en), [lang]);
  return { lang, t, setLang };
}
